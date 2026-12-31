// Muestrario de las piezas comunes: cada muestra es una escena chica. Acá `t` son segundos y da la vuelta a los 8.
import { FUERA } from '../src/lib/escenario.js'
import { buey, burro, caballo, cerdo, leon, oveja } from '../src/escenas/animales.js'
import { GESTOS, angel, bebe, marcha, multitud, persona } from '../src/escenas/gente.js'
import { CAYADO, CORONA, FRUTAS, MONEDAS, PAN, PESEBRE, RED, REMO, VARA, antorcha, barca, cama, canasta, cantaro, casa, columna, costal, fogata, lampara, mesa, pueblo, trono, vasija } from '../src/escenas/objetos.js'
import { NUBE, RELAMPAGO, cipres, cueva, estrellas, luna, mata, nubarron, oleaje, olivo, palmera, piedraRedonda, retama, roca, sicomoro, trigo } from '../src/escenas/paisaje.js'
import { aTono, disco, terreno } from '../src/escenas/papel.js'

const PISO = 298
const DIA = { cielo: '#f7d98a', suelo: '#c9813a', borde: '#e6a85e', hondo: '#8a4b1c' }
const NOCHE = { cielo: '#8fa0d8', suelo: '#3b3f77', borde: '#5a60a0', hondo: '#22264f' }
const Z = 'M0 0'
const fija = (dibujo, x = 0, y = PISO, e = 1, mas = {}) => ({ x, y, e, caja: [-10, -10, 20, 20], dibujo: dibujo || Z, ...mas })
const suelo = ({ suelo: c, borde }, y = 286) => terreno({ semilla: 5, desde: -700, hasta: 700, y, alto: 3, cada: 240, c, borde })
const escena = (nombre, ancho, tono, capas, mas = {}) => ({ nombre, ancho, armar: () => ({ cielo: tono.cielo, camara: { x: 0, z: 1 }, planos: [{ prof: 0, capas: capas(tono) }], ...mas }) })
const fila = (l, paso, x0 = -((l.length - 1) * paso) / 2) => l.map((f, i) => f(x0 + i * paso))
const vaYviene = [[0, -120], [4, 120, 'recta'], [8, 360, 'recta']]

const azul = '#3f6f7a', rojo = '#8a2f3c', crema = '#f3e6c4', ocre = '#c98a2b', verde = '#6f7d3a', lila = '#6d5a8c'
const madre = (r) => persona({ tunica: '#7f93b8', faja: '#e9dfc8', larga: true, cubre: { tipo: 'velo', c: '#3f5f96', cinta: '#dfe6f5' }, ...r })
const viejo = (r) => persona({ tunica: crema, faja: rojo, manto: rojo, orla: '#f3c14f', larga: true, pelo: '#d8d0c4', barba: '#d8d0c4', cubre: { tipo: 'paño', c: '#fff4dc', cinta: rojo }, ...r })
const pastor = (r) => persona({ tunica: '#a8683a', faja: '#4a2410', larga: false, barba: '#3a1a08', cubre: { tipo: 'paño', c: '#e9d3a4', cinta: '#5a2a10' }, ...r })
const pescador = (r) => persona({ tunica: azul, faja: ocre, barba: '#4a2410', pelo: '#4a2410', larga: true, ...r })

export const MUESTRAS = [
  escena('Gente: edades y ropa', 760, DIA, (d) => [suelo(d), ...fila([
    (x) => viejo({ x, y: PISO, manoB: [{ y: 20, g: 58, caja: [-20, -80, 40, 150], dibujo: CAYADO }], pose: { brazoB: -34, codoB: -24 } }),
    (x) => persona({ x, y: PISO, tunica: ocre, faja: '#5a2a10', rulos: true, manto: azul }),
    (x) => madre({ x, y: PISO }),
    (x) => persona({ x, y: PISO, e: 0.62, nino: true, tunica: '#c8552b', faja: '#fff4cf', rulos: true }),
    (x) => persona({ x, y: PISO, tunica: lila, faja: ocre, larga: true, barba: '#2a1206', manto: ocre, cubre: { tipo: 'turbante', c: '#fff0cc', cinta: '#c8421e' } }),
    (x) => persona({ x, y: PISO, tunica: '#fff4dc', faja: '#2f7f8a', larga: true, cubre: { tipo: 'nemes', c: '#2f6f9a' }, pecho: [{ caja: [-20, -60, 40, 30], dibujo: `<path d="M-15 -53Q0 -34 14 -53Q0 -46 -15 -53Z" fill="#e0a848" stroke="#2f7f8a" stroke-width="3"/>` }] }),
    pastor && ((x) => pastor({ x, y: PISO })),
    (x) => persona({ x, y: PISO, tunica: verde, faja: '#e2cfa4', larga: true, piel: '#b87247', cubre: { tipo: 'velo', c: '#e9c9a0' } }),
  ], 92)]),
  escena('Posturas y gestos', 900, DIA, (d) => [suelo(d), ...fila([
    (x) => madre({ x, y: PISO, postura: 'rodillas', pose: GESTOS.ora }),
    (x) => pescador({ x, y: PISO, postura: 'rodillas', pose: GESTOS.clama }),
    (x) => persona({ x, y: PISO, postura: 'suelo', tunica: '#8d7a5a', faja: '#5a3a1a', barba: '#4a2410', manto: '#6b5a3a', pose: GESTOS.pide }),
    (x) => ({ x, y: PISO, hijos: [fija(roca(6, 0, 1.45, '#8a5a34'), -8, 0), viejo({ postura: 'sentado', pose: GESTOS.habla })] }),
    (x) => pastor({ x, y: PISO, pose: GESTOS.señala }),
    (x) => pescador({ x, y: PISO, pose: GESTOS.teme, tunica: ocre, faja: rojo }),
    (x) => madre({ x, y: PISO, pose: GESTOS.llora, tunica: lila, cubre: { tipo: 'velo', c: '#4d4468' } }),
    (x) => pescador({ x, y: PISO, pose: GESTOS.llama, tunica: '#a8482a' }),
  ], 100)]),
  escena('Un abrazo', 380, DIA, (d) => [suelo(d),
    viejo({ x: -20, y: PISO, pose: GESTOS.abraza }), persona({ x: 24, y: PISO, lado: -1, tunica: '#8d7a5a', faja: '#5a3a1a', rulos: true, pose: { ...GESTOS.abraza, cabeza: 26, torso: 15 } })]),
  escena('Dormido, y cambia de postura', 520, DIA, (d) => [suelo(d), fija(cama(), -130, PISO),
    { ...pescador({ x: -72, y: PISO - 24, g: -90, sombra: 0, pose: { brazoA: 20, codoA: -30 } }) },
    persona({ x: 120, y: PISO, tunica: rojo, faja: ocre, larga: true, barba: '#3a1a08', manto: '#c9a86a', postura: [[0, 'pie'], [2, 'rodillas'], [4, 'suelo'], [6, 'pie']], pose: { cabeza: [[1.8, 0], [2.2, 18], [3.8, 18], [4.2, 0]] } })]),
  escena('Ángel y pastor', 460, NOCHE, (d) => [fija(estrellas(4, 60, [-230, 20, 460, 190]), 0, 0), suelo(d),
    angel({ x: 90, y: [[0, 268], [4, 256], [8, 268]], lado: -1, sombra: 0, alas: [[0, -4], [2, 10], [4, -4], [6, 10], [8, -4]], pose: GESTOS.habla }),
    aTono(pastor({ x: -110, y: PISO, postura: 'rodillas', pose: GESTOS.teme }), '#1d2348', 0.22)]),
  escena('La noche en Belén: madre, niño y pesebre', 520, NOCHE, (d) => [fija(estrellas(9, 50, [-260, 10, 520, 150]), 0, 0), suelo(d), lampara({ x: 150, y: PISO, e: 1.1 }),
    aTono(burro({ x: -170, y: PISO - 4, e: 0.95, manta: rojo, cabeza: [[0, 0], [3, 16], [6, 0]] }), '#1d2348', 0.25),
    fija(PESEBRE.atras, 20, PISO), fija(bebe(), 14, PISO - 34), fija(PESEBRE.frente, 20, PISO), madre({ x: -52, y: PISO, postura: 'rodillas', pose: { ...GESTOS.ora, brazoA: -48, codoA: -40 } }),
    persona({ x: 98, y: PISO, lado: -1, tunica: '#7a5a3a', faja: '#3a1a08', larga: true, barba: '#3a1a08', manto: '#a8683a', pose: { cabeza: 18, brazoB: -60, codoB: -40 }, manoB: [{ y: 20, g: 100, caja: [-20, -80, 40, 150], dibujo: CAYADO }] })]),
  escena('Multitud, y otra que festeja', 1000, DIA, (d) => [{ ...multitud(12, 9, 52), x: -250, y: PISO - 26, e: 0.9 }, suelo(d), { ...multitud(31, 9, 54, { gestos: ['llama', 'clama', 'recibe'], mira: -1 }), x: 240, y: PISO }]),
  escena('Un pueblo en marcha', 700, DIA, (d) => [suelo(d), { ...multitud(77, 12, 54, { mira: 1, carga: true, niños: 0.2 }), y: PISO }]),
  escena('La barca de día', 640, { ...DIA, cielo: '#bfe3e2' }, () => [fija(NUBE, -180, 90), fija(NUBE, 150, 60, 0.8), oleaje({ semilla: 3, desde: -400, hasta: 400, y: 252, c: '#3d9aa8', borde: '#a9dedb' }),
    barca({ y: [[0, 288], [2, 283], [4, 288], [6, 283], [8, 288]], g: [[0, -1.5], [2, 1.5], [4, -1.5], [6, 1.5], [8, -1.5]], gente: [
      pescador({ x: -112, y: -4, postura: 'sentado', sombra: 0, e: 0.86, pose: GESTOS.habla }),
      persona({ x: -52, y: -4, e: 0.86, postura: 'sentado', sombra: 0, tunica: '#a8482a', faja: crema, larga: true, barba: '#2a1206', cubre: { tipo: 'paño', c: crema }, pose: { ...GESTOS.rema, torso: [[0, 4], [2, 20], [4, 4], [6, 20], [8, 4]] }, manoA: [{ y: 22, g: [[0, 50], [2, 78], [4, 50], [6, 78], [8, 50]], caja: [-12, -40, 24, 160], dibujo: REMO }] }),
      persona({ x: 116, y: -10, e: 0.86, sombra: 0, tunica: verde, faja: ocre, larga: true, rulos: true, pose: GESTOS.señala })] }),
    oleaje({ semilla: 8, desde: -400, hasta: 400, y: 296, c: '#1f7f8f', borde: '#7fd0cf' })]),
  escena('La barca en la tormenta', 640, { ...NOCHE, cielo: '#8590b0' }, () => [fija(nubarron('#5b668c'), -120, 80), fija(nubarron('#4b557c'), 130, 70, 1.1), fija(RELAMPAGO, 40, 130, 0.9, { o: [[0, 0], [3, 0], [3.05, 1, 'recta'], [3.3, 0], [3.4, 0.8, 'recta'], [3.6, 0]] }), oleaje({ semilla: 3, desde: -400, hasta: 400, y: 252, alto: 16, cada: 100, pica: 0.8, c: '#3c5a86', borde: '#a9c0dc' }),
    barca({ y: [[0, 290], [1.5, 268], [3, 292], [5, 266], [8, 290]], g: [[0, -9], [1.5, 7], [3, -8], [5, 10], [8, -9]], vela: 0.7, recogida: true, gente: [
      persona({ x: -118, y: -4, postura: 'sentado', sombra: 0, e: 0.86, tunica: '#7a86a8', faja: ocre, larga: true, barba: '#2a1206', pose: GESTOS.teme }),
      pescador({ x: -20, y: -8, sombra: 0, e: 0.86, pose: { ...GESTOS.clama } }), persona({ x: 112, y: -4, postura: 'sentado', sombra: 0, e: 0.86, lado: -1, tunica: '#a8482a', faja: crema, larga: true, pose: GESTOS.teme })] }),
    oleaje({ semilla: 8, desde: -400, hasta: 400, y: 298, alto: 18, cada: 110, pica: 1, c: '#22406c', borde: '#8fb0d4' })]),
  escena('Casas', 820, DIA, (d) => [suelo(d), ...[casa({ escalera: 1 }), casa({ w: 104, h: 88, c: '#d8a468', toldo: '#c8552b', ventanas: [] }), casa({ w: 150, h: 150, c: '#ecd0a0', puerta: -34, ventanas: [[34, 100], [-34, 108], [34, 44]] }), casa({ w: 120, h: 104, c: '#d9b088', escalera: -1, puerta: 14, ventanas: [[-34, 66]] })].map((x, i) => fija(x, [-310, -90, 80, 310][i]))]),
  escena('Un pueblo, de día y de noche', 1100, DIA, (d) => [{ ...pueblo(6, -560, -10, 292) }, { caja: [0, -200, 600, 760], dibujo: '<path d="M0 -200H700V560H0Z" fill="#7f90cc"/>' }, fija(estrellas(2, 60, [10, -40, 540, 170]), 0, 0), fija(luna(24), 440, 60), aTono(pueblo(6, 0, 560, 292, { luz: true, c: '#9aa0c8' }), '#23284f', 0.12), suelo(d)]),
  escena('Burro, caballo y buey', 820, DIA, (d) => { const x = [[0, -330], [8, 30, 'recta']]; return [suelo(d), burro({ x, y: PISO, manta: '#a8482a', andar: marcha(x, 84), cola: [[0, -8], [1, 14], [2, -8], [5, 14], [8, -8]] }), burro({ x: 90, y: PISO, lado: -1, c: '#a08a70', cabeza: 58 }), buey({ x: 220, y: PISO, cola: [[0, 0], [2, 16], [4, 0]] }), buey({ x: 340, y: PISO, e: 0.66, cuernos: false, c: '#c98a55' }), caballo({ x: -180, y: PISO, riendas: '#e0a848' })] }),
  escena('Montados en el burro', 560, DIA, (d) => { const x = [[0, -260], [8, 40, 'recta']], x2 = [[0, 60], [8, 230, 'recta']]; const guia = (a, m) => a.map(([t, v, c]) => [t, v + m, c ?? 'suave']); return [suelo(d),
    burro({ x, y: PISO, manta: '#a8482a', andar: marcha(x, 84), carga: [madre({ x: -4, y: -63, postura: 'sentado', sombra: 0, pose: { ...GESTOS.lleva } })] }),
    persona({ x: guia(x, 92), y: PISO, tunica: '#7a5a3a', faja: '#3a1a08', barba: '#3a1a08', manto: '#a8683a', pose: { ...((m) => ({ piernaA: m.piernaA, piernaB: m.piernaB, baja: m.brinco }))(marcha(guia(x, 92), 70)), brazoB: -30, codoB: -20 }, manoB: [{ y: 20, g: 50, caja: [-20, -80, 40, 150], dibujo: CAYADO }] }),
    burro({ x: x2, y: PISO, c: '#a08a70', andar: marcha(x2, 84), carga: [persona({ x: -66, y: -84, g: 82, sombra: 0, e: 0.94, tunica: '#c9b48a', faja: '#a8482a', barba: '#3a1a08', pose: { brazoA: -72, codoA: -12, brazoB: -84, cabeza: 16, piernaA: -44, piernaB: -52 } })] })] }),
  escena('Ovejas y cerdos', 700, DIA, (d) => { const x = [[0, -330], [8, -90, 'recta']]; return [suelo(d), oveja({ x, y: PISO, andar: marcha(x, 46) }), oveja({ x: -20, y: PISO, cabeza: 48 }), oveja({ x: 56, y: PISO, e: 0.6, lado: -1 }), oveja({ x: 120, y: PISO, c: '#8a6a4c', cara: '#3a2010' }), cerdo({ x: 210, y: PISO }), cerdo({ x: 296, y: PISO, lado: -1, c: '#c98a78', cabeza: 26 })] }),
  escena('Leones', 820, NOCHE, (d) => { const x = [[0, -330], [8, -90, 'recta']]; return [suelo(d), leon({ x, y: PISO, andar: marcha(x, 76) }), leon({ x: 30, y: PISO, echado: true, cabeza: [[0, 0], [3, 12], [6, 0]], cola: [[0, 0], [2, 12], [4, 0]] }), leon({ x: 180, y: PISO, leona: true, lado: -1 }), leon({ x: 320, y: PISO, ruge: true, lado: -1, cabeza: -6 })].map((c, i) => (i ? aTono(c, '#1d2348', 0.12) : c)) }),
  escena('Cueva, y la piedra que rueda', 560, DIA, (d) => { const c = cueva(); return [fija(c.atras, -40), madre({ x: [[0, -40], [2, -40], [4, 60], [8, 60]], y: PISO, e: 0.8 }), fija(c.frente, -40), suelo(d), { x: [[0, -38], [2, 84, 'suave'], [7, 84], [8, -38]], y: PISO - 54, g: [[0, 0], [2, 112], [7, 112], [8, 0]], caja: [-70, -70, 140, 140], dibujo: piedraRedonda(60) }] }),
  escena('Árboles y plantas', 1100, DIA, (d) => { const s = sicomoro(); return [suelo(d), fija(s.atras, -400), persona({ x: -372, y: PISO - 128, e: 0.62, postura: 'sentado', sombra: 0, tunica: '#7a4a8c', faja: '#f3c14f', larga: true, barba: '#2a1206', cubre: { tipo: 'turbante', c: '#fff0cc', cinta: '#c8421e' } }), fija(s.frente, -400), ...[[palmera(0, 0, 1.2), -210], [cipres(0, 0, 1), -110], [olivo(0, 0, 1.6), -20], [retama(0, 0, 1.2), 110], [trigo(3, 220, 400, 0), 0], [roca(0, 0, 1.8, '#8a5a34') + mata(40, 0, 1.2, '#7d8b3c'), 450]].map(([x, a]) => fija(x, a))] }),
  escena('Cosas', 1000, DIA, (d) => [suelo(d), ...[[cantaro()], [vasija()], [costal()], [MONEDAS], [PAN], [canasta([PAN, PAN, PAN])], [FRUTAS], [CORONA], [VARA, -66], [CAYADO, -62], [REMO, -112], [RED, -30]].map(([x, y = 0], i) => fija(x, -440 + i * 68, PISO + y)), fija(trono(), 420)]),
  escena('Mesa, columnas y fuego', 760, { ...DIA, cielo: '#e9a873' }, (d) => [fija(columna(), -340), fija(columna(), -110), suelo(d), fija(mesa(), -225), fija(canasta([PAN, PAN]), -260, PISO - 52, 0.8), fija(FRUTAS, -205, PISO - 54, 0.9), fija(cantaro('#3f8f8a'), -165, PISO - 52, 0.7), fogata({ x: 20, y: PISO }), lampara({ x: 150, y: PISO, e: 1.4 }), antorcha({ x: 270, y: PISO - 44 }), fija(disco(0, 0, 0, '#fff'), FUERA)]),
]
