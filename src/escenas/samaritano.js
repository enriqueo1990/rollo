// El buen samaritano, Lucas 10:29-37. El maestro de la ley que pregunta, el camino de Jericó y el alojamiento.
import { burro } from './animales.js'
import { multitud } from './gente.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, sembrado, suelos } from './libro.js'
import { jesus } from './maestro.js'
import { CAYADO, MONEDA, cama, cantaro, casa, costal, vasija } from './objetos.js'
import { NUBE, cipres, olivo, palmera, roca } from './paisaje.js'
import { aplanar, disco, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/prójimo/, 0.3], [/respond/, 0.37], [/ocasión/, 0.4], [/Jerusal/, 0.57], [/ladrones/, 0.76]],
  1: [[/sacerdote/, 0.26], [/un lado/, 0.38], [/levita/i, 0.62], [/verlo|viéndole/, 0.78]],
  2: [[/acercó|viéndole/, 0.28], [/compadec|misericordia/, 0.4], [/curó|vendó/, 0.58], [/cabalgadura/, 0.8], [/mesón/, 0.95]],
  3: [[/dos monedas|dos denarios/, 0.3], [/cuíd/i, 0.6], [/cuando vuelva/, 0.94]],
  4: [[/tres/, 0.2], [/ladrones/, 0.46], [/compadeció|misericordia/, 0.74]],
}
export const ritmo = () => 0.3
export const cambios = [...deCortes(0.46, 2.86, 4.08), [0.665, 0.75]]

const MAESTRO = { tunica: '#3f6f7a', faja: '#f3c14f', larga: true, barba: '#4a2410', pelo: '#4a2410', manto: '#fff0cc', orla: '#3f6f7a', cubre: { tipo: 'turbante', c: '#fff0cc', cinta: '#3f6f7a' } }
const HERIDO = { tunica: '#e9dcb8', faja: '#a8682a', barba: '#3a1a08', pelo: '#3a1a08' }
const LADRON = { tunica: '#4a3028', faja: '#1c0a02', larga: false, barba: '#1c0a02', pelo: '#1c0a02', cubre: { tipo: 'paño', c: '#6b2618', cinta: '#1c0a02' } }
const SACERDOTE = { tunica: '#fffaf0', faja: '#8a2f3c', larga: true, pelo: '#d8d0c4', barba: '#d8d0c4', manto: '#6d4a8c', orla: '#f3c14f', cubre: { tipo: 'turbante', c: '#fffaf0', cinta: '#f3c14f' } }
const LEVITA = { tunica: '#f3e6c4', faja: '#3f5f96', larga: true, pelo: '#3a1a08', barba: '#3a1a08', cubre: { tipo: 'turbante', c: '#f3e6c4', cinta: '#3f5f96' } }
const SAMARITANO = { tunica: '#a8382a', faja: '#fff0cc', larga: true, piel: '#8a4b29', pelo: '#1c0a02', barba: '#1c0a02', cubre: { tipo: 'paño', c: '#6f8a3a', cinta: '#fff0cc' } }
const VENDAS = raya('M-16 -26Q0 -20 16 -27M-17 -20Q0 -14 17 -21', '#fffaf0', 5)
// Las manos abajo, sobre las heridas.
const CURA = { torso: 24, cabeza: 22, brazoA: -48, codoA: -8, brazoB: -58, codoB: -4 }
const VENDA = raya('M-14 -28Q0 -24 14 -30', '#fffaf0', 6)

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = afuera(pantalla)
  // ── La pregunta
  const tres = [SACERDOTE, LEVITA, SAMARITANO].map((q, i) => ({ x: -100 + i * 66, y: [[4.09 + i * 0.02, 250], [4.15 + i * 0.02, 150, 'llega']], e: i === 2 ? [[4.62, 0.62], [4.74, 0.8, 'llega'], [5, 0.8]] : 0.62, o: [[4.09 + i * 0.02, 0], [4.14 + i * 0.02, 1], ...(i === 2 ? [[4.92, 1], [4.98, 0]] : [[4.61, 1], [4.7, 0]])], caja: [-70, -160, 140, 180], dibujo: disco(0, -64, i === 2 ? 74 : 0, '#fff6d2', 0.6) + aplanar(actor(q, { y: 0, sombra: 0, actos: [[0, i === 2 ? 'recibe' : 'quieto']] })) }))
  const pregunta = {
    lejos: [suelo(3, 226, '#e89a2c', '#ffd873', { alto: 18, cada: 160 })], medio: [suelo(4, 258, '#cf7a24', '#f6b04a', { alto: 7 }), fija(cipres(0, 0, 0.62) + cipres(26, 2, 0.5), 128, 262), fija(olivo(0, 0, 0.9), -190, 264)],
    suelo: [suelo(5, 286, '#b05a1c', '#e8953c'), { ...multitud(17, 3, 40, { mira: 1, niños: 0 }), x: -146, y: PISO - 6, o: entre([0, 4]) },
      jesus({ x: 96, y: PISO, e: 1.06, lado: -1, actos: [[0, 'quieto'], [0.3, 'habla'], [0.38, 'recibe'], [4, 'quieto'], [4.12, 'señala'], [4.4, 'recibe'], [4.66, 'quieto'], [4.78, 'habla'], [4.9, 'señala'], [5.7, 'recibe']] }), ...tres,
      actor(MAESTRO, { x: [[0, -60], [0.1, -14], [4.86, -14], [5.1, -14], [5.5, -92]], lado: [[5, 1], [5.06, -1]], actos: [[0, 'quieto'], [0.12, 'señala'], [0.22, 'pide'], [0.34, 'habla'], [0.42, 'quieto'], [4.1, { brazoA: -30, codoA: -112, cabeza: -10 }], [4.56, 'habla'], [4.66, 'llama'], [4.84, { cabeza: 14 }], [5.1, 'quieto'], [5.44, 'recibe'], [5.7, { brazoA: -60, codoA: -10, brazoB: -70, codoB: -6, torso: 8, cabeza: 12 }]] }),
      // «Haz tú lo mismo»: va y ayuda a uno que está en el suelo.
      actor({ tunica: '#8d7a5a', faja: '#5a3a1a', pelo: '#cfc6b8', barba: '#cfc6b8' }, { x: [[4, -152], [5.7, -152], [5.9, -140]], postura: [[4, 'suelo'], [5.84, 'pie']], o: entre([4]), actos: [[4, 'quieto'], [5.4, 'pide'], [5.9, 'recibe']] }),
    ],
  }

  // ── El camino: piedras altas a los dos lados
  const hx = [[0.5, -210], [0.66, 0]]
  const polvo = [[-34, -30, 26], [20, -52, 30], [44, -18, 24], [-8, -8, 28], [-46, -62, 20], [12, -90, 22]].map(([x, y, r], i) => ({ x: 6 + x, y: PISO + y, e: [[0.67, 0.2], [0.7, 1.1, 'llega'], [0.76, 1], [0.84, 1.3]], g: [[0.67, 0], [0.84, i % 2 ? 40 : -40]], o: [[0.67, 0], [0.69, 0.95], [0.77, 0.95], [0.84, 0]], caja: [-r - 4, -r - 4, r * 2 + 8, r * 2 + 8], dibujo: disco(0, 0, r, '#e9b069') + disco(-r * 0.3, -r * 0.3, r * 0.5, '#f6cb8c') }))
  const ladron = (d, lado) => actor(LADRON, { x: [[0.6, lado * 150], [0.69, lado * 34, 'llega'], [0.8, lado * 34], [0.97, lado * fuera]], lado: [[0.78, -lado], [0.81, lado]], o: entre([0.58, 1]), actos: [[0.5, { torso: 20 }], [0.62, 'clama', 0.05], [0.7, 'señala', 0.03], [0.73, 'clama', 0.03], [0.77, 'lleva']], pecho: d ? [{ x: 24, y: -20, e: 0.6, o: entre([0.77]), caja: [-32, -70, 64, 80], dibujo: costal('#c98a52') }] : [{ x: 22, y: -26, o: entre([0.77]), caja: [-24, -18, 48, 34], dibujo: pieza('M-18 -8Q0 -14 20 -8V10Q0 15 -18 10Z', '#6f8a3a', 1.6) }] })
  const tirado = (mas, o) => ({ ...actor(HERIDO, { x: 74, y: PISO + 2, g: -86, sombra: 0, pose: { brazoA: 24, codoA: -40, brazoB: -150, codoB: -30, piernaA: -14, piernaB: 6, cabeza: 4 }, pecho: [{ caja: [-24, -60, 48, 90], dibujo: raya('M-19 18L-14 11L-10 20L-4 13L2 22L8 14L14 21L19 15', '#a8682a', 2) }, ...mas] }), o })
  // Lo ve, se corre al otro lado del camino y sigue: pasa por detrás de las piedras y del herido.
  const pasa = (quien, a, ve, sigue, b, extra = {}, brazo = 'brazoA') => actor(quien, { x: [[a, -fuera], [a + 0.08, -138], [ve, -112], [ve + 0.04, -112], [sigue, 4], [b, fuera]], y: [[ve + 0.04, PISO], [ve + 0.1, PISO - 18]], o: entre([a, b]), actos: [[a, 'quieto'], [ve - 0.02, { torso: 12, cabeza: 14 }, 0.04], [ve + 0.05, { torso: -8, cabeza: -10, [brazo]: -70, [brazo.replace('brazo', 'codo')]: -50 }, 0.04], [ve + 0.12, { cabeza: -16, [brazo]: -30, [brazo.replace('brazo', 'codo')]: -80 }]], ...extra })
  const bx = [[2, -fuera - 90], [2.26, -204, 'llega'], [2.3, -204], [2.38, -172], [2.68, -172], [2.72, -104], [2.76, -104], [2.88, 10]]
  const andar = { vaiven: (t) => (t < 2.24 || t > 2.76 ? Math.sin(t * 95) * 0.8 : 0) }
  const camino = {
    lejos: [suelo(6, 214, '#e08a2a', '#ffcf6a', { alto: 26, cada: 130 })],
    medio: [{ ...suelo(7, 250, '#c06a20', '#eda044', { alto: 14, cada: 120, encima: roca(-150, 262, 3.4, '#a8561c') + roca(160, 264, 3.8, '#a8561c') + roca(-96, 268, 1.8, '#94481a') }) }],
    suelo: [suelo(8, 284, '#dc9440', '#f9c878'), { caja: [-W, 280, W * 2, 60], dibujo: sembrado(9, -W, W, PISO + 26, ['#a8561c', '#8f7a2c'], { s: 0.5, libre: (x) => Math.abs(x) > 150 }) },
      ladron(1, -1), ladron(0, 1), pasa(SACERDOTE, 1.02, 1.24, 1.37, 1.5), pasa(LEVITA, 1.52, 1.75, 1.88, 1.99, { manoB: [{ y: 22, g: 34, caja: [-20, -80, 40, 150], dibujo: CAYADO }] }, 'brazoA'),
      fija(roca(0, 0, 3.6, '#94481a'), -168, PISO + 4), fija(roca(0, 0, 4, '#94481a') + roca(56, 4, 2.6, '#a8561c'), 176, PISO + 4),
      actor(HERIDO, { x: hx, manto: '#6f8a3a', o: entre([0, 0.75]), actos: [[0, 'quieto'], [0.62, 'teme', 0.05]], pecho: [{ x: -22, y: -36, e: 0.7, caja: [-32, -70, 64, 80], dibujo: costal('#c98a52') }] }),
      tirado([], entre([0.75, 2.2])), ...polvo,
      burro({ x: bx, y: PISO + 2, c: '#8f7a68', manta: '#6f8a3a', andar, cola: [[2, 0], [2.3, 14], [2.5, -4], [2.7, 12]], cabeza: [[2.2, 0], [2.32, 16], [2.7, 10], [2.8, 0]], o: entre([1.98]), carga: [{ o: entre([2.7]), hijos: [actor(HERIDO, { x: -4, y: -63, postura: 'sentado', sombra: 0, pose: { torso: 18, cabeza: 22, brazoA: -30, codoA: -40 }, pecho: [{ caja: [-24, -60, 48, 90], dibujo: VENDAS }], enCabeza: [{ caja: [-20, -44, 40, 30], dibujo: VENDA }] })] }] }),
      actor(SAMARITANO, { x: [[2, -fuera], [2.24, -96, 'llega'], [2.29, -96], [2.36, -26], [2.68, -26], [2.76, 50], [2.88, 160]], y: [[2.29, PISO], [2.35, PISO - 8], [2.68, PISO - 8], [2.74, PISO + 4]], o: entre([1.98]), postura: [[2, 'pie'], [2.355, 'rodillas'], [2.715, 'pie']], lado: 1,
        actos: [[2, 'quieto'], [2.2, 'recibe'], [2.32, 'llora'], [2.41, CURA, 0.04], [2.52, { ...CURA, brazoB: -34 }, 0.04], [2.59, { ...CURA, brazoA: -34, brazoB: -64 }, 0.03], [2.68, 'abraza', 0.04], [2.74, { brazoA: 30, codoA: -40 }]], manoA: [{ y: 24, g: [[2.44, 0], [2.5, 116]], o: entre([2.42, 2.54]), caja: [-16, -34, 32, 40], dibujo: vasija() }] }),
      tirado([], entre([2.2, 2.5])), tirado([{ caja: [-24, -60, 48, 90], dibujo: VENDAS }], entre([2.5, 2.7])),
      fija(cantaro('#a8682a'), -108, PISO + 14, { e: 0.44, o: entre([2.38, 2.7]) }),
    ],
  }

  // ── El alojamiento
  const mx = [[3.2, 12], [3.3, 36, 'recta']]
  const moneda = (d) => ({ x: mx.map(([t, x, c]) => [t + d, x, ...(c ? [c] : [])]), y: [[3.2 + d, 232], [3.25 + d, 206, 'llega'], [3.3 + d, 236, 'cae']], e: [[3.14, 0], [3.2, 1.5], [3.34, 1.2]], o: entre([3.16 + d, 3.42]), lado: [[3.19 + d, 1], [3.225 + d, -1, 'recta'], [3.26 + d, 1, 'recta']], caja: [-8, -8, 16, 16], dibujo: MONEDA })
  const alojamiento = {
    lejos: [suelo(3, 226, '#e89a2c', '#ffd873', { alto: 18, cada: 160 })], medio: [suelo(4, 258, '#cf7a24', '#f6b04a', { alto: 7 }), fija(palmera(0, 0, 0.94), -150, 266)],
    suelo: [suelo(5, 286, '#b05a1c', '#e8953c'), { x: 112, y: PISO - 6, caja: [-140, -200, 290, 210], dibujo: casa({ w: 214, h: 168, c: '#f0cf96', puerta: -76, ventanas: [[-60, 122], [66, 122]] }) + pieza('M-34 0V-84H92V0Z', '#5a2c12', 0) + `<path d="M-34 -84H92L104 -66H-46Z" fill="#a8382a"/>` + [-22, 14, 50].map((x) => `<path d="M${x} -84h18l4 18h-20Z" fill="#fff0cc"/>`).join('') },
      { x: 142, y: PISO - 10, o: entre([2.9]), caja: [-40, -60, 80, 70], vive: 'late', dibujo: disco(0, -26, 44, '#ffd873', 0.3) }, fija(cama('#6f8a3a'), 142, PISO - 6, { lado: -1, e: 0.8 }),
      actor(HERIDO, { x: 184, y: PISO - 22, g: -90, e: 0.76, sombra: 0, pose: { brazoA: [[2.9, 0], [3.6, 0], [3.76, -60], [5, -60]], codoA: -20, cabeza: 4 }, pecho: [{ caja: [-24, -60, 48, 90], dibujo: VENDAS }], enCabeza: [{ caja: [-20, -44, 40, 30], dibujo: VENDA }] }),
      burro({ x: [[2.86, -148], [3.7, -148], [4.1, -196]], y: PISO + 2, lado: [[3.62, 1], [3.66, -1]], c: '#8f7a68', manta: '#6f8a3a', cabeza: [[2.9, 0], [3.2, 40], [3.5, 40], [3.64, 0]], andar: { vaiven: (t) => (t > 3.7 ? Math.sin(t * 95) * 0.8 : 0) } }),
      actor({ tunica: '#7a5a8c', faja: '#fff0cc', larga: true, barba: '#6b3a18', pelo: '#6b3a18' }, { x: 70, y: PISO + 6, lado: -1, actos: [[2.8, 'quieto'], [2.94, 'recibe'], [3.1, 'quieto'], [3.2, 'pide'], [3.36, 'lleva'], [3.56, 'habla'], [3.84, 'quieto'], [3.94, 'llama']] }),
      actor(SAMARITANO, { x: [[2.86, -14], [3.72, -14], [4, -84]], y: PISO + 6, lado: [[3.7, 1], [3.73, -1], [3.9, -1], [3.93, 1]], actos: [[2.8, 'lleva'], [3, 'habla'], [3.12, 'lleva'], [3.2, 'pide'], [3.36, 'quieto'], [3.46, 'señala'], [3.62, 'habla'], [3.72, 'quieto'], [3.92, 'llama']] }),
      moneda(0), moneda(0.04),
    ],
  }

  return libro(pantalla, {
    cielo: '#f7c948', hondo: '#5c2c05',
    cielos: [{ color: '#f2b04a', o: [[0.5, 0], [0.7, 1], [1.4, 0.7], [2, 0.5], [2.3, 0]] }, { color: '#ffdf8a', o: [[2.2, 0], [2.6, 0.8], [2.9, 0.4], [3.4, 0.9], [4, 0.4], [4.6, 0.6], [5, 1]] }],
    arriba: [
      { x: [[0, -80], [2, 60], [2.86, 80], [2.94, -60], [4.08, -20], [5, 40]], y: [[0, 116], [0.6, 96], [2, 110], [2.86, 134], [2.94, 150], [3.6, 108], [5, 112]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fff1b0', 0.3) + disco(0, 0, 58, '#fff1b0', 0.42) + disco(0, 0, 38, '#fff1b0') },
      ...[[-120, 70, 0.8], [110, 92, 0.9], [280, 60, 1], [-290, 90, 1]].map(([x, y, e]) => ({ x: [[0, x], [6, x + 50, 'recta']], y, e, caja: [-60, -34, 125, 56], dibujo: NUBE })),
    ],
    cuadros: [
      { en: [[0, 0.46], [4.08, 6]], ...pregunta },
      { en: [[0.46, 2.86]], z: [[0.46, 0.98], [0.8, 1.04], [1, 1], [2, 1], [2.36, 1.12], [2.66, 1.12], [2.8, 1.02]], ...camino },
      { en: [[2.86, 4.08]], ...alojamiento },
    ],
  })
}
