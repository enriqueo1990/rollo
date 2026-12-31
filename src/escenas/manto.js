// La mujer que tocó el manto, Marcos 5:25-34. La multitud, los doce años de enfermedad y, de cerca, la mano en el borde.
import { valor } from '../lib/escenario.js'
import { multitud } from './gente.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, suelos } from './libro.js'
import { jesus } from './maestro.js'
import { MONEDA, MONEDAS, cama, lampara, mesa, pueblo, vasija } from './objetos.js'
import { NUBE, rayos } from './paisaje.js'
import { disco, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/mujer/, 0.22], [/doce años/, 0.44], [/médicos/, 0.62], [/gastado/, 0.8]],
  1: [[/Jesús/, 0.15], [/entre la/, 0.22], [/manto|vestido/, 0.5], [/luego|tan pronto/, 0.82]],
  2: [[/Jesús/, 0.16], [/poder|virtud/, 0.26], [/volvi/, 0.42], [/Quién/, 0.6]],
  3: [[/miraba|mirando/, 0.18], [/temblando/, 0.54], [/arrodilló|postró/, 0.84]],
  4: [[/Hija/, 0.24], [/tu fe/, 0.54], [/paz/, 0.7]],
}
export const ritmo = () => 0.28
export const cambios = deCortes(0.32, 1.06, 1.3, 2.06)

const MUJER = { tunica: '#8a5a8c', faja: '#e8c98a', larga: true, piel: '#b07a56', cubre: { tipo: 'velo', c: '#d98a6a', cinta: '#f6d8b0' } }
const MEDICO = { tunica: '#3f6f7a', faja: '#f3c14f', larga: true, barba: '#cfc6b8', pelo: '#cfc6b8', cubre: { tipo: 'turbante', c: '#fff4e4', cinta: '#3f6f7a' } }

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = afuera(pantalla)
  // ── La calle
  const empuja = (y, f, h = 3) => (t) => y - Math.abs(Math.sin(t * 15 + f)) * h * (t < 1.4 ? 1 : 0.25)
  const J = [[0, -6], [0.3, 34], [1.06, 40], [1.3, 66], [2, 30], [6, 30]]
  const calle = {
    lejos: [suelo(3, 226, '#b09ad8', '#d9c8f4', { alto: 16, cada: 170 })],
    medio: [pueblo(18, -W, W, 272, { c: '#e2c0b0', e: 0.92 })],
    suelo: [suelo(5, 284, '#a87a78', '#dcb0a0'),
      { ...multitud(24, 5, 34, { mira: 1, niños: 0, gestos: ['recibe', 'pide'] }), x: [[0, -96], [0.3, -58], [1.06, -56], [1.3, -30], [2.06, -52], [2.34, -128]], y: empuja(PISO - 10, 0) },
      { ...multitud(35, 5, 34, { mira: -1, niños: 0, gestos: ['recibe', 'llama'] }), x: [[0, 118], [0.3, 144], [1.3, 150], [2.1, 140], [2.36, 176]], y: empuja(PISO - 8, 2) },
      // La fuerza que salió de él.
      ...[0, 1, 2].map((i) => ({ x: 30, y: PISO - 66, e: [[2.08 + i * 0.05, 0.2], [2.32 + i * 0.05, 1.9, 'recta']], o: [[2.08 + i * 0.05, 0], [2.13 + i * 0.05, 0.8], [2.32 + i * 0.05, 0], [2.4 + i * 0.05, 0]], caja: [-100, -100, 200, 200], dibujo: `<circle r="92" fill="none" stroke="#fffbe6" stroke-width="5"/>` })),
      jesus({ x: J, y: PISO + 4, e: 1.12, lado: [[2.34, 1], [2.42, -1]], actos: [[0, 'quieto'], [2.1, { cabeza: 10, brazoA: -20, codoA: -60 }], [2.3, 'quieto'], [2.44, 'habla'], [2.58, 'recibe'], [2.8, 'quieto'], [3.08, { cabeza: -10, brazoB: -60, codoB: -20 }], [3.3, 'quieto'], [3.86, { cabeza: 18, brazoA: -30, codoA: -20 }], [4.1, { torso: 10, cabeza: 16, brazoA: -64, codoA: -10, brazoB: -70, codoB: -10 }], [4.5, { cabeza: 16, brazoA: -50, codoA: -20 }], [4.72, 'habla'], [5.3, 'llama']] }),
      actor(MUJER, { x: [[0, -174], [0.3, -150], [1.06, -150], [1.28, -34], [2, -78], [2.1, -112], [3.4, -112], [3.76, -44], [5.3, -44], [5.8, -118]], y: PISO + 10, postura: [[0, 'pie'], [3.8, 'rodillas'], [4.757, 'pie']], paso: 48, lado: [[5.24, 1], [5.28, -1], [5.86, -1], [5.9, 1]],
        actos: [[0, { torso: 18, cabeza: 20, brazoA: -40, codoA: -110 }], [1.06, { torso: 18, cabeza: 10 }], [1.2, { torso: 26, brazoA: -70, codoA: -20, cabeza: 4 }], [2.06, { brazoA: -40, codoA: -120, brazoB: -40, codoB: -110, cabeza: 6 }], [2.4, 'teme'], [2.7, 'llora'], [3.2, 'teme'], [3.5, { torso: 14, cabeza: 22, brazoA: -50, codoA: -100 }], [3.84, 'llora'], [3.94, 'ora'], [4.2, { cabeza: -14, brazoA: -40, codoA: -60 }], [4.5, 'recibe'], [4.74, 'recibe'], [4.92, 'clama'], [5.3, 'clama'], [5.9, 'recibe']] }),
      actor({ tunica: '#c8703a', faja: '#5a2408', barba: '#4a2410', pelo: '#4a2410' }, { x: [[2.06, 330], [2.4, 134, 'llega'], [6, 134]], y: PISO + 8, lado: -1, o: entre([2.04]), actos: [[2, 'quieto'], [2.5, 'habla'], [2.66, 'recibe'], [2.86, { brazoA: -60, codoA: 10, brazoB: -110, codoB: -20, cabeza: -6 }], [3.2, 'quieto'], [3.6, 'señala'], [3.9, 'quieto'], [4.6, 'recibe'], [4.9, 'clama']] }),
    ],
  }

  // ── Doce años
  const muro = { caja: [-W, 60, W * 2, 240], dibujo: `<path d="M${-W} 96H${W}V300H${-W}Z" fill="#a48ab8"/>` + pieza(`M${-W} 86H${W}V100H${-W}Z`, '#c8b4dc', 3) + raya('M-150 150h18M-142 158h14M150 196h18M40 130h16M-60 214h14', '#8a6ea0', 3) + pieza('M92 206V152Q92 122 122 120Q152 122 152 152V206Z', '#c8b4dc', 2) + '<path d="M99 201V152Q99 128 122 127Q145 128 145 152V201Z" fill="#6f5a96"/>' }
  // Una raya por año.
  const años = Array.from({ length: 12 }, (_, i) => ({ x: -36 + (i % 6) * 13, y: 142 + Math.floor(i / 6) * 32, o: [[0.36 + i * 0.012, 0], [0.37 + i * 0.012, 0.9]], caja: [-6, -14, 12, 28], dibujo: raya('M-2 -10L2 10', '#5c4478', 4) }))
  const casaM = { medio: [muro], suelo: [suelo(8, 286, '#8a6480', '#bc94ac', { alto: 1 }), ...años, fija(cama('#6d5a8c'), -92, PISO + 2, { lado: -1 }), fija(mesa(70, '#f0dcc8'), 132, PISO - 4, { e: 0.9 }), lampara({ x: 150, y: PISO - 52, e: 0.7 }), fija(vasija(), 118, PISO - 51, { e: 0.8 }),
    actor(MUJER, { x: -64, y: PISO - 6, postura: 'sentado', actos: [[0.3, 'llora'], [0.46, { torso: 8, cabeza: 18, brazoA: -36, codoA: -90 }], [0.58, 'recibe'], [0.68, { cabeza: 14 }], [0.76, 'pide'], [0.86, 'recibe'], [0.94, 'llora']] }),
    ...[0, 1].map((i) => actor({ ...MEDICO, ...(i && { tunica: '#7d6a3c', barba: '#3a1a08', pelo: '#3a1a08' }) }, { x: i ? [[0.7, fuera], [0.785, 54, 'llega'], [0.925, 54], [0.99, fuera]] : [[0.42, fuera], [0.515, 6, 'llega'], [0.622, 6], [0.688, fuera]], y: PISO + 6, lado: i ? [[0.922, -1], [0.94, 1]] : [[0.621, -1], [0.638, 1]], o: entre([0.42, 1.08]), actos: i ? [[0.6, 'lleva'], [0.76, 'recibe'], [0.88, 'lleva']] : [[0.4, 'lleva'], [0.54, 'pide'], [0.622, { cabeza: 16 }]], pecho: i ? [fija(MONEDAS, 24, -24, { e: 0.7, o: entre([0.86]) })] : [fija(vasija('#5f8f6a'), 24, -26, { o: entre([0, 0.6]) })] })),
    ...[0, 1, 2, 3].map((i) => ({ x: [[0.78 + i * 0.02, -30], [0.86 + i * 0.02, 32, 'recta']], y: [[0.78 + i * 0.02, 234], [0.82 + i * 0.02, 206, 'llega'], [0.86 + i * 0.02, 238, 'cae']], o: entre([0.78 + i * 0.02, 0.862 + i * 0.02]), caja: [-8, -8, 16, 16], dibujo: MONEDA })),
  ] }

  // ── El borde del manto: se acerca por detrás, agachada, y lo toca
  const pulso = [[1.46, 0], [1.56, 1, 'llega'], [2, 0.8]]
  const punta = { x: 14, y: 296 }
  const cerca = [
    { caja: [-W, 180, W * 2, 120], dibujo: `<path d="M${-W} 262Q0 246 ${W} 262V330H${-W}Z" fill="#cba0a4" opacity=".55"/>` }, suelo(5, 304, '#a87a78', '#dcb0a0'),
    { ...punta, e: [[1.46, 0.1], [1.7, 1, 'llega'], [2.05, 1.15]], o: (t) => valor(pulso, t), g: [[1.4, 0], [2.06, 24, 'recta']], caja: [-420, -420, 840, 840], nitidez: 0.5, dibujo: `<defs><radialGradient id="manto-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="420"><stop offset=".04" stop-color="#fffbe0"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs><g fill="url(#manto-luz)">${rayos(18, 420)}</g>` },
    jesus({ x: [[1.3, 46], [1.46, 58], [2.06, 62]], y: 322, e: 1.6, actos: [[1.2, 'quieto'], [1.86, { cabeza: 12, brazoA: -20, codoA: -60 }]] }),
    actor(MUJER, { x: [[1.3, -190], [1.46, -86, 'llega'], [2.06, -84]], y: 328, e: 1.6, postura: 'rodillas', actos: [[1.2, { torso: 40, cabeza: -8, brazoA: -40, codoA: -60, brazoB: -30 }], [1.38, { torso: 48, cabeza: -16, brazoA: -78, codoA: 4, brazoB: -20, codoB: -40 }, 0.08], [1.8, { torso: 46, cabeza: -30, brazoA: -76, codoA: 4, brazoB: -60, codoB: -70 }]] }),
    { ...punta, e: [[1.46, 0], [1.54, 1, 'llega'], [1.62, 0.7], [2.06, 0.85]], o: (t) => valor(pulso, t), caja: [-60, -60, 120, 120], vive: 'late', dibujo: disco(0, 0, 40, '#fffbe0', 0.3) + disco(0, 0, 22, '#fffbe0', 0.45) + disco(0, 0, 9, '#ffffff', 0.9) },
    ...[[-30, -46], [24, -70], [52, -30], [-56, -20], [6, -96], [-14, -120], [70, -90]].map(([dx, dy], i) => ({ x: [[1.5 + i * 0.03, punta.x], [2.05, punta.x + dx * 1.7, 'recta']], y: [[1.5 + i * 0.03, punta.y], [2.05, punta.y + dy * 1.6, 'recta']], o: [[1.5 + i * 0.03, 0], [1.56 + i * 0.03, 1], [2.05, 0.5]], caja: [-10, -10, 20, 20], dibujo: '<path d="M0 -8Q1 -1 8 0Q1 1 0 8Q-1 1 -8 0Q-1 -1 0 -8Z" fill="#ffffff"/>' })),
  ]

  return libro(pantalla, {
    cielo: '#e3d5fb', hondo: '#371c70',
    cielos: [{ color: '#b8a4d4', o: [[0.26, 0], [0.4, 1], [1, 1], [1.12, 0]] }, { color: '#ffe9c4', o: [[1.46, 0], [1.6, 0.8], [2, 0.8], [2.2, 0.2], [3.4, 0], [4.5, 0.3], [4.8, 1]] }],
    arriba: [
      { x: [[0, -90], [6, 80, 'recta']], y: [[0, 110], [3, 88], [6, 104]], o: [[0.28, 1], [0.34, 0], [1.04, 0], [1.1, 1], [1.26, 1], [1.32, 0], [2.04, 0], [2.1, 1]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fffbe6', 0.3) + disco(0, 0, 58, '#fffbe6', 0.42) + disco(0, 0, 38, '#fffdf0') },
      ...[[-120, 70, 0.9], [110, 60, 0.8], [270, 92, 1], [-300, 66, 1]].map(([x, y, e]) => ({ x: [[0, x], [6, x + 60, 'recta']], y, e, o: [[0.28, 1], [0.34, 0], [1.04, 0], [1.1, 1], [1.26, 1], [1.32, 0], [2.04, 0], [2.1, 1]], caja: [-60, -34, 125, 56], dibujo: NUBE })),
    ],
    cuadros: [
      { en: [[0, 0.32], [1.06, 1.3], [2.06, 6]], z: [[0, 1], [0.32, 1.03], [1.06, 1.06], [1.3, 1.2], [2.06, 1.02], [2.4, 0.98], [3.6, 1.04], [3.9, 1.14], [4.6, 1.14], [5, 1.02], [6, 1]], ...calle },
      { en: [[0.32, 1.06]], ...casaM }, { en: [[1.3, 2.06]], cerca },
    ],
  })
}
