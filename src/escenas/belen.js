// La noche en Belén, Lucas 2:4-20. El camino, el establo, los pastores en el campo y los ángeles.
import { buey, burro, oveja } from './animales.js'
import { angel, bebe } from './gente.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, sembrado, suelos } from './libro.js'
import { CAYADO, PESEBRE, VARA, casa, costal, fogata, lampara, pueblo } from './objetos.js'
import { cipres, estrellas, luna, olivo } from './paisaje.js'
import { aplanar, disco, parte, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/Nazaret/, 0.26], [/Belén|Bethlehem/, 0.5]],
  1: [[/Belén|allí/, 0.16], [/tiempo|días/, 0.28], [/dio a luz|parió/i, 0.46], [/envolvió/, 0.58], [/pesebre/, 0.72]],
  2: [[/misma/, 0.16], [/un ángel|el ángel/, 0.54], [/gloria|claridad/, 0.76]],
  3: [[/No tengan|No temáis/i, 0.14], [/nacido/, 0.46]],
  4: [[/ángel/, 0.26], [/alababan/, 0.46], [/Gloria/, 0.66]],
  5: [[/al cielo/, 0.18], [/Vamos|Pasemos/, 0.42], [/anunciado|manifestado/, 0.6], [/prisa|priesa/, 0.78]],
  6: [[/regresaron|volvieron/, 0.3], [/alabá?ndo/, 0.46]],
}
export const ritmo = () => 0.3
export const cambios = deCortes(1.06, 2.06, 5.68, 6.06)

const MARIA = { tunica: '#d9a7b0', faja: '#fff4dc', larga: true, cubre: { tipo: 'velo', c: '#5f8fd0', cinta: '#dbe8ff' }, piel: '#b87247' }
const JOSE = { tunica: '#9a6a3a', faja: '#4a2410', larga: true, barba: '#3a1a08', pelo: '#3a1a08', manto: '#4d6b52', orla: '#c9b48a', cubre: { tipo: 'paño', c: '#e2cfa4', cinta: '#4a2410' } }
const PASTORES = [
  { tunica: '#b06a4a', faja: '#4a2410', pelo: '#d8d0c4', barba: '#d8d0c4', cubre: { tipo: 'paño', c: '#e2cfa4', cinta: '#8a2f3c' } },
  { tunica: '#c98a2b', faja: '#5a2408', rulos: true, pelo: '#2a1206' },
  { tunica: '#4d7a74', faja: '#e2cfa4', pelo: '#3a1a08', barba: '#3a1a08', cubre: { tipo: 'paño', c: '#c9a86a', cinta: '#2a1206' } },
]

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, M = 280, suelo = suelos(pantalla), largo = suelos(pantalla, M), fuera = afuera(pantalla)
  // ── El camino a Belén
  const bx = [[0, -58], [1.04, 236, 'recta']]
  const camino = {
    lejos: [largo(3, 224, '#37368a', '#5a58b8', { alto: 24, cada: 160 })],
    medio: [largo(4, 254, '#2f2c74', '#514da6', { alto: 9 }), pueblo(12, 200, 200 + W * 1.2, 268, { c: '#b99a8a', e: 0.62, luz: true }), fija(cipres(0, 0, 0.6, '#2c4a5a') + cipres(24, 2, 0.46, '#2c4a5a'), -130, 260)],
    suelo: [largo(5, 284, '#4a3f7c', '#7a6cb8'), { caja: [-W, 262, W * 2 + M, 60], dibujo: sembrado(8, -W, W + M, PISO + 10, ['#372f68', '#4d6b6a'], { s: 0.5 }) }, fija(olivo(0, 0, 1.2), -196, PISO), fija(olivo(0, 0, 1.4), 486, PISO + 2),
      burro({ x: bx, y: PISO, c: '#8f8078', manta: '#a8482a', andar: { vaiven: (t) => Math.sin(t * 80) * 0.8 }, carga: [actor(MARIA, { x: -4, y: -63, postura: 'sentado', sombra: 0, actos: [[0, { brazoA: -34, codoA: -70, brazoB: -30, codoB: -50, cabeza: 6 }]] }), fija(costal('#b98a52'), -44, -66, { e: 0.5 })] }),
      actor(JOSE, { x: bx.map(([t, v, c]) => [t, v + 116, ...(c ? [c] : [])]), y: PISO + 4, actos: [[0, { brazoA: 30, codoA: -40, brazoB: -40, codoB: -30 }], [0.44, 'señala'], [0.6, { brazoA: 30, codoA: -40, brazoB: -40, codoB: -30 }]], manoB: [{ y: 24, g: (t) => (t > 0.42 && t < 0.62 ? 100 : 74), o: entre([0, 0.44], [0.64]), caja: [-20, -80, 40, 150], dibujo: VARA }] }),
    ],
  }

  // ── El establo
  const luz = { x: 22, y: PISO - 46, o: [[1.36, 0], [1.48, 1]], e: [[1.36, 0.3], [1.56, 1, 'llega'], [2, 1.15], [5.6, 1.15], [6.1, 1.3]], caja: [-150, -150, 300, 300], vive: 'late', dibujo: disco(0, 0, 146, '#ffb640', 0.12) + disco(0, 0, 100, '#ffb640', 0.18) + disco(0, 0, 60, '#ffb640', 0.3) }
  const techo = { caja: [-190, 70, 380, 240], dibujo: pieza('M-134 142L6 92L148 142L160 134L6 74L-148 134Z', '#8a5a2c', 4) + raya('M-146 137L6 78L158 137', '#c98a4a', 4) + pieza('M-126 298V142H-112V298ZM124 298V142H138V298Z', '#6b4020', 3) + raya('M-112 172L-88 142M124 172L100 142', '#6b4020', 7) + Array.from({ length: 13 }, (_, i) => raya(`M${-138 + i * 24} ${(142 - (1 - Math.abs(-144 + i * 24) / 150) * 48).toFixed(0)}l-5 13`, '#e8b23a', 3.4)).join('') }
  const pastor = (i, x) => actor(PASTORES[i], { x: [[5.66, x < 0 ? x - 170 : fuera], [5.8, x, 'llega'], [6.2, x]], y: PISO + 6 + (i % 2) * 6, lado: x < 0 ? 1 : -1, postura: [[5.6, 'pie'], [5.816, 'rodillas']], o: entre([5.6]), actos: [[5.6, { torso: 12 }], [5.8, i === 1 ? 'pide' : 'ora']] })
  const establo = {
    lejos: [suelo(3, 224, '#37368a', '#5a58b8', { alto: 20, cada: 170 })],
    medio: [pueblo(21, -W, W, 272, { c: '#a98a90', e: 0.62, luz: true })],
    suelo: [suelo(6, 284, '#5a4630', '#8a6a44'), fija(casa({ w: 120, h: 126, c: '#c9a58e', puerta: -22, ventanas: [[-30, 100], [28, 100]], luz: true }), 222, PISO - 8),
      { caja: [-130, 130, 270, 170], dibujo: '<path d="M-120 298V140L6 94L132 140V298Z" fill="#3a2618"/>' + raya('M-120 180H132M-120 222H132M-120 262H132', '#4d3422', 3) }, luz,
      { ...buey({ x: -84, y: PISO - 6, e: 0.62, c: '#8a5230', cabeza: [[1, 0], [1.5, 12], [2, 6]] }) }, { ...burro({ x: 180, y: PISO - 6, e: 0.66, lado: -1, c: '#8f8078', cabeza: [[1, 0], [1.4, 0], [1.6, 26], [2, 20]] }) },
      { caja: [-120, 270, 250, 40], dibujo: Array.from({ length: 26 }, (_, i) => raya(`M${-112 + i * 9.4} ${300 + (i * 7) % 9}l${i % 2 ? 11 : -9} -5`, i % 3 ? '#e8b23a' : '#c98a2b', 2.6)).join('') },
      lampara({ x: -58, y: 178, e: 0.8 }), fija(raya('M0 0V-44', '#4a2a14', 2), -60, 166),
      actor(JOSE, { x: 84, y: PISO + 2, lado: -1, actos: [[1, 'quieto'], [1.2, 'abraza'], [1.4, 'quieto'], [1.48, 'clama'], [1.6, 'recibe'], [1.76, { cabeza: 18, brazoA: -30, codoA: -40 }]] }),
      fija(PESEBRE.atras, 24, PISO + 4), fija(bebe(), 20, PISO - 30, { o: [[1.62, 0], [1.64, 1]] }), fija(PESEBRE.frente, 24, PISO + 4),
      actor(MARIA, { x: -42, y: PISO + 6, postura: [[1, 'suelo'], [1.532, 'rodillas']], actos: [[1, { brazoA: -26, codoA: -80, cabeza: 14 }], [1.28, { brazoA: -20, codoA: -90, brazoB: -20, codoB: -70, torso: -8, cabeza: -14 }], [1.42, { brazoA: -40, codoA: -66, brazoB: -46, codoB: -54, cabeza: 26 }], [1.6, 'recibe'], [1.7, 'ora']], pecho: [fija(bebe(), 18, -22, { e: 0.86, g: -10, o: [[1.42, 0], [1.44, 1], [1.62, 1], [1.64, 0]] })] }),
      techo, pastor(0, -164), pastor(1, -102), pastor(2, 176),
    ],
  }

  // ── El campo de los pastores
  const rebaño = [[-168, 4, 1, 0.7], [-134, -8, -1, 0.6], [150, -6, -1, 0.68], [186, 6, 1, 0.76], [120, 8, -1, 0.56]].map(([x, y, lado, e]) => aplanar(oveja({ x, y, lado, e }))).join('')
  const vivo = (i, x, actos, mas = {}) => actor(PASTORES[i], { x: [[2, x], [5.605, x], [5.7, x + 280], [6.06, fuera + i * 60], [6.27 + i * 0.012, x]], y: (t) => PISO + 4 + (i % 2) * 5 - (t > 6.1 ? Math.abs(Math.sin(t * 15 + i)) * 7 : 0), lado: i === 2 ? [[5.605, -1], [5.62, 1], [5.98, 1], [6, -1]] : [[5.98, 1], [6, -1], [6.32, -1], [6.35, 1]], actos: [...actos, [5.12, 'llama'], [5.24, 'habla'], [5.36, 'señala'], [5.5, { torso: 14, brazoA: -40, codoA: -60 }], [6, 'clama'], [6.5, 'recibe'], [6.7, 'clama'], [7.4, 'recibe']], ...mas })
  // El coro: varios de una pieza, en arco.
  const coro = (n, R, e, a, mas) => ({ ...mas, caja: [-W, -40, W * 2, 260], dibujo: Array.from({ length: n }, (_, i) => { const q = (i - (n - 1) / 2) * a, x = Math.sin(q) * R * 1.25, y = 250 - Math.cos(q) * R * 0.62; return parte(aplanar(angel({ e, lado: q < 0 ? 1 : -1, sombra: 0, luz: 0.5, alas: i % 2 ? 6 : -4, pose: { brazoA: -110, codoA: -30, brazoB: -140, codoB: -12, cabeza: -16 } })), x, y) }).join('') })
  const campo = {
    lejos: [suelo(3, 226, '#37368a', '#5a58b8', { alto: 24, cada: 160 }), pueblo(33, 70, 170, 238, { c: '#a98a90', e: 0.26, luz: true })],
    medio: [suelo(4, 256, '#2f3a74', '#5468a6', { alto: 9 }), fija(olivo(0, 0, 0.9), -170, 262)],
    suelo: [suelo(7, 284, '#3c4a6c', '#6f86b0'), { caja: [-W, 262, W * 2, 60], dibujo: sembrado(9, -W, W, PISO + 8, ['#2c3a5a', '#4d6b6a'], { s: 0.5 }) }, { x: 0, y: PISO, caja: [-230, -80, 460, 100], dibujo: rebaño },
      { ...oveja({ x: 74, y: PISO + 8, lado: -1, e: 0.7, cabeza: [[2, 24], [2.2, 24], [2.5, 0], [3, 24], [3.4, 0], [4.2, -8]] }) },
      vivo(0, -146, [[2, 'quieto'], [2.5, 'teme'], [3.1, 'llora'], [3.2, 'ora'], [4.2, 'clama'], [4.7, 'recibe']], { postura: [[2, 'pie'], [2.7, 'rodillas'], [4.12, 'pie']], manoB: [{ y: 22, g: 8, o: entre([0, 2.5]), caja: [-20, -80, 40, 150], dibujo: CAYADO }] }),
      vivo(1, -76, [[2, { brazoA: -50, codoA: -20, brazoB: -40 }], [2.3, 'quieto'], [2.48, 'teme'], [3.1, 'recibe'], [3.6, 'pide'], [4.2, 'recibe'], [4.6, 'clama']], { postura: [[2, 'suelo'], [2.5, 'pie']] }),
      vivo(2, 116, [[2, 'quieto'], [2.52, 'teme'], [2.8, 'llora'], [3.2, 'quieto'], [3.5, 'recibe'], [4.3, 'clama']]),
      fogata({ x: -6, y: PISO + 12, e: 0.7 }),
    ],
  }

  const fx = 4
  return libro(pantalla, {
    cielo: '#211f5c', hondo: '#100e33',
    cielos: [{ color: '#2c2a72', o: [[1.3, 0], [1.6, 1], [2, 0.6], [2.1, 0]] }, { color: '#4a3f96', o: [[2.44, 0], [2.7, 1], [4, 0.8], [4.3, 1], [5, 1], [5.2, 0.2], [6, 0.2], [6.6, 0.7]] }],
    arriba: [
      { caja: [-W, -30, W * 2, 260], x: [[0, 0], [8, -30, 'recta']], dibujo: estrellas(7, 70, [-W, -20, W * 2 + 40, 220]) },
      { x: -118, y: [[0, 74], [8, 52, 'recta']], o: [[2.5, 1], [2.7, 0.4], [5, 0.4], [5.3, 1]], caja: [-40, -40, 80, 80], dibujo: luna(18) },
      { x: [[0, 92], [1.06, 40], [1.1, 6]], y: [[0, 96], [1.1, 58]], e: [[0, 0.7], [1.1, 1], [2, 1.2]], o: entre([0, 2.06, 0.05], [5.64, 6.1, 0.05]), caja: [-60, -60, 120, 130], vive: 'late', dibujo: disco(0, 0, 40, '#fff1b0', 0.12) + disco(0, 0, 22, '#fff1b0', 0.2) + '<path d="M0 -34Q2 -5 24 0Q2 5 0 50Q-2 5 -24 0Q-2 -5 0 -34Z" fill="#fff6d2"/>' },
      { x: fx, y: 92, e: [[2.5, 0.2], [2.8, 1.2, 'llega'], [4, 1.2], [4.3, 1.9], [5, 2], [5.2, 0.6]], o: [[2.48, 0], [2.6, 1], [5, 1], [5.2, 0]], caja: [-190, -190, 380, 380], nitidez: 0.6, dibujo: disco(0, 0, 186, '#6f52e6', 0.3) + disco(0, 0, 138, '#7657ea', 0.34) + disco(0, 0, 90, '#8263f0', 0.4) },
      coro(9, 300, 0.34, 0.26, { y: [[4.1, -240], [4.34, -14, 'llega'], [5, -22], [5.17, -290, 'cae']], o: [[4.08, 0], [4.081, 1], [5.105, 1], [5.155, 0]] }),
      coro(6, 200, 0.46, 0.4, { y: [[4.04, -260], [4.26, 0, 'llega'], [5, 6], [5.16, -300, 'cae']], o: [[4.02, 0], [4.021, 1], [5.105, 1], [5.155, 0]] }),
      angel({ x: fx, y: [[2.44, -60], [2.535, 160, 'llega'], [3.4, 154], [4.2, 160], [5, 154], [5.17, -170, 'cae']], e: 0.8, lado: -1, sombra: 0, o: [[2.432, 0], [2.433, 1], [5.105, 1], [5.155, 0]], alas: [[2.44, 24], [2.64, -6], [3, 6], [3.5, -6], [4, 6], [4.5, -6], [5, 10], [5.16, 26]], pose: { brazoA: [[2.6, 6], [2.74, -60], [3.1, -60], [3.24, -30], [3.44, -80], [3.7, -40], [4.2, -120]], codoA: -14, brazoB: [[2.6, -8], [2.8, -80], [3.3, -100], [3.6, -60], [4.2, -140]], codoB: -10, cabeza: [[2.6, 14], [4.1, 14], [4.3, -14]] } }),
    ],
    cuadros: [
      { en: [[0, 1.06]], mira: [[0, 0], [1.04, M, 'recta']], ...camino },
      { en: [[1.06, 2.06], [5.68, 6.06]], z: [[1.06, 1], [1.4, 1.04], [1.8, 1.16], [2.06, 1.18], [5.68, 1.02], [6.06, 1.08]], ...establo },
      { en: [[2.06, 5.68], [6.06, 8]], ...campo },
    ],
  })
}
