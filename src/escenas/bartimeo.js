// El ciego que gritó, Marcos 10:46-52. Cuando ve, el cielo se abre y aparecen las flores.
import { azar } from '../lib/azar.js'
import { multitud } from './gente.js'
import { PISO, actor, deCortes, entre, fija, libro, suelos } from './libro.js'
import { jesus } from './maestro.js'
import { MONEDA, pueblo } from './objetos.js'
import { NUBE, cipres, mata, olivo, palmera, rayos } from './paisaje.js'
import { disco, ovalo, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/salió|saliendo/, 0.2], [/gente|compañía/, 0.32], [/camino/, 0.48]],
  1: [[/Cállate|callase/, 0.3], [/fuerza|mayores/, 0.6], [/David/, 0.78]],
  2: [[/mand|venga/, 0.26], [/levántate/i, 0.6], [/capa/, 0.84]],
  3: [[/quieres/, 0.14], [/vista/, 0.44], [/irte|Ve,/, 0.58], [/tu fe/, 0.68], [/luego|Instant/, 0.88]],
}
export const ritmo = () => 0.28
export const cambios = deCortes(3.5, 3.76)

const BARTIMEO = { tunica: '#b0713c', faja: '#5a3216', pelo: '#3a1a08', barba: '#3a1a08', cubre: { tipo: 'paño', c: '#e8d3a0', cinta: '#a8482a' } }
const CAPA = pieza('M-46 4Q-52 -10 -30 -14Q-10 -24 12 -15Q40 -18 48 -4Q50 6 30 8Q-10 12 -46 4Z', '#4d6b8c', 2) + raya('M-30 -8Q-10 -2 2 -12M8 -10Q20 0 36 -6', '#000', 2, 0.14)
const VENDA_OJOS = { caja: [-20, -40, 40, 20], dibujo: raya('M-12 -23Q2 -20 14 -23', '#f3e6c4', 6) }
// Flores del borde del camino: las que ve primero.
const flores = (semilla, desde, hasta, y) => { const r = azar(semilla); let d = ''; for (let x = desde; x < hasta; x += 22 + r() * 34) { const h = 12 + r() * 12, c = ['#e8502a', '#f3c14f', '#d94a7a', '#fff4dc', '#7a4ac8'][Math.floor(r() * 5)], b = y + r() * 14; d += raya(`M${x} ${b}Q${x + 3} ${b - h * 0.6} ${x} ${b - h}`, '#4d8a3a', 2.4) + [0, 72, 144, 216, 288].map((a) => disco(x + Math.cos(a / 57.3) * 4.4, b - h + Math.sin(a / 57.3) * 4.4, 3.6, c)).join('') + disco(x, b - h, 2.8, '#7a3b12') } return d }

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla)
  const paisaje = () => ({
    lejos: [suelo(3, 224, '#7ab05c', '#c0dc8a', { alto: 20, cada: 160 }), pueblo(14, -W, -40, 240, { c: '#f0cf96', e: 0.4 })],
    medio: [suelo(4, 256, '#5c9a4a', '#a4cc6a', { alto: 9 }), fija(palmera(0, 0, 0.9), -150, 264), fija(cipres(0, 0, 0.62) + cipres(26, 2, 0.5), 60, 262), fija(olivo(0, 0, 1), 176, 266)],
  })
  const { lejos, medio } = paisaje()
  const B = 104 // donde está sentado
  const camino = {
    lejos, medio,
    suelo: [
      suelo(5, 284, '#c98a4a', '#f0c07a'), { x: 0, y: 0, caja: [-W, 262, W * 2, 60], dibujo: mata(150, 306, 0.8, '#5c7a3a') + mata(-170, 310, 0.7, '#5c7a3a') },
      { ...multitud(24, 4, 36, { mira: 1, niños: 0.2, gestos: ['recibe', 'llama'] }), x: [[0, -330], [0.36, -150], [1, -136], [2.1, -128]], y: PISO - 8 },
      jesus({ x: [[0.11, -310], [0.36, -90], [1, -62], [2.2, -48]], y: PISO + 2, e: 1.04, actos: [[0, 'quieto'], [1.8, { cabeza: 4 }], [2.16, 'llama'], [2.44, 'pide'], [2.9, 'recibe'], [3.08, 'habla'], [3.34, { torso: 8, brazoA: -92, codoA: -8, brazoB: -80, codoB: -20, cabeza: 6 }]] }),
      { ...multitud(37, 3, 38, { mira: 1, niños: 0 }), x: [[0, -420], [0.4, -178], [2.2, -168]], y: PISO + 14 },
      fija(CAPA, B, PISO + 6, { x: [[2.8, B], [2.94, B + 58, 'llega']], y: [[2.8, PISO + 6], [2.86, PISO - 50, 'llega'], [2.94, PISO + 10, 'cae']], g: [[2.8, 0], [2.94, 160]] }),
      actor(BARTIMEO, { x: [[2, B], [2.86, B], [2.98, 34], [3.5, 26]], y: PISO + 6, lado: -1, postura: [[0, 'suelo'], [2.8, 'pie']], paso: 44, enCabeza: [VENDA_OJOS],
        actos: [[0, { brazoA: -50, codoA: -30, cabeza: 12 }], [0.34, { cabeza: -8, brazoA: -40, codoA: -110 }], [0.56, 'pide'], [0.8, 'clama'], [1.16, 'teme'], [1.36, { cabeza: 16 }], [1.46, 'clama'], [1.64, 'llama'], [1.76, 'clama'], [2.1, 'recibe'], [2.4, { brazoA: -40, codoA: -110, cabeza: -10 }], [2.6, 'clama'], [2.76, { brazoA: -110, codoA: -50, brazoB: -60 }], [2.88, 'recibe'], [3.12, 'quieto'], [3.24, 'pide'], [3.4, { brazoA: -100, codoA: -96, brazoB: -96, codoB: -90, cabeza: -6 }]] }),
      fija(ovalo(0, 0, 13, 4, '#7a4119') + pieza('M-14 -1H14Q12 10 0 10Q-12 10 -14 -1Z', '#a8602c', 1.4) + disco(-3, 0, 3, '#f0bd55'), 58, PISO + 14, { o: entre([0, 2.84]) }),
      { x: [[0.1, 40], [0.2, 58, 'recta']], y: [[0.1, 230], [0.2, PISO + 12, 'cae']], o: entre([0.1, 0.22]), caja: [-8, -8, 16, 16], dibujo: MONEDA },
      // Los que lo mandan callar, y después lo animan.
      actor({ tunica: '#8a2f3c', faja: '#2a1206', larga: true, barba: '#2a1206', pelo: '#2a1206', cubre: { tipo: 'turbante', c: '#fff0cc', cinta: '#8a2f3c' } }, { x: [[1, -20], [1.18, 42], [2.7, 40], [2.86, -10], [3.4, -16]], y: PISO - 6, actos: [[1, 'quieto'], [1.18, 'señala'], [1.5, 'teme'], [1.7, 'quieto'], [2.3, 'quieto'], [2.44, 'recibe'], [2.6, 'pide'], [2.8, 'quieto']], o: entre([0.9, 2.99]) }),
      actor({ tunica: '#3f7a74', faja: '#f3c14f', larga: true, cubre: { tipo: 'velo', c: '#e8c98a' } }, { x: [[1, Math.max(320, pantalla.ancho / 2 + 110)], [1.2, 170, 'llega']], y: PISO - 6, lado: -1, actos: [[1, { brazoB: -120, codoB: -80 }], [1.24, 'señala'], [1.5, 'teme'], [2.2, 'quieto'], [2.42, 'pide'], [2.6, 'recibe'], [2.8, 'clama'], [3, 'recibe']] }),
      ...[0, 1, 2].map((i) => ({ x: B - 26, y: PISO - 76, e: [[1.44 + i * 0.07, 0.3], [1.72 + i * 0.07, 1.7, 'recta']], o: [[1.44 + i * 0.07, 0], [1.5 + i * 0.07, 0.95], [1.74 + i * 0.07, 0]], caja: [-100, -100, 110, 200], dibujo: raya('M-46 -62Q-84 0 -46 62', '#fffbe6', 6) })),
    ],
  }

  // ── De cerca: la luz le llega a los ojos
  const cerca = [
    { x: -150, y: 190, g: [[3.5, 0], [3.8, 14, 'recta']], o: [[3.54, 0], [3.7, 1]], e: [[3.54, 0.6], [3.76, 1.2]], caja: [-400, -400, 800, 800], nitidez: 0.5, dibujo: `<defs><radialGradient id="barti-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="400"><stop offset=".1" stop-color="#fff6cc"/><stop offset="1" stop-color="#fff6cc" stop-opacity="0"/></radialGradient></defs><g fill="url(#barti-luz)">${rayos(16, 400)}</g>` },
    jesus({ x: -112, y: 462, e: 2.2, sombra: 0, actos: [[3.4, { brazoA: -112, codoA: -14, brazoB: -20, codoB: -40, torso: 6 }], [3.6, { brazoA: -84, codoA: -10, brazoB: -40, codoB: -40, torso: 2 }], [3.7, 'recibe', 0.05]] }),
    actor(BARTIMEO, { x: 44, y: 452, e: 2.2, lado: -1, sombra: 0, enCabeza: [{ ...VENDA_OJOS, y: [[3.62, 0], [3.7, 90, 'cae']], x: [[3.62, 0], [3.7, 20]], g: [[3.62, 0], [3.7, 60]], o: entre([0, 3.7, 0.02]) }], actos: [[3.4, { brazoA: -128, codoA: -92, brazoB: -124, codoB: -80, cabeza: 4 }], [3.6, { brazoA: -96, codoA: -60, brazoB: -110, codoB: -40, cabeza: -10 }, 0.06], [3.68, 'recibe', 0.06]] }),
  ]

  // ── Con todos los colores
  const nuevo = paisaje()
  const ve = { ...nuevo, suelo: [suelo(5, 284, '#c98a4a', '#f0c07a'),
    { x: 0, y: 262, o: [[3.76, 0], [3.86, 0.9]], e: [[3.76, 0.5], [4, 1.2, 'llega']], g: [[3.7, 0], [6, 30, 'recta']], caja: [-400, -400, 800, 800], nitidez: 0.5, dibujo: `<defs><radialGradient id="barti-cielo" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="400"><stop offset=".3" stop-color="#fff6cc" stop-opacity=".3"/><stop offset="1" stop-color="#fff6cc" stop-opacity="0"/></radialGradient></defs><g fill="url(#barti-cielo)">${rayos(16, 400)}</g>` },
    { caja: [-W, 280, W * 2, 30], y: [[3.8, 30], [3.94, 0, 'llega']], dibujo: flores(6, -W, W, 296) },
    { ...multitud(24, 4, 36, { mira: 1, niños: 0.2, gestos: ['clama', 'llama', 'recibe'] }), x: [[3.76, -150], [5, -132]], y: (t) => PISO - 8 - Math.abs(Math.sin(t * 17)) * 5 },
    jesus({ x: [[3.8, -50], [4.4, 40], [5, 96]], y: PISO + 2, e: 1.04, actos: [[3.7, 'recibe'], [4, 'quieto'], [4.6, 'llama'], [4.9, 'recibe']] }),
    actor(BARTIMEO, { x: [[3.76, 30], [3.98, 30], [4.4, -22], [5, 26]], y: PISO + 6, lado: [[3.9, -1], [3.93, 1]], actos: [[3.76, 'recibe'], [3.84, { cabeza: -24, brazoA: -60, codoA: -20, brazoB: -100 }], [3.94, 'clama'], [4.3, 'recibe'], [4.6, 'clama'], [4.9, 'pide']] }),
    { caja: [-W, 310, W * 2, 40], y: [[3.82, 40], [3.98, 0, 'llega']], dibujo: flores(12, -W, W, 330) },
    ...[[-60, 0, '#e8502a'], [70, 2, '#7a4ac8'], [140, 4, '#f3c14f']].map(([x, d, c]) => ({ x: (t) => x + Math.sin(t * 7 + d) * 26, y: (t) => 180 + Math.sin(t * 11 + d) * 14, g: (t) => Math.sin(t * 9 + d) * 24, o: [[3.885, 0], [3.95, 1]], caja: [-14, -14, 28, 28], vive: 'late', dibujo: ovalo(-5, -2, 5, 7, c) + ovalo(5, -2, 5, 7, c) + raya('M0 -7V5', '#2a1206', 2) })),
  ] }

  return libro(pantalla, {
    cielo: '#a8dbf7', hondo: '#0c3a63',
    cielos: [{ color: '#d3e2e2', o: [[3.54, 1], [3.72, 0]] }, { color: '#ffe9b0', o: [[3.5, 0], [3.7, 0.8], [3.8, 0.5], [4, 0]] }],
    arriba: [
      { x: 110, y: 84, o: [[3.7, 0], [3.8, 1]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fff6c4', 0.3) + disco(0, 0, 58, '#fff6c4', 0.42) + disco(0, 0, 38, '#ffe98a') },
      ...[[-120, 70, 0.9], [60, 104, 0.8], [260, 92, 1], [-300, 66, 1]].map(([x, y, e]) => ({ x: [[0, x], [6, x + 60, 'recta']], y, e, o: [[0, 0.8], [3.7, 0.8], [3.8, 1]], caja: [-60, -34, 125, 56], dibujo: NUBE.replace('#fff6d2', '#ffffff').replace('.5', '.8') })),
    ],
    cuadros: [
      { en: [[0, 3.5]], z: [[0, 0.98], [1, 1], [1.5, 1.08], [2, 1.04], [2.7, 1.08], [3.1, 1.1], [3.5, 1.2]], ...camino }, { en: [[3.5, 3.76]], cerca }, { en: [[3.76, 5]], ...ve },
    ],
  })
}
