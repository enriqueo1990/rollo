// Lo que se ve mientras baja la app: Rulo y el nombre, dentro de la propia página.
// React lo quita solo al dibujar. El nombre va en trazos porque la letra todavía no llegó.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import wawoff2 from 'wawoff2'
import { cabeza } from '../src/lib/oveja.js'

const letra = async () => {
  const d = await wawoff2.decompress(readFileSync(createRequire(import.meta.url).resolve('@fontsource/alegreya-sans/files/alegreya-sans-latin-800-normal.woff2')))
  return opentype.parse(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))
}

export async function portadaCarga() {
  const f = await letra(), nombre = 'Rollo Biblia', px = 40, ancho = Math.ceil(f.getAdvanceWidth(nombre, px))
  // Espera un instante antes de aparecer: a quien ya tiene la app guardada le abre directo, sin destello.
  return {
    estilo: `#carga{position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;background:#0b5673}#carga svg{animation:carga .2s .25s both}@keyframes carga{from{opacity:0}}`,
    html: `<div id="carga" role="img" aria-label="Rollo Biblia, cargando"><svg viewBox="160 225 704 690" width="112" height="110">${cabeza({ ojos: 'feliz', rubor: true })}</svg><svg viewBox="0 0 ${ancho} 48" width="${ancho * .8}" height="38.4"><path fill="#fff" d="${f.getPath(nombre, 0, 35, px).toPathData(1)}"/></svg></div>`,
  }
}

// Una hoja de estilos en <head> frena todo el dibujo hasta que baja. Va detrás de la portada, y el código igual la espera.
export function ponerPortada(pagina, { estilo, html }) {
  const hojas = []
  const sin = pagina.replace(/\s*<link rel="stylesheet"[^>]*>/g, (h) => { hojas.push(h.trim()); return '' })
  return sin.replace('</head>', () => `<style>${estilo}</style>\n  </head>`)
    .replace('<div id="raiz"></div>', () => `<div id="raiz">${html}</div>\n    ${hojas.join('\n    ')}`)
}
