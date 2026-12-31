// Los nuevos para todos los días.
import { T, L, O, C, CS, R, RS, A, AS, Y, YS, V, VS, M, MS, B, BS, g, p, c, e, vol, letras, frase } from './piezas.mjs'
import { rulo, pata, mueve, cae, conBrazo, OJO, CEJA, BOCA } from './rulo-marca.mjs'

const dos = (a, ya, b, yb, o = {}, q = {}) => frase(a, ya, { x: 196, ancho: 360, max: 114, panza: 0, ...o }) + frase(b, yb, { x: 202, ancho: 400, max: 144, ...q })

export const DIARIO = [
  { clave: 'jaja', nombre: 'A carcajadas', borde: [Y, YS], dibujo: () => g('translate(50 92) translate(200 236) scale(1.1) rotate(-80) translate(-200 -236)', rulo({ cara: OJO.fuerza() + BOCA.abierta(1.9), brazos: [[-44, 98], [44, 98]], patas: [[-8, 104], [-40, 116]], giro: 8, patea: true }))
    + cae(64, 190, 1.5, 0.2, -30) + cae(28, 224, 1.15, 0.7, -58)
    + mueve('ja', letras('JA', 74, 122, 132, { f: R, s: RS, giro: -16, baile: [[-5, 4], [4, 0]] }), [74, 86], 0.6) + mueve('ja', letras('JA', 432, 112, 138, { f: R, s: RS, giro: 13, baile: [[-4, 0], [6, 4]] }), [432, 74], 0.2) + mueve('ja', letras('JA', 254, 98, 178, { f: B, s: BS, giro: -2, baile: [[-6, 2], [5, 0]] }), [254, 42], 0.4) },

  { clave: 'cafe', nombre: 'Primero café', borde: [C, CS], dibujo: () => rulo({ cara: OJO.cansados() + BOCA.recta(), orejas: 14, giro: -4, brazos: [0, 0] })
    + p('M258 306Q318 300 312 340Q304 374 250 362', 'none', 36) + p('M258 306Q318 300 312 340Q304 374 250 362', 'none', 20, A) + vol('M132 290H264V362Q262 398 224 398H172Q134 398 132 362Z', A, AS) + e(198, 292, 66, 15, '#5a3418', 9)
    + pata(0, [-52, 92, 112, 290], L, 5) + pata(0, [-52, 92, 112, 290]) + dos('Primero', 500, 'café', 636, { f: B, s: BS }, { max: 150 }) },

  { clave: 'cumple', nombre: 'Cumpleaños', borde: [A, AS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.6), giro: 5, brazos: [0, 0] })
    + g('translate(4 40)', p('M196 296V272', 'none', 34) + p('M196 296V272', 'none', 18, A) + mueve('llama', vol('M196 270C176 254 188 238 196 222C204 238 216 254 196 270Z', C, CS, { w: 7, dx: -2, dy: -2 }), [196, 270]) + vol('M102 300H290V396H102Z', '#ff9db4', '#e5718d') + vol('M94 294Q94 278 112 278H280Q298 278 298 294V318Q282 344 262 320Q240 348 218 320Q196 348 174 320Q152 348 130 320Q110 344 94 318Z', B, BS))
    + [0, 1].map((i) => pata(i, [i ? 12 : -12, 108, i ? 306 : 94, 288])).join('') + frase('¡Felicidades!', 546, { x: 202, ancho: 510 }) },

  { clave: 'perdon', nombre: 'Perdón', borde: [C, CS], dibujo: () => {
    const petalos = (r, a, b, f) => [0, 72, 144, 216, 288].map((t) => g(`rotate(${t})`, e(0, r, a, b, f))).join('')
    return rulo({ cara: OJO.abiertos(3, 3) + CEJA.pena() + BOCA.triste(), orejas: 14, giro: -6, brazos: [[28, 76], 0] }) + conBrazo(1, p('M350 262V170', 'none', 25) + p('M350 262V170', 'none', 11, V) + g('translate(350 140)', petalos(-32, 23, 29, T), petalos(-31, 15, 21, B), c(0, 0, 20, Y, 8))
      + pata(1, [-116, 90])) + frase('Perdón', 500, { x: 204, ancho: 440, f: B, s: BS })
  } },

  { clave: 'asombro', nombre: 'Asombro', borde: [M, MS], dibujo: () => rulo({ cara: OJO.abiertos(0, 0) + BOCA.o(1.5), orejas: -34, brazos: [[-154, 78], [154, 78]], alFrente: [1, 1] }) + frase('¿Queeé?', 498, { x: 202, ancho: 460 }) },

  { clave: 'pena', nombre: 'Qué vergüenza', borde: [R, RS], dibujo: () => rulo({ cara: OJO.abiertos(-3, 4) + CEJA.pena() + BOCA.triste(), brazos: [[36, 78], [140, 118]], alFrente: [0, 1], giro: 4, orejas: 14 }) + frase('Ay, no…', 494, { x: 204, ancho: 450, max: 150, f: B, s: BS }) },

  { clave: 'visto', nombre: 'En visto', borde: [V, VS], dibujo: () => rulo({ cara: OJO.cansados(5) + BOCA.recta(), giro: 5, brazos: [[28, 76], 0] })
    + conBrazo(1, g('translate(352 236) rotate(9) scale(.94)', vol('M-62 -96Q-62 -112 -46 -112H46Q62 -112 62 -96V96Q62 112 46 112H-46Q-62 112 -62 96Z', '#2b3f56', T, { w: 9 }), vol('M-46 -92H46V88H-46Z', B, BS, { w: 1, dx: -4, dy: -4 }), mueve('tilde', p('M-34 -20L-18 -2L12 -44M-4 -6L2 0L32 -42', 'none', 13, A), [0, -20]))
    + pata(1, [-64, 92], L, 5) + pata(1, [-64, 92])) + frase('¿Y…?', 502, { x: 214, ancho: 440, max: 176 }) },

  { clave: 'bendice', nombre: 'Bendición', borde: [C, CS], dibujo: () => {
    const N = 12, sol = Array.from({ length: N * 2 }, (_, i) => { const a = i * Math.PI / N - Math.PI / 2, r = i % 2 ? 164 : 216; return `${(200 + r * Math.cos(a)).toFixed(1)} ${(190 + r * Math.sin(a)).toFixed(1)}` }).join('L')
    return mueve('sol', vol(`M${sol}Z`, Y, YS, { dx: -7, dy: -8 }), [200, 190]) + rulo({ cara: OJO.feliz() + BOCA.abierta(1.4), brazos: [[122, 96], [-122, 96]] }) + dos('Dios te', 452, 'bendiga', 578, { ancho: 320, f: B, s: BS }, { ancho: 430, f: B, s: BS })
  } },
]
