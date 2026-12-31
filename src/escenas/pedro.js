// Pedro sobre el agua, Mateo 14:23-33. El monte, la barca golpeada por las olas, los pasos de Pedro y la mano que lo sujeta.
import { valor } from '../lib/escenario.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, suelos } from './libro.js'
import { lago } from './lago.js'
import { jesus, mano } from './maestro.js'
import { REMO, barca } from './objetos.js'
import { cipres, estrellas, luna, olivo } from './paisaje.js'
import { aplanar, ovalo } from './papel.js'

export const hitos = {
  0: [[/orar/, 0.3], [/noche|tarde/, 0.54]],
  1: [[/acercó|andando/, 0.24], [/verlo|viéndole/, 0.5], [/Pero|Mas|Confiad/, 0.8]],
  2: [[/si realmente|si tú eres/, 0.26], [/ven|Ven\./, 0.62], [/barca|barco/, 0.8]],
  3: [[/percatarse|viendo/, 0.3], [/olas/, 0.56]],
  4: [[/Jesús|Extendiendo/, 0.15], [/sujetó|trabó/, 0.23], [/poca fe/, 0.3], [/dudaste/, 0.36], [/subieron|entraron/, 0.54], [/cesaron|sosegóse/, 0.66]],
}
export const ritmo = () => 0.28
export const cambios = deCortes(0.42, 4.06, 4.42)

const FUERZA = [[0, 0.7], [1, 0.75], [2.4, 0.6], [2.9, 0.5], [3.2, 0.7], [3.5, 1], [4.5, 0.9], [4.72, 0.05]]
const fuerza = (t) => valor(FUERZA, t)
const PEDRO = { tunica: '#e8b03e', faja: '#7a3b12', larga: false, barba: '#6b3a18', pelo: '#6b3a18' }
const OTROS = [
  { tunica: '#c8552b', faja: '#fff0cc', barba: '#2a1206', pelo: '#2a1206' },
  { tunica: '#7d9a5c', faja: '#3a1a08', rulos: true },
  { tunica: '#9a7ac8', faja: '#f3c14f', barba: '#cfc6b8', pelo: '#cfc6b8' },
]

export function armar(pantalla) {
  const suelo = suelos(pantalla), fuera = afuera(pantalla)
  const { W, agua, brava, mece, flota, viento, nubes } = lago(pantalla, fuerza)
  const sobre = (quien, x, actos, mas = {}) => actor(quien, { x, y: -18, e: 0.84, sombra: 0, g: (t) => -mece(t) * 0.35, actos, ...mas })
  // ── El monte
  const monte = {
    lejos: [agua(3, 232, '#2a3a86', '#5a70c0', {}, { alto: 3, cada: 54 }), { x: 118, y: flota(238), g: mece, caja: [-60, -70, 120, 90], dibujo: aplanar(barca({ e: 0.24, tela: '#c8cbe8', madera: '#4a3a5a', franja: '#8a7ab8', recogida: 1 })) }],
    medio: [suelo(4, 268, '#2b2b70', '#4f50a0', { alto: 6 }), fija(cipres(0, 0, 0.5, '#26405a') + cipres(20, 2, 0.4, '#26405a'), 156, 274)],
    suelo: [{ caja: [-W - 40, 150, W * 2 + 80, 260], dibujo: `<path d="M${-W - 40} 250Q-170 214 -110 214Q-20 210 40 262Q90 300 ${W + 40} 316V420H${-W - 40}Z" fill="#3a3478"/><path d="M${-W - 40} 250Q-170 214 -110 214Q-20 210 40 262Q90 300 ${W + 40} 316" fill="none" stroke="#6a62b8" stroke-width="3"/>` },
      fija(olivo(0, 0, 1.3), -176, 226), jesus({ x: [[0, -112], [0.14, -88], [1, -88]], y: 219, e: 0.92, paso: 40, postura: [[0, 'pie'], [0.18, 'rodillas']], actos: [[0, 'quieto'], [0.2, 'ora'], [0.32, 'clama'], [0.4, 'ora']] })],
  }

  // ── El lago
  const bx = [[0, -20], [1, -20], [1.3, -52], [2.5, -52], [2.8, -72], [4.4, -72], [4.41, -6], [6, -6]]
  const nave = barca({ x: bx, y: flota(290), g: mece, e: 0.88, madera: '#7a4a34', vela: 0.7, recogida: [[4.668, 1], [4.765, 0]], gente: [
    jesus({ x: -114, y: -18, e: 0.94, sombra: 0, g: (t) => -mece(t) * 0.35, o: entre([4.41]), actos: [[4.4, { brazoA: -80, codoA: -6, brazoB: -120, codoB: -6 }], [4.68, 'habla'], [5.2, 'pide']] }),
    sobre(OTROS[2], -97, [[0.4, 'rema'], [1.24, 'teme'], [1.6, 'llora'], [1.8, 'quieto'], [2.8, 'teme'], [3.4, 'clama'], [4.4, 'quieto']], { o: entre([0, 4.41]) }),
    sobre(OTROS[0], [[4.4, -40], [4.41, -34]], [[0.4, 'rema'], [0.7, 'teme'], [0.86, 'rema'], [1.3, 'teme'], [1.52, 'clama'], [1.84, 'recibe'], [2.7, 'señala'], [3.3, 'teme'], [3.6, 'llama'], [4.5, 'recibe'], [4.7, 'ora']], { lado: [[4.4, 1], [4.41, -1]], postura: [[0, 'pie'], [4.822, 'rodillas']] }),
    sobre(OTROS[1], [[4.4, 48], [4.41, 66]], [[0.4, 'pide'], [0.7, 'rema'], [1.3, 'señala'], [1.5, 'teme'], [1.84, 'quieto'], [2.7, 'pide'], [3.3, 'teme'], [4.5, 'clama'], [4.8, 'ora']], { lado: [[4.4, 1], [4.41, -1]], postura: [[0, 'pie'], [4.822, 'rodillas']] }),
    sobre(OTROS[2], 112, [[4.4, 'teme'], [4.6, 'recibe'], [4.8, 'ora']], { lado: -1, o: entre([4.41]), postura: [[0, 'pie'], [4.822, 'rodillas']] }),
    sobre(PEDRO, 104, [[0.4, 'rema'], [1.3, 'quieto'], [1.44, 'teme'], [1.84, 'pide'], [2.1, 'llama'], [2.4, 'recibe'], [2.66, 'pide']], { o: entre([0, 2.68]) }),
    sobre(PEDRO, 16, [[4.4, 'llora'], [4.6, 'recibe'], [4.8, 'ora']], { lado: -1, o: entre([4.41]), postura: [[0, 'pie'], [4.822, 'rodillas']] }),
    { x: -28, y: -44, g: (t) => 30 + Math.sin(t * 24) * 11, o: entre([0, 1.3]), caja: [-14, -40, 28, 160], dibujo: REMO },
  ] })
  const J = [[1.115, fuera], [1.235, 178, 'llega'], [1.9, 160], [3.9, 160]]
  // Camina hacia él; al mirar las olas se hunde.
  const camina = actor(PEDRO, { x: [[2.66, -2], [2.74, 14], [2.84, 24], [3.02, 62], [3.24, 74], [3.6, 88], [4, 88]], y: (t) => valor([[2.66, 272], [2.72, 256, 'llega'], [2.82, 306, 'cae'], [3.4, 308], [3.62, 326], [3.8, 352], [4, 372]], t) + Math.sin(t * 19) * 3 * fuerza(t), e: 0.9, sombra: 0, paso: 40, o: entre([2.68, 4.1]), g: [[3.3, 0], [3.5, -7], [3.8, 5]],
    actos: [[2.6, 'pide'], [2.84, 'recibe'], [3.1, { brazoA: -70, codoA: -10, brazoB: -60, cabeza: 6 }], [3.24, { cabeza: 24, brazoA: -60, brazoB: 40 }], [3.4, 'teme'], [3.6, 'clama'], [3.8, { brazoA: -120, codoA: -10, brazoB: -150, codoB: -4, cabeza: -22 }]] })
  const mar = {
    medio: [agua(5, 238, '#26397e', '#5f78cc', {}, { alto: 4, cada: 60 }), brava(13, 244, '#22306e', '#7f92d8', 9, 0)],
    suelo: [agua(6, 268, '#2c4a96', '#7a96e0', {}, { alto: 5 }), brava(14, 276, '#263f88', '#93a8e8', 11, 2),
      { x: 160, y: 312, o: [[1.12, 0], [1.235, 0.8], [4, 0.8], [4.1, 0]], caja: [-90, -14, 180, 40], vive: 'late', dibujo: [[0, 0, 70], [8, 10, 46], [-6, 19, 28]].map(([x, y, rx]) => ovalo(x, y, rx, 3, '#fff4c4', 0.6)).join('') },
      jesus({ x: J, y: (t) => 302 + Math.sin(t * 19 + 2) * 3 * fuerza(t), e: 1.02, lado: -1, sombra: 0, o: entre([1.01, 4.1]), actos: [[1, 'quieto'], [1.72, 'recibe'], [2, 'quieto'], [2.2, 'habla'], [2.5, 'llama'], [2.66, 'pide'], [3.3, 'quieto'], [3.7, 'pide'], [3.86, { torso: 14, brazoA: -70, codoA: 0, brazoB: -84, codoB: 0, cabeza: 10 }]] }),
      nave, camina, agua(7, 308, '#22408c', '#6f8cdc', {}, { alto: 6 }), brava(15, 312, '#1c3274', '#a4b6f0', 13, 4)],
  }

  // ── La mano que lo sujeta
  const suya = mano({ manga: '#e8b03e', orla: '#7a3b12', piel: '#cf9468' }), otra = mano({ largo: Math.max(330, W) })
  const manos = [
    { x: [[4.06, -36], [4.2, -20], [4.4, -8]], y: [[4.06, 268], [4.16, 252], [4.22, 232], [4.42, 204]], g: [[4.06, -58], [4.22, -40], [4.42, -34]], ...suya },
    { x: [[4.06, 230], [4.21, 54, 'llega'], [4.42, 66]], y: [[4.06, 40], [4.21, 182, 'llega'], [4.42, 152]], g: [[4.06, -48], [4.21, -40], [4.42, -34]], lado: -1, ...otra },
    agua(21, 262, '#22408c', '#93a8e8', { x: (t) => Math.sin(t * 14) * 40, y: (t) => Math.sin(t * 19) * 6 }, { alto: 16, cada: 130, pica: 0.7 }), agua(22, 296, '#1c3274', '#a4b6f0', { x: (t) => Math.sin(t * 12 + 2) * 40, y: (t) => Math.sin(t * 17 + 1) * 6 }, { alto: 18, cada: 150, pica: 0.8 }),
  ]

  return libro(pantalla, {
    cielo: '#211f5c', hondo: '#100e33', adorno: null,
    cielos: [{ color: '#1a1c48', o: [[0.4, 0], [0.7, 0.9], [4.5, 0.9], [4.8, 0]] }, { color: '#33387e', o: [[1.7, 0], [2, 0.7], [3.1, 0.7], [3.4, 0]] }, { color: '#3a3f8c', o: [[4.6, 0], [4.9, 1]] }],
    arriba: [
      { o: [[0.3, 1], [0.6, 0.25], [4.5, 0.25], [4.8, 1]], caja: [-W, -30, W * 2, 240], dibujo: estrellas(7, 64, [-W, -20, W * 2, 200]) },
      { x: [[0, 60], [6, 120, 'recta']], y: 70, o: [[0.4, 1], [0.52, 0.3], [4.56, 0.3], [4.655, 1]], caja: [-50, -50, 100, 100], dibujo: luna(22) },
      ...nubes(0.4, 4.22, '#35397a', '#2a2d66'), ...viento('#c4cdf4').map((v) => ({ ...v, o: (t) => (t < 0.45 ? 0 : v.o(t)) })),
    ],
    cuadros: [
      { en: [[0, 0.42]], ...monte },
      { en: [[0.42, 4.06], [4.42, 6]], z: [[0.42, 1], [1.2, 0.98], [2.2, 1.02], [3, 1.04], [3.9, 1.06], [4.42, 1], [5, 1.08], [6, 1.1]], ...mar },
      { en: [[4.06, 4.42]], cerca: manos },
    ],
  })
}
