// Los animales, articulados como la gente: patas, cabeza y cola giran sueltas. Miran a la derecha; (0, 0) está en el suelo, bajo la panza.
import { valor } from '../lib/escenario.js'
import { disco, mezcla, ovalo, pieza, raya, tenir } from './papel.js'

// andar: lo que devuelve marcha(); cabeza y cola: su giro; carga: capas sobre el lomo, desde (0, 0) en el suelo.
// `atras`, `cuello` y `rabo` son los puntos desde donde giran; la pata lejana es la misma, más oscura.
function cuadrupedo({ x, y, g, lado, e = 1, o, andar, cabeza = 0, cola = 0, carga = [], sombra = 54 }, { cuerpo, caja, pata, muslo = pata, testa, rabo, delante, detras, cuello, anca, lejos = 9 }) {
  const paso = (fase) => (andar ? (t) => fase * andar.vaiven(t) * 24 : 0)
  const una = ([px, py], dibujo, fase, oscura) => ({ x: px, y: py, g: paso(fase), caja: [-25, -25, 50, 110], dibujo: oscura ? tenir(dibujo, '#1c0a02', 0.3) : dibujo })
  const al = ([px, py]) => [px + lejos, py - 1]
  return { x, y, g, lado, e, o, hijos: [
    ...(sombra ? [{ caja: [-80, -12, 160, 24], dibujo: ovalo(0, 0, sombra, sombra * 0.13, '#2a0f00', 0.26) }] : []),
    { y: andar ? (t) => -Math.abs(andar.vaiven(t)) * 1.8 : 0, hijos: [
      una(al(detras), muslo, 1, true), una(al(delante), pata, -1, true),
      { x: anca[0], y: anca[1], g: cola, caja: [-50, -50, 100, 110], dibujo: rabo },
      { caja, dibujo: cuerpo },
      una(detras, muslo, -1), una(delante, pata, 1),
      { x: cuello[0], y: cuello[1], g: andar ? (t) => valor(cabeza, t) + andar.vaiven(t) * 3 : cabeza, caja: [-70, -110, 160, 150], dibujo: testa },
      ...carga,
    ] },
  ] }
}

export function burro({ c = '#8f8078', manta, ...resto }) {
  const claro = mezcla(c, '#fff4e0', 0.55), hondo = mezcla(c, '#1c0a02', 0.45)
  return cuadrupedo(resto, {
    caja: [-65, -105, 130, 70], delante: [34, -56], detras: [-38, -56], cuello: [40, -82], anca: [-51, -80],
    cuerpo: pieza('M-50 -80Q-38 -93 -6 -88Q22 -86 40 -97Q56 -86 51 -62Q40 -46 8 -46Q-22 -42 -42 -50Q-60 -58 -50 -80Z', c, 3) + `<path d="M-42 -53Q-10 -46 14 -51Q36 -53 48 -64Q40 -46 8 -46Q-22 -42 -42 -53Z" fill="${claro}"/>` + raya('M30 -91Q35 -78 32 -64', hondo, 3, 0.5) +
      (manta ? pieza('M-28 -92Q-4 -85 20 -89L23 -58Q-4 -51 -30 -58Z', manta, 1.8) + raya('M-29 -65Q-4 -58 22.500 -65', '#fff4cf', 3) + raya('M-28 -56V-50M-19 -54V-48M-10 -53V-47M-1 -52.500V-47M8 -53V-47M17 -55V-49', manta, 2.4) : ''),
    pata: pieza('M-9 -10Q-10 12 -5 26L-5 47H6L6 26Q10 10 9 -10Z', c, 1.6) + pieza('M-6 46H7L9 56H-7Z', hondo, 0),
    muslo: pieza('M-14 -14Q-16 10 -5 22Q-8 34 -4 47H7Q5 34 7 22Q16 8 13 -12Z', c, 1.6) + pieza('M-5 46H8L10 56H-6Z', hondo, 0),
    rabo: raya('M0 0Q-12 12 -10 32', c, 5) + pieza('M-14 27Q-20 44 -10 52Q-4 44 -6 27Z', hondo, 1),
    testa: pieza('M22 -53Q20 -82 30 -90Q40 -77 34 -52Z', hondo, 0) + pieza('M-16 16Q-12 -20 4 -44Q13 -60 28 -57Q42 -54 60 -31Q66 -20 58 -14Q47 -8 37 -20Q29 -27 25 -13Q21 8 12 21Q-4 27 -16 16Z', c, 0) + `<path d="M50 -43Q66 -27 58 -14Q48 -8 41 -17Q45 -30 50 -43Z" fill="${claro}"/>` +
      raya('M-14 4Q-8 -26 9 -51', hondo, 6) + pieza('M12 -51Q0 -78 8 -92Q22 -82 25 -55Z', c, 1.4) + `<path d="M14 -56Q7 -74 10 -84Q18 -76 20 -57Z" fill="${claro}"/>` + raya('M33 -42L40 -40', '#2a1206', 2.8) + disco(57, -22, 1.8, '#2a1206'),
  })
}

export function oveja({ c = '#f8eed8', cara = '#5a3a26', ...resto }) {
  const rizo = mezcla(c, '#a8895a', 0.32), bola = [[-30, -40, 13], [-20, -52, 13], [-3, -56, 14], [14, -54, 13], [27, -43, 13], [18, -31, 13], [0, -28, 13], [-19, -30, 13]]
  return cuadrupedo({ sombra: 36, ...resto }, {
    caja: [-48, -75, 95, 65], delante: [17, -21], detras: [-20, -21], cuello: [28, -48], anca: [-41, -44], lejos: 7,
    cuerpo: bola.map(([x, y, r]) => disco(x + 2, y + 3, r, '#000', 0.12)).join('') + bola.map(([x, y, r]) => disco(x, y, r, c)).join('') + ovalo(0, -42, 28, 17, c) + raya('M-24 -48q5 -6 10 0M-8 -40q5 -6 10 0M8 -50q5 -6 10 0M-18 -32q5 -6 10 0M10 -34q5 -6 10 0', rizo, 2.4),
    pata: raya('M0 -4V16', cara, 6.500) + pieza('M-4 15H4L5 21H-5Z', '#2a1206', 0),
    rabo: disco(0, 2, 7, c),
    testa: pieza('M-6 -8Q0 -19 13 -16Q28 -7 27 3Q22 11 12 8Q-3 6 -6 -8Z', cara, 1.4) + pieza('M2 -11Q-12 -10 -14 -1Q-4 2 5 -5Z', mezcla(cara, '#ffffff', 0.12), 1) + disco(-2, -14, 7, c) + disco(6, -17, 6.500, c) + raya('M13 -7L18 -5', '#1c0a02', 2.4),
  })
}

export function cerdo({ c = '#d99a80', ...resto }) {
  const hondo = mezcla(c, '#5a2010', 0.35)
  return cuadrupedo({ sombra: 42, ...resto }, {
    caja: [-55, -78, 105, 65], delante: [20, -20], detras: [-28, -20], cuello: [32, -44], anca: [-46, -48], lejos: 8,
    cuerpo: pieza('M-48 -42Q-48 -68 -8 -68Q28 -70 40 -48Q44 -24 20 -17Q-20 -12 -40 -20Q-50 -28 -48 -42Z', c, 2.6) + ovalo(-16, -52, 12, 8, hondo, 0.35) + ovalo(10, -36, 8, 6, hondo, 0.35),
    pata: pieza('M-7 -6L-5 14H5L7 -6Z', c, 1.2) + pieza('M-5 13H5L6 20H-5Z', hondo, 0),
    rabo: raya('M2 0Q-8 -2 -8 -8T-2 -8T-10 2', c, 3.4),
    testa: pieza('M-10 -14Q4 -23 18 -12L31 -8Q35 1 31 9L16 11Q2 17 -10 9Z', c, 1.4) + ovalo(32, 1, 3.8, 8.500, hondo) + disco(32, -2, 1.3, '#3a1206') + disco(32, 4, 1.3, '#3a1206') + pieza('M-4 -13Q2 -29 14 -22Q17 -12 10 -8Z', hondo, 1) + raya('M15 -5L20 -4', '#3a1206', 2.4),
  })
}

// Vaca o buey. Para un becerro, e: 0.66 y sin cuernos.
export function buey({ c = '#9a5526', cuernos = true, ...resto }) {
  const claro = mezcla(c, '#fff4e0', 0.62), hondo = mezcla(c, '#1c0a02', 0.45)
  return cuadrupedo({ sombra: 62, ...resto }, {
    caja: [-75, -112, 145, 80], delante: [38, -54], detras: [-46, -54], cuello: [50, -84], anca: [-63, -90],
    cuerpo: pieza('M-62 -90Q-24 -98 24 -96Q50 -100 60 -82Q62 -54 40 -46Q0 -38 -44 -46Q-68 -54 -62 -90Z', c, 3.2) + `<path d="M-30 -95Q-8 -98 6 -96Q4 -72 -14 -68Q-34 -72 -30 -95ZM20 -58Q34 -66 42 -52Q34 -44 20 -44Q14 -50 20 -58Z" fill="${claro}"/>`,
    pata: pieza('M-10 -12Q-11 10 -6 24V44H7V24Q11 8 10 -12Z', c, 1.6) + pieza('M-7 43H8L9 54H-7Z', hondo, 0),
    muslo: pieza('M-15 -16Q-17 8 -6 22Q-8 34 -5 44H8Q6 34 8 22Q17 8 14 -14Z', c, 1.6) + pieza('M-6 43H9L10 54H-6Z', hondo, 0),
    rabo: raya('M0 0Q-9 20 -5 46', c, 4.500) + pieza('M-9 42Q-12 58 -4 62Q2 56 0 42Z', hondo, 1),
    testa: (cuernos ? pieza('M10 -18Q8 -38 30 -46Q22 -34 20 -20Z', '#dcc79a', 0) : '') + pieza('M-14 16Q-16 -16 6 -22Q24 -25 32 -10L45 6Q48 17 38 21Q24 22 16 12Q6 24 -14 16Z', c, 0) + `<path d="M36 -5L45 6Q48 17 38 21Q28 21 21 16Q28 4 36 -5Z" fill="${claro}"/>` +
      pieza('M4 -18Q-12 -22 -16 -12Q-8 -4 6 -9Z', hondo, 1) + (cuernos ? pieza('M0 -19Q-6 -42 18 -50Q9 -36 11 -21Q6 -17 0 -19Z', '#fff4dc', 1.4) : '') + raya('M20 -9L27 -6', '#1c0a02', 3) + disco(42, 9, 1.9, '#2a1206'),
  })
}

export function caballo({ c = '#7a3d17', riendas, ...resto }) {
  const hondo = mezcla(c, '#120502', 0.55)
  return cuadrupedo({ sombra: 64, ...resto }, {
    caja: [-75, -128, 145, 80], delante: [40, -74], detras: [-44, -74], cuello: [46, -102], anca: [-60, -104], lejos: 10,
    cuerpo: pieza('M-58 -104Q-34 -118 4 -109Q30 -106 48 -118Q64 -104 57 -78Q42 -62 8 -66Q-24 -60 -46 -68Q-68 -78 -58 -104Z', c, 3.2) + `<path d="M-46 -72Q-10 -66 16 -71Q42 -72 57 -84Q54 -64 8 -66Q-24 -60 -46 -72Z" fill="#fff" opacity=".12"/>` + (riendas ? raya('M34 -112Q44 -88 38 -68M46 -92Q0 -84 -56 -92', riendas, 4) : ''),
    pata: pieza('M-10 -14Q-11 14 -5 32L-4 64H6L7 32Q12 12 10 -14Z', c, 1.6) + pieza('M-5 62H7L10 74H-6Z', hondo, 0),
    muslo: pieza('M-16 -18Q-18 14 -5 28Q-10 44 -4 64H7Q4 44 8 28Q18 10 15 -16Z', c, 1.6) + pieza('M-5 62H8L11 74H-6Z', hondo, 0),
    rabo: pieza('M4 -4Q-16 0 -20 34Q-18 52 -10 60Q-12 32 6 8Z', hondo, 1.6),
    testa: pieza('M-20 16Q-14 -28 10 -56Q19 -70 34 -66Q46 -60 65 -33Q70 -20 60 -15Q49 -13 40 -26Q32 -30 29 -16Q26 12 14 28Q-8 30 -20 16Z', c, 0) + pieza('M-22 8Q-20 -34 6 -64L20 -68Q6 -48 2 -26Q-6 -8 -8 14Z', hondo, 1) + pieza('M14 -60Q12 -80 22 -84Q30 -74 27 -60Z', c, 1.4) + raya('M38 -48L45 -45', '#120502', 3) + disco(61, -24, 2, '#120502') + (riendas ? raya('M48 -52L42 -26M30 -64Q28 -44 42 -32M43 -30Q10 -4 -14 4', riendas, 3.4) : ''),
  })
}

const MELENA = (c, c2) => disco(12, -14, 32, c) + Array.from({ length: 13 }, (_, i) => `<path d="M-15 0Q0 -40 15 0Z" fill="${i % 2 ? c2 : c}" transform="translate(12 -14) rotate(${Math.round(i * 27.7)}) translate(0 -22)"/>`).join('')
const CARA_LEON = (c, claro, ruge) => pieza('M-4 -34Q-8 -50 6 -49L14 -38Z', mezcla(c, '#5a2408', 0.2), 1) + pieza('M-8 -26Q-6 -42 12 -42Q26 -44 34 -32L52 -20Q57 -12 50 -6Q40 0 28 2Q-2 8 -8 -26Z', c, 1.4) + `<path d="M34 -24L52 -20Q57 -12 50 -6Q40 0 28 1Q24 -12 34 -24Z" fill="${claro}"/><path d="M45 -23Q55 -22 54 -15Q48 -14 44 -18Z" fill="#3f1809"/>` + raya('M20 -26L30 -23', '#3f1809', 3) +
  (ruge ? pieza('M28 -8Q40 -8 51 -8Q50 8 36 9Q28 6 28 -8Z', '#5a1410', 0) + '<path d="M32 -8l3 8l3 -8ZM44 -8l2 7l3 -7ZM35 8l3 -6l3 6Z" fill="#fff4cf"/>' : raya('M50 -13Q44 -6 34 -9', '#6b2608', 2.4))
// echado: acostado, manso; ruge: con la boca abierta. leona: sin melena.
export function leon({ c = '#d9913a', echado, ruge, leona, cabeza = 0, cola = 0, ...resto }) {
  const claro = mezcla(c, '#fff4e0', 0.6), m = ['#83340b', '#6b2608']
  const testa = (leona ? pieza('M-16 24Q-26 -10 0 -30L22 -10Q20 14 8 28Z', c, 0) : MELENA(...m)) + CARA_LEON(c, claro, ruge)
  const rabo = raya('M0 0Q-26 -4 -30 -26Q-30 -40 -40 -42', c, 5.500) + pieza('M-36 -46Q-50 -56 -56 -42Q-50 -32 -38 -38Z', m[0], 1)
  if (echado) return { cabeza: undefined, ...resto, hijos: [
    { caja: [-90, -12, 180, 24], dibujo: ovalo(4, 0, 82, 8, '#2a0f00', 0.28) },
    { x: -62, y: -14, g: cola, caja: [-70, -70, 80, 90], dibujo: rabo },
    { caja: [-80, -62, 170, 66], dibujo: pieza('M-70 0Q-80 -36 -46 -46Q-6 -56 34 -46Q50 -30 46 0Z', c, 3.2) + pieza('M-70 0Q-72 -34 -46 -34Q-20 -30 -22 -8Q-8 -10 -6 0Z', mezcla(c, '#5a2408', 0.14), 1.4) + pieza('M18 -18Q20 -14 30 -13H76Q86 -11 84 0H14Z', c, 1.6) + raya('M74 -6V-1M79 -6V-1', '#6b2608', 1.8) },
    { x: 36, y: -46, g: cabeza, caja: [-50, -75, 115, 110], dibujo: testa },
  ] }
  return cuadrupedo({ sombra: 58, cabeza, cola, ...resto }, {
    caja: [-75, -90, 140, 60], delante: [36, -42], detras: [-42, -42], cuello: [36, -66], anca: [-58, -62], lejos: 11, testa, rabo,
    cuerpo: pieza('M-60 -64Q-40 -79 0 -73Q30 -77 48 -62Q52 -42 36 -34Q6 -33 -20 -39Q-44 -32 -58 -42Q-66 -52 -60 -64Z', c, 3),
    pata: pieza('M-11 -14Q-12 10 -6 26L-6 34Q-6 42 2 42H14Q15 34 6 32L9 -12Z', c, 1.6) + raya('M7 37V41M11 37.500V41', '#6b2608', 1.6),
    muslo: pieza('M-16 -16Q-18 8 -5 18Q-10 28 -6 42H12Q13 34 4 32Q6 24 10 16Q18 4 14 -14Z', c, 1.6) + raya('M5 37V41M9 37.500V41', '#6b2608', 1.6),
  })
}
