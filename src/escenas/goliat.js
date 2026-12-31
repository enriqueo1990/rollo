// David y Goliat, 1 Samuel 17:32-49. Un valle con tres lugares (el campamento, el arroyo y el campo de batalla)
// y cuatro planos de cerca que se arman por encima: la mano con las piedras, Goliat desde el suelo, la honda y el golpe.
// Los números de las claves son partes de la historia: 3.5 es la mitad de la cuarta (1 Samuel 17:40).
import { FUERA, valor } from '../lib/escenario.js'
import { azar } from '../lib/azar.js'
import { marcha, persona } from './gente.js'
import { CAYADO, CORONA } from './objetos.js'
import { NUBE, mata, nubarron, olivo, rayos, roca } from './paisaje.js'
import { disco, ovalo, pieza, raya, terreno } from './papel.js'
import { ALFORJA, ARROYO, BANDERA, BOLSA, BRILLO, C, CHISPA, COTA, DESDE_ABAJO, ESCUDO, ESCUDO_CAIDO, ESPADA, G, HONDA, LANZA, LEON, MANO, OSO, TIENDA, YELMO, canto, silueta, tropa } from './goliat-dibujos.js'

const PISO = 298

// En qué momento de la parte está la escena al terminar de leer la frase que dice cada palabra.
export const hitos = {
  0: [[/filisteo/i, 0.26], [/Saúl/, 0.4], [/pelear/, 0.58], [/niño|mozo|muchacho/, 0.8]],
  1: [[/salvó|librado|libró/, 0.16], [/oso/, 0.42], [/filisteo/i, 0.62], [/Saúl/, 0.76]],
  2: [[/armadura|ropas/, 0.12], [/su cabeza/, 0.205], [/yelmo|almete|casco/, 0.22], [/malla|coraza/, 0.33], [/espada/, 0.5], [/sentía|andar|probado/, 0.66], [/mover|andar con/, 0.87], [/practiqu/, 0.89]],
  3: [[/piedras/, 0.36], [/alforja|saco|zurrón|bolsa/, 0.54], [/vara|bastón|palo/, 0.7], [/honda/, 0.84]],
  4: [[/David/, 0.12], [/vienes/, 0.34], [/lanza/, 0.4], [/voy|vengo/, 0.56], [/nombre/, 0.74]],
  5: [[/no depende|no salva/, 0.22], [/armas|espada/, 0.45], [/pertenece|de Jehová es|del Señor/, 0.68], [/entreg/, 0.85]],
  6: [[/Goliat|filisteo/i, 0.08], [/corrió/, 0.2], [/alforja|saco|bolsa/, 0.3], [/piedra/, 0.36], [/honda/, 0.5], [/frente/, 0.64], [/clavó|hincada|hundió|incrust/, 0.8]],
}
// Partes por segundo: la pelea se cuenta más despacio.
export const ritmo = (t) => (t >= 6 && t < 7 ? 0.2 : t >= 3 && t < 5 ? 0.27 : 0.4)
// Cuándo cambia el plano o algo está cayendo. Ninguna frase puede terminar acá adentro.
export const cambios = [[2.13, 2.2], [2.9, 2.98], [3.2, 3.31], [3.565, 3.67], [4.17, 4.3], [5.02, 5.14], [6.205, 6.285], [6.52, 6.585], [6.65, 6.73], [6.84, 6.99]]

const ropaDavid = { tunica: C.crema, faja: C.brasa, piel: C.piel, rulos: true }
// Lo que se lleva en la mano, girado como se lo ve y no respecto del brazo.
const enMano = (mundo, brazo, codo, torso = 0) => (t) => valor(mundo, t) - valor(brazo, t) - valor(codo, t) - valor(torso, t)
const cayado = (g, o) => ({ y: 22, g, o, caja: [-20, -80, 40, 150], dibujo: CAYADO })
const alforja = { caja: [-30, -60, 60, 80], dibujo: ALFORJA }

export function armar({ ancho: W, foco }) {
  const D = Math.max(600, W * 1.3) // de un lugar al siguiente: nunca se ven dos a la vez
  const A = 0, B = D, V = D * 2
  const borde = W * 0.75 + 60
  // De un lugar al otro: David y la cámara hacen juntos el camino.
  const viaje = [[3, A], [3.15, B], [3.76, B], [3.97, V]]
  const mirada = [[1.02, 0], [1.12, 60], [1.64, 60], [1.74, 0], [2.05, 0], [2.14, -14], [2.92, -14], [3.02, 0]]
  const camara = {
    x: (t) => foco + valor(viaje, t) + valor(mirada, t),
    z: [[0, 0.92], [0.3, 1], [2.04, 1], [2.13, 1.2], [2.9, 1.2], [3.02, 1], [3.7, 1], [3.95, 0.97], [5, 0.97], [5.05, 0.85], [6, 0.85], [6.08, 0.98], [6.93, 0.98], [6.942, 0.955, 'llega'], [6.965, 0.98], [7, 0.98], [7.6, 0.87]],
  }
  // Un lugar de la pantalla, en el plano que corresponda, con la cámara en ese sitio.
  const en = (prof, sitio, x) => (sitio + foco) * prof + x

  // ── David en el valle
  const enCuadro = [[0, 36], [2.36, 36], [2.48, 26, 'recta'], [2.66, 44, 'recta'], [2.8, 36, 'recta'], [3, 36], [3.15, -96], [3.76, -96], [3.97, -134], [6.1, -134], [6.2, -88, 'recta'], [6.4, -88], [6.6, -150]]
  const dx = (t) => valor(viaje, t) + valor(enCuadro, t)
  const pasos = marcha(dx, 66, 30)
  const brA = [[0.04, 6], [0.12, -62], [0.18, -56], [0.26, 62], [0.32, 62], [0.4, 4], [1.04, 4], [1.14, -96], [1.18, -96], [1.25, -52, 'cae'], [1.31, -52], [1.4, -112], [1.44, -112], [1.51, -52, 'cae'], [1.6, -76], [1.66, -76], [1.74, 4], [2.3, 4], [2.44, -30], [2.86, -36], [2.93, 4], [3.15, 4], [3.2, -46], [3.3, -46], [3.5, 0], [3.78, 0], [3.83, -58], [3.88, -58], [3.98, -22], [4.12, -22], [5, 0], [6.1, 0], [6.18, 24], [6.6, 8], [7.4, 8], [7.7, 24]]
  const coA = [[0, -14], [1.04, -20], [3.2, -8], [3.5, -18], [8, -18]]
  const brB = [[0, -34], [1.04, -34], [1.14, -104], [1.18, -104], [1.25, -58, 'cae'], [1.31, -58], [1.4, -118], [1.44, -118], [1.51, -58, 'cae'], [1.6, -34], [2, -34], [2.06, 0], [2.4, 0], [2.86, 10], [2.96, -34], [3.6, -34], [3.69, -62], [3.74, -62], [3.8, -34], [4.02, -34], [4.1, -120, 'llega'], [4.6, -120], [4.8, -34], [6, -34], [6.1, -10], [7.3, -10], [7.65, -124, 'llega'], [8, -124]]
  const coB = [[0, -52], [2, -52], [2.06, -12], [2.86, -12], [2.96, -52], [3.6, -52], [3.69, -28], [3.74, -28], [3.8, -52], [4.02, -52], [4.1, -10], [4.6, -10], [4.8, -52], [6, -52], [6.1, -30], [7.3, -30], [7.65, -8]]
  const torso = [[1.04, 0], [1.14, -8], [1.18, -8], [1.25, 13, 'cae'], [1.31, 13], [1.4, -10], [1.44, -10], [1.51, 13, 'cae'], [1.6, 0], [2.36, 0], [2.48, 8], [2.62, -6], [2.74, 10], [2.87, 20], [2.9, 6], [2.95, 0], [3.15, 0], [3.2, 32], [3.3, 32], [3.5, 0], [4.02, 0], [4.1, -5], [6, -3], [6.1, 13], [6.3, 13], [6.6, 0]]
  const tambaleo = [[2.36, 0], [2.48, 6], [2.62, -7], [2.72, 6], [2.86, 3], [2.93, 0]]
  const agacha = (v) => [[3.15, 0], [3.2, v], [3.3, v], [3.5, 0]]
  const puesta = (desde) => [[desde, 0], [desde + 0.001, 1], [2.9, 1], [2.901, 0]]
  const david = persona({
    ...ropaDavid, x: dx, y: PISO, e: 0.76, g: tambaleo, lado: [[1.01, -1], [1.04, 1, 'recta'], [1.67, 1], [1.7, -1, 'recta'], [2.92, -1], [2.95, 1, 'recta']],
    pose: {
      torso, brazoA: brA, codoA: coA, brazoB: brB, codoB: coB,
      cabeza: [[0, -10], [1, -12], [1.1, -6], [1.6, -12], [1.9, -12], [2.12, -4], [2.4, 0], [2.87, 12], [2.97, -8], [3.1, 0], [3.2, 14], [3.3, 14], [3.6, 0], [3.98, -12], [5.2, -12], [5.6, -22], [6, -16], [6.1, -4], [7.4, -4], [7.7, -14]],
      baja: (t) => valor(agacha(24), t) + pasos.brinco(t),
      piernaA: (t) => pasos.piernaA(t) + valor(agacha(-66), t) + valor([[2.8, 0], [2.86, -9], [2.93, 0]], t),
      piernaB: (t) => pasos.piernaB(t) + valor(agacha(56), t) + valor([[2.8, 0], [2.86, 9], [2.93, 0]], t),
    },
    // La armadura le queda enorme, pero va puesta: se mueve con su cuerpo.
    pecho: [
      alforja,
      { o: puesta(2.28), caja: [-36, -66, 74, 108], dibujo: COTA },
      { x: 9, y: -4, g: (t) => 24 + valor(tambaleo, t) * 2.2, o: puesta(2.46), caja: [-18, -30, 38, 100], dibujo: ESPADA },
    ],
    enCabeza: [{ y: -2, g: (t) => valor(tambaleo, t) * 1.6, o: puesta(2.2), caja: [-38, -66, 66, 70], dibujo: YELMO }],
    manoB: [cayado(enMano([[1.04, 0], [1.14, -22], [1.18, -22], [1.25, 58, 'cae'], [1.31, 58], [1.4, -24], [1.44, -24], [1.51, 58, 'cae'], [1.6, 0], [4.02, 0], [4.1, 14], [4.6, 14], [4.8, 0], [7.3, 0], [7.65, 14]], brB, coB), [[2.02, 1], [2.05, 0], [2.92, 0], [2.95, 1], [6.03, 1], [6.07, 0], [7.35, 0], [7.42, 1]])],
    manoA: [{ y: 24, g: enMano([[3.8, 0], [3.85, 10], [3.9, 0], [6.1, 0]], brA, coA, torso), o: [[3.77, 0], [3.79, 1]], caja: [-12, -4, 24, 52], dibujo: HONDA }],
  })
  // Las mismas piezas sueltas: vienen de las manos de Saúl y terminan en el suelo.
  const suelta = (desde, llega, x, y, g, caja, dibujo) => ({ x, y, g, lado: -1, e: 0.76, caja, dibujo, o: [[desde, 0], [desde + 0.01, 1], [llega, 1], [llega + 0.001, 0], [2.9, 0], [2.901, 1], [3.17, 1], [3.18, 0]] })
  const sueltas = [
    suelta(2.4, 2.46, [[2.4, -30], [2.46, valor(dx, 2.46) - 6], [2.9, 30], [2.97, 2, 'recta']], [[2.4, 210], [2.46, PISO - 41], [2.9, PISO - 41], [2.97, PISO - 2, 'cae']], [[2.46, -24], [2.9, -24], [2.97, 84, 'recta']], [-18, -30, 38, 100], ESPADA),
    suelta(2.03, 2.28, [[2.03, -60], [2.1, -20, 'llega'], [2.21, -18], [2.28, 36], [2.9, 36], [2.98, 84, 'recta']], [[2.03, 250], [2.1, 238], [2.21, 238], [2.28, PISO - 38], [2.9, PISO - 38], [2.98, PISO - 14, 'cae']], [[2.1, 0], [2.15, -5], [2.24, 0], [2.9, 0], [2.98, 86]], [-36, -66, 74, 108], COTA),
    suelta(2.13, 2.2, [[2.13, -20], [2.2, 35], [2.9, 35], [2.98, -22, 'recta']], [[2.13, 170], [2.165, 158, 'llega'], [2.2, PISO - 79, 'cae'], [2.9, PISO - 79], [2.93, PISO - 112, 'llega'], [2.98, PISO - 4, 'cae']], [[2.9, 0], [2.98, -108, 'recta']], [-38, -66, 66, 70], YELMO),
  ]

  // ── Saúl
  const sx = [[0, -152], [0.02, -152], [0.12, -72]] // sale de la tienda
  const andaSaul = marcha(sx, 80, 18)
  const saul = persona({
    x: sx, y: PISO, e: 1.12, o: [[0.015, 0], [0.05, 1]], tunica: '#8a2433', faja: '#f3c14f', larga: true, piel: C.piel, pelo: '#4a2410', barba: '#4a2410', sombra: 28,
    pose: {
      piernaA: andaSaul.piernaA, piernaB: andaSaul.piernaB, baja: andaSaul.brinco,
      torso: [[0.4, 0], [0.56, 6], [0.8, 8], [1, 3], [1.6, 0], [1.8, 5], [2.05, 4], [2.4, 0], [2.87, 5], [3, 0]],
      cabeza: [[0.2, 10], [0.56, -4], [0.66, -4], [0.8, 14], [1, 14], [1.6, 8], [2.7, 8], [2.87, 16], [3, 16]],
      brazoA: [[0.28, 4], [0.38, -66], [0.46, -52], [0.57, -104], [0.66, -104], [0.8, -48], [0.9, -48], [1.02, 4], [1.67, 4], [1.76, -104], [1.96, -96], [2.05, -74], [2.24, -78], [2.32, 4], [2.38, -56], [2.44, -56], [2.54, 4], [2.9, 4], [2.98, -58]],
      codoA: [[0.28, -14], [0.38, -30], [0.57, -8], [0.8, -20], [1.02, -14], [1.67, -14], [1.76, -18], [2.05, -8], [2.32, -14], [2.98, -50]],
      brazoB: [[1.98, 4], [2.06, -66], [2.24, -72], [2.32, 4], [2.9, 4], [2.98, -46]],
      codoB: [[1.98, -10], [2.06, -10], [2.9, -10], [2.98, -54]],
    },
    detras: [{ caja: [-60, -70, 100, 150], dibujo: pieza('M-12 -54Q-34 -20 -36 46Q-14 54 10 47L12 -54Z', '#5e1524', 2.5) }],
    enCabeza: [{ y: -36, caja: [-20, -20, 45, 30], dibujo: CORONA }],
  })

  // ── Goliat en el valle
  const gx = [[3.82, V + 280], [3.97, V + 106, 'llega'], [6, V + 106], [6.08, V + 90, 'recta'], [6.6, V + 90], [6.78, V + 108], [6.93, V + 142]]
  const andaG = marcha(gx, 60, 17)
  const GO = 1.06
  const brG = [[6, -50], [6.07, -62], [6.6, -62], [6.7, -125], [6.83, -125], [6.92, -20]]
  const coG = [[6, -40], [6.07, -28], [6.6, -28], [6.7, -40], [6.83, -40], [6.92, -14]]
  const dobla = (v) => [[6.8, 0], [6.86, v], [6.93, 0]]
  const clavada = { x: 24, y: -44, g: 20, caja: [-8, -8, 16, 16], dibujo: canto(5.6) }
  const gigante = {
    x: gx, y: PISO + 2, lado: -1, e: GO, o: [[3.8, 0], [3.81, 1, 'recta']], hijos: [
      { x: 4, caja: [-90, -16, 180, 32], dibujo: ovalo(0, 0, 62, 9, '#2a0f00', 0.3), o: [[6.84, 1], [6.92, 0]] },
      { g: [[6.84, 0], [6.93, 88, 'cae'], [6.944, 84.5, 'llega'], [6.96, 88]], hijos: [{ y: (t) => andaG.brinco(t) + valor(dobla(15), t), hijos: [
        { x: 13, y: -82, g: (t) => andaG.piernaB(t) - 6 + valor(dobla(-30), t), caja: [-30, -20, 70, 115], dibujo: G.pierna },
        { x: -15, y: -82, g: (t) => andaG.piernaA(t) + 7 + valor(dobla(38), t), caja: [-30, -20, 70, 115], dibujo: G.pierna },
        { y: -80, g: [[4, 0], [4.1, 5], [6, 0], [6.08, 8], [6.6, 0], [6.7, -13], [6.8, -9], [6.86, 20], [6.93, 0]], hijos: [
          // El brazo del escudo va detrás.
          { x: 22, y: -72, g: [[6, -34], [6.7, -34], [6.78, 14], [6.93, 0]], caja: [-30, -30, 60, 90], dibujo: G.brazo, hijos: [{ y: 36, g: [[6.7, -46], [6.78, -30], [6.93, -8]], caja: [-20, -20, 40, 75], dibujo: G.antebrazo, hijos: [
            { y: 30, x: 4, caja: [-52, -52, 104, 104], dibujo: ESCUDO, o: [[6.9, 1], [6.91, 0]] }] }] },
          { caja: [-60, -110, 120, 165], dibujo: G.torso, vive: 'respira' },
          { x: 2, y: -86, g: [[3.97, 8], [6, 8], [6.08, 12], [6.6, 0], [6.7, -24], [6.8, -16], [6.88, 16], [6.94, 2]], caja: [-60, -110, 110, 145], dibujo: G.cabeza, hijos: [{ ...clavada, o: [[6.6, 0], [6.61, 1]] }] },
          { x: -14, y: -72, g: brG, caja: [-30, -30, 60, 90], dibujo: G.brazo, hijos: [
            { y: 36, g: coG, caja: [-20, -20, 40, 75], dibujo: G.antebrazo, hijos: [
              { y: 34, g: enMano([[6, 3], [6.07, 82], [6.2, 86]], brG, coG), caja: [-22, -135, 44, 262], dibujo: LANZA, o: [[6.6, 1], [6.61, 0]] }] }] },
        ] },
      ] }] },
    ],
  }
  const lanzaCaida = { x: V + 132, y: [[6.68, 170], [6.77, PISO + 9, 'cae'], [6.785, PISO + 3, 'llega'], [6.8, PISO + 9]], g: [[6.68, 24], [6.77, 95, 'cae']], o: [[6.66, 0], [6.67, 1]], e: GO, caja: [-22, -135, 44, 262], dibujo: LANZA }
  const escudoCaido = { x: [[6.9, V + 20], [6.95, V + 62, 'llega']], y: [[6.9, PISO - 20], [6.94, PISO + 31, 'cae']], g: [[6.9, -40], [6.95, 4]], o: [[6.9, 0], [6.91, 1]], caja: [-52, -16, 106, 36], dibujo: ESCUDO_CAIDO }
  // Se levanta con el golpe y ya se fue cuando termina la frase.
  const polvo = [[-150, 20, 0.004], [-104, 27, 0], [-56, 22, 0.008], [10, 24, 0.004], [74, 20, 0.01], [140, 22, 0.002]].map(([x, r, d]) => ({
    x: [[6.922 + d, V + x], [6.99, V + x * 1.3 - 8, 'llega']], y: [[6.922, PISO + 10], [6.99, PISO - 12, 'llega']], e: [[6.922 + d, 0.2], [6.955, 1, 'llega'], [6.99, 1.25]], o: [[6.92 + d, 0], [6.93 + d, 0.9], [6.955, 0.7], [6.988, 0]],
    caja: [-r - 20, -r - 10, r * 2 + 40, r * 2 + 20], dibujo: disco(0, 0, r, '#e9b069') + disco(-r * 0.7, r * 0.3, r * 0.62, '#e0a057') + disco(r * 0.75, r * 0.25, r * 0.6, '#f0bf80'),
  }))

  // ── De cerca: la mano con las cinco piedras, y la alforja
  const fijo = (hijos) => [{ x: -foco, hijos }]
  const mx = [[3.42, -8], [3.48, -84]], my = [[3.22, 226], [3.33, 196, 'llega'], [3.42, 196], [3.48, 158]], mg = [[3.42, 0], [3.5, 15]]
  const bx = 78, by = [[3.38, 420], [3.45, 206, 'llega']]
  const montadas = [[-30, -16, 21], [10, -14, 23], [50, -24, 20], [-8, -42, 18], [30, -47, 19]].map(([x, y, r], i) => {
    const q = [[3.45 + i * 0.011, 0], [3.493 + i * 0.011, 1]]
    const hondo = i > 2 ? [[-20, 2], [18, -2]][i - 3] : [0, 40]
    return {
      x: (t) => { const k = valor(q, t); return (valor(mx, t) + x) * (1 - k) + (bx + hondo[0]) * k },
      y: (t) => { const k = valor(q, t); return (valor(my, t) + y + x * valor(mg, t) * 0.0174) * (1 - k) + (valor(by, t) + hondo[1]) * k - Math.sin(k * Math.PI) * 46 },
      g: (t) => i * 37 + valor(q, t) * 160, caja: [-28, -28, 58, 58], dibujo: canto(r),
    }
  })
  const deMano = (dibujo) => ({ x: mx, y: my, g: mg, caja: [-320, -90, 480, 370], dibujo })
  const deBolsa = (dibujo) => ({ x: bx, y: by, caja: [-80, -80, 160, 210], dibujo })
  const gotas = [[-40, 0], [16, 0.02], [70, 0.01]].map(([x, d]) => ({ x: x - 8, y: [[3.28 + d, 240], [3.35 + d, 300, 'cae']], o: [[3.27 + d, 0], [3.28 + d, 1], [3.34 + d, 1], [3.35 + d, 0]], caja: [-6, -10, 12, 20], dibujo: `<path d="M0 -9Q7 2 0 7Q-7 2 0 -9Z" fill="${C.aguaClara}"/>` }))
  const ola = (semilla, y, c, borde2) => terreno({ semilla, desde: -borde, hasta: borde, y, alto: 5, cada: 110, c, borde: borde2 })
  const mano = [
    ola(3, 262, C.agua, C.aguaClara), { x: -70, y: 286, caja: [-40, -25, 180, 95], dibujo: BRILLO, vive: 'corre' },
    ...fijo([deMano(MANO.atras), deBolsa(BOLSA.atras), ...montadas, deBolsa(BOLSA.frente), deMano(MANO.frente), ...gotas]),
    ola(8, 306, C.suelo, '#cf7a2c'),
  ]

  // ── De cerca: Goliat desde el suelo, y David con la luz a su espalda
  const chicoX = [[4.42, -160], [4.54, -112]]
  const andaChico = marcha(chicoX, 44, 30)
  const brC = [[4.6, -34], [4.72, -122, 'llega']], coC = [[4.6, -52], [4.72, -8]]
  const abajo = [
    { x: 96, y: 92, caja: [-130, -90, 270, 130], dibujo: nubarron('#a45c62') },
    ola(21, 300, '#7a3110', '#b4602a'),
    ...fijo([
      { x: 84, y: 326, caja: [-190, -20, 380, 40], dibujo: ovalo(10, 2, 160, 13, '#1e0a00', 0.35) },
      { x: 84, y: 322, e: [[4.3, 0.97], [5, 1.02, 'recta']], g: [[4.3, 0], [4.42, -1.6], [4.56, 1], [5, 0]], caja: [-140, -310, 260, 330], dibujo: DESDE_ABAJO },
      persona({ ...ropaDavid, x: chicoX, y: 322, e: 0.5, pose: { brazoA: [[4.4, 0], [4.56, 14]], brazoB: brC, codoB: coC, cabeza: [[4.3, -18], [4.7, -24]], piernaA: andaChico.piernaA, piernaB: andaChico.piernaB, baja: andaChico.brinco }, pecho: [alforja], manoB: [cayado(enMano([[4.6, 0], [4.72, 12]], brC, coC), 1)] }),
    ]),
  ]

  // ── De cerca: la honda
  const brH = [[6.36, -24], [6.4, -152], [6.47, -152], [6.492, -84, 'llega']], coH = [[6.36, -46], [6.4, -8], [6.47, -8], [6.492, -4]]
  const toH = [[6.28, 5], [6.35, -3], [6.4, -5], [6.468, -8], [6.492, 9, 'llega']]
  const brS = [[6.29, 26], [6.34, -80, 'llega'], [6.38, -80], [6.405, -134], [6.44, 24]], coS = [[6.29, -46], [6.34, -48], [6.405, -20], [6.44, -24]]
  const EH = 2.2, hx = -66, hy = 446
  const honda = fijo([
    { x: hx + 50, y: hy - 142 * EH, o: [[6.405, 0], [6.42, 1], [6.462, 1], [6.475, 0]], caja: [-92, -92, 184, 184], dibujo: raya('M-86 0A86 86 0 1 1 86 0A86 86 0 1 1 -86 0', C.crema, 9, 0.22) + raya('M-60 -61A86 86 0 0 1 80 -30', C.crema, 5, 0.6) },
    persona({
      ...ropaDavid, x: hx, y: hy, e: EH, sombra: 0,
      pose: { torso: toH, brazoA: brS, codoA: coS, brazoB: brH, codoB: coH, cabeza: [[6.34, 4], [6.4, -8], [6.468, -4], [6.492, -10]] },
      pecho: [alforja],
      manoA: [{ y: 25, o: [[6.4, 1], [6.401, 0]], caja: [-9, -9, 18, 18], dibujo: canto(6.4) }],
      manoB: [{ y: 24, e: 0.86, g: enMano([[6.385, 0], [6.41, -190, 'cae'], [6.468, -960, 'recta'], [6.492, -1166, 'llega'], [6.58, -1150]], brH, coH, toH), caja: [-12, -4, 24, 52], dibujo: HONDA, hijos: [{ y: 39, o: [[6.4, 0], [6.401, 1], [6.466, 1], [6.467, 0]], caja: [-9, -9, 18, 18], dibujo: canto(6.4) }] }],
    }),
  ])
  // La piedra vuela sobre los dos planos: la cámara la acompaña hasta la frente.
  const ex = 84, ey = 404, EG = 2.1
  const tiro = [{
    x: [[6.464, 16 - foco], [6.495, 92 - foco, 'llega'], [6.505, 92 - foco], [6.56, -112 - foco], [6.612, ex - foco - EG * 27, 'recta']], y: [[6.464, 60], [6.495, 104, 'llega'], [6.56, 122], [6.612, ey - EG * 129]],
    g: [[6.464, 28], [6.56, 6]], o: [[6.463, 0], [6.466, 1, 'recta'], [6.611, 1], [6.613, 0, 'recta']], caja: [-150, -18, 170, 36],
    dibujo: `<path d="M0 -12Q-70 -7 -140 0Q-70 7 0 12Z" fill="${C.crema}" opacity=".75"/><path d="M0 -6Q-40 -4 -84 0Q-40 4 0 6Z" fill="${C.piedraClara}" opacity=".8"/>` + canto(14),
  }]
  // ── De cerca: el golpe en la frente
  const golpe = fijo([{ x: ex, y: ey, lado: -1, e: EG, g: [[6.612, 0], [6.632, 5, 'llega'], [6.66, 4]], hijos: [
    { caja: [-60, -110, 120, 165], dibujo: G.torso },
    { x: 2, y: -86, g: [[6.54, 6], [6.612, 3], [6.632, -15, 'llega'], [6.66, -13]], caja: [-60, -110, 110, 145], dibujo: G.cabeza, hijos: [
      { x: 24, y: -44, e: [[6.612, 0.25], [6.63, 0.8, 'llega'], [6.66, 0.84]], g: [[6.612, -10], [6.66, 8]], o: [[6.611, 0], [6.614, 1, 'recta']], caja: [-48, -48, 96, 96], dibujo: CHISPA },
      { ...clavada, o: [[6.611, 0], [6.613, 1, 'recta']] },
    ] },
    { x: -14, y: -72, g: -24, caja: [-30, -30, 60, 90], dibujo: G.brazo },
  ] }])

  // ── Fondo
  const solX = [[0, -52], [3, -40], [3.3, 60], [3.6, 60], [3.8, -46], [4.1, -46], [4.24, -150], [5, -150], [5.14, -20], [6.2, -20], [6.28, 34], [6.5, 34], [6.57, -70], [6.66, -70], [6.72, -20], [8, -34]]
  const solY = [[0, 168], [1, 140], [3, 116], [3.3, 96], [3.6, 96], [4, 140], [4.24, 236], [4.7, 214], [5, 206], [5.14, 126], [6.2, 140], [6.28, 128], [6.72, 150], [7, 164], [8, 176]]
  const sol = [
    { x: solX, y: solY, e: [[4.5, 0.12], [4.74, 0.42, 'llega'], [5, 0.42], [5.2, 0.6], [5.66, 1, 'llega'], [6, 1], [6.1, 0.5]], o: [[4.5, 0], [4.74, 0.7], [5.04, 0.5], [5.4, 0.55], [5.66, 0.66], [6, 0.6], [6.12, 0]], g: [[4.5, -14], [6.12, 14, 'recta']], caja: [-640, -640, 1280, 1280], nitidez: 0.6,
      dibujo: `<defs><radialGradient id="goliat-rayos" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="640"><stop offset=".2" stop-color="${C.sol}"/><stop offset="1" stop-color="${C.sol}" stop-opacity="0"/></radialGradient></defs><g fill="url(#goliat-rayos)">${rayos(16, 640)}</g>` },
    { x: solX, y: solY, e: [[0, 0.9], [1.7, 0.9], [1.94, 1.12], [2.3, 0.9], [4.3, 0.8], [4.74, 1.1], [5.1, 0.9], [5.66, 1.2], [6.2, 0.95], [6.28, 1.35], [6.66, 1.35], [6.72, 0.95]], caja: [-105, -105, 210, 210], dibujo: disco(0, 0, 100, C.sol, 0.32) + disco(0, 0, 76, C.sol, 0.45) },
    { x: solX, y: solY, e: [[6.2, 1], [6.28, 1.4], [6.66, 1.4], [6.72, 1]], caja: [-58, -58, 116, 116], dibujo: disco(0, 0, 54, C.sol) },
  ]
  const cerros = (c, orla) => terreno({ semilla: 11, desde: -borde, hasta: D * 0.6 + borde, y: 232, alto: 24, cada: 150, c, borde: orla })
  const peligro = [[3.82, 0], [3.97, 0.6], [4.6, 0.8], [5.03, 0.5], [5.2, 0], [6, 0], [6.1, 0.4], [6.6, 0.55], [6.9, 0.3], [7, 0.1], [7.2, 0]]
  const lejos = [cerros(C.lejos, '#f9cf6a'), { ...cerros('#8e4630', '#b4684a'), o: peligro }]
  const nubes = []
  const nube = (x, y, e) => nubes.push({ x, y, e, caja: [-60, -34, 125, 56], dibujo: NUBE })
  for (let i = 0, x = -165; x > -borde - 60; x -= 265) nube(x, [98, 70][i++ % 2], 0.9)
  for (let i = 0, x = 112; x < D * 0.36 + borde + 60; x += 212) nube(x, [62, 96][i % 2], [0.75, 0.92][i++ % 2])
  const amenaza = (x, y, e, c) => ({ x: en(0.18, V, x), y, e, o: [[3.84, 0], [3.97, 1], [5.05, 1], [5.2, 0]], caja: [-130, -90, 270, 130], dibujo: nubarron(c) })
  nubes.push(amenaza(20, 96, 0.8, '#b8706c'), amenaza(128, 118, 1, '#a45c62'))
  // El peligro oscurece el cielo, solo donde está el dibujo.
  const velo = [{ caja: [-borde, 90, borde * 2, 470], nitidez: 0.25, o: peligro,
    dibujo: `<defs><linearGradient id="goliat-velo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5e1c38" stop-opacity="0"/><stop offset=".4" stop-color="#5e1c38"/></linearGradient></defs><rect x="${-borde}" y="90" width="${borde * 2}" height="470" fill="url(#goliat-velo)"/>` }]

  const P = 0.55
  const amenazaX = en(P, A, 92)
  const sombra = { x: amenazaX, y: [[0, 270], [1, 270], [1.08, 560, 'cae'], [1.49, 560], [1.6, 270, 'llega'], [1.765, 270], [1.834, 560, 'cae']], e: [[0, 0.62], [0.4, 0.66], [0.57, 0.9, 'llega'], [1.1, 0.9], [1.5, 0.84]], o: [[1.834, 1], [1.838, 0]], caja: [-90, -270, 165, 280], dibujo: silueta('#b4551a') }
  const asoma = (sitio, x, y0, y1, claves) => ({ x: en(P, sitio, x), y: claves.map(([t, v, c]) => [t, y0 + (y1 - y0) * v, ...(c ? [c] : [])]) })
  const leon = { ...asoma(A, 100, 380, 208, [[1.04, 0], [1.13, 1, 'llega'], [1.22, 1], [1.32, 0, 'cae']]), lado: -1, g: [[1.04, 12], [1.13, 0], [1.22, 4], [1.32, 42]], e: 1.12, o: [[1.04, 0], [1.05, 1], [1.32, 1], [1.33, 0]], caja: [-90, -90, 170, 200], dibujo: LEON }
  const oso = { ...asoma(A, 108, 400, 194, [[1.3, 0], [1.4, 1, 'llega'], [1.48, 1], [1.57, 0, 'cae']]), g: [[1.3, -8], [1.4, 0], [1.48, -3], [1.57, 34]], e: 1.08, o: [[1.3, 0], [1.31, 1], [1.57, 1], [1.58, 0]], caja: [-90, -90, 170, 230], dibujo: OSO }
  const lado = W < 600 ? [-58, 122] : [-W * 0.28, W * 0.28]
  const n = W < 600 ? 7 : 11
  const nuestra = tropa(5, n, 25, { ropa: '#a65312', ropa2: '#8b4210', punta: C.crema }), suya = tropa(9, n, 25, { ropa: '#6b1c10', ropa2: '#551409', punta: '#d99b38', casco: true })
  const alza = [[5.08, 0], [5.18, 1, 'llega'], [7.3, 1], [7.5, 1.14, 'llega']]
  const cede = [[5.1, 0], [5.2, 1, 'llega'], [5.74, 1], [5.85, 0.86], [6.94, 0.86], [7.25, -0.4, 'cae']]
  // «No depende de las armas»: las lanzas bajan y la gente queda. Las de Israel vuelven a subir para festejar.
  const bajan = (y, sube) => ({ y: [[5.3, 0], [5.42, 84], ...(sube ? [[7.35, 84], [7.6, 0, 'llega']] : [])], caja: [-160, -90, 320, 170], dibujo: y })
  const ejercito = (x, claves, { gente, lanzas }, sube, o) => ({ ...asoma(V, x, 350, 232, claves), o, hijos: [bajan(lanzas, sube), { caja: [-160, -50, 320, 130], dibujo: gente }] })
  const matorral = [-78, -52, -20, 14, 44, 76].map((x, i) => mata(en(P, A, 102 + x), 268 - (i % 2) * 3, 0.5 + (i % 3) * 0.12, '#b5651a')).join('')
  const medio = [
    sombra, leon, oso,
    ejercito(lado[0], alza, nuestra, true, [[5.07, 0], [5.08, 1]]), ejercito(lado[1], cede, suya, false, [[5.09, 0], [5.1, 1], [7.24, 1], [7.25, 0]]),
    { ...terreno({ semilla: 24, desde: -borde, hasta: D * 2 * P + borde, y: 262, alto: 8, cada: 210, c: C.medio, borde: '#f2a84a', encima: [[en(P, A, -196), 0.7], [en(P, B, -196), 0.62], [en(P, B, 66), 0.86], [en(P, B, 116), 0.62]].map(([x, s]) => olivo(x, 270, s)).join('') + `<path d="M${en(P, A, 0)} 276Q${en(P, A, 100)} 236 ${en(P, A, 200)} 276Z" fill="${C.medio}"/>` + matorral }) },
  ]
  const r = azar(77)
  let matas = ''
  for (let x = -borde; x < D * 2 + borde; x += 52 + r() * 60) matas += r() > 0.3 ? mata(x, PISO + 2 + r() * 10, 0.5 + r() * 0.35, r() > 0.5 ? '#7d350c' : '#c4681c') : roca(x, PISO + 4 + r() * 12, 0.4 + r() * 0.35, '#7d350c')
  const suelo = [
    { ...terreno({ semilla: 31, desde: -borde, hasta: D * 2 + borde, y: 286, alto: 3, cada: 260, c: C.suelo, borde: '#cf7a2c' }) },
    { x: B + 6, y: PISO + 22, caja: [-90, -36, 300, 145], dibujo: ARROYO },
    { x: B + 6, y: PISO + 22, caja: [-40, -30, 180, 110], dibujo: BRILLO, vive: 'corre' },
    { caja: [-borde, 262, D * 2 + borde * 2, 70], dibujo: matas },
    { x: -86, y: PISO - 8, caja: [-160, -200, 175, 215], dibujo: TIENDA },
    { x: -164, y: PISO - 202, caja: [-4, -12, 70, 46], dibujo: BANDERA, vive: 'ondea' },
    saul, david, ...sueltas, lanzaCaida, gigante, escudoCaido, ...polvo,
  ]
  // Adelante, sin plantas delante de los personajes.
  let pie = ''
  const libre = (x) => [A, B, V].every((s) => Math.abs(x - en(1.25, s, -20)) > (s === V ? 200 : 130))
  for (let x = -borde; x < D * 2.5 + borde; x += 90 + r() * 120) { const planta = r() > 0.45, s = 0.9 + r() * 0.6; pie += planta && libre(x) ? mata(x, 346, s + 0.3, C.hondo) : roca(x, 348, s, C.hondo) }
  const frente = [{ ...terreno({ semilla: 45, desde: -borde, hasta: D * 2.5 + borde, y: 340, alto: 5, cada: 200, c: C.hondo, encima: pie }), caja: [-borde, 296, D * 2.5 + borde * 2, 270] }]

  const valle = [[3.2, 0], [3.26, FUERA, 'cae'], [3.6, FUERA], [3.67, 0, 'llega'], [4.17, 0], [4.23, FUERA, 'cae'], [5.07, FUERA], [5.14, 0, 'llega'], [6.205, 0], [6.25, FUERA, 'cae'], [6.685, FUERA], [6.73, 0, 'llega']]
  const lado2 = W + FUERA + 10
  return {
    cielo: C.cielo,
    cielos: [
      { color: C.arroyo, o: [[3.02, 0], [3.3, 1], [3.58, 1], [3.76, 0]] },
      { color: C.tarde, o: [[3.72, 0], [3.86, 0.7], [5.2, 0], [5.95, 0], [6.1, 0.85], [6.3, 1], [7, 0.5], [7.5, 0]] },
      { color: C.peligro, o: [[3.82, 0], [3.98, 1], [4.6, 1], [4.8, 0.72], [5.03, 0.6], [5.2, 0]] },
      { color: C.luz, o: [[1.66, 0], [1.94, 0.5], [2.3, 0], [4.56, 0], [4.76, 0.3], [5.04, 0.3], [5.6, 1], [5.95, 0.9], [6.1, 0], [6.61, 0], [6.62, 0.9, 'llega'], [6.66, 0.3], [6.72, 0], [7, 0], [8, 0.8]] },
    ],
    camara,
    planos: [
      { prof: 0, capas: [...velo, ...sol] }, { prof: 0.18, capas: nubes }, { prof: 0.3, capas: lejos },
      { prof: P, capas: medio, y: valle }, { prof: 1, capas: suelo, y: valle },
      { prof: 0, capas: mano, y: [[3.22, FUERA], [3.31, 0, 'llega'], [3.565, 0], [3.62, FUERA, 'cae']] },
      { prof: 0, capas: abajo, y: [[4.2, FUERA], [4.3, 0, 'llega'], [5.02, 0], [5.07, FUERA, 'cae']] },
      { prof: 0, capas: honda, y: [[6.225, FUERA], [6.285, 0, 'llega']], x: [[6.52, 0], [6.575, -lado2]] },
      { prof: 0, capas: golpe, x: [[6.525, lado2], [6.585, 0, 'llega']], y: [[6.65, 0], [6.685, FUERA, 'cae']] },
      { prof: 0, capas: tiro, y: [[6.46, FUERA], [6.461, 0], [6.62, 0], [6.621, FUERA]] },
      { prof: 1.25, capas: frente },
    ],
  }
}
