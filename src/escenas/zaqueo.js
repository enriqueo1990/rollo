// Zaqueo en el árbol, Lucas 19:1-10. La calle llena, el sicómoro y la casa donde se repara lo robado.
import { multitud } from './gente.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, sembrado, suelos } from './libro.js'
import { jesus } from './maestro.js'
import { FRUTAS, MONEDA, MONEDAS, PAN, canasta, mesa, pueblo } from './objetos.js'
import { NUBE, cipres, olivo, sicomoro } from './paisaje.js'
import { disco, parte, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/Jericó/, 0.14], [/Zaqueo/, 0.36], [/cobradores|publicanos/, 0.56], [/a Jesús/, 0.76]],
  1: [[/corriendo/, 0.3]],
  2: [[/lugar/, 0.2], [/Zaqueo/, 0.4], [/casa/, 0.64], [/a toda prisa|apriesa/, 0.86]],
  3: [[/murmura/, 0.42], [/quedar|entrado/, 0.68]],
  4: [[/Zaqueo/, 0.2], [/mitad/, 0.36], [/pobres/, 0.56], [/robado|defraudado/, 0.76]],
  5: [[/salvación/, 0.3], [/Abraham/, 0.56], [/buscar/, 0.8]],
}
// Al subir y al bajar del árbol va más despacio, para que se vea.
export const ritmo = (t) => ((t > 1.58 && t < 1.7) || (t > 2.64 && t < 2.84) ? 0.14 : 0.3)
export const cambios = deCortes(1.06, 4.06)

const ZAQUEO = { tunica: '#7a3f8c', faja: '#f3c14f', larga: true, barba: '#2a1206', pelo: '#2a1206', manto: '#e8a23a', orla: '#7a3f8c', cubre: { tipo: 'turbante', c: '#fff4dc', cinta: '#c8421e' } }
const BAJITO = 0.76
const PILA = (n) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-3 - i * 4}" rx="9" ry="3.600" fill="${i % 2 ? '#f0bd55' : '#d99a2b'}"/>`).join('') + `<ellipse cx="0" cy="${-3 - n * 4}" rx="9" ry="3.600" fill="#ffe08a"/>`

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = afuera(pantalla)
  const salta = (a, b, h) => (t) => (t > a && t < b ? Math.abs(Math.sin((t - a) * 34)) * h * Math.min(1, (b - t) * 20) : 0)
  // ── La calle de Jericó
  const brinco = salta(0.66, 1, 26)
  const calle = {
    lejos: [suelo(3, 226, '#a8c078', '#d8e8b0', { alto: 18, cada: 170 })],
    medio: [pueblo(12, -W, W, 274, { c: '#e8c795', e: 0.9 })],
    suelo: [suelo(5, 284, '#b98a4a', '#e6bf80'),
      jesus({ x: [[0, 250], [0.13, 176], [1.06, 158, 'recta']], y: PISO - 8, e: 1.06, lado: -1, actos: [[0, 'quieto'], [0.3, 'recibe'], [0.6, 'quieto'], [0.74, 'llama'], [0.96, 'quieto']] }),
      { ...multitud(18, 4, 32, { mira: 1, niños: 0, gestos: ['recibe', 'llama'] }), x: [[0, 46], [1, 36]], y: PISO - 2 }, { ...multitud(31, 3, 36, { mira: 1, niños: 0, e: 1.04 }), x: [[0, 26], [1, 20]], y: PISO + 8 },
      fija(mesa(96, '#e8a23a'), -136, PISO + 2), fija(MONEDAS, -154, PISO - 50, { e: 0.8 }), fija(parte(PILA(5), 0, 0) + parte(PILA(3), 20, 2) + parte(PILA(4), 38, 0), -142, PISO - 50),
      actor(ZAQUEO, { x: [[0, -92], [0.58, -92], [0.68, -58]], y: (t) => PISO + 12 - brinco(t), e: BAJITO, lado: [[0.5, -1], [0.54, 1]], actos: [[0, 'lleva'], [0.24, 'pide'], [0.36, 'lleva'], [0.46, 'pide'], [0.54, 'quieto'], [0.68, { brazoA: -40, codoA: -110, cabeza: -22 }], [0.8, 'clama'], [0.92, { brazoA: -40, codoA: -110, cabeza: -22 }]], manoA: [{ y: 26, o: entre([0, 0.52]), caja: [-10, -10, 20, 20], dibujo: MONEDA }] }),
    ],
  }

  // ── El sicómoro
  const A = 34, s = sicomoro('#6f8f34')
  const zx = [[1.06, -230], [1.29, A - 44], [1.6, A - 44], [1.65, A - 12], [1.688, A + 36], [2.66, A + 36], [2.74, A - 6], [2.82, A - 34], [3.15, A - 34], [3.36, 190], [3.64, fuera + 40]]
  const zy = [[1.6, PISO], [1.65, PISO - 92], [1.688, PISO - 124], [2.66, PISO - 124], [2.75, PISO - 60], [2.82, PISO + 4, 'cae']]
  const arbol = {
    lejos: [suelo(3, 226, '#a8c078', '#d8e8b0', { alto: 18, cada: 170 }), pueblo(22, -W, -40, 238, { c: '#e8c795', e: 0.34 })],
    medio: [suelo(4, 258, '#8fae5c', '#c3da90', { alto: 8 }), fija(olivo(0, 0, 0.9), -160, 264), fija(cipres(0, 0, 0.6), 168, 262)],
    suelo: [suelo(6, 284, '#b98a4a', '#e6bf80'), { caja: [-W, 262, W * 2, 60], dibujo: sembrado(8, -W, W, PISO + 8, ['#7d8b3c', '#96703a'], { s: 0.5, libre: (x) => Math.abs(x) > 130 }) },
      fija(s.atras, A, PISO),
      actor(ZAQUEO, { x: zx, y: zy, e: BAJITO, postura: [[1, 'pie'], [1.652, 'sentado'], [2.69, 'pie']], lado: [[1.76, 1], [1.8, -1], [2.7, -1], [2.72, -1], [3.16, -1], [3.19, 1]],
        actos: [[1, { torso: 14, brazoA: -50, codoA: -70 }], [1.32, { brazoA: -40, codoA: -110, cabeza: -24 }], [1.59, { brazoA: -150, codoA: -16, brazoB: -120, codoB: -20 }, 0.02], [1.62, { brazoA: -110, codoA: -30, brazoB: -165, codoB: -6 }, 0.02], [1.65, { brazoA: -160, codoA: -10, brazoB: -110, codoB: -30 }, 0.02], [1.672, { brazoA: -30, codoA: -40 }, 0.02], [1.78, { brazoA: -40, codoA: -112, cabeza: 6 }], [2.2, 'quieto'], [2.36, 'teme'], [2.5, 'recibe'], [2.66, { brazoA: -150, codoA: -10, brazoB: -130 }], [2.79, 'recibe', 0.05], [2.98, 'clama'], [3.1, 'recibe'], [3.2, { brazoB: -94, codoB: -2, cabeza: 4 }]] }),
      fija(s.frente, A, PISO, { vive: 'mece' }),
      jesus({ x: [[1.9, -270], [2.2, -84, 'llega'], [3.15, -84], [3.36, 112], [3.64, fuera]], y: PISO + 4, e: 1.04, o: entre([1.88]), actos: [[1.8, 'quieto'], [2.16, { cabeza: -26 }], [2.34, { cabeza: -26, brazoB: -138, codoB: -8, brazoA: 6 }], [2.56, { cabeza: -20, brazoA: -60, codoA: -40, brazoB: -110, codoB: -10 }], [2.84, 'recibe'], [3.14, 'quieto']] }),
      { ...multitud(41, 4, 34, { mira: 1, gestos: ['quieto', 'recibe'].slice(1), niños: 0.3 }), x: [[2, -330], [2.28, -192, 'llega'], [3.14, -188], [3.34, -fuera - 120]], y: PISO - 4, o: entre([1.98, 3.4]) },
      // Los que murmuran, de a dos.
      ...[[-168, 1, 'habla', '#8a2f3c'], [-104, -1, 'teme', '#3f6f7a'], [-26, 1, 'señala', '#c98a2b'], [42, -1, 'habla', '#6d5a8c']].map(([x, lado, g, c], i) => actor({ tunica: c, faja: '#2a1206', larga: true, barba: i % 2 ? '#cfc6b8' : '#2a1206', pelo: i % 2 ? '#cfc6b8' : '#2a1206', cubre: { tipo: i % 2 ? 'turbante' : 'paño', c: '#fff4dc', cinta: c } }, { x: [[3.135, x < -60 ? -fuera : fuera], [3.3 + i * 0.02, x, 'llega']], y: PISO + 14, lado, o: entre([3.135]), actos: [[3, 'quieto'], [3.34 + i * 0.03, g], [3.52 + i * 0.03, i % 2 ? 'habla' : 'señala'], [3.72 + i * 0.03, i % 2 ? 'llora' : 'habla']] })),
    ],
  }

  // ── La casa de Zaqueo
  const muro = { caja: [-W, 60, W * 2, 240], dibujo: `<path d="M${-W} 84H${W}V300H${-W}Z" fill="#e2b878"/>` + pieza(`M${-W} 74H${W}V90H${-W}Z`, '#f5dcaa', 3) + raya(`M${-W} 112H${W}`, '#7a3f8c', 5, 0.55) + raya(`M${-W} 120H${W}`, '#c8421e', 2.4, 0.6) +
    pieza('M-44 222V152Q-44 116 -8 114Q28 116 28 152V222Z', '#f5dcaa', 2) + '<path d="M-36 216V152Q-36 122 -8 121Q20 122 20 152V216Z" fill="#cbe6b0"/>' + `<path d="M-36 216V190Q-10 178 20 192V216Z" fill="#8fae5c"/>` + parte(cipres(0, 0, 0.26), -20, 200) + raya('M-8 121V216M-36 170H20', '#a8743a', 3) }
  const pobre = (i, x, c, mas = {}) => actor({ tunica: c, faja: '#5a3a1a', pelo: i ? '#3a1a08' : '#cfc6b8', barba: i ? undefined : '#cfc6b8', ...mas }, { x: [[4.36, -fuera], [4.48 + i * 0.03, x, 'llega'], [6, x]], y: PISO + 8, o: entre([4.34]), actos: [[4.3, 'quieto'], [4.46, 'pide'], [4.62 + i * 0.03, 'lleva'], [4.84, 'quieto'], [5.24, 'clama'], [5.6, 'recibe'], [5.9, 'clama']], pecho: [fija(MONEDAS, 24, -26, { e: 0.6, o: entre([4.6 + i * 0.03]) })] })
  const casaZ = { medio: [muro], suelo: [suelo(9, 286, '#a86a34', '#dba05c', { alto: 1 }),
    { caja: [-W, 292, W * 2, 40], dibujo: pieza('M-130 306H150L166 322H-148Z', '#8a2f3c', 0) + raya('M-132 314H156', '#f3c14f', 2.4) },
    fija(mesa(130, '#fff4dc'), 26, PISO - 6), fija(FRUTAS, -10, PISO - 58, { o: entre([0, 4.7]) }), fija(canasta([PAN, PAN]), 66, PISO - 58, { e: 0.76 }),
    ...[0, 1, 2, 3].map((i) => ({ x: -20 + i * 22, y: [[4.77 + i * 0.045, 150], [4.83 + i * 0.045, PISO - 58, 'cae']], o: entre([4.77 + i * 0.045]), caja: [-12, -30, 24, 34], dibujo: PILA(5) })),
    { x: 0, y: 176, e: [[5.1, 0.4], [5.4, 1.2, 'llega'], [6, 1.5]], o: [[5.1, 0], [5.3, 0.9], [7, 1]], caja: [-190, -190, 380, 380], vive: 'late', nitidez: 0.6, dibujo: disco(0, 0, 180, '#fff4c4', 0.16) + disco(0, 0, 120, '#fff4c4', 0.2) },
    actor({ tunica: '#3f7a74', faja: '#f3c14f', larga: true, cubre: { tipo: 'velo', c: '#f0d9a0', cinta: '#c8421e' } }, { x: [[5.12, fuera], [5.29, 66, 'llega']], y: PISO - 2, lado: -1, o: entre([5.115]), actos: [[5, 'quieto'], [5.3, { torso: 9, cabeza: 16, brazoA: -46, codoA: -4, brazoB: -56, codoB: -4 }], [5.9, 'ora']] }),
    jesus({ x: 138, y: PISO + 2, e: 1.04, lado: -1, actos: [[4, 'quieto'], [4.4, { cabeza: 8 }], [4.9, 'quieto'], [5.08, 'habla'], [5.24, 'quieto'], [5.5, 'habla'], [5.74, 'ora']] }),
    pobre(0, -166, '#a08a68'), pobre(1, -114, '#8c7a6a', { cubre: { tipo: 'velo', c: '#b8a68a' } }),
    actor(ZAQUEO, { x: [[4.06, 28], [4.18, -10], [4.44, -10], [4.53, -62], [4.7, -62], [4.755, -30], [5.2, -30], [5.29, -4]], y: PISO + 10, e: BAJITO, postura: [[4, 'sentado'], [4.14, 'pie']], lado: [[4.42, 1], [4.45, -1], [4.7, -1], [4.73, 1]], actos: [[4, 'quieto'], [4.14, 'recibe'], [4.3, 'habla'], [4.44, 'lleva'], [4.54, 'pide'], [4.64, 'recibe'], [4.74, 'pide'], [4.94, 'recibe'], [5.1, { cabeza: -16 }], [5.28, 'clama'], [5.5, 'llora'], [5.76, 'abraza'], [6.2, 'clama']], pecho: [fija(MONEDAS, 24, -26, { e: 0.7, o: entre([4.44, 4.6]) })] }),
  ] }

  return libro(pantalla, {
    cielo: '#cbdc9f', hondo: '#29421a',
    cielos: [{ color: '#e6e8a8', o: [[1, 0], [1.6, 0.8], [3, 0.8], [3.4, 0], [5, 0], [5.4, 1]] }, { color: '#b4c48c', o: [[3.1, 0], [3.4, 1], [4, 0.8], [4.2, 0]] }],
    arriba: [
      { x: [[0, -90], [4, 70], [7, 110]], y: [[0, 116], [2, 92], [4, 120]], o: [[4.005, 1], [4.06, 0]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fffbd0', 0.3) + disco(0, 0, 58, '#fffbd0', 0.42) + disco(0, 0, 38, '#fffbd8') },
      ...[[-130, 78, 0.9], [96, 56, 0.8], [260, 92, 1], [-300, 66, 1]].map(([x, y, e]) => ({ x: [[0, x], [7, x + 60, 'recta']], y, e, o: [[4.005, 1], [4.06, 0]], caja: [-60, -34, 125, 56], dibujo: NUBE })),
    ],
    cuadros: [
      { en: [[0, 1.06]], ...calle }, { en: [[1.06, 4.06]], z: [[1.06, 0.96], [1.7, 1], [2.3, 1.03], [2.7, 1.03], [3, 1.06], [3.4, 1], [4.06, 1.02]], ...arbol }, { en: [[4.06, 7]], ...casaZ },
    ],
  })
}
