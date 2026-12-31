// Elías no puede más, 1 Reyes 19:3-13. El camino por el desierto hasta el arbusto y el monte, y la cueva: viento, terremoto, fuego y un susurro.
import { angel } from './gente.js'
import { PISO, actor, deCortes, entre, fija, libro, sembrado, suelos } from './libro.js'
import { PAN, cantaro } from './objetos.js'
import { cueva, estrellas, luna, nubarron, palmera, retama, roca } from './paisaje.js'
import { claridad } from './maestro.js'
import { disco, ovalo, parte, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/Berseba|Beer-seba/, 0.18], [/siervo|criado/, 0.32], [/desierto/, 0.5], [/sentó|sentóse/, 0.66], [/morir/, 0.76]],
  1: [[/acostó|echándose/i, 0.1], [/dormido/, 0.2], [/ángel/, 0.4], [/pan |torta/, 0.66], [/comió/, 0.86]],
  2: [[/ángel/, 0.14], [/come/, 0.3], [/comió/, 0.56], [/cuarenta/, 0.76]],
  3: [[/cueva/, 0.34], [/dijo/, 0.76]],
  4: [[/delante/, 0.18], [/viento/, 0.42], [/rocas|peñas/, 0.6], [/terremoto/, 0.86]],
  5: [[/fuego/, 0.12], [/susurro|silbo/, 0.42], [/cubri/, 0.6], [/entrada|puerta/, 0.8]],
}
export const ritmo = () => 0.3
export const cambios = deCortes(3.06)

const ELIAS = { tunica: '#8d6a4a', faja: '#4a2410', larga: true, pelo: '#b8aca0', barba: '#b8aca0', manto: '#5f6b4a', orla: '#c9b48a' }
const CRIADO = { tunica: '#c98a2b', faja: '#5a2408', rulos: true }

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60
  const M = 880, tierra = suelos(pantalla, M)
  // ── El desierto. El arbusto está a 400 y el monte, al final del camino.
  const R = 400
  const mira = [[0, 0], [0.34, 0], [0.54, R], [2.6, R], [2.98, M]]
  const ex = [[0, -150], [0.18, 6], [0.36, 6], [0.56, R - 16], [2.6, R - 16], [2.98, M - 6]]
  const acostado = [[1.08, 1.32], [1.92, 2.18]] // dormido
  const parado = [[0, 'pie'], [0.625, 'suelo'], [2.6, 'pie']]
  const dormido = { ...actor(ELIAS, { x: R + 52, y: PISO - 8, g: -90, sombra: 0, manto: undefined, pose: { brazoA: -150, codoA: -40, cabeza: 6 } }), o: entre(...acostado) }
  const come = { brazoA: -58, codoA: -104, brazoB: -30, codoB: -60, cabeza: 4 }
  const ang = (a, b) => angel({ x: R + 74, y: [[a, 190], [a + 0.1, PISO - 12, 'llega'], [b - 0.1, PISO - 14], [b, 170, 'cae']], lado: -1, e: 1.02, sombra: 0, o: [[a, 0], [a + 0.09, 1], [b - 0.08, 1], [b, 0]], alas: [[a, 18], [a + 0.14, -4], [a + 0.3, 8]], pose: { brazoB: [[a + 0.1, -30], [a + 0.18, -58], [a + 0.26, -40]], codoB: -8, brazoA: -20, torso: [[a + 0.1, 0], [a + 0.18, 16], [a + 0.26, 4]], cabeza: 14 } })
  const brasas = { x: R + 24, y: PISO + 12, o: entre([1.28, 2.62]), hijos: [
    { y: -6, caja: [-50, -50, 100, 100], vive: 'late', dibujo: disco(0, 0, 38, '#ffb04a', 0.25) }, { caja: [-32, -12, 64, 18], dibujo: [[-18, 0, 9], [0, 1, 11], [18, 0, 9]].map(([x, y, r]) => ovalo(x, y, r, 6, '#5a3026') + ovalo(x, y - 2, r * 0.6, 2.4, '#f0702a')).join('') },
    { y: -7, o: [[1.8, 1], [1.84, 0], [2.02, 0], [2.03, 1], [2.52, 1], [2.55, 0]], caja: [-22, -18, 44, 24], dibujo: PAN }, fija(cantaro(), 46, 2, { e: 0.56 })] }
  const desierto = {
    lejos: [{ ...tierra(3, 228, '#e8956a', '#ffc48f', { alto: 18, cada: 150 }) }, { caja: [M * 0.3 - 170, 60, 420, 200], dibujo: pieza(`M${M * 0.3 - 160} 244L${M * 0.3 - 60} 150L${M * 0.3 - 20} 166L${M * 0.3 + 40} 84L${M * 0.3 + 96} 150L${M * 0.3 + 130} 132L${M * 0.3 + 230} 244Z`, '#b8604e', 3) + pieza(`M${M * 0.3 + 40} 84L${M * 0.3 + 96} 150L${M * 0.3 + 70} 172L${M * 0.3 + 44} 140L${M * 0.3 + 10} 160L${M * 0.3 - 4} 144Z`, '#ffd9b0', 0) }],
    medio: [tierra(4, 258, '#d9783f', '#f7ab68', { alto: 8 }), fija(palmera(0, 0, 0.8), -150, 268), fija(palmera(0, 0, 0.62), -112, 266)],
    suelo: [tierra(5, 286, '#c26230', '#eb9a58'), { caja: [-W, 262, W * 2 + M, 60], dibujo: sembrado(8, -W, W + M, PISO + 4, ['#9a4a22', '#a88a3a'], { cada: 84, libre: (x) => Math.abs(x - R) > 120 }) },
      fija(retama(0, 0, 1.32), R - 8, PISO - 2),
      actor(CRIADO, { x: [[0, -196], [0.2, -46], [0.9, -46]], postura: [[0, 'pie'], [0.71, 'suelo']], actos: [[0, 'quieto'], [0.22, 'habla'], [0.32, 'pide'], [0.42, 'llama'], [0.6, 'quieto']] }),
      ang(1.294, 1.655), ang(2.04, 2.42), brasas, dormido,
      actor(ELIAS, { x: ex, lado: [[0.2, 1], [0.23, -1], [0.34, -1], [0.36, 1]], postura: parado, o: entre([0, 1.08], [1.32, 1.92], [2.18]), g: [[0.4, 0], [0.52, 5], [0.58, 0]],
        actos: [[0, { torso: 10, brazoA: 30, codoA: -50 }], [0.2, 'habla'], [0.3, 'recibe'], [0.36, { torso: 12, cabeza: 16 }], [0.62, 'llora'], [0.72, 'clama'], [0.94, 'llora'], [1.33, 'quieto'], [1.44, { cabeza: 16, brazoA: -30 }], [1.72, come], [1.8, 'lleva'], [1.84, come], [1.9, 'quieto'], [2.19, 'quieto'], [2.34, 'lleva'], [2.42, come], [2.5, 'lleva'], [2.53, come], [2.6, { brazoA: 20, codoA: -40, torso: 4 }], [2.96, 'recibe']] }),
    ],
  }

  // ── La cueva
  const K = cueva('#b3836a')
  // Tiembla sin parar mientras dura el terremoto.
  const tiembla = (t) => (t > 4.76 && t < 5.02 ? Math.sin(t * 260) * 4 * Math.min(1, (t - 4.76) * 16, (5.02 - t) * 16) : 0)
  const cae = (x, y0, r, a, d = 0) => ({ x: [[a, x], [a + 0.12, x * 1.12 + d]], y: [[a, y0], [a + 0.1, PISO + 6 - 18 * r, 'cae'], [a + 0.115, PISO - 4 - 18 * r, 'llega'], [a + 0.14, PISO + 6 - 18 * r, 'cae']], g: [[a, 0], [a + 0.14, 360]], o: entre([a]), caja: [-40, -40, 80, 80], dibujo: parte(roca(0, 18 * r, 1.6 * r, '#8f5a48'), 0, 0) })
  const raja = (d, a) => ({ o: [[a, 0], [a + 0.02, 1]], caja: [-230, 90, 460, 240], dibujo: raya(d, '#4a1f22', 7) + raya(d, '#7a3a34', 2.4) })
  const racha = [[60, 0], [110, 0.04], [168, 0.02], [222, 0.06], [262, 0.03]].map(([y, d], i) => ({ x: (t) => { const q = ((t - 4.3 + d) * 5 + i * 0.37) % 1; return -W * 1.2 + (q < 0 ? q + 1 : q) * W * 2.6 }, y, o: [[4.335, 0], [4.39, 0.9], [4.66, 0.9], [4.72, 0]], caja: [-110, -30, 230, 60], dibujo: raya(i % 2 ? 'M-100 0H70Q104 0 104 -16Q100 -28 86 -22M-60 14H40' : 'M-90 0H60M-40 12H96', '#fff4e4', 5, 0.85) }))
  const llamas = [-168, -128, -92, 92, 132, 172, 208, -206].map((x, i) => ({ x, y: PISO + 12, e: [[5.004 + i * 0.006, 0], [5.1, 1.9 + (i % 3) * 0.5, 'llega'], [5.252, 1.8 + (i % 2) * 0.6], [5.306, 0]], caja: [-30, -56, 60, 66], vive: 'arde', dibujo: pieza('M0 2Q-20 -3 -13 -22Q-8 -16 -6 -23Q-6 -38 6 -50Q3 -32 13 -23Q21 -3 0 2Z', '#e8522a', 0) + pieza('M0 1Q-11 -3 -6 -14Q1 -18 2 -30Q11 -14 8 -6Q6 1 0 1Z', '#ffd25a', 0) }))
  const tapa = { brazoA: -62, codoA: -112, brazoB: -70, codoB: -100, cabeza: 16, torso: 5 }
  // Va dos veces: por delante del monte cuando llega y cuando sale, y por detrás mientras está adentro. En la boca de la cueva se ven igual.
  const elias = (...cuando) => actor(ELIAS, { o: entre(...cuando), x: [[3.06, -250], [3.13, -146], [3.3, -10], [4.05, -10], [4.18, 6], [4.34, 6], [4.4, -12], [5.6, -12], [5.68, 26]], y: [[5.6, PISO], [5.68, PISO + 14]], e: [[5.6, 0.84], [5.68, 0.94]], paso: 46, postura: [[3, 'pie'], [3.42, 'suelo'], [4.112, 'pie'], [4.465, 'rodillas'], [5.532, 'pie']],
    actos: [[3, { torso: 12, cabeza: 10 }], [3.44, 'llora'], [3.62, { cabeza: -16 }], [3.8, 'pide'], [4.08, 'recibe'], [4.36, 'teme'], [4.5, 'llora'], [5, 'teme'], [5.36, { cabeza: -14 }], [5.51, tapa], [5.92, { ...tapa, cabeza: 22 }], [6.3, 'pide'], [7, 'recibe']], pecho: [{ o: [[5.52, 0], [5.56, 1], [6.3, 1], [6.36, 0]], caja: [-40, -104, 80, 110], dibujo: pieza('M-22 -44Q-25 -95 1 -96Q22 -95 22 -74L18 -56Q22 -30 14 -14Q2 -6 -8 -16Q-14 -30 -22 -44Z', '#5f6b4a', 2) + raya('M21 -84Q6 -66 10 -44Q12 -28 6 -14M-13 -86Q-18 -62 -12 -46M2 -90Q-6 -66 0 -40', '#c9b48a', 2.2) }] })
  const monte = [
    { x: tiembla, hijos: [
      fija(K.atras, 0, PISO), { x: 0, y: PISO - 50, o: [[3.56, 0], [3.74, 1], [4.2, 0.7], [4.36, 0], [5.36, 0], [5.5, 1]], e: [[5.36, 0.6], [5.6, 1]], caja: [-90, -90, 180, 180], vive: 'late', dibujo: disco(0, 0, 66, '#ffb640', 0.2) + disco(0, 0, 42, '#ffb640', 0.34) },
      elias([3.3, 5.6]),
      fija(K.frente, 0, PISO), elias([3, 3.3], [5.6]),
      raja('M-150 292L-128 240L-146 206L-112 164L-120 138', 4.52), raja('M150 296L126 250L146 214L120 176', 4.6), raja('M-40 128L-20 146L-34 160M60 140L84 166L74 188', 4.82),
    ] },
    { x: tiembla, ...suelos(pantalla)(15, 292, '#a8553f', '#e0906a') },
    cae(-128, 128, 1.1, 4.5, -20), cae(120, 134, 0.9, 4.56, 24), cae(-70, 110, 0.7, 4.8, -40), cae(84, 104, 1, 4.86, 50), cae(186, 80, 0.8, 4.9),
    ...racha, ...llamas,
  ]

  const sol = (o, x, y) => ({ x, y, o, caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 78, '#fff0c4', 0.24) + disco(0, 0, 56, '#fff0c4', 0.34) + disco(0, 0, 36, '#fff6da') })
  // Cuarenta días y cuarenta noches: el sol y la luna pasan dos veces mientras camina.
  const vuelta = (t, d) => { const q = ((t - 2.58) / 0.2 + d) % 1; return q < 0 ? q + 1 : q }
  const pasa = (t) => t > 2.58 && t < 2.98
  return libro(pantalla, {
    cielo: '#ffb59f', hondo: '#431238',
    cielos: [
      { color: '#ffc98a', o: [[0.3, 0], [0.55, 0.9], [1, 0.4], [1.1, 0]] },
      { color: '#c78fb0', o: (t) => (pasa(t) ? Math.sin(vuelta(t, 0) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5 : t >= 3 && t < 3.9 ? Math.min(1, (t - 3) / 0.05) : t >= 3.9 && t < 4.2 ? 1 - (t - 3.9) / 0.3 : t > 1 && t < 1.34 ? Math.min(1, (t - 1) * 8, (1.34 - t) * 8) : t > 1.88 && t < 2.2 ? Math.min(1, (t - 1.88) * 8, (2.2 - t) * 8) : 0) },
      { color: '#c9a39a', o: [[4.26, 0], [4.4, 1], [4.96, 1], [5.06, 0]] }, { color: '#ff9a6a', o: [[4.98, 0], [5.1, 1], [5.24, 1], [5.36, 0]] }, { color: '#ffe0c4', o: [[5.32, 0], [5.5, 1], [7, 1]] },
    ],
    arriba: [
      { o: (t) => (pasa(t) ? Math.max(0, Math.sin(vuelta(t, 0) * Math.PI * 2 - Math.PI / 2)) : (t >= 3.03 && t < 3.9) || (t > 1.06 && t < 1.3) || (t > 1.94 && t < 2.14) ? 1 : 0), caja: [-W, -10, W * 2, 200], dibujo: estrellas(7, 34, [-W, 0, W * 2, 130], '#fff8e4') },
      sol((t) => (t < 1 ? 1 : t < 1.06 ? (1.06 - t) / 0.06 : t > 1.3 && t < 1.9 ? Math.min(1, (t - 1.3) * 12, (1.9 - t) * 30) : t > 2.215 && t <= 2.58 ? Math.min(1, (t - 2.215) * 14) : pasa(t) ? 1 : t >= 2.98 && t < 3.04 ? Math.min(1, (3.04 - t) / 0.038) : 0), (t) => (pasa(t) ? -W + vuelta(t, 0.5) * W * 2 : t >= 2.98 ? 0 : -60 + t * 40), (t) => (pasa(t) ? 190 - Math.sin(vuelta(t, 0.5) * Math.PI) * 100 : t < 1 ? 130 - Math.sin(t * 2.4) * 30 : t >= 2.98 ? 90 : 120)),
      { x: (t) => (pasa(t) ? -W + vuelta(t, 0) * W * 2 : 96), y: (t) => (pasa(t) ? 190 - Math.sin(vuelta(t, 0) * Math.PI) * 100 : 74), o: (t) => (pasa(t) ? 1 : t >= 3.03 && t < 3.96 ? 1 : (t > 1.06 && t < 1.3) || (t > 1.94 && t < 2.14) ? 1 : 0), caja: [-40, -40, 80, 80], dibujo: luna(20, '#fffbe8') },
      ...[[-90, 84, 1, 0], [110, 66, 0.9, 0.04]].map(([x, y, e, d]) => ({ x: [[4.335 + d / 2, x - 300], [4.418, x], [4.7, x + 40], [4.98, x + 60]], y, e, o: [[4.334, 0], [4.38, 0.9], [4.9, 0.9], [5, 0]], caja: [-130, -90, 270, 130], dibujo: nubarron('#a8746e') })),
      { ...claridad({ x: 0, y: 150, r: 190, o: [[3.6, 0], [3.76, 0.8], [4.24, 0.8], [4.34, 0], [5.34, 0], [5.6, 1], [7, 1]], e: [[5.34, 0.5], [5.7, 1.1], [7, 1.3]] }) },
    ],
    cuadros: [
      { en: [[0, 3.06]], mira, z: [[0, 0.95], [0.36, 1], [0.6, 1], [0.8, 1.08], [2.5, 1.1], [2.62, 1], [3.06, 0.94]], ...desierto },
      { en: [[3.06, 7]], z: [[3.06, 0.98], [3.5, 1.08], [4, 1.1], [4.3, 0.98], [5.2, 0.98], [5.5, 1.12], [5.9, 1.2], [7, 1.1]], suelo: monte },
    ],
  })
}
