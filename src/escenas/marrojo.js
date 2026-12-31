// El mar se abre, Éxodo 14:10-31. El campamento con el ejército atrás, el mar que se parte, el paso entre los muros de agua y la otra orilla.
import { caballo } from './animales.js'
import { multitud, persona } from './gente.js'
import { valor } from '../lib/escenario.js'
import { PISO, actor, deCortes, derecho, entre, fija, libro, sembrado, suelos } from './libro.js'
import { VARA } from './objetos.js'
import { nubarron, oleaje, rayos, roca } from './paisaje.js'
import { aplanar, disco, ovalo, parte, pieza, raya, tenir } from './papel.js'

export const hitos = {
  0: [[/Faraón|a lo lejos/, 0.3], [/egipcio/i, 0.54], [/miedo|temieron/, 0.74]],
  1: [[/Moisés/, 0.14]],
  2: [[/No tem/i, 0.16], [/salvará|salud/, 0.44], [/no los volverán|nunca más/, 0.7], [/peleará/, 0.82]],
  3: [[/extendió/, 0.16], [/sendero|retirase/, 0.4], [/secó|divididas/, 0.58], [/fondo|entraron/, 0.76]],
  4: [[/así|sobre la mar/, 0.14], [/regresó|volvió/, 0.24], [/amanecía/, 0.245], [/huir|iban hacia/, 0.42], [/los hizo|derribó/, 0.475], [/ahogar|en medio/, 0.6], [/sendero|volvieron las aguas/, 0.7]],
  5: [[/cruzó|fueron/, 0.16], [/salvó/, 0.42], [/orilla/, 0.64], [/creyeron/, 0.92]],
}
export const ritmo = () => 0.3
export const cambios = [...deCortes(3.08, 3.66, 4.06, 4.3, 5.08), [4.48, 4.58]]

const MOISES = { tunica: '#f0e2c0', faja: '#a8482a', larga: true, pelo: '#d8d0c4', barba: '#d8d0c4', manto: '#b8502e', orla: '#f5d556' }
const ARENA = '#dba552', AGUA = '#1f8f86', HONDA = '#0f6a68', ESPUMA = '#b4ecd4'
// Un carro egipcio de una pieza: caballo, rueda, conductor y lanza.
const CARRO = (() => {
  const jinete = aplanar(persona({ x: -96, y: -26, e: 0.86, tunica: '#fff4dc', faja: '#c8421e', sombra: 0, cubre: { tipo: 'nemes', c: '#2f6f9a' }, pose: { brazoA: -70, codoA: -10, brazoB: -80, codoB: -6 } }))
  return raya('M-86 -44L30 -66', '#6b3410', 5) + jinete + raya('M-116 -24L-104 -150', '#6b3410', 4) + pieza('M-104 -166L-98 -146H-109Z', '#f0e2c0', 0) + pieza('M-128 -22Q-126 -66 -100 -68L-66 -58V-20Z', '#c8421e', 3) + raya('M-122 -30L-72 -28M-112 -58L-74 -50', '#f5d556', 4) +
    disco(-94, -20, 24, '#6b3410') + disco(-94, -20, 18, '#dba552') + raya('M-94 -38V-2M-112 -20H-76M-107 -33L-81 -7M-81 -33L-107 -7', '#6b3410', 3.4) + disco(-94, -20, 5, '#6b3410') + aplanar(caballo({ x: 30, riendas: '#f5d556', c: '#5a2c12' }))
})()
const tropa = (n, paso) => Array.from({ length: n }, (_, i) => parte(CARRO, -i * paso, (i % 2) * -10)).join('')
const PEZ = (c) => pieza('M-16 0Q-4 -11 12 -2L22 -10V10L12 3Q-4 12 -16 0Z', c, 0) + disco(-8, -1.5, 1.6, '#062a20')
const rueda = disco(0, 0, 24, '#6b3410') + disco(0, 0, 18, ARENA) + raya('M0 -18V18M-18 0H18M-13 -13L13 13M13 -13L-13 13', '#6b3410', 3.4) + disco(0, 0, 5, '#6b3410')

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla)
  
  const moises = ({ actos, brazo, codo = -8, giro = 6, ...r }) => { const pose = { brazoB: brazo, codoB: codo }; return actor(MOISES, { actos, pose, manoB: [{ y: 22, g: derecho(giro, { brazo, codo }), caja: [-10, -80, 20, 150], dibujo: VARA }], ...r }) }
  // La misma gente en distintos momentos: cambia de gesto con un saltito.
  const gente = (semilla, n, paso, x, y, momentos) => momentos.map(([a, b, mas]) => ({ ...multitud(semilla, n, paso, { niños: 0.18, ...mas }), x, y: [[a, y], [a + 0.02, y - 7, 'llega'], [a + 0.05, y, 'cae']], o: entre([a, b]) }))

  // ── El campamento
  const lejano = tenir(tropa(9, 270), '#7a3d2a', 0.35)
  const polvo = (x) => [disco(x, 0, 26, '#e8bd78', 0.55), disco(x + 34, 6, 20, '#e8bd78', 0.5), disco(x - 32, 8, 22, '#e8bd78', 0.5)].join('')
  // Lo que recuerdan de Egipto: las pirámides y ellos acarreando ladrillos.
  const LADRILLOS = pieza('M-16 -2V-14H0V-2ZM1 -2V-14H17V-2ZM-8 -15V-27H8V-15Z', '#c8663a', 0)
  const esclavo = (x, tunica) => parte(aplanar(persona({ x: 0, y: 0, tunica, faja: '#5a2408', sombra: 0, pose: { torso: 22, cabeza: 22, brazoA: -44, codoA: -40, brazoB: -52, codoB: -34, piernaA: 18, piernaB: -16 }, pecho: [{ x: 26, y: -14, dibujo: LADRILLOS }] })), x, 44, 0, 0.46)
  const egipto = { x: -46, y: [[1.4, 116], [1.455, 98, 'llega']], e: [[1.4, 0.3], [1.455, 1, 'llega']], o: [[1.39, 0], [1.42, 1], [2.01, 1], [2.06, 0]], caja: [-150, -90, 310, 190], dibujo:
    `<g fill="#f6e6bd">${[[-92, 10, 40], [-48, -22, 48], [10, -30, 50], [64, -14, 46], [98, 16, 34], [40, 26, 46], [-20, 28, 46], [-66, 30, 38], [4, 76, 10], [-6, 92, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` + disco(74, -28, 13, '#f0a83e') +
    `<path d="M-104 44L-50 -40L4 44Z" fill="#dba552"/><path d="M-50 -40L4 44H-30Z" fill="#b8803e"/><path d="M-10 44L30 -14L70 44Z" fill="#dba552"/><path d="M30 -14L70 44H44Z" fill="#b8803e"/><path d="M-112 43H112V48H-112Z" fill="#c48a42"/>` + esclavo(-74, '#8a5a3a') + esclavo(-14, '#6d7a4c') + esclavo(48, '#a8482a') }
  const campamento = {
    lejos: [suelo(3, 236, '#a8703a', '#dba552', { alto: 18, cada: 160 })],
    medio: [
      { x: [[0, -330], [0.27, -166], [0.52, -128], [3.1, -112, 'recta']], y: [[0, 254], [3, 258]], e: [[0, 0.2], [0.27, 0.26], [0.52, 0.34], [3, 0.38]], nitidez: 0.6, caja: [-2400, -190, 2510, 210], dibujo: lejano, hijos: [{ y: 0, vive: 'late', caja: [-2400, -40, 2500, 80], dibujo: Array.from({ length: 9 }, (_, i) => polvo(-60 - i * 270)).join('') }] },
      suelo(8, 266, '#c48a42', '#eec078', { alto: 7 }),
    ],
    suelo: [
      suelo(14, 286, ARENA, '#f6d490'), { caja: [-W, 262, W * 2, 60], dibujo: sembrado(6, -W, W, PISO + 4, ['#a8703a', '#8f7a34'], { libre: (x) => Math.abs(x) > 170 }) },
      fija(roca(0, 0, 2.6, '#a8703a'), 132, PISO + 2),
      ...gente(12, 6, 34, -14, PISO, [[0, 0.62, { mira: -1, gestos: ['quieto'] }], [0.62, 1.06, { mira: -1, gestos: ['clama', 'teme'] }], [1.06, 1.4, { mira: 1, gestos: ['señala', 'recibe'] }], [1.4, 1.9, { mira: 1, gestos: ['llora', 'pide'] }], [1.9, 2.08, { mira: 1, gestos: ['clama', 'señala'] }], [2.08, 2.47, { mira: 1, gestos: ['ora', 'quieto'] }], [2.47, 2.73, { mira: -1, gestos: ['señala', 'quieto'] }], [2.73, 9, { mira: 1, gestos: ['clama', 'ora'] }]].map(([a, b, m]) => [a, b, { ...m, gestos: m.gestos.map((g) => (g === 'quieto' ? 'lleva' : g)) }])),
      egipto,
      moises({ x: 132, y: PISO - 44, lado: [[0, 1], [0.63, 1], [0.67, -1]], e: 1, brazo: [[0, -30], [2.1, -30], [2.3, -128, 'llega'], [3.1, -124]], giro: [[0, 4], [2.3, 12]], actos: [[0, 'quieto'], [1.3, 'recibe'], [1.7, 'quieto'], [2.1, 'llama'], [2.5, 'recibe'], [2.8, 'clama']] }),
    ],
  }

  // ── El mar se parte. El paso queda un poco a la derecha.
  const M = 34
  const orla = Array.from({ length: Math.ceil(W * 1.3 / 60) }, (_, i) => `T${130 + i * 60} 100`).join('')
  const mitad = (lado) => ({
    x: [[3.2, M + lado * 2], [3.4, M + lado * 74], [3.58, M + lado * 92]], y: [[3.2, 74], [3.42, 10], [3.6, 0]], lado, caja: [-6, 60, W * 1.4, 420],
    dibujo: `<path d="M0 420Q26 300 8 206Q-6 142 26 104Q44 84 70 100${orla}V420Z" fill="${AGUA}"/><path d="M0 420Q26 300 8 206Q-6 142 26 104Q58 150 44 214Q64 310 40 420Z" fill="${HONDA}" opacity=".7"/>` + raya('M4 380Q24 300 8 206Q-6 142 26 104Q44 84 70 100' + orla, ESPUMA, 6) +
      raya('M70 150q20 -10 40 0t40 0M120 210q20 -10 40 0t40 0M60 260q16 -8 32 0t32 0', ESPUMA, 3.4, 0.4) + parte(PEZ('#0c5450'), 120, 180) + parte(PEZ('#0c5450'), 190, 250, 0, 0.8, -1),
  })
  const viento = [[-40, 120, 0], [20, 160, 0.03], [-10, 208, 0.05]].map(([x, y, d]) => ({ x: [[3.18 + d, 260 + x], [3.62, -260 + x, 'recta']], y, o: [[3.18 + d, 0], [3.24 + d, 0.8], [3.54, 0.8], [3.6, 0]], caja: [-70, -20, 150, 40], dibujo: raya('M70 0H-20Q-46 0 -46 -12Q-44 -20 -34 -16M60 12H-40', '#e6fbf1', 4, 0.75) }))
  const parte1 = [
    { caja: [-W, 180, W * 2, 380], dibujo: `<path d="M${-W} 226H${W}V560H${-W}Z" fill="#c9924a"/><path d="M${M - 20} 226H${M + 20}L${M + 190} 560H${M - 190}Z" fill="#efc67c"/>` + ovalo(M, 226, 60, 5, '#fff0b8', 0.7) },
    { x: M, y: 224, o: [[3.36, 0], [3.56, 0.9]], caja: [-150, -150, 300, 300], dibujo: disco(0, 0, 74, '#ffe9a8', 0.25) + disco(0, 0, 46, '#ffe9a8', 0.5) },
    mitad(-1), mitad(1), ...viento, fija(roca(0, 0, 3, '#8f5a2c'), -112, PISO + 10),
    moises({ x: -112, y: PISO - 40, brazo: [[3.1, -60], [3.18, -112, 'llega'], [3.6, -112]], giro: [[3.1, 10], [3.18, 52]], actos: [[3.1, 'quieto'], [3.4, 'clama']] }),
  ]

  // ── Entre los muros de agua
  const pez = (x, y, a, b, e = 1, c = '#0c5450') => ({ x: [[3.6, x], [5.1, x + (b - a), 'recta']], y: [[3.6, y], [4, y - 8], [4.5, y + 6], [5, y]], lado: b > a ? -1 : 1, e, caja: [-24, -16, 50, 32], dibujo: PEZ(c) })
  const pueblo = [[3.6, -190], [4.06, 46, 'recta'], [4.2, 420]]
  const carros = [[4.3, -260], [4.42, 20, 'llega'], [4.46, 24], [4.56, -30]]
  const crestas = Math.ceil((W * 4) / 80)
  const OLA = `M${W + 20 - crestas * 80} 60${'q20 -14 40 0t40 0'.repeat(crestas)}Q${W + 130} 66 ${W + 176} 140Q${W + 130} 118 ${W + 104} 156Q${W + 90} 200 ${W + 150} 232Q${W + 110} 300 ${W + 200} 560H${W + 20 - crestas * 80}Z`
  const paso = {
    medio: [
      { ...oleaje({ semilla: 5, desde: -W, hasta: W, y: 104, alto: 12, cada: 74, c: AGUA, borde: ESPUMA }), o: entre([0, 4.6]) },
      { caja: [-W, 100, W * 2, 200], dibujo: `<path d="M${-W} 190Q-100 170 0 190T${W} 186V300H${-W}Z" fill="${HONDA}" opacity=".55"/>` + raya('M-150 140q18 -9 36 0t36 0M20 156q18 -9 36 0t36 0M-70 214q18 -9 36 0t36 0M90 206q18 -9 36 0t36 0', ESPUMA, 3.4, 0.35) },
      pez(-110, 150, 0, 120), pez(60, 176, 0, -90, 1.2), pez(120, 134, 0, -120, 0.8, '#f5d556'), pez(-40, 212, 0, 80, 0.9, '#e8895a'),
    ],
    suelo: [
      suelo(17, 280, '#e6b869', '#fbe0a0'), { caja: [-W, 270, W * 2, 60], dibujo: [[-150, 1.2], [-70, 0.7], [16, 0.9], [96, 1.3], [168, 0.8]].map(([x, s]) => roca(x, 296, s, '#b8803e') + ovalo(x + 34, 304, 9, 3, '#fff0cc', 0.8)).join('') },
      { ...multitud(31, 8, 42, { mira: 1, carga: true, niños: 0.2 }), x: pueblo, y: (t) => PISO - Math.abs(Math.sin(t * 46)) * 3, o: entre([0, 4.2]) },
      { x: carros, y: (t) => PISO + 2 - Math.abs(Math.sin(t * 60)) * 5, e: 0.78, lado: [[4.43, 1], [4.46, -1]], o: entre([4.2, 4.6]), nitidez: 0.8, caja: [-820, -190, 940, 210], dibujo: tropa(3, 280) },
      // Vuelve el agua: entra una ola, tapa todo y después baja hasta quedar mar.
      { x: [[4.44, -W * 2 - 260], [4.58, 0, 'suave']], y: [[4.58, 0], [4.74, 56], [4.86, 48], [5, 54]], o: entre([4.4]), nitidez: 0.8, caja: [-W * 3, 40, W * 4 + 220, 540], dibujo: pieza(OLA, AGUA, 0) + raya(OLA.slice(0, OLA.indexOf('Q' + (W + 110))), ESPUMA, 8) + Array.from({ length: 16 }, (_, i) => raya(`M${-W * 1.2 + i * W * 0.17} ${110 + (i * 53) % 150}q20 -10 40 0t40 0`, ESPUMA, 4, 0.45)).join('') },
      { x: [[4.7, -60], [5.1, -40]], y: [[4.7, 190], [4.8, 134, 'llega'], [4.94, 140], [5.1, 134]], g: [[4.7, -30], [5.1, 20]], o: entre([4.7]), e: 0.8, caja: [-26, -26, 52, 52], dibujo: rueda },
      { ...oleaje({ semilla: 21, desde: -W, hasta: W, y: 150, alto: 9, cada: 80, c: HONDA, borde: ESPUMA }), y: [[4.68, 200], [4.82, 0, 'llega'], [4.96, 6], [5.1, 0]], o: entre([4.68]) },
    ],
  }

  // ── La otra orilla
  const rizo = 'T' + Array.from({ length: Math.ceil(W / 50) }, (_, i) => `${90 + i * 50} 128`).join('T')
  const orilla = {
    medio: [
      { ...oleaje({ semilla: 9, desde: -W, hasta: W, y: 226, alto: 7, cada: 60, c: AGUA, borde: ESPUMA }) },
      ...[-1, 1].map((l) => ({ x: l * 60, y: [[4.12, 0], [4.28, 120]], lado: l, o: entre([0, 4.3]), caja: [0, 90, W + 60, 160], dibujo: `<path d="M10 240Q24 190 10 150Q12 116 40 128${rizo}V240Z" fill="${HONDA}"/>` + raya('M10 236Q24 190 10 150Q12 116 40 128' + rizo, ESPUMA, 5) })),
    ],
    suelo: [
      suelo(25, 270, '#e6b869', ESPUMA, { alto: 6 }), { caja: [-W, 270, W * 2, 60], dibujo: sembrado(19, -W, W, PISO + 6, ['#b8803e', '#a88a3a'], { libre: (x) => Math.abs(x) > 175 }) },
      fija(rueda, -150, 272, { g: 20, e: [[5, 0.8], [7, 0.8]], o: entre([5]) }), fija(raya('M-40 0L30 -6', '#6b3410', 5) + pieza('M30 -12L48 -7L31 0Z', '#f0e2c0', 0), -108, 284, { o: entre([5]) }),
      fija(roca(0, 0, 2.4, '#b8803e'), 134, PISO + 4),
      ...gente(77, 7, 37, -58, PISO + 6, [[0, 5.32, { mira: -1, carga: true }], [5.32, 5.74, { mira: 1, gestos: ['clama', 'recibe'] }], [5.74, 6.2, { mira: 1, gestos: ['ora'] }], [6.2, 9, { mira: 1, gestos: ['clama', 'llama'] }]]),
      moises({ x: 134, y: PISO - 34, lado: -1, brazo: [[4.06, -50], [4.13, -112, 'llega'], [4.3, -112], [5.1, -40], [5.7, -40], [5.86, -130]], giro: [[4.06, 6], [4.13, 46], [5.1, 4]], actos: [[4, 'quieto'], [5.4, 'recibe'], [5.86, 'clama']] }),
    ],
  }

  const sol = { x: [[0, -70], [2, -30], [3, 40], [3.06, 40], [4.05, -60], [7, 40]], y: [[0, 120], [2.6, 90], [3.06, 90], [3.2, 260], [4.06, 230], [4.4, 180], [5.1, 150], [6, 124]] }
  const nube = (x, y, e, c, o) => ({ x, y, e, o, caja: [-130, -90, 270, 130], dibujo: nubarron(c) })
  return libro(pantalla, {
    cielo: '#0f5240', hondo: '#062a20',
    cielos: [{ color: '#0a3140', o: [[3, 0], [3.3, 1], [3.9, 0.9], [4.1, 0]] }, { color: '#1f6e5a', o: [[4, 0], [4.2, 1], [4.4, 0.4], [5, 0.4], [5.3, 1]] }],
    arriba: [
      { ...sol, o: [[2.2, 0], [2.6, 0.5], [3.01, 0.5], [3.08, 0], [5.2, 0], [5.6, 0.3], [6.5, 0.28]], g: [[2, 0], [7, 30, 'recta']], caja: [-420, -420, 840, 840], nitidez: 0.5, dibujo: `<defs><radialGradient id="marrojo-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="225"><stop offset=".1" stop-color="#f5d556"/><stop offset="1" stop-color="#f5d556" stop-opacity="0"/></radialGradient></defs><g fill="url(#marrojo-luz)">${rayos(14, 420)}</g>` },
      { ...sol, caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#f5d556', 0.14) + disco(0, 0, 58, '#f5d556', 0.22) + disco(0, 0, 38, '#f9e28a') },
      nube([[3, 300], [3.3, 110]], 70, 0.8, '#0c4a52', [[3, 0], [3.15, 1], [4.01, 1], [4.06, 0]]), nube([[3, -300], [3.3, -120]], 96, 0.9, '#0b4048', [[3, 0], [3.15, 1], [4.01, 1], [4.06, 0]]),
    ],
    cuadros: [
      { en: [[0, 3.08]], z: [[0, 0.96], [0.6, 1.03], [1.06, 1.03], [1.2, 1.06], [1.9, 1], [2.1, 1.08], [2.3, 1.13], [2.5, 1.02], [2.72, 1.02], [2.86, 1.12], [3.08, 1.14]], ...campamento },
      { en: [[3.08, 3.66]], suelo: parte1 },
      { en: [[3.66, 4.06], [4.3, 5.08]], ...paso },
      { en: [[4.06, 4.3], [5.08, 7]], ...orilla },
    ],
  })
}
