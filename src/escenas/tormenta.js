// La tormenta en el lago, Marcos 4:35-41. Todo pasa en el agua: la salida, el viento, la calma.
import { valor } from '../lib/escenario.js'
import { multitud } from './gente.js'
import { actor, entre, fija, libro } from './libro.js'
import { lago } from './lago.js'
import { jesus } from './maestro.js'
import { REMO, barca } from './objetos.js'
import { RELAMPAGO, estrellas, luna, palmera } from './paisaje.js'
import { aplanar, disco, ovalo, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/otro lado|otra parte/, 0.4], [/multitud/, 0.54], [/barca|barco/, 0.78]],
  1: [[/tempestad/, 0.18], [/olas/, 0.44], [/popa/, 0.58], [/cabe/, 0.7]],
  2: [[/reprendió|increpó/, 0.32], [/olas|la mar/, 0.62], [/cesó/, 0.8]],
  3: [[/miedo|amedrentados/, 0.28], [/asustados|temor/, 0.58], [/Quién/, 0.78]],
}
export const ritmo = () => 0.26
export const cambios = []

// Cuánta tormenta hay: sube al empezar la segunda parte y se apaga con la orden.
const FUERZA = [[0.96, 0.1], [1.16, 0.9], [1.5, 1], [2.3, 1], [2.56, 0.9], [2.78, 0.05]]
const fuerza = (t) => valor(FUERZA, t)
const HOMBRES = [
  { tunica: '#c8552b', faja: '#5a2408', barba: '#3a1a08', pelo: '#3a1a08' },
  { tunica: '#e8b03e', faja: '#7a3b12', rulos: true },
  { tunica: '#7d8b3c', faja: '#3a1a08', barba: '#6b3a18', pelo: '#6b3a18', cubre: { tipo: 'paño', c: '#efdcb0', cinta: '#5a2408' } },
  { tunica: '#8a5a9a', faja: '#f3c14f', barba: '#cfc6b8', pelo: '#cfc6b8' },
]

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, M = 340
  const mira = [[0, 0], [0.5, 0], [0.98, M]]
  const { agua, brava, mece, flota, viento, cae, nubes } = lago(pantalla, fuerza, M)
  const bx = [[0, 62], [0.5, 62], [0.98, M + 4], [4, M + 4]]
  // En una pantalla ancha la orilla seguiría a la vista en plena tormenta: ahí se va del todo.
  const orilla = { x: [[0.5, 0], [1.1, -Math.max(0, pantalla.ancho / 2 - 300)]], y: 0 }
  const sobre = (i, x, actos, mas = {}) => actor(HOMBRES[i], { x, y: -18, e: 0.84, sombra: 0, g: (t) => -mece(t) * 0.35, actos, ...mas })
  // En la popa, donde duerme.
  const cabezal = { x: -142, y: -46, o: entre([1.34, 2.12, 0.04]), caja: [-30, -20, 60, 40], dibujo: pieza('M-20 8Q-25 -8 -12 -12Q4 -15 18 -10Q23 0 18 8Q0 13 -20 8Z', '#c8552b', 1.6) + raya('M-14 -6Q0 -10 13 -5', '#f3c14f', 2) }
  const nave = barca({ x: bx, y: flota(292), g: mece, e: 0.92, vela: [[0.44, 0.3], [0.62, 1], [1.02, 1], [1.1, 0.7], [2.8, 0.7], [3.2, 0.9]], recogida: [[1.07, 0], [1.16, 1], [3.43, 1], [3.55, 0]], gente: [
    cabezal,
    jesus({ x: [[1.3, -108], [1.42, -96], [2.04, -96], [2.12, -112]], y: [[1.32, -18], [1.42, -40], [2.02, -40], [2.12, -18]], e: [[0, 0.84], [2.1, 0.84], [2.3, 0.94]], sombra: 0, g: (t) => -mece(t) * 0.35, o: entre([0.33]), postura: [[0, 'pie'], [1.36, 'suelo'], [2.08, 'pie']], actos: [[0.3, 'quieto'], [0.38, 'señala'], [0.5, 'habla'], [0.8, 'quieto'], [1.4, { torso: -58, cabeza: 14, brazoA: 26, codoA: -64, brazoB: 10, codoB: -50 }], [2.04, { torso: -10, brazoA: 10 }], [2.14, 'quieto'], [2.22, { brazoA: -96, codoA: -6, brazoB: -150, codoB: -6, cabeza: -12 }], [2.66, 'llama'], [2.84, 'quieto'], [3.08, 'habla'], [3.6, 'quieto'], [3.8, 'habla']] }),
    sobre(0, -40, [[0, 'recibe'], [0.4, 'rema'], [1.14, 'teme'], [1.4, 'llama'], [1.72, 'pide'], [2.1, 'teme'], [2.7, 'quieto'], [2.9, 'recibe'], [3.2, 'llora'], [3.56, 'habla'], [3.8, 'recibe']], { lado: [[1.66, 1], [1.7, -1]] }),
    sobre(3, 12, [[0, 'quieto'], [1.2, 'clama'], [1.5, 'teme'], [1.8, 'pide'], [2.2, 'teme'], [2.76, 'quieto'], [3.24, { cabeza: 18 }], [3.6, 'habla'], [3.84, 'ora']], { lado: [[1.73, 1], [1.77, -1]] }),
    sobre(1, 62, [[0, 'pide'], [0.4, 'rema'], [1.16, { brazoA: -150, codoA: -10, brazoB: -160, codoB: -6 }], [1.3, 'rema'], [2.2, 'teme'], [2.72, 'clama'], [3.1, 'quieto'], [3.6, { torso: 8, brazoA: -40, codoA: -80 }]], { lado: [[2.14, 1], [2.18, -1]] }),
    sobre(2, 112, [[0, 'quieto'], [0.5, 'señala'], [0.9, 'quieto'], [1.18, 'teme'], [1.5, 'rema'], [2.3, 'teme'], [2.76, 'clama'], [3.2, 'quieto'], [3.64, 'llama'], [3.84, 'habla']], { lado: [[2.18, 1], [2.22, -1]] }),
    { x: 80, y: -46, g: (t) => 34 + Math.sin(t * 24) * 10 * (t < 2.4 ? 1 : 0.2), o: entre([0.42]), caja: [-14, -40, 28, 160], dibujo: REMO },
  ] })
  // Las otras barcas, lejos.
  const otra = (x0, x1, y, e, d) => ({ x: [[0.6, x0], [1, x1], [4, x1 + 26, 'recta']], y: (t) => y + Math.sin(t * 17 + d) * (1 + fuerza(t) * 7), g: (t) => Math.sin(t * 17 + d) * (1 + fuerza(t) * 9), o: [[0.6, 0], [0.7, 1]], caja: [-90, -110, 180, 130], dibujo: aplanar(barca({ e, tela: '#d8e4e0', madera: '#4a4a4a', franja: '#7a9aa0', gente: [actor(HOMBRES[2], { x: -40, y: -18, sombra: 0 }), actor(HOMBRES[0], { x: 60, y: -18, sombra: 0 })] })) })
  const rayo = (t0, x, e) => ({ x, y: 118, e, o: [[t0, 0], [t0 + 0.008, 1], [t0 + 0.03, 0.2], [t0 + 0.04, 1], [t0 + 0.08, 0]], caja: [-40, -100, 80, 180], dibujo: RELAMPAGO })

  return libro(pantalla, {
    cielo: '#0b5673', hondo: '#062c3d', adorno: null,
    cielos: [{ color: '#8a4a4a', o: [[0, 0.5], [0.5, 0.2], [0.9, 0]] }, { color: '#10303f', o: (t) => fuerza(t) * 0.95 }, { color: '#0d4a74', o: [[2.7, 0], [3, 1]] }],
    arriba: [
      { x: -96, y: [[0, 176], [0.9, 262]], o: [[0.7, 1], [0.96, 0]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#ffb86a', 0.16) + disco(0, 0, 56, '#ffb86a', 0.28) + disco(0, 0, 38, '#ffc98a') },
      { o: (t) => (t < 1 ? valor([[0.4, 0], [0.9, 0.7]], t) : Math.max(0, 1 - fuerza(t) * 1.4) * 0.95), caja: [-W, -30, W * 2, 240], dibujo: estrellas(7, 60, [-W, -20, W * 2, 200]) },
      { x: 104, y: [[2.6, 110], [3, 84]], o: [[2.62, 0], [2.86, 1]], caja: [-50, -50, 100, 100], dibujo: luna(24) },
      ...nubes(0.94, 2.4, '#2f5262', '#26434f'),
      rayo(1.2, -70, 0.9), rayo(1.605, 116, 1), rayo(2.2, -20, 1), ...viento(),
    ],
    encima: [cae(5, '#cfe8ee', 0.5), cae(7, '#a9d3de', 0.4)],
    cuadros: [{ en: [[0, 5]], mira, z: [[0, 1], [0.5, 1], [1, 0.96], [1.4, 1.04], [1.8, 1.14], [2.1, 1.1], [2.6, 1.12], [2.9, 1], [3.6, 1.12], [5, 1.16]],
      lejos: [{ caja: [-W - 60, 170, W * 2 + 320, 90], dibujo: `<path d="M${-W - 60} 246Q${-W * 0.6} 190 ${-W * 0.2} 232Q40 204 120 226Q${W * 0.7} 176 ${W + 260} 240V262H${-W - 60}Z" fill="#0a4258"/>` }],
      medio: [agua(3, 240, '#14708c', '#4fb0c4', {}, { alto: 4, cada: 60 }), otra(120, 300, 252, 0.3, 0), otra(-60, 14, 258, 0.36, 2), brava(13, 246, '#0f4f66', '#7fb8c8', 9, 0)],
      suelo: [agua(4, 268, '#187f9a', '#6cc6d6', {}, { alto: 5 }),
        { ...orilla, hijos: [{ caja: [-W - 60, 230, W + 80, 200], dibujo: pieza(`M${-W - 60} 268H-150Q-90 272 -46 304Q-20 330 10 420H${-W - 60}Z`, '#c9a26a', 3) + raya(`M${-W - 60} 269H-150Q-90 273 -46 305`, '#efd09a', 3) }, fija(palmera(0, 0, 1.1, '#3f6b4a'), -178, 274),
        { ...multitud(29, 5, 32, { mira: 1, gestos: ['llama', 'recibe'] }), x: -172, y: 284, e: 0.9 }] },
        jesus({ x: [[0, -84], [0.14, -84], [0.32, -34]], y: [[0, 292], [0.32, 273]], e: [[0, 0.88], [0.32, 0.78]], o: entre([0, 0.33]), paso: 30, actos: [[0, 'señala'], [0.14, 'quieto']] }),
        brava(14, 276, '#12607a', '#9fd0dc', 11, 2), nave,
        agua(5, 306, '#0f6680', '#5cb8ca', {}, { alto: 6 }), brava(15, 306, '#0b465c', '#b8dfe8', 13, 4),
        { x: M + 110, y: 326, o: [[2.8, 0], [3.1, 0.7]], caja: [-60, -14, 120, 40], vive: 'late', dibujo: [[0, 0, 40], [6, 9, 28], [-5, 17, 18]].map(([x, y, rx]) => ovalo(x, y, rx, 2.2, '#fff1c4', 0.7)).join('') },
      ] }],
  })
}
