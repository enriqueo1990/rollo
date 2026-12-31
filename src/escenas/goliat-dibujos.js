// Los dibujos de David y Goliat. Cada uno gira desde su (0, 0).
import { azar } from '../lib/azar.js'
import { f, estrella } from '../lib/trazos.js'
import { disco, ovalo, parte, pieza, raya, tenir } from './papel.js'

export const C = {
  cielo: '#f7c948', arroyo: '#cfe3cb', peligro: '#cf8a86', tarde: '#f3a05f', luz: '#ffe08a', sol: '#fff1b0', brasa: '#c8421e',
  lejos: '#f0ac35', medio: '#de8420', suelo: '#9a430f', hondo: '#5c2c05',
  crema: '#fff4cf', piel: '#a9633a', bronce: '#c98a2b', agua: '#1f8a99', aguaHonda: '#146370', aguaClara: '#7fd0cf',
  piedra: '#5f717b', piedraClara: '#93a7ae',
}

// ── Paisaje. Lo que comparten las historias está en paisaje.js y objetos.js.
export const TIENDA = pieza('M-150 6L-78 -168L4 6Z', '#a63a1c', 5) + pieza('M-78 -168L-112 6H-150Z', '#7f2812', 0) +
  pieza('M-78 -168L-60 6H-94Z', C.crema, 0) + pieza('M-78 -168L-26 6H4Z', '#c8552b', 0) +
  pieza('M-78 -112Q-60 -40 -52 6H-104Q-94 -42 -78 -112Z', '#3f1809', 0) + raya('M-78 -168V-196', C.hondo, 4)
export const BANDERA = pieza('M0 0Q16 -7 30 0T58 0L50 11L58 22Q44 29 30 22T0 22Z', C.brasa, 1.5)
export const ARROYO = `<path d="M-6 -34Q-74 -10 -34 16Q22 50 -46 104H196Q206 48 104 14Q46 -8 32 -34Z" fill="${C.aguaHonda}"/><path d="M2 -34Q-58 -10 -22 16Q36 50 -30 104H180Q188 50 90 16Q34 -6 26 -34Z" fill="${C.agua}"/>`
export const BRILLO = raya('M-20 -12Q-6 -7 8 -11M8 10Q28 16 48 11M40 34Q66 40 92 33M52 60Q86 67 122 58M12 -23Q18 -21 24 -23', C.aguaClara, 3.2, 0.9)

// ── Lo de David
export const ALFORJA = raya('M-11 -47L13 -2', '#7a3b12', 3) + pieza('M6 -6Q15 -10 23 -5Q26 9 21 14Q13 17 6 12Z', '#7a3b12', 1.4) + pieza('M6 -6Q15 -10 23 -5L22 2Q14 6 6 1Z', '#94501f', 0)
export const HONDA = raya('M-1.5 0L-6 38M1.5 0L6 38', '#4a1f08', 2.2) + pieza('M-10 36Q0 53 10 36Q0 42 -10 36Z', '#4a1f08', 0)
export const canto = (r) => ovalo(r * 0.12, r * 0.16, r, r * 0.8, '#000', 0.2) + ovalo(0, 0, r, r * 0.79, C.piedra) + `<path d="M${f(-r * 0.72)} ${f(-r * 0.1)}Q${f(-r * 0.55)} ${f(-r * 0.62)} ${f(r * 0.1)} ${f(-r * 0.6)}Q${f(-r * 0.35)} ${f(-r * 0.4)} ${f(-r * 0.72)} ${f(-r * 0.1)}Z" fill="${C.piedraClara}"/>`

// La armadura de Saúl, puesta: medida desde la cadera de David. Le llega a los pies.
export const COTA = pieza('M-15 -56Q-28 -52 -31 -31L-19 -27Q-17 -12 -17 -5Q-22 14 -25 33Q0 42 25 33Q22 14 17 -5Q17 -12 19 -27L31 -31Q28 -52 15 -56Q0 -61 -15 -56Z', '#8f5a1c', 2.5) +
  Array.from({ length: 8 }, (_, k) => { const n = k < 4 ? 3 : 4; return raya(`M${-n * 5} ${-47 + k * 10.4}` + 'q5 6 10 0'.repeat(n), '#e0a848', 1.9) }).join('') +
  pieza('M-18 -9Q0 -3 18 -9L18.5 -1Q0 5 -18.5 -1Z', '#4a1f08', 1) + pieza('M-4 -7H4V1H-4Z', '#f0bd55', 0)
export const YELMO = pieza('M-19 -5Q-25 -46 2 -47Q26 -46 23 -19L15 -17Q4 -22 -5 -16L-8 -3Z', C.bronce, 2) + raya('M-20 -27Q2 -35 23 -26', '#8a5614', 3) +
  pieza('M10 -46Q6 -62 -10 -60Q-31 -55 -33 -30Q-34 -20 -30 -13Q-28 -28 -21 -37Q-12 -47 10 -46Z', C.brasa, 1)
export const ESPADA = pieza('M-5 0H5L4 56L0 64L-4 56Z', '#5c1a10', 1.4) + raya('M0 6V52', '#8e3420', 1.6) + pieza('M-13 -5H13V2H-13Z', '#f0bd55', 1) + pieza('M-3 -21H3V-5H-3Z', '#4a1f08', 0) + disco(0, -22, 5, '#f0bd55')

// ── La mano con las cinco piedras, de cerca
export const MANO = {
  atras: pieza('M-172 48Q-240 116 -310 236L-140 262Q-112 190 -92 128Q-124 84 -172 48Z', C.crema, 4) + raya('M-196 92Q-160 118 -140 160M-232 140Q-190 170 -170 214', '#000', 2.5, 0.12) +
    pieza('M-98 -6Q-138 18 -176 56Q-134 82 -104 126Q-84 96 -56 68Z', '#96552f', 0) +
    pieza('M-98 -6Q-70 -26 -44 -14Q-6 4 40 -10Q84 -24 106 -56Q116 -72 130 -64Q142 -54 132 -28Q108 30 62 54Q10 78 -60 66Z', '#8a4b29', 4),
  frente: pieza('M-100 -4Q-88 30 -42 34Q18 40 64 13Q102 -10 122 -42Q136 -36 131 -26Q108 30 62 54Q10 78 -60 68Q-84 92 -104 126Q-134 82 -172 58Q-134 18 -100 -4Z', C.piel, 0) +
    raya('M40 33Q62 28 84 6M22 44Q52 40 70 26M4 54Q34 54 52 42', '#7d4322', 2.6) +
    pieza('M-86 36Q-62 -10 -22 -27Q2 -36 8 -22Q12 -7 -10 3Q-30 16 -42 44Q-64 58 -86 36Z', '#b87247', 3) + pieza('M-8 -28Q6 -31 6 -20Q-2 -14 -12 -20Z', '#e0a67c', 0),
}
export const BOLSA = {
  atras: raya('M-49 -2Q-58 -74 2 -76Q58 -74 49 -2', '#4a1f08', 6) + ovalo(0, 0, 55, 16, '#3a1806'),
  frente: pieza('M-55 0Q-72 58 -50 108Q0 130 52 108Q72 58 55 0Q0 30 -55 0Z', '#7a3b12', 5) + pieza('M-55 0Q0 30 55 0L58 18Q0 50 -58 18Z', '#94501f', 1.5) +
    `<path d="M-48 104Q0 122 50 104" fill="none" stroke="#c07a3c" stroke-width="2.6" stroke-dasharray="7 6"/><path d="M-57 26Q0 56 57 26" fill="none" stroke="#c07a3c" stroke-width="2.2" stroke-dasharray="6 6"/>`,
}

// ── Goliat de perfil. Mira a la derecha; mide 250 con la cimera.
const placas = (x0, y0, filas, n, a, b) => {
  let s = ''
  for (let fila = 0; fila < filas; fila++) for (let i = -n; i <= n; i++) {
    const x = i * a + (fila % 2 ? a / 2 : 0), y = y0 + fila * b
    if (Math.abs(x) < x0 - fila * 0.9) s += `<path d="M${f(x - a * 0.49)} ${f(y)}h${f(a * 0.98)}v${f(b * 0.45)}q${f(-a * 0.49)} ${f(b * 0.64)} ${f(-a * 0.98)} 0Z" fill="${(i + fila) % 2 ? '#d99b38' : '#b87722'}"/>`
  }
  return s
}
const PIEL = '#87492a', SOMBRA = '#5f2f18'
export const G = {
  torso: pieza('M-34 -90Q-52 -62 -38 -8L-42 34Q0 44 40 34L36 -8Q50 -62 34 -90Q0 -104 -34 -90Z', '#6b1c10', 4) +
    [-32, -20, -8, 4, 16, 28].map((x) => pieza(`M${x - 5} 2H${x + 6}L${x + 7} 30L${x + 1} 36L${x - 6} 30Z`, x % 8 ? '#5e2c0e' : '#733a16', 1)).join('') +
    pieza('M-34 -90Q-52 -62 -38 0Q0 9 36 0Q50 -62 34 -90Q0 -104 -34 -90Z', '#a5661a', 0) + placas(41, -82, 7, 4, 9.4, 11) +
    pieza('M-39 -9Q0 1 37 -9L37 3Q0 12 -39 3Z', '#4a1f08', 2) + disco(0, -1, 6, '#f0bd55'),
  pierna: pieza('M-15 -8Q-18 34 -12 74L-13 80H24Q26 70 9 68Q16 34 16 -8Z', PIEL, 2.5) +
    pieza('M-13 28Q0 22 14 28Q15 52 9 69H-11Q-15 50 -13 28Z', C.bronce, 1) + raya('M0 30V66', '#8a5614', 2.5) + raya('M-13 82H24', '#3d1c06', 5),
  brazo: pieza('M-17 -8Q-23 18 -15 40Q0 46 14 40Q23 16 16 -8Q0 -20 -17 -8Z', PIEL, 3) + pieza('M-22 -8Q-23 10 -17 16Q0 23 18 15Q23 2 18 -12Q0 -26 -22 -8Z', C.bronce, 1) + raya('M-18 9Q0 15 18 8', '#8a5614', 2.5),
  antebrazo: pieza('M-11 -5L-10 28Q-14 45 0 46Q14 45 10 28L12 -5Q0 -11 -11 -5Z', PIEL, 2.5) + pieza('M-11.5 3L-10 25H10L12 3Q0 -2 -11.5 3Z', '#5e2c0e', 0) + raya('M-10 10H11M-10 18H10', '#e0a848', 2),
  // La frente queda descubierta entre el casco y las cejas: ahí pega la piedra.
  cabeza: pieza('M-15 8V-18H14V8Q0 18 -15 8Z', SOMBRA, 0) +
    pieza('M-19 -32Q-18 -60 6 -60Q26 -58 26 -44L28 -38L24 -33L32 -23Q31 -18 25 -18Q25 -4 6 -4Q-18 -8 -19 -32Z', PIEL, 2.5) +
    pieza('M4 -39L28 -41L29 -36L23 -31Q13 -30 6 -34Z', '#3f1b0b', 0) +
    pieza('M-15 -28Q-6 -16 8 -20Q19 -25 27 -19Q32 10 10 30Q-14 14 -15 -28Z', '#241005', 1.5) + raya('M0 -10Q4 8 9 20M12 -14Q15 2 13 14', '#4d2410', 2) +
    pieza('M28 -50Q25 -76 0 -76Q-28 -74 -27 -38L-26 -10Q-16 -4 -11 -12L-9 -37Q-4 -52 28 -50Z', C.bronce, 2) + raya('M-25 -46Q-4 -62 27 -56', '#8a5614', 3) +
    pieza('M18 -73Q14 -92 -10 -90Q-42 -84 -46 -44Q-47 -26 -40 -10Q-38 -34 -31 -50Q-20 -74 18 -73Z', '#a52a14', 2) + raya('M6 -78Q4 -84 0 -88M-10 -73Q-15 -80 -20 -86M-22 -63Q-30 -68 -36 -73M-30 -49Q-38 -52 -45 -54M-35 -34Q-41 -34 -46 -36', '#6f170b', 2),
}
// Se empuña en su (0, 0).
export const LANZA = raya('M0 118V-72', '#4a220a', 7) + raya('M0 80V-60', '#74401a', 2.4) + pieza('M0 -128L13 -92L5 -72H-5L-13 -92Z', '#e9d9b0', 2.5) + pieza('M0 -128L13 -92L5 -72H0Z', '#bfa877', 0)
export const ESCUDO = disco(3, 5, 45, '#000', 0.18) + disco(0, 0, 45, '#6b1c10') + disco(0, 0, 40, C.bronce) + disco(0, 0, 30, '#8f5516') + estrella(0, 0, 27, '#e6b04a', 8) + disco(0, 0, 9, '#fbdc8c')
export const ESCUDO_CAIDO = ovalo(3, 5, 48, 12, '#000', 0.2) + ovalo(0, 0, 46, 11, '#6b1c10') + ovalo(0, -2, 41, 9, C.bronce) + ovalo(0, -2.5, 28, 5.5, '#8f5516') + ovalo(0, -4, 9, 3, '#fbdc8c')
export const CHISPA = estrella(0, 0, 44, C.brasa, 9) + estrella(0, 0, 31, C.crema, 9)

// Su silueta en el cerro, mientras todavía es solo una amenaza: el mismo Goliat, casi de un solo color.
export const silueta = (c) => `<g transform="scale(-1 1)">${tenir(parte(LANZA, 52, -128) +
  parte(G.pierna, 13, -82, -5) + parte(G.pierna, -15, -82, 6) + parte(G.torso, 0, -80) + parte(G.cabeza, 2, -166, 6) +
  parte(G.brazo + parte(G.antebrazo, 0, 36, -52), -8, -152, -42), c, 0.76)}</g>`

// ── Goliat visto desde el suelo: los pies enormes, la cabeza allá arriba. (0, 0) está entre los pies.
const espejo = (d) => d + `<g transform="scale(-1 1)">${d}</g>`
export const DESDE_ABAJO = pieza('M-134 10H-121L-78 -246L-83 -247Z', '#4a220a', 3) + pieza('M-81 -296L-72 -268L-78 -244H-84L-91 -270Z', '#e9d9b0', 2) + pieza('M-81 -296L-72 -268L-78 -244H-81Z', '#bfa877', 0) +
  espejo(pieza('M-64 -122L-50 -164H-5L-20 -120Z', SOMBRA, 0)) +
  espejo(pieza('M-108 0Q-114 -28 -82 -42L-28 -40Q-16 -14 -20 0Z', PIEL, 3) + raya('M-108 3H-20', '#2e1204', 8) + raya('M-104 -14Q-70 -28 -24 -18M-90 -34Q-60 -22 -28 -30', '#3d1c06', 6) +
    pieza('M-86 -34Q-97 -84 -65 -134L-25 -132Q-20 -80 -30 -34Q-58 -22 -86 -34Z', C.bronce, 3) + pieza('M-57 -28Q-68 -84 -45 -134L-25 -132Q-20 -80 -30 -34Q-42 -28 -57 -28Z', '#a5661a', 0) + raya('M-57 -30Q-66 -84 -45 -126', '#f0bd55', 3) + raya('M-90 -64Q-60 -52 -26 -62M-86 -100Q-56 -90 -24 -98', '#8a5614', 2.5) + pieza('M-66 -132Q-62 -152 -44 -152Q-26 -152 -24 -130Q-44 -120 -66 -132Z', '#e0a848', 1.5) + ovalo(-45, -137, 9, 7, '#a5661a')) +
  pieza('M-66 -142L-44 -200H44L66 -142Q0 -126 -66 -142Z', '#4a1f08', 3) + [-3, -2, -1, 0, 1, 2, 3].map((i) => pieza(`M${f(i * 12 - 5)} -198H${f(i * 12 + 5)}L${f(i * 17.5 + 7.5)} -144L${f(i * 17.5)} -137L${f(i * 17.5 - 7.5)} -144Z`, i % 2 ? '#733a16' : '#5e2c0e', 1)).join('') +
  pieza('M-45 -194Q-62 -232 -48 -250Q0 -262 48 -250Q62 -232 45 -194Q0 -184 -45 -194Z', '#a5661a', 2) + placas(48, -246, 5, 5, 9.6, 10) + pieza('M-46 -203Q0 -194 46 -203L46 -192Q0 -182 -46 -192Z', '#4a1f08', 1) + disco(0, -193, 6, '#f0bd55') +
  raya('M57 -238L88 -202', PIEL, 23) + raya('M88 -202L84 -166', PIEL, 21) + raya('M76 -186L98 -184M75 -176L97 -174', '#e0a848', 3) + disco(82, -156, 14, PIEL) + raya('M-57 -238L-86 -202', PIEL, 23) + raya('M-86 -202L-95 -166', PIEL, 21) + raya('M-83 -190L-101 -186M-86 -180L-103 -176', '#e0a848', 3) + disco(-98, -160, 13, PIEL) +
  espejo(disco(-54, -243, 17, C.bronce) + raya('M-68 -236Q-54 -226 -40 -236', '#8a5614', 3)) +
  pieza('M34 -190L44 -192L78 -104L70 -98Z', '#5c1a10', 2) + pieza('M26 -194L48 -200L50 -194L28 -187Z', '#f0bd55', 1) + raya('M37 -196L32 -210', '#2e1204', 6) +
  pieza('M-13 -248V-262H13V-248Q0 -242 -13 -248Z', SOMBRA, 0) + ovalo(0, -266, 14, 17, PIEL) + pieza('M-14 -265Q0 -255 14 -265Q15 -240 0 -233Q-15 -240 -14 -265Z', '#241005', 1) + pieza('M-13 -273H13L10 -266Q0 -264 -10 -266Z', '#3f1b0b', 0) +
  pieza('M-17 -258Q-21 -290 0 -291Q21 -290 17 -258L12 -260L11 -275Q0 -281 -11 -275L-12 -260Z', C.bronce, 1.5) + pieza('M-5 -288Q-6 -304 0 -306Q6 -304 5 -288Z', '#a52a14', 0)

// ── Las fieras de David
export const LEON = pieza('M-64 100Q-72 6 -38 -8Q-8 -20 14 -14L24 100Z', '#a34a12', 0) +
  Array.from({ length: 13 }, (_, i) => `<path d="M-15 0Q0 -46 15 0Z" fill="${i % 2 ? '#6b2608' : '#83340b'}" transform="translate(30 -24) rotate(${f(i * 27.7)}) translate(0 -22)"/>`).join('') + disco(30, -24, 29, '#83340b') +
  pieza('M8 -40Q12 -52 24 -49Q34 -52 46 -46Q58 -34 66 -27Q68 -19 58 -17L40 -13Q42 -8 56 -7Q50 5 34 3Q10 0 8 -40Z', '#d9791f', 0) +
  '<path d="M44 -14L47 -7L50 -14ZM54 -16L56 -10L59 -17ZM46 -2L49 -8L52 -3Z" fill="#fff4cf"/><path d="M62 -29Q68 -28 67 -22L60 -24Z" fill="#3f1809"/>' + raya('M38 -37L50 -33', '#6b2608', 3.5) + pieza('M12 -44Q8 -58 20 -56L26 -47Z', '#d9791f', 0) +
  pieza('M4 100Q4 20 26 8L44 -4Q56 -2 52 10L36 22Q30 40 32 100Z', '#c2681a', 1.5) + '<path d="M44 -4l9 -5l-2 8ZM50 1l10 -2l-6 7ZM51 7l9 2l-9 4Z" fill="#fff4cf"/>'
export const OSO = pieza('M-50 130Q-58 6 -34 -34Q-14 -58 8 -44Q42 -20 46 130Z', '#5f270a', 0) +
  pieza('M-34 -46Q-42 -62 -28 -66Q-20 -78 0 -72Q12 -76 16 -66Q18 -58 11 -52Q8 -30 -8 -26Q-22 -22 -40 -30Q-50 -32 -50 -40Q-44 -48 -34 -46Z', '#7d360f', 2) + raya('M-36 -50L-25 -47', '#2a1005', 3) +
  '<path d="M-50 -41Q-46 -47 -41 -44L-44 -37Z" fill="#2a1005"/><path d="M-41 -30Q-28 -26 -18 -30Q-26 -18 -38 -23Z" fill="#2a1005"/><path d="M-37 -29l2 5l3 -5ZM-28 -28l2 5l3 -5Z" fill="#fff4cf"/>' +
  pieza('M-26 0Q-46 -10 -62 -30Q-72 -28 -70 -16Q-56 10 -28 22Z', '#4f2006', 2) + '<path d="M-62 -30l-8 -7l1 10ZM-68 -26l-10 -3l5 9ZM-70 -19l-10 3l9 5Z" fill="#fff4cf"/>' +
  pieza('M18 -8Q44 -22 54 -44Q66 -44 64 -30Q54 0 26 18Z', '#4f2006', 2) + '<path d="M54 -44l4 -10l4 9ZM60 -42l9 -7l-1 11Z" fill="#fff4cf"/>'

// Una fila de soldados tras el cerro, y aparte sus lanzas, que pueden bajar solas.
export function tropa(semilla, n, paso, { ropa, ropa2, punta, casco }) {
  const r = azar(semilla)
  let gente = '', lanzas = ''
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * paso + (r() - 0.5) * 6, y = (r() - 0.5) * 8 + Math.abs(i - (n - 1) / 2) * 1.6
    lanzas += raya(`M${f(x + 11)} ${f(y + 60)}V${f(y - 52)}`, ropa2, 2.8) + `<path d="M${f(x + 11)} ${f(y - 68)}l5 15h-10Z" fill="${punta}"/>`
    gente += pieza(`M${f(x - 12)} ${f(y + 70)}V${f(y - 2)}Q${f(x)} ${f(y - 15)} ${f(x + 12)} ${f(y - 2)}V${f(y + 70)}Z`, i % 2 ? ropa : ropa2, 1.5) + ovalo(x, y - 16, 7.5, 9, i % 2 ? '#8a4b29' : '#9c5a33') +
      (casco
        ? `<path d="M${f(x - 9)} ${f(y - 14)}Q${f(x - 9)} ${f(y - 29)} ${f(x)} ${f(y - 29)}Q${f(x + 9)} ${f(y - 29)} ${f(x + 9)} ${f(y - 18)}H${f(x - 4)}L${f(x - 5)} ${f(y - 12)}Z" fill="${C.bronce}"/>` + raya(`M${f(x - 7)} ${f(y - 29)}Q${f(x)} ${f(y - 35)} ${f(x + 6)} ${f(y - 30)}`, '#a52a14', 4)
        : `<path d="M${f(x - 9)} ${f(y - 6)}Q${f(x - 12)} ${f(y - 28)} ${f(x)} ${f(y - 28)}Q${f(x + 10)} ${f(y - 28)} ${f(x + 9)} ${f(y - 19)}H${f(x - 4)}L${f(x - 5)} ${f(y - 4)}Z" fill="${C.crema}"/>` + raya(`M${f(x - 9)} ${f(y - 20)}H${f(x + 9)}`, C.brasa, 2.4)) +
      (i % 3 ? '' : disco(x - 4, y + 16, 12, punta) + disco(x - 4, y + 16, 7.5, ropa))
  }
  return { gente, lanzas }
}
