// El hijo que volvió, Lucas 15:11-24. La casa, la ciudad donde gasta todo, los cerdos, el camino de vuelta y la fiesta.
import { buey, cerdo } from './animales.js'
import { multitud } from './gente.js'
import { PISO, actor, afuera, deCortes, entre, fija, libro, sembrado, suelos } from './libro.js'
import { CAYADO, FRUTAS, MONEDA, MONEDAS, PAN, canasta, cantaro, casa, costal, mesa, pueblo } from './objetos.js'
import { NUBE, cipres, olivo, rayos, trigo } from './paisaje.js'
import { disco, mezcla, ovalo, parte, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/dos hijos/, 0.16], [/dame la parte/, 0.36], [/repartió/, 0.54], [/juntó|juntándolo/, 0.68], [/lejos/, 0.82]],
  1: [[/gastado/, 0.14], [/hambre/, 0.3], [/faltar/, 0.31], [/trabajo|se llegó a/, 0.5], [/cerdos|puercos/, 0.66]],
  2: [[/casa/, 0.2], [/abundancia/, 0.34], [/hambre/, 0.48], [/Volveré|iré/, 0.56]],
  3: [[/viajó|levantándose/i, 0.17], [/lejos/, 0.42], [/lo vio|viólo/, 0.54], [/corri/, 0.8]],
  4: [[/pecado/, 0.22], [/sirvientes|siervos/, 0.6], [/vestid|vístanlo/, 0.78], [/anillo/, 0.9]],
  5: [[/becerro/, 0.2], [/fiesta/, 0.36], [/muerto/, 0.52], [/hallado|encontrado/, 0.84]],
}
export const ritmo = () => 0.3
export const cambios = deCortes(0.93, 1.4, 3.08, 5.08)

const PADRE = { tunica: '#fff0d2', faja: '#8a2f3c', larga: true, pelo: '#e4dccf', barba: '#e4dccf', manto: '#a8324a', orla: '#f3c14f' }
const HIJO = { tunica: '#3f7fa8', faja: '#f3c14f', rulos: true, pelo: '#3a1a08' }
const ROTO = { ...HIJO, tunica: '#9c7f63', faja: '#6b4a2c' }
const MAYOR = { tunica: '#7d8b3c', faja: '#4a2410', larga: false, barba: '#3a1a08', pelo: '#3a1a08' }
const ROPAS = ['#7a2a63', '#3f7fa8', '#c98a2b', '#a8324a', '#6d5a8c', '#e8a23a']
// Los remiendos de la túnica gastada.
const REMIENDOS = { caja: [-24, -60, 48, 90], dibujo: pieza('M-12 -34L-2 -36L0 -24L-11 -23Z', '#7a5f48', 0) + pieza('M3 -4L14 -5L13 8L4 7Z', '#b89a7a', 0) + raya('M-19 18L-14 11L-10 20L-4 13L2 22L8 14L14 21L19 15', '#6b4a2c', 2) }

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla), fuera = afuera(pantalla)
  const campo = (s) => ({
    lejos: [{ ...suelo(3, 226, '#e8876a', '#ffd0ac', { alto: 20, cada: 170 }) }, fija(cipres(-170, 238, 0.5, '#8a6a3a') + cipres(-148, 240, 0.4, '#8a6a3a') + cipres(150, 236, 0.45, '#8a6a3a'))],
    medio: [suelo(4, 254, '#c9884a', '#f2bd78', { alto: 9, cada: 190 }), { caja: [-W, 200, W * 2, 90], vive: 'corre', dibujo: trigo(s, -W, -30, 266, 0.8, '#e8a83a') }],
  })
  const CASA = parte(casa({ w: 150, h: 142, c: '#f0c795', puerta: -30, ventanas: [[34, 92], [-34, 112]], escalera: 1 }), 0, 0)
  const hogar = { x: 132, y: PISO - 6, caja: [-100, -170, 260, 180], dibujo: CASA }

  // ── La casa del padre
  const hx = [[0, -46], [0.315, -46], [0.355, -32], [0.62, -32], [0.7, -60], [0.9, -fuera]]
  const casaCuadro = { ...campo(5), suelo: [
    suelo(6, 284, '#b8623c', '#eaa06c'), hogar, fija(olivo(0, 0, 1.3), -172, PISO + 2), { caja: [-W, 262, W * 2, 60], dibujo: sembrado(8, -W, W, PISO + 6, ['#96492c', '#8a7a34'], { libre: (x) => Math.abs(x) > 180 }) },
    actor(MAYOR, { x: [[0, -108], [0.5, -112]], y: PISO - 6, lado: 1, actos: [[0, 'quieto'], [0.5, { brazoA: -50, codoA: -96, brazoB: -46, codoB: -92, cabeza: -6 }]], manoB: [{ y: 22, g: [[0, 14], [0.5, 14]], o: entre([0, 0.5]), caja: [-20, -80, 40, 150], dibujo: CAYADO }] }),
    actor(PADRE, { x: 44, lado: -1, actos: [[0, 'quieto'], [0.14, 'recibe'], [0.3, 'quieto'], [0.42, 'lleva'], [0.5, 'pide'], [0.6, 'recibe'], [0.74, 'llora'], [0.84, 'llama']] }),
    { x: [[0.42, 6], [0.5, 4], [0.56, -4], [0.7, -44], [0.9, 16 - fuera]], y: [[0.42, 242], [0.56, 246]], e: 0.7, o: entre([0.42]), caja: [-24, -36, 60, 44], dibujo: MONEDAS },
    actor(HIJO, { x: hx, manto: '#e8a23a', lado: [[0.605, 1], [0.633, -1]], actos: [[0, 'quieto'], [0.18, 'pide'], [0.44, 'pide'], [0.54, 'lleva'], [1, 'lleva']], pecho: [{ x: -20, y: -34, o: entre([0.64]), e: 0.7, caja: [-32, -70, 64, 80], dibujo: costal('#c98a52') }] }),
  ] }

  // ── La ciudad: gasta todo y se queda solo
  const lluvia = Array.from({ length: 9 }, (_, i) => { const a = 0.96 + i * 0.012, x = 10 + (i % 5 - 2) * 26; return { x: [[a, 4], [a + 0.1, x, 'recta']], y: [[a, 212], [a + 0.04, 150 - (i % 3) * 14, 'llega'], [a + 0.12, PISO + 4 + (i % 3) * 5, 'cae']], o: entre([a, 1.16 + i * 0.008]), caja: [-8, -8, 16, 16], dibujo: MONEDA } })
  const amigo = (i, x, mas) => actor({ tunica: ROPAS[i], faja: '#fff0d2', larga: true, piel: ['#a9633a', '#96552f', '#b87247'][i % 3], pelo: '#2a1206', ...mas }, { x: [[0.9, x], [1.145, x], [1.225, x + (x < 0 ? -fuera : fuera)]], lado: [[1.09, x < 0 ? 1 : -1], [1.13, x < 0 ? -1 : 1]], actos: [[0.9, i % 2 ? 'clama' : 'recibe'], [1.02, i % 2 ? 'llama' : 'clama'], [1.12, 'quieto']] })
  const ciudad = { medio: [{ ...pueblo(12, -W, W, 272, { c: '#e2a07c', e: 0.86 }) }], suelo: [
    suelo(9, 284, '#a8583f', '#e8a07a'), fija(mesa(120, '#fff0d2'), 62, PISO - 4), fija(FRUTAS, 40, PISO - 58, { o: entre([0, 1.12]) }), fija(cantaro('#7a2a63'), 86, PISO - 56, { e: 0.7, g: [[1.14, 0], [1.2, 88, 'cae']] }),
    amigo(0, -136, { cubre: { tipo: 'velo', c: '#e8a23a' } }), amigo(3, -70, { barba: '#2a1206' }), amigo(1, 142, { barba: '#2a1206', cubre: { tipo: 'turbante', c: '#fff0d2', cinta: '#a8324a' } }), amigo(4, 80, { cubre: { tipo: 'velo', c: '#a8324a' } }),
    actor(HIJO, { x: 2, manto: '#e8a23a', actos: [[0.9, 'clama'], [1.08, 'recibe'], [1.16, { brazoA: -40, codoA: -60, brazoB: -44, codoB: -50, cabeza: 22 }], [1.28, 'llora']] }),
    fija(pieza('M-14 -2Q-20 -10 -8 -13L-10 -20Q0 -24 9 -19L7 -13Q19 -10 13 -2Q0 2 -14 -2Z', '#7a3b12', 1.6), 30, PISO + 6, { g: 84, o: entre([1.16]) }), ...lluvia,
  ] }

  // ── Los cerdos, y el recuerdo de la casa
  const recuerdo = { x: -66, y: [[2.11, 150], [2.19, 128, 'llega']], e: [[2.11, 0.3], [2.19, 1, 'llega']], o: [[2.105, 0], [2.13, 1], [2.89, 1], [2.96, 0]], caja: [-120, -80, 260, 200], dibujo:
    `<g fill="#fff4e2">${[[-56, 6, 40], [-14, -18, 48], [38, -8, 46], [70, 14, 32], [10, 22, 46], [-30, 26, 40], [96, 74, 11], [112, 98, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` + parte(CASA, -36, 44, 0, 0.5) + parte(mesa(110), 40, 48, 0, 0.62) + parte(canasta([PAN, PAN]), 26, 16, 0, 0.55) + parte(FRUTAS, 54, 16, 0, 0.55) }
  const chancho = (x, claves, mas = {}) => cerdo({ x, y: PISO + 6, cabeza: claves, cola: 0, ...mas })
  const come = (d) => Array.from({ length: 14 }, (_, i) => [1.4 + d + i * 0.13, i % 2 ? 30 : 12])
  const chiquero = {
    lejos: [suelo(13, 224, '#c98a72', '#eab59a', { alto: 14 })],
    medio: [suelo(14, 256, '#a8705a', '#cf967a', { alto: 7 }), { caja: [-W, 210, W * 2, 70], dibujo: Array.from({ length: Math.ceil((W * 2) / 52) }, (_, i) => raya(`M${-W + i * 52} 274V222`, '#7a4a34', 7)).join('') + raya(`M${-W} 234H${W}M${-W} 256H${W}`, '#8a5a40', 6) }],
    suelo: [suelo(15, 284, '#8a4f3c', '#b87a60'), { caja: [-W, 290, W * 2, 40], dibujo: ovalo(-80, 312, 70, 8, '#6b3a2c') + ovalo(120, 316, 56, 7, '#6b3a2c') },
      chancho(-142, come(0.05)), chancho([[1.4, 172], [2, 164], [3, 170]], come(0), { lado: -1, c: '#c98a78' }), chancho(-66, come(0.02), { lado: 1, c: '#e0a890', e: 0.8 }),
      { x: 34, y: PISO + 12, caja: [-60, -34, 120, 40], dibujo: ovalo(0, -22, 46, 7, '#e8b04a') + pieza('M-54 -24H54L42 2H-42Z', '#7a4a2c', 2.4) + raya('M-50 -14H50', '#5a3018', 2.4) },
      actor(ROTO, { x: [[1.4, 230], [1.54, 112], [3.02, 112], [3.1, 60]], lado: -1, postura: [[1.4, 'pie'], [1.795, 'suelo'], [2.52, 'pie']], pecho: [REMIENDOS],
        actos: [[1.4, 'quieto'], [1.52, { brazoA: -50, codoA: -20 }], [1.62, 'quieto'], [1.78, 'pide'], [1.9, 'llora'], [2.08, { brazoA: -30, codoA: -110, cabeza: -18 }], [2.36, 'llora'], [2.54, { cabeza: -10 }], [2.66, 'pide'], [2.8, 'quieto']] }),
      recuerdo],
  }

  // ── La vuelta
  const CONSUELA = { torso: 10, cabeza: 18, brazoA: -56, codoA: -4, brazoB: -30, codoB: -64 } // la mano en el hombro del que se arrodilló
  const vx = [[3.08, -196], [3.42, -140], [3.79, -62], [3.84, -62], [3.95, -38], [5, -38]]
  const vuelta = { ...campo(5), suelo: [
    { ...suelo(6, 284, '#b8623c', '#eaa06c') }, { caja: [-220, 236, 230, 70], dibujo: `<path d="M-214 248Q-170 250 -150 266T-40 300H40Q-60 288 -100 262T-196 244Z" fill="#f2bd78" opacity=".8"/>` }, hogar, fija(olivo(0, 0, 1.3), -196, PISO + 4, { o: entre([3.9]) }),
    actor(ROTO, { x: vx, y: [[3.08, 250], [3.42, 266], [3.79, PISO]], e: [[3.08, 0.32], [3.42, 0.52], [3.79, 1]], paso: 40, postura: [[3, 'pie'], [4.045, 'rodillas'], [4.56, 'pie']], pecho: [REMIENDOS, { o: entre([4.72]), caja: [-55, -70, 125, 140], dibujo: pieza('M-14 -54Q-24 -20 -22 24Q0 32 24 23Q19 -20 13 -54Q0 -61 -14 -54Z', '#f3c14f', 2) + raya('M-22 14Q0 22 23 13M0 -56V26', '#a8324a', 3.4) }],
      actos: [[3, { torso: 8, cabeza: 14 }], [3.5, { cabeza: 4 }], [3.74, 'recibe'], [3.88, 'abraza'], [4.02, { cabeza: -6, brazoA: -34, codoA: -84, brazoB: -40, codoB: -74 }], [4.2, 'llora'], [4.36, 'ora'], [4.6, 'recibe'], [4.8, 'quieto'], [4.82, 'pide']], manoA: [{ y: 24, o: entre([4.86]), caja: [-16, -16, 32, 32], vive: 'late', dibujo: disco(0, 0, 13, '#fff0b8', 0.5) + raya('M-4.500 -1Q0 3 4.500 -1', '#f3c14f', 3.4) }] }),
    actor(PADRE, { x: [[3.08, 92], [3.56, 92], [3.79, 34, 'llega'], [3.84, 34], [3.95, 17], [4.6, 20]], paso: 52, lado: [[4.5, -1], [4.53, 1], [4.62, 1], [4.65, -1]], actos: [[3.08, { brazoB: -60, codoB: -112, cabeza: -6 }], [3.46, 'quieto'], [3.52, 'clama'], [3.62, { torso: 14, brazoA: -80, brazoB: -100 }], [3.76, 'recibe'], [3.88, 'abraza'], [4.03, CONSUELA], [4.24, { ...CONSUELA, cabeza: 26 }], [4.52, 'llama'], [4.64, 'quieto'], [4.8, 'lleva'], [4.92, 'abraza']] }),
    ...[[0, 86, '#c98a2b'], [1, 142, '#6d5a8c']].map(([i, x, c]) => actor({ tunica: c, faja: '#5a2408', piel: '#96552f', pelo: '#2a1206' }, { x: [[4.49 + i * 0.01, 118], [4.585 + i * 0.01, x]], lado: -1, o: entre([4.49 + i * 0.01]), actos: [[4.5, 'lleva']], pecho: [{ x: 26, y: -26, o: i ? entre([4.5, 4.94]) : entre([4.5, 4.72]), caja: [-24, -18, 48, 34], dibujo: i ? raya('M-14 0H-2M4 0H16', '#6b3410', 6) + raya('M-12 -3Q-8 -9 -4 -3M6 -3Q10 -9 14 -3', '#6b3410', 2.4) : pieza('M-18 -6Q0 -12 20 -6V8Q0 13 -18 8Z', '#f3c14f', 1.6) + raya('M-18 2Q0 7 20 2', '#a8324a', 3) }] })),
  ] }

  // ── La fiesta
  const luces = { caja: [-W, 80, W * 2, 70], vive: 'corre', dibujo: Array.from({ length: Math.ceil((W * 2) / 130) }, (_, i) => { const x = -W + i * 130; return raya(`M${x} 96Q${x + 65} 146 ${x + 130} 96`, '#7a3a2c', 2.4) + [22, 65, 108].map((d, j) => { const y = 96 + 50 * (d / 130) * (1 - d / 130) * 2; return disco(x + d, y + 9, 15, '#fff4c4', 0.5) + pieza(`M${x + d - 7} ${y + 3}h14l-3 13h-8Z`, ['#a8324a', '#f3c14f', '#7a2a63'][(i + j) % 3], 0) }).join('') }).join('') }
  const baila = (i, x, mas) => actor({ tunica: ROPAS[i], faja: '#fff0d2', larga: true, pelo: '#2a1206', ...mas }, { x: [[5.4, x - fuera], [5.51, x]], o: entre([5.4]), y: (t) => PISO - Math.abs(Math.sin((t - 5) * 11 + i)) * 9, g: (t) => Math.sin((t - 5) * 11 + i) * 5, actos: [[5, i % 2 ? 'clama' : 'llama'], [5.4, i % 2 ? 'recibe' : 'clama'], [5.8, i % 2 ? 'llama' : 'recibe'], [6.4, 'clama']] })
  const pandero = [{ y: 26, caja: [-18, -18, 36, 36], dibujo: disco(1, 2, 14, '#000', 0.16) + disco(0, 0, 14, '#8a4b1c') + disco(0, 0, 11, '#fff0d2') + [0, 72, 144, 216, 288].map((a) => disco(Math.cos(a / 57.3) * 12.5, Math.sin(a / 57.3) * 12.5, 2, '#f3c14f')).join('') }]
  // Traen el becerro, y cuando se lo llevan entran los que bailan.
  const vaca = [[5.08, -fuera - 60], [5.19, -144, 'llega'], [5.37, -144], [5.47, -fuera - 120]]
  const fiesta = { medio: [{ ...suelo(4, 254, '#c9884a', '#f2bd78', { alto: 9 }) }, { ...multitud(51, Math.ceil(W / 30), 58, { gestos: ['clama', 'llama', 'recibe'], ropas: ROPAS.map((c) => mezcla(c, '#f0a884', 0.58)) }), y: (t) => 276 - Math.abs(Math.sin((t - 5) * 11)) * 4, e: 0.8 }],
    suelo: [luces, suelo(6, 284, '#b8623c', '#eaa06c'), fija(mesa(150, '#fff0d2'), 116, PISO - 6), fija(canasta([PAN, PAN]), 84, PISO - 58, { e: 0.8 }), fija(FRUTAS, 124, PISO - 58), fija(cantaro('#a8324a'), 160, PISO - 58, { e: 0.7 }),
      baila(2, -160, { cubre: { tipo: 'velo', c: '#a8324a' }, manoB: pandero }), baila(4, -94, { barba: '#2a1206' }),
      actor(PADRE, { x: -16, y: (t) => PISO - (t > 5.9 ? Math.abs(Math.sin((t - 5) * 11)) * 5 : 0), actos: [[5, 'recibe'], [5.44, 'abraza'], [5.66, 'clama'], [5.86, 'abraza'], [6.3, 'clama']] }),
      actor(HIJO, { x: 42, y: (t) => PISO - (t > 5.9 ? Math.abs(Math.sin((t - 5) * 11 + 1)) * 7 : 0), lado: -1, tunica: '#f3c14f', faja: '#a8324a', manto: '#fff0d2', actos: [[5, 'quieto'], [5.44, 'abraza'], [5.68, 'recibe'], [5.86, 'abraza'], [6.3, 'clama']] }),
      buey({ x: vaca, y: PISO + 14, e: 0.68, cuernos: false, c: '#c98a55', andar: { vaiven: (t) => (t < 5.18 || t > 5.38 ? Math.sin(t * 95) * 0.9 : 0) }, lado: [[5.37, 1], [5.385, -1]], o: entre([0, 5.5]) }),
      actor(MAYOR, { x: vaca.map(([t, v, c]) => [t, v + 66, ...(c ? [c] : [])]), y: PISO + 14, tunica: '#6d5a8c', lado: [[5.37, 1], [5.385, -1]], o: entre([0, 5.5]), actos: [[5, { brazoB: 40, codoB: -10 }]] }),
    ] }

  return libro(pantalla, {
    cielo: '#ffb59f', hondo: '#431238',
    cielos: [{ color: '#ffd2a8', o: [[0.84, 0], [1, 1], [1.2, 0.4], [1.4, 0]] }, { color: '#dba79c', o: [[1.16, 0], [1.36, 0.8], [2, 1], [2.5, 0.8], [3, 0.2], [3.2, 0]] }, { color: '#ffcf8a', o: [[3.5, 0], [3.9, 1], [5, 0.7], [5.2, 0.3], [6, 0.9]] }],
    arriba: [
      { x: 6, y: 176, o: [[3.7, 0], [3.95, 0.75], [4.5, 0.4], [5.06, 0.3], [5.6, 0.7], [7, 0.8]], g: [[3.6, 0], [7, 40, 'recta']], caja: [-400, -400, 800, 800], nitidez: 0.5, dibujo: `<defs><radialGradient id="prodigo-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="400"><stop offset=".15" stop-color="#fff0c4"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></radialGradient></defs><g fill="url(#prodigo-luz)">${rayos(14, 400)}</g>` },
      { x: [[0, -90], [1.4, 60], [3, 90], [3.1, -20], [7, 20]], y: [[0, 120], [1.4, 150], [3, 178], [3.1, 176], [4, 166], [7, 172]], o: [[1.2, 1], [1.5, 0.6], [3, 0.6], [3.2, 1]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fff4d8', 0.3) + disco(0, 0, 58, '#fff4d8', 0.4) + disco(0, 0, 38, '#fff8e8') },
      ...[[-130, 78, 0.9], [96, 60, 0.8], [260, 92, 1], [-300, 66, 1]].map(([x, y, e]) => ({ x: [[0, x], [7, x + 60, 'recta']], y, e, caja: [-60, -34, 125, 56], dibujo: NUBE })),
    ],
    cuadros: [
      { en: [[0, 0.93]], ...casaCuadro }, { en: [[0.93, 1.4]], ...ciudad }, { en: [[1.4, 3.08]], ...chiquero },
      { en: [[3.08, 5.08]], z: [[3.08, 0.95], [3.6, 0.98], [3.9, 1.12], [4.5, 1.14], [5.08, 1.06]], ...vuelta }, { en: [[5.08, 7]], ...fiesta },
    ],
  })
}
