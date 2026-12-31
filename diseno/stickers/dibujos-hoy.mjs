// Los 14 gestos que ya tiene la app. La clave es la del código del mensaje (src/datos/stickers.js).
import { T, L, O, OS, C, CS, R, RS, A, AS, Y, YS, V, VS, M, MS, B, BS, CE, D, DS, TELA, TELAS, g, p, c, e, vol, lana, polar, corazon, chispa, frase } from './piezas.mjs'
import { rulo, cabeza, contornoCabeza, sombraCabeza, pata, mueve, conBrazo, OJO, CEJA, BOCA } from './rulo-marca.mjs'

const papelito = (x, y, a, f) => g(`translate(${x} ${y}) rotate(${a})`, mueve('papel', `<rect x="-13" y="-18" width="26" height="36" rx="5" fill="${f}" stroke="${T}" stroke-width="9"/>`))
const gorroFiesta = () => vol('M-44 -94L4 -206L46 -96Q0 -116 -44 -94Z', R, RS, { w: 8, extra: p('M-50 -132L60 -118', 'none', 17, Y) }) + c(4, -208, 16, Y, 8)
const pompon = (x, y, f, s) => lana(polar(x, y, Array.from({ length: 9 }, (_, i) => [i * 40, 25, 15])).concat([[x, y, 27]]), { col: f, som: s, dx: -5, dy: -6 })
const dos = (a, ya, b, yb, o = {}, q = {}) => frase(a, ya, { x: 196, ancho: 360, max: 112, panza: 0, ...o }) + frase(b, yb, { x: 202, ancho: 400, max: 144, ...q })

export const HOY = [
  { clave: 'saluda', nombre: 'Hola', borde: [A, AS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.3), brazos: [[36, 78], [-138, 92]], giro: -4 }) + frase('¡Hola!', 486, { x: 204, ancho: 400, max: 150 }) },

  { clave: 'abraza', nombre: 'Te quiero', borde: [M, MS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.w(), brazos: [[-58, 84], [58, 84]], giro: -5, pecho: mueve('late', corazon(200, 328, 1.75, -4), [200, 338]) }) + frase('Te quiero', 508, { x: 202, ancho: 440, f: B, s: BS }) },

  { clave: 'ora', nombre: 'Estoy orando', borde: [Y, YS], dibujo: () => rulo({ cara: OJO.dormida() + BOCA.w(), brazos: [[-124, 84, 134, 344], [124, 84, 266, 344]], giro: 5 }) + frase('Orando', 500, { x: 202, ancho: 420, f: B, s: BS }) },

  { clave: 'gracias', nombre: '¡Gracias, Señor!', borde: [R, RS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.5), brazos: [[140, 98], [-140, 98]], giro: -5 }) + dos('¡Gracias,', 446, 'Señor!', 584, { f: B, s: BS }) },

  { clave: 'animo', nombre: '¡Ánimo!', borde: [C, CS], dibujo: () => rulo({ cara: OJO.abiertos(0, -1) + CEJA.enojo() + BOCA.abierta(1.5), brazos: [[128, 96], [-128, 96]], giro: -4 }) + conBrazo(0, pompon(42, 210, A, AS)) + conBrazo(1, pompon(358, 210, A, AS)) + frase('¡Ánimo!', 498, { x: 204, ancho: 450 }) },

  { clave: 'amen', nombre: 'Amén', borde: [A, AS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.3), brazos: [0, 0] }) + frase('Amén', 500, { x: 202, ancho: 450, max: 186, giro: 0, f: B, s: BS }) + [0, 1].map((i) => conBrazo(i, pata(i, [i ? -20 : 20, 110]))).join('') },

  { clave: 'celebra', nombre: '¡Bien!', borde: [V, VS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.6), brazos: [[136, 96], [-136, 96]], giro: 6, sobre: gorroFiesta() })
    + papelito(62, 88, 24, Y) + papelito(338, 60, -26, A) + papelito(384, 150, 18, R) + papelito(24, 162, -18, C) + frase('¡Bien!', 494, { x: 202, ancho: 420, max: 168 }) },

  { clave: 'salta', nombre: '¡Sí!', borde: [D, DS], dibujo: () => g('rotate(-5 200 260)', rulo({ cara: OJO.fuerza() + BOCA.abierta(1.8), brazos: [[126, 96], [-126, 96]], patas: [[34, 104], [-34, 104]] })) + frase('¡SÍ!', 546, { x: 204, ancho: 380, max: 176, giro: -6 }) },

  { clave: 'lee', nombre: 'Leyendo', borde: [O, OS], dibujo: () => rulo({ cara: OJO.abiertos(0, 5) + BOCA.w(), brazos: [0, 0] })
    + vol('M128 292H272V376H128Z', L, B, { dx: 0, dy: 0, extra: p('M154 318H246M154 346H222', 'none', 9, O) }) + vol('M108 292a14 14 0 0 1 28 0V376a14 14 0 0 1 -28 0Z', O, OS, { dx: -4, dy: -4 }) + vol('M264 292a14 14 0 0 1 28 0V376a14 14 0 0 1 -28 0Z', O, OS, { dx: -4, dy: -4 })
    + [0, 1].map((i) => pata(i, [i ? 30 : -30, 74, i ? 306 : 94, 280], L, 4) + pata(i, [i ? 30 : -30, 74, i ? 306 : 94, 280])).join('') + frase('Leyendo', 510, { x: 200, ancho: 430, f: B, s: BS }) },

  { clave: 'guina', nombre: 'Guiño', borde: [M, MS], dibujo: () => rulo({ cara: OJO.guino() + BOCA.abierta(1.2), brazos: [[32, 78], [-128, 92]], giro: -8 }) + mueve('brilla', chispa(326, 108, 1.9), [326, 108]) },

  { clave: 'picara', nombre: 'Pícara', borde: [R, RS], dibujo: () => rulo({ cara: OJO.abiertos(6, -1) + BOCA.lengua(), brazos: [[-100, 88, 126, 316], [100, 88, 274, 332]], giro: 7 }) + frase('Je je', 506, { x: 202, ancho: 380, max: 168 }) },

  { clave: 'triste', nombre: 'Triste', borde: [D, DS], dibujo: () => {
    const chorro = 'M-32 32Q-88 -20 -104 112M32 32Q88 -20 104 112'
    return rulo({ cara: OJO.fuerza() + CEJA.pena() + BOCA.llora(), orejas: 10, sobre: p(chorro, 'none', 32) + p(chorro, 'none', 17, CE) + `<path class="mv mv-chorro" d="${chorro}" fill="none" stroke="${B}" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 40" opacity="0"/>` }) + frase('Buaaa', 500, { x: 202, ancho: 420, f: B, s: BS })
  } },

  { clave: 'enojada', nombre: 'Enojada', borde: [TELA, TELAS], dibujo: () => {
    const humo = (x, s) => mueve('humo', lana([[x, 96, 24], [x + s * 26, 78, 20], [x + s * 12, 58, 18]], { col: B, som: BS, dx: -4, dy: -5 }), [x, 110]), cachete = (s) => c(s * 50, 42, 24, T) + e(s * 51, 47, 12, 7.5, C)
    return humo(328, 1) + humo(72, -1) + rulo({ cara: OJO.abiertos(0, 1) + CEJA.enojo() + BOCA.triste(), lados: cachete(-1) + cachete(1), brazos: [[44, 80], [-44, 80]] }) + frase('¡Grrr!', 500, { x: 202, ancho: 410 })
  } },

  { clave: 'duerme', nombre: 'Buenas noches', borde: [M, MS], dibujo: () => {
    // Echada, como en la app y en el video, con gorro.
    const cuerpo = [[60, 350, 42], [96, 318, 44], [146, 304, 46], [196, 318, 46], [226, 352, 44], [184, 366, 40], [130, 368, 42], [84, 368, 38], [146, 344, 52]], cola = [[22, 340, 19]]
    const gorro = vol('M-104 -34C-104 -124 -30 -160 44 -140C112 -120 156 -66 168 2C138 -22 112 -34 98 -30Q0 -112 -104 -34Z', A, AS) + p('M-110 -28Q0 -118 110 -28', 'none', 42) + p('M-110 -28Q0 -118 110 -28', 'none', 26, '#a9e3f2') + vol('M148 14a22 22 0 1 0 44 0a22 22 0 1 0 -44 0Z', B, BS)
    const pose = (...s) => g('translate(250 300) rotate(7) scale(.94)', mueve('cabeza', s.join(''))), cuerpoCon = (x, f) => cuerpo.concat(cola).map(([X, Y2, r]) => c(X, Y2, r + x, f)).join('')
    return cuerpoCon(8, T) + pose(contornoCabeza()) + [44, 150, 276].map((x) => `<rect x="${x}" y="396" width="66" height="25" rx="12.5" fill="${T}"/>`).join('') + cuerpoCon(0, L) + `<clipPath id="echada-lana">${cuerpoCon(0, L)}</clipPath><g clip-path="url(#echada-lana)">${g('translate(-13 4)', pose(sombraCabeza()))}</g>` + pose(cabeza({ cara: OJO.dormida() + BOCA.w(), medio: gorro }))
      + dos('Buenas', 510, 'noches', 622, { x: 190, max: 122, ancho: 380 }, { x: 196, max: 122, ancho: 380 })
  } },
]
