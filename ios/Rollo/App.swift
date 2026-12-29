import UIKit

@main
final class App: UIResponder, UIApplicationDelegate {
  func application(_: UIApplication, configurationForConnecting sesion: UISceneSession,
                   options _: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: nil, sessionRole: sesion.role)
    c.delegateClass = Escena.self
    return c
  }
}

final class Escena: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ escena: UIScene, willConnectTo _: UISceneSession, options _: UIScene.ConnectionOptions) {
    guard let escena = escena as? UIWindowScene else { return }
    let ventana = UIWindow(windowScene: escena)
    ventana.rootViewController = Pantalla()
    ventana.makeKeyAndVisible()
    window = ventana
  }
}
