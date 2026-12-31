// Lo que hace la gente: barcas, casas y cosas de todos los días. (0, 0) es donde cada cosa apoya, o de donde se la toma.
import { azar } from '../lib/azar.js'
import { f } from '../lib/trazos.js'
import { valor } from '../lib/escenario.js'
import { disco, mezcla, ovalo, parte, pieza, raya } from './papel.js'

// ── Barca de pescadores, de costado: 330 de largo, la proa a la derecha. (0, 0) está en la línea del agua.
// gente: capas que van sentadas o de pie adentro (los pies, a −16). vela: cuánto viento lleva, de 0.25 a 1; `recogida` la enrolla.
export function barca({ gente = [], vela = 1, recogida, madera = '#8a4b1c', tela = '#fff0cc', franja = '#c8552b', ...resto }) {
  const claro = mezcla(madera, '#ffffff', 0.16), hondo = mezcla(madera, '#1c0a02', 0.45)
  const o = typeof recogida === 'boolean' ? +recogida : recogida ?? 0
  return { ...resto, hijos: [
    { caja: [-175, -80, 360, 70], dibujo: pieza('M-168 -58Q-136 -50 -100 -50H104Q142 -54 174 -78Q150 -46 104 -34H-104Q-146 -38 -168 -58Z', hondo, 0) + raya('M-60 -48V-34M20 -48V-34M92 -48V-34', mezcla(hondo, '#ffffff', 0.12), 4) },
    { x: 14, y: -34, caja: [-12, -196, 24, 200], dibujo: pieza('M-5 0L-3.500 -190H3.500L5 0Z', '#6b3410', 2) },
    { x: 14, y: -34, lado: vela, o: (t) => 1 - valor(o, t), caja: [-90, -190, 190, 160], dibujo:
      pieza('M-66 -176Q0 -182 66 -176Q104 -112 70 -44Q4 -58 -62 -46Q-34 -112 -66 -176Z', tela, 4) + pieza('M-52.500 -140Q4 -146 81 -140Q87 -124 87 -108Q14 -116 -47 -108Q-47 -126 -52.500 -140Z', franja, 0) + raya('M-22 -178Q-2 -112 -18 -50M24 -178Q50 -112 28 -52', '#000', 1.6, 0.1) + raya('M-74 -177H74', '#6b3410', 6) },
    { x: 14, y: -34, o, caja: [-90, -190, 190, 40], dibujo: pieza('M-70 -178Q0 -186 70 -178Q74 -164 66 -160Q0 -150 -66 -160Q-74 -166 -70 -178Z', tela, 3) + raya('M-44 -181L-40 -157M-12 -182L-10 -154M20 -182L20 -154M48 -180L46 -157', '#8a5a2a', 3) + raya('M-76 -180H76', '#6b3410', 6) },
    ...gente,
    { caja: [-180, -90, 370, 125], dibujo: pieza('M-168 -58Q-138 -40 -100 -36H104Q146 -42 174 -78Q180 -74 176 -62Q162 -8 116 18Q0 36 -108 18Q-156 -4 -172 -52Q-172 -58 -168 -58Z', madera, 4) +
      `<path d="M-168 -58Q-138 -40 -100 -36H104Q146 -42 174 -78Q180 -74 176 -64Q150 -28 106 -24H-102Q-146 -28 -170 -50Q-172 -58 -168 -58Z" fill="${claro}"/>` + raya('M-160 -26Q-130 -8 -102 -6H108Q142 -10 164 -34M-140 0Q-120 10 -102 11H112Q128 8 142 -4', hondo, 2.2, 0.7) + [-120, -70, -20, 30, 80, 124].map((x) => disco(x, -15, 1.9, hondo)).join('') },
  ] }
}
export const REMO = raya('M0 -34V74', '#8a5a2a', 5) + pieza('M-7 66Q-9 104 0 112Q9 104 7 66Z', '#a9713a', 1.6)
export const RED = raya('M-34 0Q-20 26 0 28Q22 26 34 0M-24 14Q0 2 24 14M-28 6Q-10 22 6 28M28 6Q10 22 -6 28M-12 4Q-4 18 14 24M12 4Q4 18 -14 24', '#7a5a34', 1.8) + [-34, -17, 0, 17, 34].map((x) => disco(x, Math.abs(x) * -0.02, 3.4, '#c8552b')).join('')

// ── Casas de barro con terraza. (0, 0) es el medio de la base. luz: de noche, con las lámparas encendidas.
// puerta: dónde, desde el medio, o null; ventanas: [[x, y desde el suelo]]; escalera: 1 o −1, el lado; toldo: su color.
export function casa({ w = 130, h = 116, c = '#e3bd86', puerta = 0, ventanas = [[w * 0.28, h * 0.66]], escalera, toldo, luz } = {}) {
  const a = w / 2, sombra = mezcla(c, '#5a2408', 0.24), claro = mezcla(c, '#ffffff', 0.28), hueco = luz ? '#ffd873' : mezcla(c, '#2a0f02', 0.78)
  let d = ''
  if (escalera) {
    const pasos = 6, ph = h / pasos, pw = 11
    d += parte(pieza(`M0 0V${f(-h)}${Array.from({ length: pasos }, (_, i) => `H${f((i + 1) * pw)}V${f(-(pasos - i - 1) * ph)}`).join('')}Z`, mezcla(c, '#5a2408', 0.12), 3), escalera * a, 0, 0, 1, escalera)
  }
  d += pieza(`M${f(-a)} 0V${f(-h)}H${f(a)}V0Z`, c, 4) + `<path d="M${f(a * 0.56)} 0V${f(-h)}H${f(a)}V0Z" fill="${sombra}" opacity=".6"/>`
  d += pieza(`M${f(-a - 5)} ${f(-h + 5)}V${f(-h - 11)}H${f(-a + 9)}V${f(-h - 6)}H${f(a - 9)}V${f(-h - 11)}H${f(a + 5)}V${f(-h + 5)}Z`, claro, 2)
  for (let x = -a + 14; x < a - 8; x += 20) d += disco(x, -h + 14, 3.4, '#7a4119')
  d += raya(`M${f(-a + 10)} ${f(-h * 0.42)}h11M${f(-a + 16)} ${f(-h * 0.36)}h9M${f(a * 0.3)} ${f(-h * 0.22)}h11M${f(-a * 0.2)} ${f(-h * 0.8)}h10`, sombra, 2.4, 0.8)
  if (puerta !== null) d += `<path d="M${f(puerta - 21)} 0V-50Q${f(puerta - 20)} -72 ${f(puerta)} -73Q${f(puerta + 20)} -72 ${f(puerta + 21)} -50V0Z" fill="${claro}"/><path d="M${f(puerta - 16)} 0V-49Q${f(puerta - 15)} -67 ${f(puerta)} -68Q${f(puerta + 15)} -67 ${f(puerta + 16)} -49V0Z" fill="${hueco}"/>`
  for (const [x, y] of ventanas) d += `<path d="M${f(x - 10)} ${f(-y + 13)}V${f(-y - 3)}Q${f(x)} ${f(-y - 15)} ${f(x + 10)} ${f(-y - 3)}V${f(-y + 13)}Z" fill="${hueco}"/>` + raya(`M${f(x - 13)} ${f(-y + 14)}h26`, claro, 4) + raya(`M${f(x)} ${f(-y - 8)}v20`, luz ? '#c98a2b' : sombra, 2)
  if (toldo && puerta !== null) d += raya(`M${f(puerta - 36)} 0V-66M${f(puerta + 36)} 0V-66`, '#6b3410', 3) + pieza(`M${f(puerta - 30)} -90H${f(puerta + 30)}L${f(puerta + 42)} -64H${f(puerta - 42)}Z`, toldo, 3) + [-1, 0, 1].map((i) => `<path d="M${f(puerta + i * 20 - 5)} -90h10l${f(4 + i * 4)} 26h-14Z" fill="#fff4cf" opacity=".75"/>`).join('')
  return d
}
// Un pueblo de fondo: casas apretadas en dos filas, de lado a lado. Devuelve la capa.
export function pueblo(semilla, desde, hasta, y, { c = '#e3bd86', e = 0.8, luz } = {}) {
  const r = azar(semilla)
  let atras = '', frente = ''
  for (let x = desde; x < hasta;) { const w = 74 + r() * 60, h = 104 + r() * 66; atras += parte(casa({ w, h, c: mezcla(c, luz ? '#1d2348' : '#c98a4a', 0.34), puerta: null, ventanas: [[(r() - 0.5) * w * 0.5, h * 0.72]], luz: luz && r() < 0.6 }), x + w * e * 0.5, y, 0, e); x += (w + 4 + r() * 16) * e }
  for (let x = desde + 20; x < hasta;) { const w = 88 + r() * 58, h = 74 + r() * 34; const puerta = (r() < 0.5 ? -1 : 1) * w * 0.2; frente += parte(casa({ w, h, c: mezcla(c, '#ffffff', r() * 0.12), puerta, ventanas: w > 100 ? [[-puerta * 1.25, h * 0.56]] : [], luz: luz && r() < 0.7, toldo: r() < 0.25 ? '#c8552b' : undefined }), x + w * e * 0.5, y + 6, 0, e); x += (w + 6 + r() * 34) * e }
  return { caja: [desde, y - 190 * e, hasta - desde, 200 * e], dibujo: atras + frente }
}
export const columna = (h = 230, c = '#e9cf9a') => pieza(`M-17 -8L-14 ${f(-h + 26)}H14L17 -8Z`, c, 4) + `<path d="M5 -8L4.500 ${f(-h + 26)}H14L17 -8Z" fill="#5a2408" opacity=".18"/>` + raya(`M-7 -14L-6 ${f(-h + 30)}`, '#fff', 2.4, 0.3) +
  pieza('M-24 0V-11H24V0Z', mezcla(c, '#ffffff', 0.25), 2) + pieza(`M-15 ${f(-h + 28)}Q-18 ${f(-h + 12)} -28 ${f(-h + 4)}H28Q18 ${f(-h + 12)} 15 ${f(-h + 28)}Z`, '#c8552b', 2) + pieza(`M-30 ${f(-h + 6)}V${f(-h - 5)}H30V${f(-h + 6)}Z`, mezcla(c, '#ffffff', 0.25), 2) + raya(`M-15 ${f(-h + 32)}H15M-15.500 ${f(-h + 38)}H15.500`, '#3f8f8a', 3)
export const trono = (c = '#c98a2b') => pieza('M-34 0V-128Q-16 -146 2 -128V-46H36V0H26V-34H-24V0Z', c, 3) + pieza('M-27 -52V-122Q-16 -132 -5 -122V-52Z', '#8a2f3c', 0) + pieza('M-30 -48H36V-38H-30Z', '#8a2f3c', 1.4) + disco(-16, -139, 6, '#fbdc8c')

// ── Cosas
export const CAYADO = raya('M0 62V-58Q0 -72 -9 -70Q-16 -67 -12 -59', '#6b3410', 4.5)
export const VARA = raya('M0 66Q3 0 -1 -74', '#6b3410', 5)
export const CORONA = pieza('M-15 4L-17 -9Q-12 -8 -9 -3Q-7 -10 -1 -14Q4 -10 7 -3Q10 -8 15 -9L13 4Q0 7 -15 4Z', '#ffe9a8', 1.2) + raya('M-13 1.5Q0 4.5 12 1.5', '#c98a2b', 2) + disco(-1, -6, 2.2, '#c8421e')
export const cantaro = (c = '#b8623a') => raya('M10 -44Q25 -42 18 -24', mezcla(c, '#2a0f00', 0.25), 4.5) + pieza('M-9 0Q-24 -16 -17 -34Q-12 -42 -8 -46L-10 -56H10L8 -46Q12 -42 17 -34Q24 -16 9 0Z', c, 2.2) + `<path d="M-14 -14Q-19 -28 -8 -40Q-11 -24 -8 -6Z" fill="#fff" opacity=".22"/>` + raya('M-18 -28Q0 -22 18 -28', mezcla(c, '#fff4cf', 0.6), 2.6) + pieza('M-12 -58H12V-53H-12Z', mezcla(c, '#2a0f00', 0.2), 0)
export const vasija = (c = '#c07a3c') => pieza('M-8 0Q-14 -10 -8 -17L-4 -22V-27H4V-22L8 -17Q14 -10 8 0Z', c, 1.4) + raya('M-10 -12Q0 -9 10 -12', '#fff4cf', 1.8) + pieza('M-4 -27H4L3 -31H-3Z', '#6b3410', 0)
export const costal = (c = '#d9b57c') => pieza('M-25 0Q-32 -28 -19 -45Q-14 -50 -9 -52L-13 -63Q0 -68 12 -62L8 -52Q16 -49 21 -43Q32 -24 24 0Q0 6 -25 0Z', c, 2.6) + raya('M-10 -52Q0 -47 9 -52', '#7a4f22', 4) + raya('M-14 -40Q-20 -22 -15 -6M2 -42Q6 -24 2 -4M15 -38Q20 -22 16 -8', '#000', 1.8, 0.12)
export const MONEDAS = pieza('M-13 0Q-19 -13 -8 -21L-11 -29Q0 -33 10 -28L7 -21Q19 -13 13 0Q0 4 -13 0Z', '#7a3b12', 1.6) + raya('M-8 -21Q0 -18 7 -21', '#f0bd55', 2.6) + ovalo(19, -2, 6, 3, '#c98a2b') + ovalo(19, -4, 6, 3, '#f6cf5e') + ovalo(27, -1.5, 5.5, 2.7, '#f6cf5e') + ovalo(23, -7, 5.5, 2.7, '#ffe08a')
export const MONEDA = disco(0.6, 1, 5.5, '#000', 0.2) + disco(0, 0, 5.5, '#f0bd55') + disco(0, 0, 3.4, '#ffe08a')
export const PAN = pieza('M-19 0Q-22 -14 0 -15Q22 -14 19 0Q0 4 -19 0Z', '#d08a3a', 1.6) + raya('M-9 -11L-5 -4M0 -13L3 -5M9 -11L12 -5', '#f3cf8a', 2.4)
export const canasta = (lleno = [PAN]) => lleno.map((d, i) => parte(d, (i - (lleno.length - 1) / 2) * 15, -26 - (i % 2) * 4, 0, 0.8)).join('') + pieza('M-29 -24H29L22 0Q0 4 -22 0Z', '#b07a36', 2.2) + raya('M-27 -17H27M-25 -10H25M-23 -4H23', '#7d4f1c', 2, 0.7) + raya('M-15 -23L-12 0M0 -23V1M15 -23L12 0', '#7d4f1c', 2, 0.5) + pieza('M-31 -28H31V-22H-31Z', '#c9944a', 1)
export const mesa = (w = 170, tela = '#fff0cc') => raya(`M${f(-w * 0.38)} 0V-40M${f(w * 0.38)} 0V-40`, '#6b3410', 8) + pieza(`M${f(-w / 2)} -50H${f(w / 2)}V-41H${f(-w / 2)}Z`, '#8a4b1c', 3) + pieza(`M${f(-w * 0.4)} -52H${f(w * 0.4)}L${f(w * 0.42)} -30Q${f(w * 0.28)} -23 ${f(w * 0.14)} -30T${f(-w * 0.14)} -30T${f(-w * 0.42)} -30Z`, tela, 1.8) + raya(`M${f(-w * 0.41)} -36Q${f(-w * 0.28)} -29 ${f(-w * 0.14)} -36T${f(w * 0.14)} -36T${f(w * 0.41)} -36`, '#c8552b', 2.4)
export const FRUTAS = pieza('M-22 -10H22Q18 2 0 2Q-18 2 -22 -10Z', '#a8482a', 1.6) + [[-12, -13, '#8a2f3c'], [0, -16, '#c98a2b'], [11, -13, '#7d8b3c'], [-5, -22, '#6d3a6a'], [6, -23, '#8a2f3c']].map(([x, y, c]) => disco(x, y, 7, c) + disco(x - 2, y - 2, 2, '#fff', 0.35)).join('')
export const PESEBRE = {
  atras: raya('M-34 0L30 -44M34 0L-30 -44', '#6b3410', 6) + pieza('M-46 -40H46L40 -30H-40Z', '#5a2c0d', 0) + [-34, -20, -6, 8, 22, 34].map((x, i) => raya(`M${x} -34L${x + (i % 2 ? 9 : -8)} -52`, '#e8b23a', 3)).join(''),
  frente: raya('M-46 -40Q-20 -52 0 -44T46 -40M-38 -44L-46 -52M40 -42L50 -48', '#f0c552', 4) + pieza('M-48 -40H48L38 -14H-38Z', '#8a4b1c', 3) + raya('M-44 -29H44M-41 -21H41', '#6b3410', 2.2, 0.7),
}
export const cama = (tela = '#3f6f7a') => pieza('M-72 0Q-76 -9 -66 -10H60Q72 -9 70 0Z', tela, 2) + pieza('M44 -8Q42 -21 56 -21Q70 -20 68 -8Z', '#fff0cc', 1.4) + raya('M-60 -5H36', mezcla(tela, '#ffffff', 0.4), 2.4)

// ── Fuego. La llama va en su propia capa, porque se mueve sola.
const LLAMA = (s) => pieza(`M0 ${2 * s}Q${-17 * s} ${-3 * s} ${-11 * s} ${-20 * s}Q${-7 * s} ${-15 * s} ${-5 * s} ${-21 * s}Q${-5 * s} ${-35 * s} ${5 * s} ${-44 * s}Q${3 * s} ${-29 * s} ${11 * s} ${-21 * s}Q${18 * s} ${-3 * s} 0 ${2 * s}Z`, '#e8622a', 0) + pieza(`M0 ${s}Q${-9 * s} ${-3 * s} ${-5 * s} ${-13 * s}Q${s} ${-17 * s} ${2 * s} ${-27 * s}Q${9 * s} ${-13 * s} ${7 * s} ${-6 * s}Q${5 * s} ${s} 0 ${s}Z`, '#ffd25a', 0)
const claridad = (r, y) => ({ y, caja: [-r, -r, r * 2, r * 2], vive: 'late', dibujo: disco(0, 0, r * 0.97, '#ffc65a', 0.1) + disco(0, 0, r * 0.66, '#ffc65a', 0.14) + disco(0, 0, r * 0.4, '#ffd87a', 0.18) })
export const fogata = ({ e = 1, o, ...resto }) => ({ e, o, ...resto, hijos: [claridad(130, -24), { caja: [-40, -20, 80, 30], dibujo: ovalo(0, 0, 38, 7, '#2a0f00', 0.3) + raya('M-26 0L20 -12M26 0L-20 -12', '#5a2c0d', 9) + raya('M-24 -1L18 -11', '#8a4b1c', 2.4) }, { y: -7, caja: [-24, -52, 48, 60], vive: 'arde', dibujo: LLAMA(1) }] })
export const lampara = ({ e = 1, o, ...resto }) => ({ e, o, ...resto, hijos: [claridad(74, -16), { x: 17, y: -9, caja: [-10, -20, 20, 24], vive: 'arde', dibujo: LLAMA(0.36) }, { caja: [-24, -20, 48, 24], dibujo: raya('M-13 -9Q-25 -13 -22 -5Q-19 -1 -13 -4', '#8a4a22', 3) + pieza('M-15 -9Q-10 -14 -2 -14Q8 -13 14 -9L24 -12Q24 -6 17 -4Q10 0 5 0H-6Q-15 -2 -15 -9Z', '#b8623a', 1.6) + ovalo(-3, -13, 6, 2, '#8a4a22') }] })
export const antorcha = ({ e = 1, o, ...resto }) => ({ e, o, ...resto, hijos: [claridad(96, -66), { caja: [-10, -60, 20, 110], dibujo: raya('M0 44V-44', '#6b3410', 6) + pieza('M-8 -58H8L5 -40H-5Z', '#4a220a', 1.4) }, { y: -56, caja: [-16, -36, 32, 40], vive: 'arde', dibujo: LLAMA(0.72) }] })
