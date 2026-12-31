// Jesús: siempre con la misma ropa, y nadie más lleva ese manto. Como toda la gente, sin rasgos en la cara.
import { actor } from './libro.js'
import { disco, mezcla, pieza, raya } from './papel.js'

const TELA = '#fff6e0', MANTO = '#2f6fb8', ORLA = '#f3c14f', PIEL = '#a9633a', PELO = '#54290f'
const ROPA = { tunica: TELA, faja: '#b5772c', larga: true, manto: MANTO, orla: ORLA, piel: PIEL, pelo: PELO, barba: PELO, melena: true }
// El borde del manto, con sus flecos. Solo de pie: en las otras posturas el manto no cuelga.
const FLECOS = { caja: [-40, 20, 50, 40], dibujo: raya('M-30.500 35Q-16 43 -2.500 37', ORLA, 2.6) + [-30, -23, -16, -9, -3].map((x, i) => raya(`M${x} ${[41, 44, 46, 45, 43][i]}v6`, TELA, 1.8)).join('') }
// Se mueve como los demás: ver `actor` en libro.js.
export const jesus = ({ postura, ...resto }) => actor(ROPA, { ...(postura ? { postura } : { detras: [FLECOS] }), ...resto })
// Una claridad suave, sin nadie.
export const claridad = ({ x, y, e, o, r = 150 }) => ({ x, y, e, o, caja: [-r, -r, r * 2, r * 2], vive: 'late', nitidez: 0.6, dibujo: disco(0, 0, r, '#fff4c4', 0.16) + disco(0, 0, r * 0.72, '#fff4c4', 0.22) + disco(0, 0, r * 0.45, '#fffae6', 0.4) })

// Una mano extendida, de cerca, que viene desde la izquierda. (0, 0) es la muñeca; los dedos llegan a 84 y la manga sale del cuadro (`largo`).
export function mano({ manga = TELA, orla = MANTO, piel = PIEL, largo = 330 } = {}) {
  const claro = mezcla(piel, '#ffffff', 0.1), hondo = mezcla(piel, '#1c0a02', 0.28)
  const dedos = [['M34 -13L74 -20', piel], ['M36 -4L84 -7', claro], ['M36 6L80 8', piel], ['M30 14L66 22', claro]]
  return { caja: [-largo, -90, largo + 110, 190], dibujo:
    dedos.map(([d]) => `<g transform="translate(2 4)">${raya(d, '#000', 12.5, 0.14)}</g>`).join('') +
    pieza('M-46 -15Q-14 -13 2 -16Q20 -26 38 -19Q48 -6 42 15Q22 25 0 16Q-20 16 -46 19Z', piel, 3) + dedos.map(([d, c]) => raya(d, c, 12.5)).join('') +
    raya('M41 -8.500L70 -13M42 1L74 1M39 11L68 15', hondo, 1.6, 0.6) + raya('M6 -13Q20 -32 42 -35', piel, 13.5) + raya('M12 -7Q22 -20 36 -25', hondo, 1.8, 0.5) + raya('M8 9Q22 11 32 5', hondo, 1.8, 0.4) +
    pieza(`M-34 -28Q-130 -48 ${-largo} -64V96Q-130 66 -28 34Q-20 4 -34 -28Z`, manga, 4) + raya('M-60 -26Q-90 0 -92 44M-120 -36Q-170 6 -176 66M-190 -44Q-250 10 -256 74', '#000', 2.6, 0.1) + pieza('M-34 -28L-50 -31Q-37 4 -45 38L-28 34Q-20 4 -34 -28Z', orla, 0) + raya('M-57 -32Q-44 4 -52 39', orla, 2.4) }
}
