import SafariServices
import UIKit
import WebKit

/// Rollo a pantalla completa. Muestra el sitio publicado, así que lo que se publica en la web llega también a la app.
final class Pantalla: UIViewController {
  private static let sitio = URL(string: "https://rollobiblia.com/")!

  /// En desarrollo se puede abrir otra copia: `simctl launch <iphone> com.rollobiblia.app -sitio http://localhost:5199/`
  private let inicio: URL = {
    #if DEBUG
    if let otra = UserDefaults.standard.string(forKey: "sitio").flatMap(URL.init(string:)) { return otra }
    #endif
    return sitio
  }()

  private lazy var web: WKWebView = {
    let c = WKWebViewConfiguration()
    c.applicationNameForUserAgent = "RolloApp/1" // así la web sabe que está en la app (src/lib/instalacion.js)
    c.allowsInlineMediaPlayback = true
    // Sin esto no hay service worker, y sin él Rollo no abre sin conexión. Solo vale para los dominios de Info.plist.
    c.limitsNavigationsToAppBoundDomains = inicio.host == Self.sitio.host
    c.userContentController.addScriptMessageHandler(Avisos.uno, contentWorld: .page, name: "rollo")
    return WKWebView(frame: .zero, configuration: c)
  }()
  private let tapa = UIView()
  private let aviso = UIStackView()
  private var mirarColor: NSKeyValueObservation?

  override func viewDidLoad() {
    super.viewDidLoad()
    web.navigationDelegate = self
    web.uiDelegate = self
    Avisos.uno.web = web
    web.scrollView.contentInsetAdjustmentBehavior = .never // los márgenes los pone la web con env(safe-area-inset-*)
    web.scrollView.bounces = false
    #if DEBUG
    web.isInspectable = true
    #endif
    web.sacarBarraDelTeclado()
    cubrir(con: web)

    tapa.backgroundColor = UIColor(named: "Fondo")
    cubrir(con: tapa)
    armarAviso()

    // La web anota el color de cada pantalla en <meta name="theme-color">: de él sale si la hora va blanca o negra.
    mirarColor = web.observe(\.themeColor) { [weak self] _, _ in self?.setNeedsStatusBarAppearanceUpdate() }
    cargar()
  }

  override var preferredStatusBarStyle: UIStatusBarStyle {
    guard tapa.isHidden else { return .lightContent }
    return web.themeColor?.esOscuro == true ? .lightContent : .darkContent
  }

  private func cubrir(con vista: UIView) {
    vista.frame = view.bounds
    vista.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    view.addSubview(vista)
  }

  private func cargar() {
    aviso.isHidden = true
    web.load(URLRequest(url: inicio))
  }

  private func destapar() {
    guard !tapa.isHidden else { return }
    UIView.animate(withDuration: 0.2) { self.tapa.alpha = 0 } completion: { _ in
      self.tapa.isHidden = true
      self.setNeedsStatusBarAppearanceUpdate()
    }
  }

  private func armarAviso() {
    let texto = UILabel()
    texto.text = "No pudimos abrir Rollo Biblia. Revisa tu conexión."
    texto.font = .preferredFont(forTextStyle: .title3)
    texto.adjustsFontForContentSizeCategory = true
    texto.textColor = .white
    texto.numberOfLines = 0
    texto.textAlignment = .center
    var estilo = UIButton.Configuration.filled()
    estilo.title = "Reintentar"
    estilo.cornerStyle = .capsule
    estilo.baseBackgroundColor = .white
    estilo.baseForegroundColor = UIColor(named: "Fondo")
    estilo.contentInsets = .init(top: 14, leading: 28, bottom: 14, trailing: 28)
    let boton = UIButton(configuration: estilo, primaryAction: UIAction { [weak self] _ in self?.cargar() })
    aviso.axis = .vertical
    aviso.alignment = .center
    aviso.spacing = 24
    aviso.isHidden = true
    aviso.addArrangedSubview(texto)
    aviso.addArrangedSubview(boton)
    aviso.translatesAutoresizingMaskIntoConstraints = false
    tapa.addSubview(aviso)
    NSLayoutConstraint.activate([
      aviso.centerYAnchor.constraint(equalTo: tapa.centerYAnchor),
      aviso.leadingAnchor.constraint(equalTo: tapa.leadingAnchor, constant: 32),
      aviso.trailingAnchor.constraint(equalTo: tapa.trailingAnchor, constant: -32),
    ])
  }

  private func fallo(_ error: Error) {
    if (error as NSError).code == NSURLErrorCancelled { return }
    tapa.alpha = 1
    tapa.isHidden = false
    aviso.isHidden = false
    setNeedsStatusBarAppearanceUpdate()
  }

  /// Los enlaces de afuera se leen encima de Rollo, sin perder el lugar; WhatsApp, correo y teléfono abren su app.
  private func abrirAfuera(_ url: URL) {
    let esWeb = url.scheme == "https" || url.scheme == "http"
    if esWeb && url.host != "wa.me" {
      present(SFSafariViewController(url: url), animated: true)
    } else if esWeb || ["mailto", "tel", "sms", "whatsapp"].contains(url.scheme ?? "") {
      UIApplication.shared.open(url)
    }
  }
}

extension Pantalla: WKNavigationDelegate {
  func webView(_: WKWebView, decidePolicyFor accion: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let url = accion.request.url else { return decisionHandler(.cancel) }
    // Sin marco de destino es target="_blank": lo resuelve createWebViewWith.
    guard accion.targetFrame?.isMainFrame == true else { return decisionHandler(.allow) }
    if url.host == inicio.host || url.scheme == "about" || url.scheme == "blob" { return decisionHandler(.allow) }
    decisionHandler(.cancel)
    abrirAfuera(url)
  }

  func webView(_: WKWebView, didStartProvisionalNavigation _: WKNavigation!) { Avisos.uno.webLista = false }
  func webView(_: WKWebView, didFinish _: WKNavigation!) { destapar() }
  func webView(_: WKWebView, didFailProvisionalNavigation _: WKNavigation!, withError error: Error) { fallo(error) }

  // iOS puede cerrar la web para liberar memoria mientras la app está guardada: al volver quedaría en blanco.
  func webViewWebContentProcessDidTerminate(_: WKWebView) { cargar() }
}

extension Pantalla: WKUIDelegate {
  func webView(_: WKWebView, createWebViewWith _: WKWebViewConfiguration, for accion: WKNavigationAction,
               windowFeatures _: WKWindowFeatures) -> WKWebView? {
    if let url = accion.request.url { abrirAfuera(url) }
    return nil
  }
}

private extension UIColor {
  var esOscuro: Bool {
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0
    getRed(&r, green: &g, blue: &b, alpha: nil)
    return 0.299 * r + 0.587 * g + 0.114 * b < 0.55
  }
}
