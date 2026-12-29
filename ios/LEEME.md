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

## Avisos

La web los pide (`src/lib/avisos.js`), la app consigue el permiso (`Rollo/Avisos.swift`), el servidor los manda por
Apple (`empujarApple` en `servidor/publico/index.php`) y `Completar/` les agrega el pasaje y la imagen al llegar.
Mientras el servidor no tenga la llave de Apple, la app no los ofrece.

En el simulador el identificador del teléfono es fijo, así que se puede probar todo menos la entrega de Apple. Los
avisos se simulan con `xcrun simctl push`, que no ejecuta `Completar`: el pasaje se ve recién en un iPhone real.

## Falta para publicarla

1. Cuenta de desarrollador de Apple, y elegir el equipo en Signing & Capabilities de los dos objetivos (Rollo y Completar).
2. En la cuenta, crear una llave de APNs. En el servidor, dentro de `/home/rollo/datos` y solo para el usuario rollo:
   la llave como `apns.p8`, y `apns.json` con `{"equipo": "ID del equipo", "llave": "ID de la llave"}`.
   Comprobar que PHP tenga curl con HTTP/2. Después, `servidor/desplegar.sh` y publicar la web.
3. Probar en un iPhone real: la llegada de avisos, la cámara, las fotos y WhatsApp.
4. Que los enlaces de rollobiblia.com abran la app (dominios asociados).
5. Ficha de App Store, datos de privacidad, capturas y revisión de Apple.
