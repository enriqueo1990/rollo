// José y sus hermanos, Génesis 45:1-15. La sala del palacio, quienes lo oyen llorar, José que se da a conocer, el recuerdo de la venta y el pan guardado.
import { azar } from '../lib/azar.js'
import { valor } from '../lib/escenario.js'
import { burro } from './animales.js'
import { TOCADO, multitud, vecino } from './gente.js'
import { PISO, actor, afuera as lejosDe, deCortes, entre, fija, libro, suelos } from './libro.js'
import { PAN, canasta, cantaro, columna, costal, trono } from './objetos.js'
import { palmera, rayos, trigo } from './paisaje.js'
import { aplanar, disco, mezcla, ovalo, parte, pieza, raya, tenir } from './papel.js'

export const hitos = {
  0: [[/salgan|salir/i, 0.32], [/solo|quedó nadie/, 0.48], [/lloró|llorar/, 0.68], [/grito/, 0.72], [/oyó|oyeron/, 0.9]],
  1: [[/Yo soy José/, 0.32], [/vive/, 0.42], [/hermanos/, 0.66], [/sorpresa|responderle/, 0.78]],
  2: [[/José/, 0.15], [/acérquense|llegaos/i, 0.18], [/se acercaron|se llegaron/, 0.25], [/su hermano|vuestro hermano/, 0.3], [/vendieron|vendisteis/, 0.52], [/aflijan|entristez/, 0.7]],
  4: [[/abraz|echóse/i, 0.16], [/Benjamín/, 0.3], [/cada|todos/, 0.62]],
}
export const ritmo = () => 0.3
export const cambios = deCortes(0.78, 1.1, 1.52, 2.06, 2.36, 2.62, 3.08, 4.06)

const PIEL = '#a9633a', LINO = '#fff4dc', ORO = '#e8b03e', NILO = '#2f7f8a'
const COLLAR = { caja: [-20, -60, 40, 30], dibujo: `<path d="M-15 -53Q0 -32 14 -53Q0 -45 -15 -53Z" fill="${ORO}" stroke="${NILO}" stroke-width="3"/>` }
const JOSE = { tunica: LINO, faja: NILO, larga: true, piel: PIEL, pelo: '#2a1206', rulos: true, pecho: [COLLAR] }
const NEMES = TOCADO.nemes({ c: '#2f6f9a' })
const nemes = (mas = {}) => [{ caja: [-50, -80, 100, 100], dibujo: NEMES, ...mas }]
const PASTORES = ['#a8683a', '#7d8b3c', '#8d7a5a', '#c98a2b', '#6d5a8c', '#a8482a']
// Los hermanos: hombres del campo, siempre los mismos y en el mismo orden.
const HERMANOS = (() => { const r = azar(23); return PASTORES.map((c, i) => ({ ...vecino(r), tunica: c, faja: mezcla(c, '#2a0f00', 0.5), barba: ['#3a1a08', '#2a1206', '#6b3a18', '#4a2410', '#2a1206', '#3a1a08'][i], pelo: ['#3a1a08', '#2a1206', '#6b3a18', '#4a2410', '#2a1206', '#3a1a08'][i], manto: i % 2 ? undefined : '#c9a86a', cubre: i % 3 ? { tipo: 'paño', c: ['#efdcb0', '#e2cfa4', '#d8b98a'][i % 3], cinta: c } : undefined, larga: i % 2 === 0 })) })()
const BENJAMIN = { tunica: '#d8b98a', faja: '#7a3a1a', rulos: true, piel: PIEL, pelo: '#3a1a08' }
// Varios de una pieza: ellos son el fondo de lo que hace José.
const HERMANOS_CERCA = HERMANOS.slice(0, 5)
const grupo = (quienes, paso, mas) => ({ caja: [-paso * quienes.length, -170, paso * quienes.length * 2, 190], dibujo: quienes.map((q, i) => [i % 2, aplanar(actor(q, { x: (i - (quienes.length - 1) / 2) * paso, y: i % 2 ? -10 : 0, ...mas(i) }))]).sort((a, b) => b[0] - a[0]).map(([, d]) => d).join('') })

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = lejosDe(pantalla)
  const muro = (c) => ({ caja: [-W, 40, W * 2, 260], dibujo: `<path d="M${-W} 62H${W}V300H${-W}Z" fill="${c}"/>` + pieza(`M${-W} 52H${W}V74H${-W}Z`, mezcla(c, '#ffe0a0', 0.55), 3) + Array.from({ length: Math.ceil((W * 2) / 28) }, (_, i) => `<path d="M${-W + i * 28} 74v-10q7 -10 14 0v10Z" fill="${i % 2 ? NILO : '#c8421e'}"/>`).join('') +
    [-190, -96, 0, 96, 190].map((x) => parte(raya('M0 60V8M0 34Q-16 30 -18 14M0 34Q16 30 18 14', mezcla(c, '#ffe0a0', 0.34), 5) + pieza('M-10 6Q-12 -10 0 -20Q12 -10 10 6Z', mezcla(c, '#ffe0a0', 0.34), 0) + disco(-19, 9, 5, mezcla(c, '#ffe0a0', 0.34)) + disco(19, 9, 5, mezcla(c, '#ffe0a0', 0.34)), x, 136)).join('') })

  // ── La sala
  const deRodillas = grupo(HERMANOS_CERCA, 38, (i) => ({ postura: 'rodillas', actos: [[0, i % 2 ? 'ora' : 'quieto']], pose: { cabeza: 22 } }))
  const dePie = (g) => grupo(HERMANOS_CERCA, 39, (i) => ({ actos: [[0, g[i % g.length]]], pose: { cabeza: -4 + i * 2 } }))
  const criado = (x0, x1, d) => actor({ tunica: LINO, faja: '#c8421e', piel: '#96552f', pelo: '#1c0a02', larga: false }, { x: [[0.125, x0], [0.31, x1]], lado: [[0.122, -1], [0.14, 1]], o: entre([0, 0.8]), actos: [[0, 'lleva']], pecho: [fija(d ? canasta([PAN]) : cantaro(NILO), 24, -20, { e: 0.5 })] })
  const jx = [[0, 84], [0.5, 84], [0.58, 100], [2.06, 92], [2.24, 86], [4.06, 86], [4.19, 86], [4.28, 61, 'llega'], [4.5, 61], [4.61, 36]]
  const sala = {
    medio: [muro('#a83a4c'), fija(columna(236, '#e9b86a'), -128, 292), fija(columna(236, '#e9b86a'), 34, 292), fija(columna(236, '#e9b86a'), 196, 292)],
    suelo: [
      suelo(5, 286, '#d99a5a', '#f6cf92', { alto: 1 }), { caja: [-W, 296, W * 2, 40], dibujo: Array.from({ length: Math.ceil((W * 2) / 70) }, (_, i) => `<path d="M${-W + i * 70} 312l35 -9l35 9l-35 9Z" fill="#b8683a" opacity=".45"/>`).join('') },
      fija(trono(ORO), 136, PISO, { lado: -1 }), criado(196, fuera + 40, 0), criado(34, fuera, 0.05),
      { ...deRodillas, x: -104, y: PISO, o: entre([0, 2.19]) },
      { ...dePie(['quieto', 'teme', 'quieto']), x: -104, y: [[2.19, PISO + 14], [2.212, PISO - 6, 'llega'], [2.237, PISO, 'cae']], o: entre([2.19, 2.7]) },
      { ...dePie(['quieto', 'habla', 'llora']), x: [[2.6, -104], [3.06, -104], [4.06, -112]], y: PISO, o: entre([2.7, 4.56]) },
      actor(BENJAMIN, { x: [[0, 14], [4.06, 14], [4.28, 8], [4.5, 8], [4.6, 96]], y: PISO - 4, lado: [[4.595, 1], [4.612, -1]], postura: [[0, 'rodillas'], [2.215, 'pie']], actos: [[0, 'ora'], [2.2, 'quieto'], [4.12, 'recibe'], [4.2, 'abraza'], [4.52, 'quieto'], [4.7, 'ora'], [5.1, 'recibe']], pose: { cabeza: [[2, 14], [2.3, -6], [4.2, 20]] } }),
      { ...dePie(['quieto', 'abraza', 'llora']), x: -112, y: [[4.56, PISO], [4.58, PISO - 6, 'llega'], [4.61, PISO, 'cae']], o: entre([4.56]) },
      actor(JOSE, { x: jx, y: PISO, lado: [[0.1, -1], [0.12, 1], [0.42, 1], [0.44, -1], [0.5, -1], [0.54, 1], [2, 1], [2.02, -1]], actos: [[0, 'quieto'], [0.1, { brazoA: -30, codoA: -100, brazoB: -10 }], [0.18, 'señala'], [0.4, 'quieto'], [0.56, 'llora'], [2.02, 'recibe'], [2.2, 'habla'], [2.66, 'recibe'], [3, 'recibe'], [4.1, 'recibe'], [4.2, 'abraza'], [6, 'abraza']], enCabeza: nemes({ o: entre([0, 1.9]) }) }),
    ],
  }

  // ── Del otro lado de la pared
  const onda = (i) => ({ x: 214, y: 188, e: [[0.8 + i * 0.05, 0.3], [1.02 + i * 0.05, 1.25, 'recta']], o: [[0.8 + i * 0.05, 0], [0.86 + i * 0.05, 0.9], [1.08, 0.3]], caja: [-120, -120, 130, 240], dibujo: raya('M-60 -84Q-104 0 -60 84', '#ffe0a0', 5, 0.8) })
  const afuera = [
    muro('#7a2440'), fija(columna(236, '#d99a5a'), 150, 292), suelo(6, 286, '#b8683a', '#e8a868', { alto: 1 }), onda(0), onda(1), onda(2),
    actor({ tunica: LINO, faja: NILO, piel: '#96552f', larga: true, cubre: { tipo: 'nemes', c: '#c8421e' } }, { x: [[0.78, -30], [0.92, 22]], actos: [[0.8, 'quieto'], [0.88, { brazoA: -40, codoA: -128, torso: 14 }]] }),
    actor({ tunica: '#e9c9a0', faja: '#c8421e', piel: PIEL, larga: true, pelo: '#1c0a02' }, { x: -58, actos: [[0.8, 'quieto'], [0.92, 'teme']] }),
    actor({ tunica: ORO, faja: NILO, piel: '#8a4b29', larga: false, pelo: '#1c0a02' }, { x: [[0.94, -116], [1.12, -210]], lado: [[0.92, 1], [0.94, -1]], actos: [[0.78, 'quieto'], [0.94, 'llama']] }),
  ]

  // ── «Yo soy José»: se quita lo que lo hacía parecer de Egipto
  const quita = [[1.2, 0], [1.3, 1, 'llega'], [1.42, 1.9]]
  const deCerca = [
    { x: -6, y: 200, e: [[1.18, 0.3], [1.34, 1, 'llega']], o: [[1.18, 0], [1.3, 0.8]], g: [[1.1, 0], [1.6, 16, 'recta']], caja: [-330, -330, 660, 660], nitidez: 0.6, dibujo: `<defs><radialGradient id="jose-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="330"><stop offset=".15" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs><g fill="url(#jose-luz)" opacity=".75">${rayos(14, 330)}</g>` + disco(0, 0, 110, '#ffd27a', 0.35) },
    actor(JOSE, { x: -6, y: 458, e: 2.25, lado: -1, sombra: 0, actos: [[1.1, 'quieto'], [1.18, { brazoA: -128, codoA: -62, cabeza: 8 }, 0.05], [1.3, { brazoA: -96, codoA: -20, cabeza: -4 }, 0.1], [1.4, 'recibe', 0.1]],
      enCabeza: nemes({ x: (t) => valor(quita, t) * 26, y: (t) => -valor(quita, t) * 16 + Math.max(0, valor(quita, t) - 1) * 130, g: (t) => valor(quita, t) * 34, o: entre([0, 1.42, 0.05]) }) }),
  ]
  const caras = [0, 3, 1].map((n, i) => actor(HERMANOS[n], { x: [-104, 2, 100][i], y: 432 + (i % 2) * 16, e: 1.95, sombra: 0, larga: true, g: [[1.64, 0], [1.72, [-5, -3, -6][i], 'llega'], [2, [-3, -1, -4][i]]], actos: [[1.5, 'quieto'], [1.64 + i * 0.015, ['teme', { brazoA: -60, codoA: -116, brazoB: -10, cabeza: -10 }, { brazoA: -40, codoA: -60, brazoB: -70, codoB: -90, torso: -10 }][i], 0.06]] }))

  // ── El recuerdo: la caravana que se lo llevó
  const cx = [[2.34, -40], [2.66, 40, 'recta']]
  const con = (d) => cx.map(([t, v, c]) => [t, v + d, ...(c ? [c] : [])])
  const mercader = { tunica: '#5a2c1c', faja: '#c98a2b', larga: true, barba: '#1c0a02', cubre: { tipo: 'turbante', c: '#c98a2b', cinta: '#5a2c1c' } }
  const venta = {
    lejos: [suelo(3, 226, '#a85a2c', '#d98a44', { alto: 20, cada: 150 })], medio: [suelo(4, 262, '#94461f', '#c8743a', { alto: 8 }), fija(palmera(0, 0, 0.9, '#7a4a1c'), 120, 270)],
    suelo: [suelo(7, 286, '#7a3416', '#b8622c'),
      burro({ x: con(82), y: PISO, c: '#6a4a3a', manta: '#a8482a', andar: { vaiven: (t) => Math.sin(t * 90) * 0.8 }, carga: [fija(costal('#b98a52'), -6, -86, { e: 0.8 })] }),
      { x: con(-6), y: PISO - 62, caja: [-40, -10, 90, 24], dibujo: raya('M-36 6Q0 16 40 -4', '#e2cfa4', 3) },
      actor(mercader, { x: con(28), y: PISO + 2, actos: [[2, { brazoA: 30, codoA: -30, brazoB: -60, codoB: -20 }]] }),
      actor({ tunica: '#e8b03e', faja: '#c8421e', rulos: true, piel: PIEL }, { x: con(-54), y: PISO + 2, e: 0.84, actos: [[2, { brazoA: -34, codoA: -50, brazoB: -40, codoB: -46, cabeza: 26, torso: 8 }]], pecho: [{ caja: [-24, -56, 48, 80], dibujo: raya('M-15 -36Q0 -30 15 -36', '#c8421e', 5) + raya('M-16 -22Q0 -16 15 -22', NILO, 5) + raya('M-18 6Q0 12 18 6', '#6d3a6a', 5) + raya('M-20 15Q0 21 20 15', NILO, 4) }] }),
      actor(mercader, { x: con(-112), y: PISO + 2, tunica: '#6b3a18', actos: [[2, 'señala']] }),
    ],
  }

  // ── El pan que Dios hizo guardar
  const granero = {
    lejos: [suelo(8, 222, '#c8632f', '#f0a050', { alto: 16, cada: 170 })],
    medio: [{ ...suelo(9, 256, '#d98a34', '#ffc25a', { alto: 6 }) }, { caja: [-W, 180, W * 2, 100], vive: 'corre', dibujo: trigo(4, -W, W, 268, 1.2, '#f0b84a') }],
    suelo: [suelo(10, 288, '#a8522a', '#e08a4a'),
      { caja: [90, 190, 130, 120], dibujo: parte(costal(), 118, PISO) + parte(costal('#c9a060'), 166, PISO + 2) + parte(costal('#e2c48c'), 142, PISO - 46) + parte(canasta([PAN, PAN, PAN]), 84, PISO + 8) },
      { ...multitud(41, 7, 40, { mira: 1, gestos: ['recibe', 'pide'], niños: 0.3 }), x: [[3.06, -180], [3.3, -112, 'llega'], [4, -104]], y: PISO },
      actor(JOSE, { x: 64, lado: -1, enCabeza: nemes(), actos: [[3, 'quieto'], [3.2, 'lleva'], [3.36, 'recibe'], [3.6, 'lleva'], [3.76, 'recibe']], pecho: [COLLAR, fija(PAN, 32, -26, { o: entre([3.2, 3.42], [3.6, 3.82]) })] }),
    ],
  }

  return libro(pantalla, {
    cielo: '#8f1c3e', hondo: '#480a1d', adorno: null,
    cielos: [{ color: '#7a3114', o: [[2.3, 0], [2.4, 1], [2.58, 1], [2.68, 0]] }, { color: '#a02c34', o: [[3, 0], [3.15, 1], [4, 1], [4.1, 0], [5, 0], [6, 0.8]] }],
    arriba: [{ x: 30, y: [[2.3, 170], [2.66, 190], [3.06, 190], [3.4, 118, 'llega'], [4, 104]], o: entre([2.34, 2.62, 0.05], [3.08, 4.06, 0.05]), caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#ffc25a', 0.16) + disco(0, 0, 58, '#ffc25a', 0.24) + disco(0, 0, 38, '#ffd27a') }],
    cuadros: [
      { en: [[0, 0.78], [2.06, 2.36], [2.62, 3.08], [4.06, 6]], z: [[0, 0.97], [0.76, 1.05], [2.06, 1], [3.08, 1.04], [4.06, 1], [4.3, 1.1], [6, 1.14]], ...sala },
      { en: [[0.78, 1.1]], suelo: afuera },
      { en: [[1.1, 1.52]], cerca: deCerca }, { en: [[1.52, 2.06]], cerca: caras },
      { en: [[2.36, 2.62]], ...venta }, { en: [[3.08, 4.06]], ...granero },
    ],
  })
}
