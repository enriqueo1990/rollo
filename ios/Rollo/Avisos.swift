import UIKit
import UserNotifications
import WebKit

/// Los avisos de Apple. La web los pide desde su pantalla de avisos (src/lib/avisos.js) y el servidor los manda.
final class Avisos: NSObject {
  static let uno = Avisos()
  weak var web: WKWebView?
  /// La web ya cargó y preguntó: desde ahí se le avisa en el momento.
  var webLista = false

  private var tocado: [String: Any]?
  private var intento = 0
  private var esperan: [CheckedContinuation<String, Error>] = []
  private let centro = UNUserNotificationCenter.current()
  private let guardado = UserDefaults.standard

  /// Apagarlos en Rollo no cambia el permiso de iOS, así que la decisión se guarda aparte.
  private var quiere: Bool {
    get { guardado.bool(forKey: "avisos") }
    set { guardado.set(newValue, forKey: "avisos") }
  }

  func iniciar() { centro.delegate = self }

  @MainActor private func estado() async throws -> [String: Any] {
    switch await centro.notificationSettings().authorizationStatus {
    case .denied: return ["permiso": "bloqueados"]
    case .notDetermined: return ["permiso": "apagados"]
    default: return quiere ? ["permiso": "activos", "destino": try await aparato()] : ["permiso": "apagados"]
    }
  }

  @MainActor private func activar() async throws -> [String: Any] {
    quiere = try await centro.requestAuthorization(options: [.alert, .badge, .sound])
    do { return try await estado() } catch { quiere = false; throw error }
  }

  @MainActor private func aparato() async throws -> String {
    #if targetEnvironment(simulator)
    // Apple no siempre le da uno al simulador. Con este se prueba todo lo demás (ver LEEME.md).
    return "apns-dev:" + String(repeating: "0", count: 64)
    #else
    intento += 1
    let este = intento
    return try await withCheckedThrowingContinuation { c in
      esperan.append(c)
      UIApplication.shared.registerForRemoteNotifications()
      // Sin conexión con Apple, iOS puede no contestar nunca.
      DispatchQueue.main.asyncAfter(deadline: .now() + 20) { if este == self.intento { self.contestar(.failure(URLError(.timedOut))) } }
    }
    #endif
  }

  func contestar(_ r: Result<Data, Error>) {
    let quienes = esperan
    esperan = []
    #if DEBUG
    let servicio = "apns-dev:"
    #else
    let servicio = "apns:"
    #endif
    for c in quienes { c.resume(with: r.map { servicio + $0.map { String(format: "%02x", $0) }.joined() }) }
  }

  private func contar(_ datos: [String: Any]) {
    guard let json = try? JSONSerialization.data(withJSONObject: datos), let texto = String(data: json, encoding: .utf8) else { return }
    web?.evaluateJavaScript("dispatchEvent(new CustomEvent('rollo-aviso', { detail: \(texto) }))")
  }
}

extension Avisos: WKScriptMessageHandlerWithReply {
  @MainActor func userContentController(_: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
    // Solo Rollo, no una página de otro sitio.
    guard m.frameInfo.isMainFrame, let datos = m.body as? [String: Any] else { return (nil, "No disponible") }
    do {
      switch datos["accion"] as? String {
      case "estado": return (try await estado(), nil)
      case "activar": return (try await activar(), nil)
      case "apagar":
        quiere = false
        UIApplication.shared.unregisterForRemoteNotifications()
        centro.removeAllDeliveredNotifications()
        try? await centro.setBadgeCount(0)
      case "limpiar":
        let suyos = await centro.deliveredNotifications().filter { $0.request.content.threadIdentifier == datos["hilo"] as? String }
        centro.removeDeliveredNotifications(withIdentifiers: suyos.map(\.request.identifier))
      case "numero": try? await centro.setBadgeCount(datos["n"] as? Int ?? 0)
      case "tocado":
        webLista = true
        defer { tocado = nil }
        return (tocado ?? NSNull(), nil)
      default: return (nil, "No disponible")
      }
      return (NSNull(), nil)
    } catch {
      return (nil, "No se pudieron activar los avisos. Prueba en un momento")
    }
  }
}

// Con «completionHandler» y no con async: iOS cierra la app si se le contesta fuera del hilo principal.
extension Avisos: UNUserNotificationCenterDelegate {
  // Con Rollo a la vista basta el número en Mensajes: se trae lo nuevo, sin cartel.
  func userNotificationCenter(_: UNUserNotificationCenter, willPresent _: UNNotification,
                              withCompletionHandler listo: @escaping (UNNotificationPresentationOptions) -> Void) {
    DispatchQueue.main.async {
      self.contar(["refrescar": true])
      listo([.badge])
    }
  }

  func userNotificationCenter(_: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler listo: @escaping () -> Void) {
    let todo = r.notification.request.content.userInfo["rollo"] as? [String: Any] ?? [:]
    let donde = todo.filter { ["con", "hoy", "dia", "mia", "eco", "lista", "grupo"].contains($0.key) }
    DispatchQueue.main.async {
      if self.webLista { self.contar(donde) } else { self.tocado = donde }
      listo()
    }
  }
}
