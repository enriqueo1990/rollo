import UIKit
import WebKit

/// iOS pone una barra con flechas y ✓ sobre el teclado de cualquier campo web. La pide a la vista interna
/// de WKWebView, así que se la cambia por una subclase que responde «ninguna»: la caja del chat queda pegada al teclado.
/// Si un iOS futuro cambia esa vista, no se rompe nada: vuelve la barra.
private final class SinBarra: NSObject {
  @objc var inputAccessoryView: UIView? { nil }
}

extension WKWebView {
  func sacarBarraDelTeclado() {
    guard let vista = scrollView.subviews.first(where: { String(describing: type(of: $0)).hasPrefix("WKContent") }),
          let base = object_getClass(vista) else { return }
    let nombre = "RolloSinBarra"
    if let clase = NSClassFromString(nombre) { object_setClass(vista, clase); return }
    let selector = #selector(getter: SinBarra.inputAccessoryView)
    guard let clase = objc_allocateClassPair(base, nombre, 0),
          let metodo = class_getInstanceMethod(SinBarra.self, selector) else { return }
    class_addMethod(clase, selector, method_getImplementation(metodo), method_getTypeEncoding(metodo))
    objc_registerClassPair(clase)
    object_setClass(vista, clase)
  }
}
