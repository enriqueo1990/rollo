// El momento de cada escena que va de portada en Explorar. t: el instante; x: hacia dónde se mira; pie: dónde termina abajo; alto: cuánto entra.
// Arriba queda cielo libre: ahí va el título.
import { valor } from '../lib/escenario.js'
import { f } from '../lib/trazos.js'
import { aplanar } from './papel.js'
import { hash } from '../lib/azar.js'

export const PORTADAS = {
  belen: { t: 2, x: -8, pie: 330, alto: 425 },
  tormenta: { t: 2.4, x: 0, pie: 340, alto: 430 },
  zaqueo: { t: 2.4, x: -12, pie: 326, alto: 445 },
  bartimeo: { t: 4, x: 6, pie: 326, alto: 300 },
  pedro: { t: 3, x: 36, pie: 336, alto: 405 },
  manto: { t: 1.76, x: 4, pie: 336, alto: 385 },
  magdalena: { t: 3.6, x: 56, pie: 326, alto: 300 },
  prodigo: { t: 4, x: 12, pie: 326, alto: 280 },
  samaritano: { t: 2.58, x: -26, pie: 326, alto: 315 },
  goliat: { t: 5.6, x: -15, pie: 326, alto: 345 },
  leones: { t: 4.76, x: 0, pie: 318, alto: 340 },
  jose: { t: 4.3, x: -10, pie: 330, alto: 435 },
  elias: { t: 1.4, x: 8, pie: 326, alto: 300 },
  marrojo: { t: 3.47, x: -10, pie: 334, alto: 335 },
}
export const PROPORCION = 1.6 // más ancha que la tarjeta: lo que sobra se corta a los lados
const SUELO = 300
const fino = (n) => Math.round(n * 1e4) / 1e4

// Lo mismo que pinta `montar`, pero en un solo SVG. La vista previa de un enlace es más ancha (scripts/paginas.mjs).
export function portadaDe({ armar }, { t, x, pie, alto }, altura, proporcion = PROPORCION) {
  const { cielo, cielos = [], camara, planos } = armar({ ancho: proporcion > PROPORCION ? 900 : 640, foco: 0 })
  const ancho = alto * proporcion, cx = valor(camara.x, t), z = valor(camara.z, t)
  const caja = [x - ancho / 2, pie - alto, ancho, alto], lleno = `x="${caja[0]}" y="${caja[1]}" width="${ancho}" height="${alto}"`
  const fondo = [{ color: cielo, o: 1 }, ...cielos].map(({ color, o }) => `<rect ${lleno} fill="${color}" opacity="${fino(valor(o, t))}"/>`).join('')
  const dibujo = planos.map(({ prof, capas, x: px = 0, y: py = 0 }) => {
    const zp = 1 - (1 - z) * Math.min(1, prof)
    if (valor(py, t) >= 380) return ''
    return `<g transform="translate(${f(valor(px, t) - cx * prof * zp)} ${f(valor(py, t) + SUELO * (1 - zp))}) scale(${fino(zp)})">${capas.map((c) => aplanar(c, t)).join('')}</g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja.join(' ')}" width="${Math.round(altura * proporcion)}" height="${altura}">${fondo}${dibujo}</svg>`
}
export const firmaDe = (svg) => `${svg.length}-${hash(svg)}`
