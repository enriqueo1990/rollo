import UserNotifications

/// El servidor manda qué pasaje es; acá se le agregan el texto y la imagen antes de mostrarlo.
/// Hace en la app lo mismo que public/avisos.js en la web. Si algo falla, queda el aviso como vino.
final class Completar: UNNotificationServiceExtension {
  private var entregar: ((UNNotificationContent) -> Void)?
  private var aviso: UNMutableNotificationContent?
  private var tarea: Task<Void, Never>?

  override func didReceive(_ pedido: UNNotificationRequest, withContentHandler listo: @escaping (UNNotificationContent) -> Void) {
    guard let c = pedido.content.mutableCopy() as? UNMutableNotificationContent, let a = c.userInfo["rollo"] as? [String: Any] else { return listo(pedido.content) }
    entregar = listo
    aviso = c
    tarea = Task {
      do {
        let datos = try await Datos.traer()
        let esDia = a["dia"] as? Bool == true
        guard let ref = esDia ? datos.deHoy : a["ref"] as? String else { return terminar() }
        let p = try await datos.pasaje(ref, version: a["version"] as? String)
        if esDia {
          c.title = "Pasaje de hoy: \(p.nombre)"
          c.body = p.texto.map { corto($0, 220) } ?? "Ábrelo en Rollo Biblia"
        } else {
          let dice = (a["dice"] as? String).map { corto($0, 160) }
          c.body = ["\(a["texto"] as? String ?? "") \(p.nombre)", dice, p.texto.map { "«\(corto($0, 150))»" }].compactMap { $0 }.joined(separator: "\n")
        }
        if let imagen = p.imagen, let adjunto = try? await adjuntar(imagen) { c.attachments = [adjunto] }
      } catch { /* sin red: queda como vino */ }
      terminar()
    }
  }

  // iOS da unos 30 segundos.
  override func serviceExtensionTimeWillExpire() { tarea?.cancel(); terminar() }

  private func terminar() {
    DispatchQueue.main.async {
      guard let aviso = self.aviso else { return }
      self.entregar?(aviso)
      self.entregar = nil
    }
  }

  private func adjuntar(_ url: URL) async throws -> UNNotificationAttachment {
    let (bajado, r) = try await URLSession.shared.download(from: url)
    guard (r as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
    let foto = bajado.deletingLastPathComponent().appendingPathComponent(UUID().uuidString + ".jpg")
    try FileManager.default.moveItem(at: bajado, to: foto)
    return try UNNotificationAttachment(identifier: "imagen", url: foto)
  }
}

private func corto(_ t: String, _ n: Int) -> String {
  guard t.count > n else { return t }
  var c = String(t.prefix(n))
  if let i = c.lastIndex(where: \.isWhitespace) { c = String(c[..<i]) }
  while let u = c.last, " ,;:.".contains(u) { c.removeLast() }
  return c + "…"
}

/// avisos.json: lo arma vite.config.js con los nombres de los libros, las citas, los pasajes de cada día y las historias.
private struct Datos {
  static let sitio = URL(string: "https://rollobiblia.com/")!
  let libros: [String: String], citas: [String: [String]], paginas: Set<String>, dias: [String], historias: [String: String]

  static func json(_ ruta: String) async throws -> Any {
    let (d, r) = try await URLSession.shared.data(from: sitio.appendingPathComponent(ruta))
    guard (r as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
    return try JSONSerialization.jsonObject(with: d)
  }

  static func traer() async throws -> Datos {
    guard let j = try await json("avisos.json") as? [String: Any], let libros = j["libros"] as? [String: String], let citas = j["citas"] as? [String: [String]],
          let paginas = j["paginas"] as? [String], let dias = j["dias"] as? [String], !dias.isEmpty else { throw URLError(.cannotParseResponse) }
    return Datos(libros: libros, citas: citas, paginas: Set(paginas), dias: dias, historias: j["historias"] as? [String: String] ?? [:])
  }

  /// El mismo cálculo que `delDia`: la fecha del teléfono, contada en días.
  var deHoy: String {
    var utc = Calendar(identifier: .gregorian)
    utc.timeZone = TimeZone(identifier: "UTC")!
    let hoy = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: Date())
    return dias[Int(utc.date(from: hoy)!.timeIntervalSince1970 / 86400) % dias.count]
  }

  func pasaje(_ ref: String, version: String?) async throws -> (nombre: String, texto: String?, imagen: URL?) {
    let v = version == "rv1909" ? "rv1909" : "nbv"
    let base = "p/\(ref.replacingOccurrences(of: ":", with: "-"))/"
    if ref.hasPrefix("historia:") { // una historia entera: va su portada, que ya está en JPG (iOS no adjunta WebP)
      guard let titulo = historias[String(ref.dropFirst("historia:".count))] else { return ("una historia", nil, nil) }
      return ("la historia «\(titulo)»", nil, Self.sitio.appendingPathComponent(base + "imagen.jpg"))
    }
    if let c = citas[ref], c.count > 1 { return (c[0], c[1], Self.sitio.appendingPathComponent(base + "imagen.jpg")) }
    let partes = ref.split(separator: ".").map(String.init)
    guard partes.count == 3, let libro = libros[partes[0]], let cap = Int(partes[1]) else { throw URLError(.cannotParseResponse) }
    let nombre = "\(libro) \(cap):\(partes[2])"
    if ["nvi", "ntv", "nbla"].contains(version) { return (nombre, nil, nil) } // tienen derechos: va solo la cita
    let limites = partes[2].split(separator: "-").compactMap { Int($0) }
    guard let desde = limites.first, let hasta = limites.last, let capitulos = try await Self.json("biblia/\(v)/\(partes[0]).json") as? [[Any]],
          capitulos.indices.contains(cap - 1) else { throw URLError(.cannotParseResponse) }
    let versiculos = capitulos[cap - 1]
    guard desde >= 1, desde <= hasta, hasta <= versiculos.count else { throw URLError(.cannotParseResponse) }
    var i = desde - 1
    while i > 0, !(versiculos[i] is String) { i -= 1 } // unido al anterior
    let texto = versiculos[i..<hasta].compactMap { $0 as? String }.filter { !$0.isEmpty }.joined(separator: " ")
    return (nombre, texto, paginas.contains(ref) ? Self.sitio.appendingPathComponent(base + (v == "rv1909" ? "" : "\(v)/") + "imagen.jpg") : nil)
  }
}
