// Papel recortado para las escenas: piezas con su sombra y terrenos. La gente está en gente.js; el resto, en paisaje.js, objetos.js y animales.js.
import { azar } from '../lib/azar.js'
import { f } from '../lib/trazos.js'
import { valor } from '../lib/escenario.js'

export const pieza = (d, c, sombra = 2.4) => (sombra ? `<path d="${d}" fill="#000" opacity=".17" transform="translate(${f(sombra * 0.75)} ${f(sombra)})"/>` : '') + `<path d="${d}" fill="${c}"/>`
export const raya = (d, c, g = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"${o === 1 ? '' : ` opacity="${o}"`}/>`
export const disco = (x, y, r, c, o = 1) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"${o === 1 ? '' : ` opacity="${o}"`}/>`
export const ovalo = (x, y, rx, ry, c, o = 1) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"${o === 1 ? '' : ` opacity="${o}"`}/>`

const canal = (h, i) => parseInt(h.slice(i, i + 2), 16)
export const mezcla = (x, y, t) => '#' + [1, 3, 5].map((i) => Math.round(canal(x, i) * (1 - t) + canal(y, i) * t).toString(16).padStart(2, '0')).join('')

// Todo un dibujo hacia un color: de noche, a contraluz o de lejos.
export const tenir = (dibujo, c, t) => dibujo.replace(/#[0-9a-f]{6}/g, (x) => mezcla(x, c, t))
// Un dibujo dentro de otro, corrido, girado y a escala.
export const parte = (d, x, y, g = 0, e = 1, lado = 1) => `<g transform="translate(${f(x)} ${f(y)})${g ? ` rotate(${f(g)})` : ''}${e === 1 && lado === 1 ? '' : ` scale(${f(e * lado)} ${f(e)})`}">${d}</g>`

// Lo mismo con una capa entera, con todo lo que lleva adentro.
export const aTono = (capa, c, t) => ({ ...capa, ...(capa.dibujo && { dibujo: tenir(capa.dibujo, c, t) }), ...(capa.hijos && { hijos: capa.hijos.map((h) => aTono(h, c, t)) }) })
// Una capa articulada, ya quieta, como un solo dibujo: para multitudes, rebaños y gente de lejos.
export const aplanar = ({ x = 0, y = 0, g = 0, e = 1, lado = 1, o = 1, dibujo = '', hijos = [] }, t = 0) => (valor(o, t) ? parte(dibujo + hijos.map((h) => aplanar(h, t)).join(''), valor(x, t), valor(y, t), valor(g, t), valor(e, t), valor(lado, t)) : '')

// Un terreno de lado a lado, con el borde de papel más claro. Devuelve la capa, con su (0, 0) en el centro de la pantalla.
export function terreno({ semilla, desde, hasta, y, alto, cada = 230, c, borde, encima = '' }) {
  const r = azar(semilla)
  const ancho = hasta - desde
  const n = Math.max(2, Math.round(ancho / cada)), paso = ancho / n
  const ys = Array.from({ length: n + 3 }, () => y + (r() * 2 - 1) * alto)
  let d = `M${f(desde)} ${f(ys[1])}`
  for (let i = 1; i <= n; i++) {
    const x = desde + i * paso
    d += `C${f(x - paso * 0.67)} ${f(ys[i] + (ys[i + 1] - ys[i - 1]) / 6)} ${f(x - paso * 0.33)} ${f(ys[i + 1] - (ys[i + 2] - ys[i]) / 6)} ${f(x)} ${f(ys[i + 1])}`
  }
  const arriba = y - alto - 14
  return {
    caja: [desde, arriba, ancho, 560 - arriba],
    dibujo: `<path d="${d}V560H${f(desde)}Z" fill="${c}"/>${borde ? raya(d, borde, 2.5, 0.75) : ''}${encima}`,
  }
}
