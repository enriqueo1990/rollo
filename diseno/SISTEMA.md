# Papel recortado

El sistema de diseño de Rollo Biblia. Para verlo funcionando: `npx vite` y abrir `/diseno/sistema.html`. Esa página lee los valores de `src/estilos/tokens.css` y usa las piezas de la app, así que nunca queda vieja.

**La idea:** el color es de la Palabra y de las personas; la interfaz es papel y se calla. Lo que se recuerda de la app son los paisajes, no los botones.

## Dónde está cada cosa

| Archivo | Qué tiene |
| --- | --- |
| `src/estilos/tokens.css` | Todas las decisiones: color, letra, espacio, esquinas, sombras, movimiento. Claro y oscuro. |
| `src/estilos/base.css` | Cómo se comporta cada elemento antes de que una pieza le dé forma. |
| `src/estilos/piezas.css` | Lo que se repite en más de una pantalla. |
| Los demás de `src/estilos/` y `src/juego.css` | Lo propio de cada módulo. La primera línea dice de qué componentes es. |
| `src/sistema.jsx` | Las piezas con algo de lógica: `Seccion`, `Fila`, `Interruptor`, `Segmentos`, `Lista`. |
| `src/lib/tema.js` | Claro, oscuro o el del teléfono. |
| `src/lib/paletas.js` | Las diez paletas del contenido. No se reordenan. |

`src/estilos.css` solo carga las partes, en capas (`@layer base, piezas, pantallas`). Las capas deciden quién gana sin importar lo específico del selector: una pantalla siempre le gana a una pieza. Por eso no hace falta `!important` ni repetir clases.

## Cada módulo, lo suyo

Los nombres de clase son de toda la app: dos iguales se pisan sin avisar. Ya pasó: el fondo de las historias de Explorar se llamó `.escenario`, como el de las historias de los amigos, y les tapó el nombre y el botón de cerrar. Por eso:

1. **Un archivo por módulo, con dueño.** Empieza con `/* @modulo hoy.jsx */`. Solo esos componentes usan sus clases.
2. **Una clase, un módulo.** Para una clase nueva, un nombre que diga de qué es: `.sello-libro`, no `.sello`.
3. **Las piezas no se cambian desde afuera.** `.fila-hoy .retrato` ajusta los retratos de esa fila; `.retrato` a secas en un módulo los cambia en toda la app.
4. **Las piezas no nombran módulos.** Si una regla de `piezas.css` necesita decir `.chats`, falta una pieza (así nació `.contador`).
5. **Lo que usan dos módulos** es una pieza. Si de verdad es de uno, se presta a la vista: `/* @modulo hoy.jsx @presta .historia a editor */`.

`tests/aislamiento.test.mjs` lo comprueba y dice qué clase y en qué archivo. Como publicar exige que pasen las pruebas, un choque no llega a la app.

## Reglas

1. **El color llega con el contenido.** Un pasaje, un tema, una persona. Un botón o un menú no traen color propio para llamar la atención.
2. **Un botón lleno por pantalla.** Lo demás es gris suave (`.boton.claro`, `.pastilla`), una fila o un enlace.
3. **Papel sobre la mesa.** Lo que va junto se agrupa en papel blanco (`--superficie`) sobre la mesa (`--fondo`). Lo que no se toca ni se agrupa va directo sobre la mesa.
4. **Tres pesos.** 500 para leer, 700 para lo que se toca o encabeza una fila, 800 solo en títulos.
5. **Nada que se toque mide menos de 44.** Si se tiene que ver chico, se agranda la zona con un `::after`.
6. **El movimiento explica.** `--curva` para lo que entra, `--ida-y-vuelta` para lo que se muda de lugar, `--rebote` solo para festejos y lo recién elegido. Menos de 320 ms. Con «Reducir movimiento», el cambio ocurre sin el viaje.

## Qué pieza usar

| Para… | Usar |
| --- | --- |
| Lo principal de la pantalla | `.boton` |
| La alternativa | `.boton.claro` |
| Algo que no se puede deshacer | `.boton.peligro` al confirmar; `<Fila grave>` para llegar |
| Un atajo o una acción chica | `.pastilla` |
| Ir a otra pantalla | `<Fila>` dentro de `<Seccion>` |
| Prender o apagar | `<Interruptor>` |
| Elegir entre 2 y 4, con nombres cortos | `<Segmentos>` |
| Elegir entre varias que se explican | `<Lista>` |
| Un paso dentro de un panel | `<Hoja atras={…}>`: la flecha vuelve y el foco va al título |
| Guardar en un panel largo | `.al-pie`: el botón queda a la vista |
| Cuántas novedades hay | `.contador`; `.contador.punto` si no importa cuántas |
| Un número de avance | `.avance` si son muchos, `.tramos` si son pocos |
| Algo vacío | Una invitación con qué hacer, no un hueco punteado |

## Lo que cuida la máquina

`tests/estilos.test.mjs` falla si aparece un color, un tamaño de letra, una esquina o una curva que no sale de `tokens.css`; si se usa una variable o animación que no existe; o si un par de letra y fondo baja de 4,5 a 1 (3 a 1 en bordes), en claro y en oscuro. Si hace falta un valor nuevo, se agrega en `tokens.css` con nombre y para qué sirve.

## Cómo se escribe

Español neutro, de «tú». Verbos en los botones: «Guardar nota», no «Aceptar». Un botón se llama igual en todo el camino. Sin mayúsculas sostenidas ni puntos medios para separar datos: una coma, un punto o el espacio alcanzan. Los errores dicen qué pasó y qué hacer.
