// Daniel y los leones, Daniel 6:10-23. La pieza de Daniel, el foso visto en corte, el rey que no duerme y el foso por dentro.
import { leon } from './animales.js'
import { GESTOS, angel } from './gente.js'
import { PISO, actor, afuera, deCortes, enTono, entre, fija, libro, suelos } from './libro.js'
import { CORONA, FRUTAS, cama, cantaro, lampara, mesa } from './objetos.js'
import { estrellas, luna } from './paisaje.js'
import { valor } from '../lib/escenario.js'
import { disco, mezcla, ovalo, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/hogar|casa/, 0.22], [/rodill/, 0.5], [/oró|oraba/, 0.8]],
  1: [[/rey/, 0.16], [/arrestar|mandó/, 0.2], [/llevado|trajeron/, 0.4], [/foso/, 0.56], [/rey/, 0.7]],
  2: [[/piedra/, 0.15], [/con su anillo/, 0.32], [/Daniel/, 0.54], [/volvió|palacio/, 0.74]],
  3: [[/temprano|rey/, 0.2], [/foso/, 0.4], [/voz|voces/, 0.6]],
  4: [[/voz|habló/, 0.2], [/ángel/, 0.42], [/fauces|boca/, 0.56]],
  5: [[/rey/, 0.2], [/sacado|sacar/, 0.52], [/rasguño|lesión/, 0.74]],
}
export const ritmo = (t) => (t > 5.28 && t < 5.52 ? 0.2 : 0.3)
export const cambios = [...deCortes(1.08, 2.62, 3.12, 4.1, 5.08), [1.42, 1.53]]

const DANIEL = { tunica: '#3f8f8a', faja: '#f3c14f', larga: true, pelo: '#d8d0c4', barba: '#d8d0c4', manto: '#efe2c0', orla: '#3f8f8a' }
const REY = { tunica: '#b23a55', faja: '#f4b942', larga: true, barba: '#2a1206', pelo: '#2a1206', manto: '#e8a23a', orla: '#fff0cc' }
const corona = [{ y: -36, caja: [-20, -20, 45, 30], dibujo: CORONA }]
const SIERVO = { tunica: '#c98a4a', faja: '#5a2408', barba: '#3a1a08', cubre: { tipo: 'paño', c: '#efe2c0', cinta: '#7a2a63' } }
const noche = enTono('#1d1148', 0.34)

// Una pared con una ventana en arco por la que se ve el cielo.
const pared = (W, c, x, y0 = 66) => {
  const a = -W, b = W, arco = `M${x - 48} 236V150Q${x - 46} 104 ${x} 102Q${x + 46} 104 ${x + 48} 150V236Z`
  return { caja: [a, y0 - 20, b - a, 260], dibujo: `<path d="M${a} ${y0}H${b}V300H${a}Z${arco}" fill="${c}" fill-rule="evenodd"/>` + raya(arco, mezcla(c, '#ffffff', 0.3), 7) + pieza(`M${x - 60} 234H${x + 60}V244H${x - 60}Z`, mezcla(c, '#ffffff', 0.35), 3) +
    pieza(`M${a} ${y0 - 8}H${b}V${y0 + 8}H${a}Z`, mezcla(c, '#2a0a20', 0.4), 3) + Array.from({ length: Math.ceil((b - a) / 46) }, (_, i) => disco(a + 20 + i * 46, y0, 6, mezcla(c, '#2a0a20', 0.62))).join('') +
    [[-150, 120], [-104, 190], [-20, 130], [-176, 230], [136, 200], [160, 118]].map(([p, q]) => raya(`M${p} ${q}h18m-8 9h16`, mezcla(c, '#2a0a20', 0.22), 3)).join('') }
}
const CIUDAD = (c) => pieza('M-52 236V214H-38V200H-22V212H-10V190Q0 176 10 190V206H24V196H38V216H52V236Z', c, 0)
const HOJA = pieza('M0 -66Q22 -66 46 -84V50H0Z', '#7a3b22', 2) + raya('M8 -54V44M22 -58V44M36 -66V44M2 -20H44M2 20H44', '#4a1f12', 2.4)

// El foso: la tierra cortada, con la boca arriba.
const ARRIBA = 172
const HUECO = 'M-40 172V200Q-146 206 -166 262V340H166V262Q146 206 40 200V172Z'
const tierra = (W) => ({ caja: [-W, 150, W * 2, 420], dibujo: `<path d="M${-W} ${ARRIBA}H-40V200Q-146 206 -166 262V326H166V262Q146 206 40 200V${ARRIBA}H${W}V560H${-W}Z" fill="#a8582f"/>` + raya(`M${-W} ${ARRIBA}H-42M42 ${ARRIBA}H${W}`, '#f0b45a', 5) + raya('M-41 174V200Q-146 206 -166 262V326H166V262Q146 206 41 200V174', '#7a3b22', 7) +
  [[-120, 190], [-180, 214], [96, 188], [186, 226], [-196, 290], [192, 300], [140, 196]].map(([x, y], i) => ovalo(x, y, 11 + (i % 3) * 4, 6, i % 2 ? '#8c4526' : '#c07040')).join('') })
const LOSA = pieza('M-62 0Q-66 -20 -44 -23Q0 -29 46 -22Q66 -18 62 0Z', '#c9a98c', 3) + raya('M-44 -15Q-10 -21 18 -17M10 -7Q30 -10 48 -7', '#8a6650', 2.4)
const SELLO = disco(0, 1.5, 7, '#000', 0.2) + disco(0, 0, 7, '#d8283c') + disco(0, 0, 4, '#f06a6a')

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = afuera(pantalla)

  // ── La pieza de Daniel, en la planta alta
  const dx = [[0, -116], [0.22, -36]]
  const hoja = (lado) => ({ x: 76 + lado * 47, y: 186, lado: [[0.22, -lado], [0.33, lado * 0.55, 'llega']], caja: [-4, -90, 56, 145], dibujo: HOJA })
  const pieza1 = [
    { x: 76, caja: [-52, 98, 104, 142], dibujo: `<path d="M-52 98H52V240H-52Z" fill="#f7b04a"/>` },
    { x: 76, o: [[0.6, 0], [0.8, 1]], caja: [-52, 98, 104, 142], dibujo: `<path d="M-52 98H52V240H-52Z" fill="#e8663a"/>` },
    { x: [[0.2, 48], [1.06, 108, 'recta']], y: [[0.2, 176], [0.6, 128, 'llega'], [1.06, 206, 'cae']], caja: [-24, -24, 48, 48], dibujo: disco(0, 0, 21, '#fff0b8', 0.5) + disco(0, 0, 14, '#fff6d8') },
    { x: 76, caja: [-52, 170, 104, 70], dibujo: CIUDAD('#9c3f5a') },
    pared(W, '#c9774f', 76), hoja(-1), hoja(1), suelo(4, 288, '#8c3f3a', '#c9774f'),
    fija(cantaro('#3f8f8a'), 146, PISO, { e: 0.8 }), lampara({ x: -146, y: PISO - 58, e: 0.9 }), fija(mesa(76, '#efe2c0'), -146, PISO),
    actor(DANIEL, { x: dx, postura: [[0, 'pie'], [0.4, 'rodillas']], actos: [[0, 'quieto'], [0.44, 'ora'], [0.62, 'clama'], [0.78, 'ora'], [0.92, 'clama']] }),
  ]

  // ── El foso en corte
  const chico = 0.66
  const bajaDaniel = [[1, ARRIBA], [1.41, ARRIBA], [1.45, ARRIBA - 12, 'llega'], [1.52, 322, 'cae'], [5.34, 322], [5.45, ARRIBA - 8], [5.5, ARRIBA]]
  const daniel = actor(DANIEL, { e: chico, y: bajaDaniel, x: [[1, -210], [1.3, -62], [1.41, -62], [1.45, 0, 'recta'], [5.44, 0], [5.5, -54]], paso: 44, sombra: 0,
    postura: [[1, 'pie'], [1.525, 'rodillas'], [5.316, 'pie']], lado: [[5.44, 1], [5.47, -1]],
    actos: [[1, 'quieto'], [1.4, 'teme'], [1.54, 'ora'], [5.3, 'clama', 0.04], [5.47, 'recibe', 0.04], [6.1, 'clama']] })
  const guardia = (x, claves) => actor(SIERVO, { x, y: ARRIBA, e: chico, paso: 44, actos: claves })
  const losaX = [[2, fuera], [2.13, 2, 'llega'], [5.21, 2], [5.29, 128]]
  const reyEn = { e: chico * 1.06, y: ARRIBA, paso: 46, enCabeza: corona }
  const enElFoso = [
    { caja: [-180, 150, 360, 200], dibujo: `<path d="${HUECO}" fill="#241043"/>` + ovalo(0, 326, 150, 12, '#4a2a66') },
    ...[leon({ x: [[1, -112], [1.3, -80], [1.52, -112], [1.7, -82], [2, -84]], y: 326, e: 0.62, ruge: true, cabeza: [[1.5, 0], [1.6, -8], [1.9, 4]], cola: [[1, 0], [1.3, 16], [1.6, -8], [2, 12]], o: entre([0, 3.6]) }),
      leon({ x: [[1, 104], [1.4, 116], [1.7, 84]], y: 326, lado: -1, e: 0.62, leona: true, cabeza: [[1.5, 6], [1.7, -6]], o: entre([0, 3.6]) }),
      leon({ x: -98, y: 326, e: 0.62, echado: true, o: entre([3.6]) }), leon({ x: 104, y: 326, e: 0.62, lado: -1, leona: true, echado: true, o: entre([3.6]) })].map(enTono('#241043', 0.2)),
    daniel,
    { caja: [-180, 190, 360, 160], o: [[2.08, 0], [2.2, 0.8], [5.21, 0.8], [5.3, 0]], dibujo: '<path d="M-40 196Q-146 206 -166 262V332H166V262Q146 206 40 196Z" fill="#160830"/>' },
    tierra(W),
    // La cuerda va de las manos del guardia a las de Daniel, y se acorta a medida que lo suben.
    { o: entre([5.33, 5.46]), caja: [-6, 100, 60, 80], dibujo: raya('M0 176L4 170L50 128', '#f3dca8', 3.4) },
    { y: (t) => valor(bajaDaniel, t) - 82, e: (t) => Math.max(0.02, (valor(bajaDaniel, t) - 82 - ARRIBA) / 70), o: entre([5.33, 5.46]), caja: [-4, -74, 8, 78], dibujo: raya('M0 0V-70', '#f3dca8', 3.4) },
    { x: losaX, y: ARRIBA + 5, g: [[2.1, 3], [2.14, 0]], o: entre([2, 5.75]), caja: [-70, -34, 140, 44], dibujo: LOSA, hijos: [[2.29, 8], [2.36, 34]].map(([t, x]) => ({ x, y: -21, o: [[t, 0], [t + 0.001, 1]], e: [[t, 1.8], [t + 0.03, 1, 'llega']], caja: [-12, -12, 24, 24], dibujo: SELLO })) },
    // Los que lo traen, corren la piedra y la vuelven a sacar.
    guardia([[1, -250], [1.3, -118], [1.7, -118], [1.76, -fuera]], [[1, 'lleva'], [1.36, 'recibe'], [1.5, 'quieto']]),
    { ...guardia([[2, fuera + 72], [2.13, 74, 'llega'], [2.16, 74], [2.22, 168], [5.08, 168], [5.17, 74], [5.21, 74], [5.29, 200], [5.33, 70], [5.7, 70], [5.9, 120]], [[1.9, 'quieto'], [2, 'recibe'], [2.14, 'quieto'], [5.15, 'recibe'], [5.31, 'pide', 0.03], [5.46, 'quieto'], [6.1, 'clama']]), lado: [[2.16, -1], [2.18, 1], [5.08, 1], [5.1, -1], [5.205, -1], [5.215, 1], [5.29, 1], [5.3, -1]] },
    actor(REY, { ...reyEn, x: [[1, 118], [2, 118], [2.18, 118], [2.225, 84], [2.43, 84], [2.48, 98]], lado: -1, o: entre([1, 2.7]), actos: [[1, 'quieto'], [1.18, 'señala'], [1.36, 'quieto'], [1.6, 'llama'], [1.76, 'clama'], [2.02, 'quieto'], [2.25, { brazoB: -50, codoB: 0, torso: 32, cabeza: 14 }, 0.04], [2.43, 'quieto', 0.03], [2.46, 'llora']] }),
    actor(REY, { ...reyEn, x: [[3.12, -220], [3.32, -74, 'llega'], [5.15, -74], [5.19, -122], [5.54, -122], [5.63, -98]], o: entre([3, 7.1]), postura: [[3, 'pie'], [3.362, 'rodillas'], [5.13, 'pie']],
      actos: [[3, { brazoA: 40, codoA: -70, brazoB: -50, codoB: -70, torso: 16 }], [3.38, 'pide'], [3.5, 'llama'], [3.72, 'clama'], [3.9, 'pide'], [5.12, 'clama'], [5.26, 'señala'], [5.44, 'recibe'], [5.66, 'abraza'], [6.1, 'clama']] }),
  ]

  // ── El palacio, de noche
  const cuarto = [
    { x: 84, caja: [-52, 98, 104, 142], dibujo: '<path d="M-52 98H52V240H-52Z" fill="#1c1350"/>' + estrellas(5, 16, [-46, 104, 92, 120]) },
    { x: [[2.62, 58], [3.12, 112, 'recta']], y: [[2.62, 190], [3.12, 128, 'recta']], caja: [-36, -36, 72, 72], dibujo: luna(17) },
    pared(W, '#6a3a78', 84), suelo(9, 288, '#3a1d5a', '#6a3a78'),
    ...[fija(cama('#b23a55'), -74, PISO, { lado: -1, e: 1.2 }), fija(mesa(84, '#d8c8e0'), 92), fija(FRUTAS, 92, PISO - 53, { e: 0.9 })].map(noche),
    // Da vueltas en la cama, y al final se sienta.
    noche(actor(REY, { x: -8, y: PISO - 26, g: -90, sombra: 0, manto: undefined, lado: 1, o: entre([0, 2.86]), actos: [[2.6, 'quieto'], [2.76, { brazoA: -60, codoA: -90 }]], pose: { cabeza: [[2.68, 0], [2.74, -14], [2.8, 6], [2.86, -10]] } })),
    noche(actor(REY, { x: -14, y: PISO + 4, postura: 'suelo', manto: undefined, o: entre([2.86]), actos: [[2.86, 'quieto'], [2.9, 'llora']] })),
  ]

  // ── El foso por dentro
  const F = 316
  const dentro = [
    { caja: [-W, 60, W * 2, 300], dibujo: `<path d="M${-W} 96Q-150 60 -40 74H40Q150 60 ${W} 96V340H${-W}Z" fill="#3a1d66"/><path d="M-40 74H40L112 316H-112Z" fill="#ffe9a8" opacity=".14"/>` + [[-150, 130], [-96, 100], [120, 116], [160, 170], [-176, 200]].map(([x, y]) => raya(`M${x} ${y}q14 -8 28 0M${x + 10} ${y + 12}q12 -6 22 0`, '#5a3490', 4)).join('') },
    angel({ x: 58, y: [[4.295, 190], [4.41, 284, 'llega'], [5, 280]], lado: 1, e: 1.12, sombra: 0, o: [[4.295, 0], [4.37, 1]], alas: [[4.295, 20], [4.42, 0], [4.7, 12], [5, 2]], pose: { brazoB: [[4.36, -40], [4.48, -62]], codoB: -10, brazoA: -34, codoA: -20, cabeza: 14 } }),
    { ...suelo(12, 304, '#2a1450', '#5a3490') },
    actor(DANIEL, { x: -20, y: F - 10, postura: 'suelo', actos: [[4, 'habla'], [4.26, 'recibe'], [4.6, 'ora'], [4.84, 'recibe']], pose: { cabeza: [[4.1, -16], [4.3, -8], [4.6, -20]] } }),
    ...[[-122, 1, false], [136, -1, true]].flatMap(([x, lado, leona]) => [
      leon({ x, y: F, e: 0.92, lado, leona, ruge: true, cabeza: [[4.1, 4], [4.3, -8], [4.46, 10]], cola: [[4.1, 0], [4.3, 14]], o: entre([0, 4.5]) }),
      leon({ x: x * 1.04, y: F, e: 1, lado, leona, echado: true, cabeza: [[4.5, -10], [4.64, 10], [5, 14]], cola: [[4.5, 0], [4.8, 12], [5.1, 0]], o: entre([4.5]) })]),
  ]

  return libro(pantalla, {
    cielo: '#5d2b89', hondo: '#2d104a',
    cielos: [{ color: '#2a1250', o: [[2, 0], [2.6, 1], [3.05, 1], [3.4, 0]] }, { color: '#8a3f7e', o: [[3.1, 0], [3.4, 1], [4, 1], [4.12, 0], [5.02, 0], [5.2, 1], [7, 1]] }],
    arriba: [
      { o: [[2.4, 0], [2.7, 1], [3.05, 1], [3.3, 0]], caja: [-W, -20, W * 2, 200], dibujo: estrellas(3, 40, [-W, -10, W * 2, 110]) },
      { x: -70, y: [[3.1, 220], [4, 130], [5.08, 130], [6, 96], [7, 84]], o: [[3.1, 0], [3.3, 1], [4, 1], [4.05, 0], [5.03, 0], [5.15, 1]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 84, '#ffd873', 0.16) + disco(0, 0, 60, '#ffd873', 0.24) + disco(0, 0, 38, '#ffd873') },
    ],
    cuadros: [
      { en: [[0, 1.08]], suelo: pieza1 },
      { en: [[1.08, 2.62], [3.12, 4.1], [5.08, 7]], z: [[1.08, 0.98], [1.6, 1], [2.6, 1.04], [3.12, 1], [4.05, 1.06], [5.08, 1], [7, 1.02]], suelo: enElFoso },
      { en: [[2.62, 3.12]], suelo: cuarto },
      { en: [[4.1, 5.08]], suelo: dentro },
    ],
  })
}
