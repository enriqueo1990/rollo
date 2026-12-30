# Videos de promoción

Hace `diseno/promos/8-video-60s.mp4`: la app grabada de verdad, Rulo animado y música propia.

```bash
scripts/video/hacer.sh              # todo, unos minutos
scripts/video/hacer.sh sin-grabar   # si solo cambiaron textos, tiempos o música
```

El video queda en `.video/`, que no se sube. Hace falta `npm install`, PHP, ffmpeg, Python con `numpy` y Playwright: `npm install --no-save playwright && npx playwright install chromium`.

| Archivo | Qué hace |
| --- | --- |
| `grabar.cjs` | Usa la app y guarda cada pantalla. El chat es entre dos cuentas inventadas, en una base aparte; el juego lo juega el piloto de las pruebas |
| `escenas.html` | El guion: textos, fondos, gestos de Rulo y qué grabación va en cada segundo |
| `musica.py` | Música y sonidos, sin archivos de terceros |
| `render.cjs` | Dibuja los cuadros. `render.cjs hoja 3,12.5` saca solo esos segundos, para revisar rápido |

## Para armar otro

- **Cambiar una frase**: lista `X` de `escenas.html` (desde, hasta, altura, tamaño, texto con `|` entre líneas, ritmo). Después, `sin-grabar`.
- **Otro gesto de Rulo**: lista `R`. Los gestos están en `diseno/rulo-simple.html`.
- **Otra pantalla de la app**: sumar una función en `CL` de `grabar.cjs`, grabarla y ponerla en la lista `C`.
- **Mover un corte**: los cambios caen en el pulso (cada medio segundo). Hay que mover el mismo tiempo en `musica.py`.
- **Otra duración**: además de las listas, los `60` de `musica.py` y `hacer.sh`, y los 1800 cuadros de `hacer.sh`.

El crédito de la Nueva Biblia Viva al final tiene que quedar: lo pide su licencia. Con otra versión, cambiarlo.
