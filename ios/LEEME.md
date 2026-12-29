# Rollo Biblia para iPhone

Una app nativa que muestra rollobiblia.com a pantalla completa. Lo que se publica en la web llega también acá;
solo hay que volver a subir la app si cambia algo de esta carpeta.

Qué agrega sobre la web:

- El teclado sale sin la barra de flechas de iOS (`SinBarra.swift`).
- La hora se ve blanca o negra según el `theme-color` de cada pantalla.
- Los enlaces de afuera se abren encima, sin perder el lugar; WhatsApp, correo y teléfono, en su app.

La web la reconoce por `RolloApp/` en el user agent (`enLaApp` en `src/lib/instalacion.js`).

## Probarla

Abre `Rollo.xcodeproj` y corre el esquema Rollo. Para usar una copia local, sin tocar los datos reales:

    xcrun simctl launch --terminate-running-process booted com.rollobiblia.app -sitio http://localhost:5199/

Con una copia local no hay modo sin conexión: iOS solo lo permite en los dominios de `WKAppBoundDomains` (Info.plist).

## Falta para publicarla

- Cuenta de desarrollador de Apple y elegir el equipo en Signing & Capabilities.
- Avisos: los de la web no llegan a la app. Hacen falta los de Apple (APNs), en la app y en el servidor.
- Que los enlaces de rollobiblia.com abran la app (dominios asociados; necesita el equipo).
- Ficha de App Store, capturas y revisión de Apple.
