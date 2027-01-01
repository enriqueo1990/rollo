# Videos de promoción

La app grabada de verdad, Rulo animado y música propia.

| Video | Qué cuenta | Publicado en |
| --- | --- | --- |
| `promo` | Qué es la app | `diseno/promos/8-video-60s.mp4` |
| `amigos` | Cómo usarla con amigos, en seis pasos | `diseno/promos/9-video-amigos-60s.mp4` |
| `rulo` | Rulo se presenta como admin, 48 segundos con voz | `diseno/promos/10-video-rulo-48s.mp4` |
| `pases` | «¡No me pases!», el primero de la serie de Rulo: se presenta y muestra cómo se lee deslizando | sin publicar |
| `sigue` | «¿Y cómo sigue?», el segundo de la serie: las historias, con Daniel 6 hasta la pregunta del rey | sin publicar |
| `manda` | «Mándaselo», el tercero de la serie: el chat, los pasajes, la oración y los stickers, con Salmos 34:18 | sin publicar |
| `camino` | «Camino a casa», el cuarto de la serie: el juego, con el Salmo 23 y el cayado | sin publicar |
| `llegas` | «¿Cómo llegas hoy?», el quinto de la serie: Explorar, «Sin ganas» y Salmos 42:11 | sin publicar |
| `dos` | «Voy por el dos», el sexto de la serie: leer Rut con un amigo | sin publicar |

```bash
scripts/video/hacer.sh amigos              # todo, unos minutos
scripts/video/hacer.sh amigos sin-grabar   # si solo cambiaron textos, tiempos o música
```

El video queda en `.video/`, que no se sube. Hace falta `npm install`, PHP, ffmpeg, Python con `numpy` y Playwright: `npm install --no-save playwright && npx playwright install chromium`.

| Archivo | Qué hace |
| --- | --- |
| `grabar.cjs` | Usa la app y guarda cada pantalla. Las cuentas son inventadas, en una base aparte; el juego lo juega el piloto de las pruebas |
| `promo.html`, `amigos.html` | El guion de cada video: textos, fondos, gestos de Rulo y qué grabación va en cada segundo |
| `promo.py`, `amigos.py` | La música y los sonidos de cada uno |
| `rulo.html`, `rulo.py`, `rulo.json` | El de Rulo. Lo que dice y cuánto dura cada escena van en `rulo.json`; la voz, los tiempos y la boca se calculan solos |
| `voz.py` | Le pide a ElevenLabs la voz de Rulo y la deja en `voz/`, que sí está en el repo: solo hace falta correrlo si cambia lo que dice, y gasta créditos. Sin esas grabaciones, Rulo balbucea. En `rulo.json`, `voz` es lo que dice con indicaciones de actuación. La voz de Rulo es Diego Casta - Playful Cartoon Character (`4iF0AGH0zw7LlGU0xWqX`); no cambiarla entre videos |
| `pases.html`, `pases.py`, `pases.json` | El primero de la serie. Los siguientes se arman igual: el guion en el `.json`, y la voz, los tiempos y la boca con `habla.py` |
| `sigue.html`, `sigue.py`, `sigue.json` | El segundo de la serie |
| `manda.html`, `manda.py`, `manda.json` | El tercero de la serie |
| `camino.html`, `camino.py`, `camino.json` | El cuarto de la serie. Los sonidos del juego salen de lo que pasó en cada clip |
| `llegas.*`, `dos.*` | El quinto y el sexto de la serie |
| `serie.js`, `serie.css` | Lo común a la serie: el dibujo de Rulo, el globo, la boca, la mano y las grabaciones de la app |
| `habla.py` | La voz de Rulo para los videos de la serie. La línea sin grabación sale como balbuceo |
| `tiempos.py` | Ubica cada palabra de la voz para que los globos la sigan. Se corre después de `voz.py` |
| `sonidos.py` | Los instrumentos que usan los dos, sin archivos de terceros |
| `servidores.sh` | Levanta la app y la API para grabar, con una base vacía |
| `render.cjs` | Dibuja los cuadros. `render.cjs amigos hoja 3,12.5` saca solo esos segundos, para revisar rápido |

## Para armar otro

- **Cambiar una frase**: lista `X` del guion (desde, hasta, altura, tamaño, texto con `|` entre líneas, ritmo). Después, `sin-grabar`.
- **Otro gesto de Rulo**: lista `R` en `promo.html`; en `amigos.html`, lista `O`, una por oveja. Los gestos están en `diseno/rulo-simple.html`.
- **Un video nuevo**: copiar `amigos.html` y `amigos.py` con otro nombre, y decir en `hacer.sh` qué clips graba.
- **Otra pantalla de la app**: sumar una función en `CL` de `grabar.cjs`, grabarla y ponerla en la lista `C`.
- **Mover un corte**: los cambios caen en el pulso (cada medio segundo). Hay que mover el mismo tiempo en el `.py` del video.
- **Otra duración**: además de las listas, los `60` de `sonidos.py` y `hacer.sh`, y los 1800 cuadros de `hacer.sh`.

El crédito de la Nueva Biblia Viva al final tiene que quedar: lo pide su licencia. Con otra versión, cambiarlo.
