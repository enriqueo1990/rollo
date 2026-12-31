// El lago, en calma o en tormenta. `fuerza(t)` va de 0 a 1 y mueve todo: las olas, las barcas, el viento y la lluvia.
import { azar } from '../lib/azar.js'
import { nubarron, oleaje } from './paisaje.js'
import { raya } from './papel.js'

export function lago({ ancho }, fuerza, mas = 0) {
  const W = ancho * 0.75 + 60, resto = (x) => ((x % 1) + 1) % 1
  const agua = (semilla, y, c, borde, extra = {}, olas = {}) => ({ ...oleaje({ semilla, desde: -W - 160, hasta: W + mas + 160, y, c, borde, ...olas }), ...extra })
  const r = azar(9)
  const lluvia = (c, o) => { let d = ''; for (let i = 0; i < 46; i++) { const x = -W + r() * W * 2.4, y = r() * 160; for (const k of [0, 1, 2, 3]) d += `M${x.toFixed(0)} ${(y + k * 160).toFixed(0)}l-9 24` } return { caja: [-W - 20, -160, W * 2.6, 680], dibujo: raya(d, c, 1.8, o) } }
  return {
    W, agua,
    // Las olas altas suben desde abajo y corren; en la calma se hunden.
    brava: (semilla, y, c, borde, corre, fase) => agua(semilla, y, c, borde, { x: (t) => Math.sin(t * corre + fase) * 60, y: (t) => (1 - fuerza(t)) * 116 + Math.sin(t * 19 + fase) * 7 * fuerza(t) }, { alto: 19, cada: 112, pica: 1 }),
    mece: (t) => Math.sin(t * 19) * (1.2 + fuerza(t) * 9),
    flota: (y, fase = 1.2) => (t) => y + Math.sin(t * 19 + fase) * (1.5 + fuerza(t) * 15),
    viento: (c = '#cfe8ee') => [80, 128, 176].map((y, i) => ({ x: (t) => -W * 1.2 + resto(t * 6 + i * 0.37) * W * 2.5, y, o: (t) => Math.max(0, fuerza(t) - 0.2), caja: [-110, -30, 230, 60], dibujo: raya(i % 2 ? 'M-100 0H70Q104 0 104 -16Q100 -28 86 -22M-60 14H40' : 'M-90 0H60M-40 12H96', c, 4, 0.5) })),
    cae: (v, c, o) => ({ x: (t) => -resto(t * v) * 60, y: (t) => resto(t * v) * 160 - 160, o: (t) => Math.max(0, fuerza(t) * 1.3 - 0.3), ...lluvia(c, o) }),
    nubes: (llegan, seVan, claro, oscuro) => [[-130, 70, 1, 0], [120, 54, 1.1, 0.03], [10, 30, 1.2, 0.05], [-300, 60, 1.1, 0.02], [310, 80, 1.1, 0.04]].map(([x, y, e, d], i) => ({ x: [[llegan + d, x - 380], [llegan + 0.22 + d, x], [seVan, x + 30], [seVan + 0.4 + d, x + 420]], y, e, o: [[llegan, 0], [llegan + 0.08, 1], [seVan + 0.3, 1], [seVan + 0.44, 0]], caja: [-130, -90, 270, 130], dibujo: nubarron(i % 2 ? claro : oscuro) })),
  }
}
