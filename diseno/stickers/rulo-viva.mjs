// Las mejoras de rulo-marca.mjs sobre la Rulo animada de la app (src/lib/rulo-vivo.js): mismas clases, así que se mueve con el mismo rulo-vivo.css.
import { DIBUJO } from '../../src/lib/rulo-vivo.js'
import { T, L, LS, B } from './piezas.mjs'

const cambia = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`rulo-viva: esperaba una sola vez ${a.slice(0, 60)}`); return s.replace(a, () => b) }
const lana = (clase) => { const m = DIBUJO.match(new RegExp(`<g class="${clase}"><g fill="${L}">((?:<circle[^>]*/>)+)</g>`)); if (!m) throw new Error(`rulo-viva: no encontré la lana de ${clase}`); return m[1] }
const masRadio = (s, x) => s.replace(/ r="([\d.]+)"/g, (_, r) => ` r="${+r + x}"`)

export const viva = () => {
  const cuerpo = lana('rv-cuerpo'), cabeza = lana('rv-cabeza')
  // El contorno va detrás de todo y con las clases de cada parte, para que la siga cuando se mueve.
  const contorno = `<g class="rv-pose-cuerpo"><g class="rv-cuerpo"><g fill="${T}">${masRadio(cuerpo, 8)}</g></g></g><g class="rv-pose-cabeza"><g class="rv-cabeza"><g fill="${T}">${masRadio(cabeza, 8)}</g></g></g>`
  const sombra = `<clipPath id="viva-lana">${cuerpo}</clipPath><g clip-path="url(#viva-lana)"><g fill="${LS}" transform="translate(0 13)">${cabeza}</g></g>`
  let s = cambia(DIBUJO, '<g class="rv-todo">', `<g class="rv-todo">${contorno}`)
  s = cambia(s, `<g fill="${L}">${cuerpo}</g>`, `<g fill="${L}">${cuerpo}</g>${sombra}`)
  s = s.replace(/(<g[^>]*class="rv-patas">)(.*?)<\/g>/, (_, a, d) => `${a}${d.replaceAll('height="72"', 'height="90"')}</g>`)
  // Las patas delanteras, un poco más afuera: si no, se pegan al contorno.
  s = cambia(cambia(s, '<rect x="104" y="262" width="24"', '<rect x="95" y="262" width="24"'), '<rect x="272" y="262" width="24"', '<rect x="281" y="262" width="24"')
  s = s.replace(/(<circle cx="(?:176|224)" cy="196" r="13" fill=")[^"]+/g, `$1${B}`)
  s = s.replace(/<g fill="none" stroke="#fff6e3" stroke-width="6.5"/, `<g fill="none" stroke="${B}" stroke-width="6.5"`)
  return s.replace(/(<ellipse cx="200" cy=")414("[^>]*class="rv-sombra")/, '$1430$2')
}
