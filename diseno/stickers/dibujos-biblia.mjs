// Rulo disfrazada de personajes de la Biblia. La frase tiene que servir en un chat aunque no se capte el personaje.
import { T, L, LS, O, C, CS, R, RS, A, AS, Y, YS, V, VS, M, MS, K, KS, B, BS, CE, CES, D, DS, ROJO, TELA, TELAS, g, p, c, e, recorte, vol, lana, polar, frase } from './piezas.mjs'
import { rulo, mueve, cae, OJO, CEJA, BOCA, tunica, manto, banda, barba, corona } from './rulo-marca.mjs'

const PIEL = '#e0a878', PIELS = '#bd8152', LINO = '#f2cf96', LINOS = '#d3a45c', ROSA = '#ef6aa8', ROSAS = '#c74583'

export const BIBLIA = [
  { clave: 'moises', nombre: 'Moisés', borde: [C, CS], dibujo: () => {
    const roca = (d, x, y, a, k, dentro) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, vol(d, '#c3ced9', '#93a3b3', { w: 8 / k, dx: -5, dy: -6 }), dentro), raya = (d) => p(d, 'none', 7, '#5f6f80')
    return rulo({ cara: OJO.abiertos(5, 4) + CEJA.pena() + BOCA.w(), brazos: [[28, 76], [-64, 84]], giro: 3, ropa: tunica(TELA, TELAS), mangas: [TELA], manto: manto(LINO, LINOS, A), medio: banda(A), barba: barba(B, BS, 1.25) })
      + roca('M0 86V36Q0 0 34 0H52Q86 0 86 36V70L64 88L44 66L24 90Z', 362, 176, 20, 1.36, raya('M26 34H60M26 52H60')) + mueve('roca', roca('M0 24L24 6L44 28L64 2L86 10V66Q86 72 80 72H6Q0 72 0 66Z', 318, 306, -8, 1.36, raya('M22 42H64M22 56H64')), [330, 398])
      + frase('¡Ups!', 520, { x: 224, ancho: 410, max: 150 })
  } },

  { clave: 'noe', nombre: 'Noé', borde: [CE, CES], dibujo: () => {
    const tela = 'M40 66C46 -26 126 -76 216 -76C306 -76 386 -26 392 66Q348 36 304 66Q260 36 216 66Q172 36 128 66Q84 36 40 66Z'
    return mueve('mece', p('M344 330V20', 'none', 24) + p('M344 330V20', 'none', 9, O) + g('translate(-14 26)', rulo({ cara: OJO.abiertos(3, -5) + CEJA.pena() + BOCA.w(), brazos: [[28, 76], [-124, 92]], ropa: tunica(D, DS), mangas: [D], barba: barba('#b9793f', '#8f5626', 1.1) }))
      + vol(tela, R, RS, { extra: p('M216 -80Q150 -20 128 72M216 -80Q282 -20 304 72', 'none', 8) })
      + vol('M-2 352Q200 396 406 352C400 432 366 478 326 490H76C36 478 4 436 -2 352Z', K, KS), [202, 470]) + cae(18, 146, 1.6, 0.2) + cae(4, 252, 1.6, 0.75) + cae(404, 150, 1.6, 0.5) + cae(408, 262, 1.6, 0.05)
      + frase('¡Qué lluvia!', 492, { x: 202, ancho: 480 })
  } },

  { clave: 'david', nombre: 'David', borde: [Y, YS], dibujo: () => vol('M346 -30H462V196C462 254 504 282 508 346V404H296V346C300 282 346 254 346 196Z', PIEL, PIELS, { dx: -10 })
    + [[318, 396, 27], [362, 403, 24], [402, 405, 23], [440, 403, 22], [480, 396, 29]].map(([x, y, r], i) => mueve('dedo', vol(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, PIEL, PIELS, { dx: -4, dy: -4 }), undefined, 1.8 - i * 0.12)).join('')
    + p('M302 332Q402 280 502 332M346 202Q404 226 462 202', 'none', 38) + p('M302 332Q402 280 502 332M346 202Q404 226 462 202', 'none', 22, K)
    + mueve('honda', p('M20 236Q-64 130 -14 44Q22 -6 78 14', 'none', 22) + p('M20 236Q-64 130 -14 44Q22 -6 78 14', 'none', 8, O) + vol('M62 20a26 26 0 1 0 52 0a26 26 0 1 0 -52 0Z', '#c3ced9', '#93a3b3'), [20, 236])
    + g('translate(-32 46) scale(.93)', rulo({ cara: OJO.abiertos(5, -4) + CEJA.enojo() + BOCA.abierta(1.4), brazos: [[136, 92], [-34, 78]], giro: 3, ropa: tunica(V, VS, p('M70 352Q200 384 330 352', 'none', 13, K)), mangas: [V], medio: banda(R) }))
    + frase('¡Yo puedo!', 516, { x: 220, ancho: 540, max: 150 }) },

  { clave: 'jonas', nombre: 'Jonás', borde: [CE, CES], dibujo: () => {
    const pez = 'M-4 116C32 14 178 -36 304 -10C404 8 462 80 470 164C474 130 470 104 452 84C478 70 520 78 536 108C548 136 540 200 516 262C486 344 410 412 296 422C168 432 52 398 10 322C2 304 12 290 28 296C110 334 246 336 344 258C264 124 104 60 14 136C0 142 -8 132 -4 116Z'
    const quijada = 'M28 292C4 282 -12 306 6 336C52 398 168 432 296 422C380 414 446 376 492 316C420 322 382 300 344 258C250 340 110 336 28 292Z'
    return mueve('cola', vol('M466 100C430 92 416 50 430 14C458 12 482 30 490 58C500 28 530 8 562 16C570 54 548 96 508 104Z', A, AS), [486, 112]) + vol(pez, A, AS, { w: 9, dx: -9, dy: -11 }) + p('M12 132C104 52 268 120 344 258C250 344 110 340 22 296C96 268 100 172 12 132Z', ROJO, 8)
      + c(406, 136, 34, B, 9) + mueve('pupila', c(396, 144, 15, T)) + p('M364 128A42 42 0 0 1 448 128Z', AS, 9)
      + g('translate(2 26) scale(.92)', rulo({ cara: OJO.abiertos(-5, 1) + CEJA.pena() + BOCA.abierta(1.4), brazos: [[132, 98], 0], giro: 4, ropa: tunica(Y, YS), mangas: [Y] }))
      + p(quijada, '#d8f1f8') + recorte(p(quijada), p('M-10 330C80 420 200 440 330 420L500 330V470H-20Z', '#b5dfec'))
      + p('M482 326C440 384 376 415 296 422C168 432 52 398 6 336C-12 306 4 282 28 292C110 336 250 340 344 258', 'none', 12) + p('M344 258C382 300 420 320 488 316', 'none', 8)
      + frase('¡Ya voy!', 478, { x: 246, ancho: 470, max: 138 })
  } },

  { clave: 'daniel', nombre: 'Daniel', borde: [V, VS], dibujo: () => {
    const LE = '#f7b955', LES = '#d9922c'
    return vol('M2 424C2 330 50 296 110 296C184 296 226 338 226 424Z', LE, LES)
      + mueve('leon', lana(polar(104, 216, Array.from({ length: 10 }, (_, i) => [i * 36 - 90, 84, 40])).concat([[104, 216, 86]]), { col: '#b8622b', som: '#8f4518' })
      + vol('M20 148a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z', LE, LES) + vol('M140 148a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z', LE, LES) + vol('M22 220a82 78 0 1 0 164 0a82 78 0 1 0 -164 0Z', LE, LES)
      + p('M52 208q14 16 28 0M128 208q14 16 28 0', 'none', 9) + p('M88 234h32l-16 17Z', T, 5) + p('M84 258q10 12 20 -4q10 16 20 4', 'none', 8), [104, 320])
      + g('translate(116 16)', rulo({ cara: OJO.dormida() + BOCA.w(), brazos: [[72, 100], [-28, 76]], alFrente: [1, 0], giro: -12, ropa: tunica(M, MS), mangas: [M] })) + frase('Todo en paz', 504, { x: 204, ancho: 510, f: B, s: BS })
  } },

  { clave: 'ester', nombre: 'Ester', borde: [M, MS], dibujo: () => rulo({ cara: OJO.guino() + BOCA.abierta(1.4), brazos: [[36, 78], [-136, 94]], giro: 5, ropa: tunica(ROSA, ROSAS, p('M70 384Q200 416 330 384', 'none', 17, Y)), mangas: [ROSA], sobre: corona() + c(0, -124, 11, R, 7) }) + frase('¡Qué reina!', 506, { x: 200, ancho: 480 }) },

  { clave: 'zaqueo', nombre: 'Zaqueo', borde: [CE, CES], dibujo: () => vol('M146 330H254L274 490H126Z', K, KS)
    + lana(polar(200, 186, [[-90, 128, 60], [-52, 136, 60], [-12, 144, 60], [28, 136, 60], [152, 136, 60], [192, 144, 60], [232, 136, 60]]).concat([[200, 186, 138]]), { col: V, som: VS, w: 9, dx: -10, dy: -12 })
    // Al agacharse no asoma por debajo de las hojas.
    + recorte('<rect x="0" y="-60" width="400" height="416"/>', rulo({ cara: OJO.abiertos(-4, 5) + BOCA.abierta(1.5), brazos: [[28, 60], [156, 126]], alFrente: [0, 1], giro: -5, ropa: tunica(TELA, TELAS), mangas: [TELA] }))
    + lana([[50, 336, 46], [108, 352, 50], [176, 360, 50], [244, 356, 50], [310, 342, 50], [352, 324, 40]], { col: '#5fc46c', som: V, w: 9, dx: -8, dy: -10 }) + frase('¡Ya te vi!', 496, { x: 204, ancho: 470 }) },

  { clave: 'jose', nombre: 'José', borde: [Y, YS], dibujo: () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.6), brazos: [[112, 94], [-112, 94]], giro: -5, mangas: [R, M],
    ropa: tunica(B, B, [R, B, A, Y, V, M].map((f, i) => p(`M${122 + i * 26} 240H${149 + i * 26}L${120 + i * 40} 440H${80 + i * 40}Z`, f)).join('')) }) + frase('¡Estreno!', 506, { x: 202, ancho: 460 }) },

  { clave: 'lazaro', nombre: 'Lázaro', borde: [A, AS], dibujo: () => {
    const venda = (d) => p(d, 'none', 38) + p(d, 'none', 23, B)
    return vol('M-24 440C-44 150 60 6 200 6C340 6 444 150 424 440Z', '#97a4b2', '#74828f', { dx: -10, dy: -8 }) + p('M34 440C24 200 96 66 200 66C304 66 376 200 366 440Z', '#46607c', 9)
      + rulo({ cara: OJO.cansados() + BOCA.o(1.1), brazos: [[138, 98], [-138, 98]], giro: -5, medio: recorte(c(0, 0, 112, B), venda('M-124 -8Q0 -104 124 -40')), pecho: venda('M100 312Q200 352 302 308') + venda('M104 358Q200 398 298 354') })
      + mueve('cinta', venda('M348 206Q396 226 380 280'), [348, 206]) + frase('¡Desperté!', 510, { x: 202, ancho: 480 })
  } },

  { clave: 'gedeon', nombre: 'Gedeón', borde: [D, DS], dibujo: () => {
    const nube = lana([[96, -2, 38], [148, -32, 46], [212, -38, 48], [274, -14, 42], [306, 8, 32], [196, 8, 44], [246, 10, 42], [140, 10, 40]], { col: B, som: '#b9c9da', dx: -6, dy: -9 })
    return rulo({ cara: OJO.cansados() + BOCA.recta(), orejas: 12, brazos: [[30, 76], [-30, 76]], ropa: tunica('#c98d3c', '#9c6622'), mangas: ['#c98d3c'], medio: banda(TELA) }) + cae(52, 124, 1.9, 0.1) + cae(350, 124, 1.9, 0.6) + cae(34, 226, 1.9, 0.75) + cae(366, 226, 1.9, 0.3)
      + mueve('nube', g('translate(4 24)', nube)) + frase('¿Otra señal?', 506, { x: 202, ancho: 510, f: B, s: BS })
  } },

  { clave: 'pedro', nombre: 'Pedro', borde: [R, RS], dibujo: () => {
    const olas = 'M-26 330Q8 286 44 326Q80 286 118 326Q156 286 196 326Q236 286 274 326Q312 286 348 326Q384 286 426 330C434 420 414 470 354 482H46C-14 470 -34 420 -26 330Z'
    return rulo({ cara: OJO.abiertos(0, -4) + CEJA.pena() + BOCA.o(1.2), brazos: [[140, 104], [-140, 104]], ropa: tunica(O, '#b97d14'), mangas: [O], manto: manto(B, BS, C), medio: banda(C), barba: barba('#b9793f', '#8f5626', 0.8) })
      + mueve('olas', vol(olas, A, AS, { w: 9, dx: -10, extra: p('M-30 356Q8 312 44 352Q80 312 118 352Q156 312 196 352Q236 312 274 352Q312 312 348 352Q384 312 430 356', 'none', 12, '#8fdcee') })) + frase('¡Auxilio!', 486, { x: 202, ancho: 450 })
  } },
]
