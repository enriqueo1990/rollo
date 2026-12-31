// Rulo con las piezas y medidas de la app y del video (src/lib/rulo-vivo.js). Eso no cambia: rulo, cara redonda, orejas, cuerpo, patas y colores.
// Lo único que se mejora: ojos con fondo blanco, un contorno solo por fuera, una sombra suave bajo la cabeza, patas que se estiran un poco y boca un poco más grande al reír.
// Los disfraces van por detrás del copete: el rulo siempre se ve entero.
import { T, L, LS, O, C, Y, YS, B, g, p, c, e, recorte, vol, linea, gota, ESP } from './piezas.mjs'

const nube = (x, y, d, r, n, a0) => Array.from({ length: n }, (_, i) => [x + d * Math.cos(a0 + i * 2 * Math.PI / n), y + (d + 3) * Math.sin(a0 + i * 2 * Math.PI / n), r])
const CUERPO = nube(200, 300, 62, 42, 9, 0.35).concat([[200, 300, 74]]), CABEZA = nube(0, 0, 66, 42, 9, 0.35).concat([[0, 0, 76]])
const bolas = (l, f, x = 0) => l.map(([X, Y2, r]) => c(X, Y2, r + x, f)).join('')
const palo = (x, y, a, l, w, f, x2 = 0) => g(`translate(${x} ${y}) rotate(${a})`, `<rect x="${-w / 2 - x2}" y="${-w / 2 - x2}" width="${w + x2 * 2}" height="${l + x2 * 2}" rx="${w / 2 + x2}" fill="${f}"/>`)
const W = 8
// Una pieza que se mueve en el chat (src/estilos/sticker.css). origen: desde dónde gira o crece. antes: segundos que lleva de ventaja, para que las iguales no vayan a la par.
export const mueve = (que, s, origen, antes) => {
  const estilo = [origen && `transform-origin:${origen.map((v) => `${v}px`).join(' ')}`, antes && `animation-delay:-${antes}s`].filter(Boolean).join(';')
  return `<g class="mv mv-${que}"${estilo ? ` style="${estilo}"` : ''}>${s}</g>`
}
const HOMBRO = [[116, 268], [284, 268]]
export const conBrazo = (i, s, [x, y] = HOMBRO[i]) => mueve(`brazo-${'id'[i]}`, s, [x, y])

export const cae = (x, y, k, antes, a) => mueve('gota', gota(x, y, k, a), [x, y], antes)

export const OJO = {
  abiertos: (mx = 0, my = 0) => mueve('ojos', c(-24, 24, 13, B) + c(24, 24, 13, B) + mueve('iris', c(-24 + mx, 25 + my, 6, T) + c(24 + mx, 25 + my, 6, T))),
  feliz: () => linea('M-35 28q11 -14 22 0M13 28q11 -14 22 0', 5.5, B),
  fuerza: () => linea('M-34 17l18 8l-18 8M34 17l-18 8l18 8', 5.5, B),
  dormida: () => linea('M-35 23q11 11 22 0M13 23q11 11 22 0', 5.5, B),
  guino: () => c(-24, 24, 13, B) + c(-24, 25, 6, T) + linea('M13 28q11 -14 22 0', 5.5, B),
  cansados: (mx = 0) => [-24, 24].map((x) => c(x, 24, 13, B) + c(x + mx, 26, 6, T) + `<rect x="${x - 15}" y="9" width="30" height="14.5" fill="${T}"/>` + linea(`M${x - 13} 23.5h26`, 4.5, B)).join(''),
}
export const CEJA = { pena: () => linea('M-40 9L-14 -1M40 9L14 -1', 4.5, B), enojo: () => linea('M-34 3L-14 8M34 3L14 8', 4.5, B) }
export const BOCA = {
  w: () => linea('M-11 50q5.5 8 11 0q5.5 8 11 0', 4.5, B),
  // La de la app, y k para reír más fuerte.
  abierta: (k = 1.3) => g(`translate(0 47) scale(${k})`, p('M-13 0H13Q13 18 0 18Q-13 18 -13 0Z', C, 4, B)),
  o: (k = 1) => mueve('boca', e(0, 58, 9 * k, 12 * k, C, 5, B), [0, 58]),
  lengua: () => e(6.5, 58, 6, 8.5, C) + linea('M-13 50q6.5 9 13 0q6.5 9 13 0', 4.5, B),
  recta: () => linea('M-10 54h20', 4.5, B),
  triste: () => linea('M-10 59q10 -11 20 0', 4.5, B),
  llora: () => g('translate(0 47) scale(1.35)', p('M-15 0q15 -9 30 0q5 22 -15 22q-20 0 -15 -22z', C, 4, B)),
}

// Una pata delantera: 0 la izquierda, 1 la derecha. En la app mide 70 y cuelga a 18 grados.
export const pata = (i, [a, l = 76, x = i ? 284 : 116, y = 268], f = T, x2 = 0) => palo(x, y, a, l, 24, f, x2)
const manga = (i, [a, l = 76, x = i ? 284 : 116, y = 268], f) => palo(x, y, a, Math.min(58, l * 0.62), 34, T, 7) + palo(x, y, a, Math.min(58, l * 0.62), 34, f)

// La cabeza, con el centro en 0,0. medio: tela por detrás de las orejas, la cara y el rulo. barba: bajo la boca. lados: cachetes. sobre: encima, sin tapar el rulo.
export const cabeza = ({ cara = OJO.abiertos() + BOCA.w(), orejas = 0, medio = '', barba = '', sobre = '', lados = '' } = {}) => {
  const oreja = (s) => g(`rotate(${s * (24 + orejas)} ${s * 70} 4)`, e(s * 70, 4, 27, 14, T))
  return bolas(CABEZA, L) + medio + oreja(-1) + oreja(1) + c(0, 20, 62, T) + lados + barba + cara + c(0, -60, 50, L) + p(ESP, 'none', 12, O) + sobre
}
export const contornoCabeza = () => bolas(CABEZA, T, W)
export const sombraCabeza = () => bolas(CABEZA, LS)

// De cuerpo entero, en el cuadro de la app: cabeza en (200, 172), cuerpo en (200, 300), pisa en 428.
// ropa va sobre el cuerpo; pecho, sobre la ropa; alFrente pone una pata sobre la cara, con filo claro para que se vea.
export const rulo = ({ brazos = [[28, 76], [-28, 76]], patas = [[0, 90], [0, 90]], giro = 0, alFrente = [0, 0], ropa = '', pecho = '', mangas, manto = '', patea = false, ...cab } = {}) => {
  const enCabeza = (...s) => g(`rotate(${giro} 200 225) translate(200 172)`, mueve('cabeza', s.join(''))), unPie = (i) => palo(i ? 229 : 171, 351, patas[i][0], patas[i][1], 26, T), pie = (i) => patea ? mueve(`pie-${'id'[i]}`, unPie(i), [i ? 229 : 171, 351]) : unPie(i)
  const brazo = (i) => !brazos[i] ? '' : conBrazo(i, (alFrente[i] ? pata(i, brazos[i], L, 5) : '') + pata(i, brazos[i]) + (mangas ? manga(i, brazos[i], mangas[i % mangas.length]) : ''), brazos[i].length > 2 ? brazos[i].slice(2) : undefined)
  return mueve('todo', (manto && enCabeza(manto)) + pie(0) + pie(1) + bolas(CUERPO, T, W) + enCabeza(contornoCabeza())
    + bolas(CUERPO, L) + ropa + recorte(bolas(CUERPO, L), ropa ? '' : g('translate(0 13)', enCabeza(sombraCabeza()))) + pecho + [0, 1].filter((i) => !alFrente[i]).map(brazo).join('')
    + (ropa ? enCabeza(contornoCabeza()) : '') + enCabeza(cabeza(cab)) + [0, 1].filter((i) => alFrente[i]).map(brazo).join(''))
}

// Ropa. La túnica cubre el cuerpo; la banda pasa por detrás del rulo.
export const tunica = (f, s, extra = '') => vol('M110 262C92 302 84 350 82 396Q200 428 318 396C316 350 308 302 290 262Q200 296 110 262Z', f, s, { dx: -8, extra })
export const banda = (f) => p('M-119 -22Q0 -116 119 -22', 'none', 34) + p('M-119 -22Q0 -116 119 -22', 'none', 19, f)
// El manto va detrás de toda ella: asoma alrededor de la lana y cae a los lados.
export const manto = (f, s, raya) => vol('M0 -137C-80 -137 -136 -78 -134 0C-133 50 -144 98 -158 142C-110 170 110 170 158 142C144 98 133 50 134 0C136 -78 80 -137 0 -137Z', f, s, { extra: p('M-176 112H-96M176 112H96', 'none', 15, raya) })
export const barba = (f, s, largo = 1) => vol(`M-46 56C-26 68 -12 64 0 62C12 64 26 68 46 56C54 ${62 + 26 * largo} 28 ${62 + 58 * largo} 0 ${62 + 80 * largo}C-28 ${62 + 58 * largo} -54 ${62 + 26 * largo} -46 56Z`, f, s, { w: 6, dx: -4, dy: -5 })
export const corona = () => vol('M-54 -94L-70 -164L-33 -132L0 -178L33 -132L70 -164L54 -94Q0 -114 -54 -94Z', Y, YS, { w: 8 })
