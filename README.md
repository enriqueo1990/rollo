# Rollo

Desliza la Palabra: la Biblia con el gesto de una red social. En [rollobiblia.com](https://rollobiblia.com).

El dedo hace lo mismo de siempre, pero cada tarjeta nueva revela la siguiente frase del **mismo versículo**. El paisaje cambia y el texto se queda en su sitio.

- **Revelar**: cada deslizamiento cambia la tarjeta y descubre una frase más. **Completo**: un versículo entero por tarjeta.
- **Para ti**: pasajes de los temas que sigues. Cada cinco, una cita breve sobre el mismo tema, en papel blanco para distinguirla de la Escritura (se puede apagar en Ajustes). En cada tanda va además una cosa aparte, una vez por día cada una: una historia en pocas tarjetas (`src/datos/historias.js`; también se abren desde Explorar, en Lecturas), una oración de la Biblia (`oraciones.js`) o un pasaje guardado para repasar. En Navidad, Año Nuevo y Semana Santa suma pasajes de la fecha (`fechas.js`). **Leer**: la Biblia en orden, desde donde la dejaste.
- Guardar (doble toque), notas (en el dispositivo o, si la persona lo pide, en su cuenta) y capítulo completo. Compartir como imagen (historia o publicación) o como texto.
- Cada diez pasajes, y al final de cada capítulo, una pausa.
- **Mensajes**: con una cuenta (usuario y contraseña) se invita a un amigo por su usuario o con un enlace; cuando acepta, conversan y se envían pasajes. Es opcional: lo demás no pide cuenta y queda en el dispositivo. Se instala como app y los libros ya abiertos funcionan sin conexión.

## Desarrollo

```bash
npm install
npm run dev
npm test
```

`npm run citas -- ../leetubiblia` vuelve a extraer `src/datos/citas.js` de las obras traducidas en Lee Tu Biblia. `npm run build` también crea `dist/p/`, una página por cada pasaje de los temas, para que WhatsApp muestre el versículo al pegar el enlace (`scripts/paginas.mjs`). `npm run biblia` vuelve a generar `public/biblia/` desde [open-bibles](https://github.com/seven1m/open-bibles).

| Archivo | Qué hace |
| --- | --- |
| `src/Rollo.jsx` | Motor de deslizamiento y texto clavado |
| `src/lib/trozos.js` | Divide los versículos en frases |
| `src/lib/arte.js` | Paisajes generados; si el pasaje no está en el mapa, eligen motivo según sus palabras |
| `src/lib/capas.js` | Los doce paisajes por capas: cielo, encuadre y algo al frente. Para no cambiar tarjetas ya guardadas, un dibujo nuevo lleva otra marca en la semilla |
| `src/datos/escenas.js` | Mapa: qué paisaje lleva cada pasaje de los temas y los más conocidos |
| `src/lib/escenario.js` | Las historias ilustradas: una escena de papel, detrás de las tarjetas, que avanza con el dedo. Al moverla solo cambian `transform` y `opacity` |
| `src/escenas/` | Una escena por historia. `lista.js` dice cuáles hay; cada una se baja aparte. Los tiempos son partes de la historia: 3.5 es la mitad de la cuarta. `hitos` dice en qué momento está la escena al terminar la frase que nombra cada cosa; `cambios`, dónde no puede terminar ninguna porque ahí cambia el plano. Una historia nueva: se escribe su archivo (`armar`, `hitos`, `cambios`), se anota en `lista.js`, y `tests/escenas.test.mjs` la revisa en todas las versiones. Para verlas por momentos: `npx vite` y abrir `/diseno/escenas.html?historia=goliat&t=0,0.5,1`. Jesús se dibuja con `jesus()`, de `maestro.js`: siempre con la misma ropa, sin rasgos en la cara, y nadie más lleva ese manto azul |
| `src/lib/enlace.js` | Los enlaces que se comparten: pasajes, historias enteras (`/p/historia-goliat/`) e invitaciones. Una historia viaja por enlaces y mensajes como `historia:goliat`; el servidor acepta esa forma solo en los mensajes, así que se sube antes que la app |
| `src/escenas/portadas.js` | Qué momento de cada escena va de portada en Explorar. También es la vista previa de su enlace y su tarjeta en el chat. Las imágenes quedan en `public/historias/`; si cambia una escena, `node scripts/portadas.mjs` las vuelve a sacar (una prueba avisa) |
| `src/escenas/musica.js`, `src/lib/musica.js` | La música de fondo de las historias, sin archivos: la hace el teléfono. El primero dice qué suena: los climas (calma, tensión, asombro…) y en qué momento de cada historia entra cada uno, con los mismos tiempos que la escena. El segundo la toca. Se silencia desde la historia o en Ajustes. Una historia nueva necesita su línea en `PARTITURA` (`tests/musica.test.mjs` avisa) |
| `src/escenas/{libro,lago}.js` | `libro.js` arma los cuadros de una historia, que suben y bajan como en un libro desplegable; `lago.js` es el agua, el viento y la lluvia de las dos historias en la barca |
| `src/escenas/{papel,gente,animales,objetos,paisaje}.js` | Las piezas que comparten las historias: personas con posturas y gestos, multitudes, animales que caminan, barca, casas, cueva, plantas. Se ven todas, en movimiento, en `/diseno/piezas.html`, y ahí mismo está cómo se usa cada una (`diseno/piezas.js`) |
| `src/lib/fuentes.js` | Qué tarjeta viene después. Aquí se suman otros contenidos |
| `src/pantallas-extra.js` | Todo lo que no es el rollo; se baja aparte, después de la primera tarjeta |
| `vite.config.js` | Arma `biblia/<versión>/temas.json`, con el texto de los pasajes de los temas en un solo archivo |
| `src/juego.jsx`, `src/lib/juego.js`, `src/lib/juego-dibujo.js` | Camino a casa, el juego de Explorar: toques y carteles, reglas y dibujo. Los diez caminos, con sus pasajes, están en `src/datos/niveles.js`. Al cambiar las reglas o un camino, `tests/juego.test.mjs` los juega enteros para comprobar que se puedan pasar |
| `src/mensajes.jsx`, `src/lib/api.js` | Cuenta, conversaciones y envío |
| `src/lib/salida.js` | Lo que se manda por el chat: queda anotado en el dispositivo y, sin conexión, sale solo al volver. Cada mensaje lleva una clave para que el servidor no lo repita, así que el servidor se sube antes que la app |
| `src/panel.jsx` | La página de administración, en `rollobiblia.com/#admin`. Solo la abre quien tiene `admin` en su cuenta. Usa totales que agrega el servidor, así que el servidor se sube antes que la app |
| `src/lib/visita.js` | Suma una visita por día y por red (`?r=ig` en el perfil de Instagram, `?r=fb` en el de Facebook, `?r=tt` en el de TikTok). El servidor guarda solo totales; se ven en el Panel |
| `src/lib/sincronia.js` | Lleva los guardados a la cuenta y los trae a cada dispositivo |
| `servidor/` | API de mensajes: un archivo PHP con SQLite |
| `src/datos/temas.js` | Temas y sus pasajes |

Las placas y la foto de perfil para redes salen de `scripts/redes.mjs`; los videos cortos, de `scripts/video/cortos.sh`. Quedan en `diseno/redes/`, numerados en el orden en que se publican. El 01 es el video en que Rulo se presenta, que se arma aparte.

Los videos de promoción se hacen con `scripts/video/hacer.sh`; cómo armar otro, en `scripts/video/LEEME.md`.

### Diseño

El sistema se llama «Papel recortado» y está explicado en [`diseno/SISTEMA.md`](diseno/SISTEMA.md). Para verlo con todas las piezas funcionando, en claro y en oscuro: `npx vite` y abrir `/diseno/sistema.html`. Colores, letra, espacio y movimiento salen de `src/estilos/tokens.css`; una prueba avisa si algo se los saltea.

## Servidor

`servidor/desplegar.sh` sube la API. Las denuncias se avisan por correo y se revisan en el servidor con `denuncias.php`. El filtro de insultos está en `fea()`; una prueba comprueba que no frene ningún versículo. Para desarrollar: `npm run api` en una terminal, `npm run dev -- --port 5199` en otra y, la primera vez, `npm run ejemplo` para tener dos cuentas que ya conversan. Los avisos usan Web Push y salen de a 50 si PHP tiene la extensión `curl`, y si no, de a uno; la llave se crea sola en `/home/rollo/datos/avisos.pem` y, si se pierde, cada persona tiene que volver a activarlos. Los correos para recuperar la contraseña salen por Brevo; la clave va en `/home/rollo/datos/brevo.clave`. Los teléfonos de ayuda están en `src/datos/ayuda.js`, cada uno con su fuente: repasarlos cada seis meses. El correo se confirma con un enlace (hasta 150 por día entre todos, para que siempre quede lugar en Brevo para recuperar contraseñas: `CONFIRMAN`); quien no quiere dejarlo puede crear un código de recuperación. Si alguien no tiene ninguno de los dos, en el servidor: `sudo -u rollo php /home/rollo/clave.php usuario`.

## Textos

- **Reina Valera 1909**, dominio público. Cambios solo ortográficos: se quitó la tilde de monosílabos (á, fué, dió…), las capitulares pasaron a mayúscula normal y los títulos de los Salmos van aparte.
- **Nueva Biblia Viva** (la inicial). Biblica® Open Nueva Biblia Viva™ Copyright © 2006, 2008 by Biblica, Inc. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). La obra original está gratis en www.biblica.com y open.bible. Edición de [eBible](https://ebible.org/details.php?id=spaonbv) convertida a JSON, que se ofrece con la misma licencia. Cambios, solo de presentación: sin notas al pie ni subtítulos, las tablas de Números van en una línea, y se quitó la comilla » que se repite al empezar algunos párrafos. Donde la traducción une versículos («3-5»), el texto está en el primero y los demás llevan 0.
- **NVI, NTV y NBLA** tienen derechos: el texto no está en este repositorio. `servidor/publico/biblia.php` lo pide a [API.Bible](https://api.bible) capítulo por capítulo, con la clave de `/home/rollo/datos/apibible.clave`, y guarda cada uno hasta 22 días (más 7 en el teléfono: no pueden pasar de 30). El plan gratis da 5.000 pedidos por mes. En las notificaciones va solo la cita, sin el texto.
- Las imágenes para invitar (`public/invitacion.jpg` y `public/vista.jpg`) salen de `node scripts/invitacion.mjs`.
- Para sumar otra versión, ver `VERSIONES` en `src/lib/biblia.js`.
- **Versión Biblia Libre** (guardada, sin ofrecerse), © 2025 Jonathan Gallagher; traducción de Jonathan Gallagher y Shelly Barrios de Avila, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Edición oficial de [eBible](https://ebible.org/details.php?id=spavbl) del 25 de diciembre de 2026, convertida a JSON. En las dos versiones se corrigieron unas pocas erratas de letras, listadas en `ERRATAS` de `scripts/importar-biblia.mjs`; la redacción no se tocó.
- **Citas**: catecismos de Heidelberg y de Spurgeon, y frases de Spurgeon, Ryle y Calvino. Originales de dominio público, en la traducción propia de Lee Tu Biblia.
- Tipografía: Alegreya Sans, de Juan Pablo del Peral (OFL).
