// Lo que crece, brilla o rodea: plantas, cielo, agua y cuevas. Todo devuelve un dibujo, salvo lo que dice que devuelve capas.
import { azar } from '../lib/azar.js'
import { f, estrella } from '../lib/trazos.js'
import { disco, mezcla, ovalo, parte, pieza, raya } from './papel.js'

// ── Plantas y piedras. (x, y) es donde tocan el suelo; s, el tamaño.
export const mata = (x, y, s, c) => [-34, -14, 6, 26].map((g, i) => `<path d="M0 0Q${f(4 * s)} ${f(-14 * s)} 0 ${f((-24 - (i % 2) * 9) * s)}Q${f(-5 * s)} ${f(-12 * s)} 0 0" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${g})"/>`).join('')
export const roca = (x, y, s, c) => pieza(`M${f(x - 20 * s)} ${f(y)}Q${f(x - 21 * s)} ${f(y - 15 * s)} ${f(x - 5 * s)} ${f(y - 18 * s)}Q${f(x + 15 * s)} ${f(y - 19 * s)} ${f(x + 21 * s)} ${f(y)}Z`, c, 0) + `<path d="M${f(x - 14 * s)} ${f(y - 5 * s)}Q${f(x - 12 * s)} ${f(y - 14 * s)} ${f(x + 2 * s)} ${f(y - 14 * s)}Q${f(x - 7 * s)} ${f(y - 10 * s)} ${f(x - 14 * s)} ${f(y - 5 * s)}Z" fill="#fff" opacity=".22"/>`
export const olivo = (x, y, s) => raya(`M${f(x)} ${f(y)}Q${f(x - 7 * s)} ${f(y - 22 * s)} ${f(x + 3 * s)} ${f(y - 44 * s)}`, '#6a2f0c', 8 * s) +
  [[-20, -52, 21], [18, -56, 23], [0, -74, 23]].map(([a, b, r]) => disco(x + a * s, y + b * s, r * s, '#8d7a1e')).join('') + [[-24, -58, 11], [12, -64, 13], [-4, -82, 12]].map(([a, b, r]) => disco(x + a * s, y + b * s, r * s, '#aa9630')).join('')
export const cipres = (x, y, s, c = '#4f6b2a') => parte(raya('M0 0V-22', '#6a2f0c', 7) + pieza('M0 -168Q24 -110 22 -56Q20 -16 0 -12Q-20 -16 -22 -56Q-24 -110 0 -168Z', c, 3) + `<path d="M0 -168Q8 -110 4 -56Q2 -24 -6 -13Q-20 -20 -22 -56Q-24 -110 0 -168Z" fill="${mezcla(c, '#ffffff', 0.14)}"/>`, x, y, 0, s)
export const palmera = (x, y, s, c = '#5d7a2c') => parte(
  pieza('M-7 0Q-4 -60 6 -124L14 -122Q8 -60 9 0Z', '#8a4b1c', 2.5) + [-14, -32, -50, -68, -86, -104].map((v) => raya(`M${f(-5 - v * 0.06)} ${v}Q${f(2 - v * 0.07)} ${v + 5} ${f(8 - v * 0.055)} ${v}`, '#5f300f', 2.4)).join('') +
  [[-168, 1], [-205, 0.9], [-132, 0.92], [-20, 1], [16, 0.9], [-50, 0.95], [-92, 0.7]].map(([g, e], i) => parte(pieza('M0 0Q34 -26 78 6Q66 6 64 14Q54 6 50 14Q40 3 36 11Q24 0 0 6Z', i % 2 ? c : mezcla(c, '#ffffff', 0.13), 2), 10, -124, g > -90 ? g : g + 180, e, g > -90 ? 1 : -1)).join('') +
  [[4, -116], [14, -114], [9, -108]].map(([a, b]) => disco(a, b, 5, '#a8561c')).join(''), x, y, 0, s)
// Árbol grande de copa ancha, para subirse: el tronco y la copa de atrás van detrás de quien sube; la de adelante lo tapa un poco.
export const sicomoro = (c = '#7c8a2a') => {
  const hoja = (l, tinte) => l.map(([x, y, r]) => disco(x + 2, y + 4, r, '#000', 0.1) + disco(x, y, r, tinte)).join('')
  return {
    atras: hoja([[-96, -196, 42], [-50, -232, 48], [8, -244, 50], [66, -226, 46], [104, -190, 38], [0, -198, 52]], mezcla(c, '#2a1a00', 0.22)) +
      pieza('M-34 0Q-16 -20 -18 -70Q-20 -104 -62 -142L-54 -152Q-22 -132 -8 -112Q-6 -150 -12 -186L0 -188Q8 -150 8 -116Q30 -138 66 -150L72 -140Q26 -112 20 -72Q18 -20 40 0Q0 -8 -34 0Z', '#7a4119', 4) + raya('M-6 -14Q2 -50 -4 -92M10 -16Q8 -40 10 -66', '#5a2c0d', 2.6),
    frente: hoja([[-112, -176, 28], [-78, -206, 26], [-18, -262, 26], [36, -258, 28], [92, -214, 27], [120, -178, 24], [-62, -158, 27], [82, -164, 23]], c) + hoja([[-104, -184, 12], [-26, -270, 12], [30, -266, 13], [88, -222, 12]], mezcla(c, '#ffffff', 0.18)),
  }
}
// Arbusto del desierto, con lugar para echarse a su sombra.
export const retama = (x, y, s, c = '#8a8a3a') => parte(ovalo(6, 0, 74, 8, '#2a0f00', 0.22) + raya('M-4 0Q-14 -26 -44 -44M-2 0Q0 -34 -6 -66M0 0Q16 -28 46 -48M-2 -10Q-30 -20 -58 -18M4 -10Q30 -20 60 -20', '#6a3a12', 4) +
  [[-46, -48, 24], [-62, -24, 18], [-18, -70, 26], [22, -66, 26], [52, -46, 24], [64, -24, 17], [2, -46, 24]].map(([a, b, r]) => disco(a, b, r, c)).join('') + [[-50, -54, 10], [-22, -78, 11], [20, -74, 11], [50, -53, 10]].map(([a, b, r]) => disco(a, b, r, mezcla(c, '#ffffff', 0.2))).join('') +
  [[-34, -62], [-6, -58], [34, -58], [-58, -34], [58, -36], [8, -80]].map(([a, b]) => disco(a, b, 2.6, '#f6d25a')).join(''), x, y, 0, s)
export function trigo(semilla, desde, hasta, y, s = 1, c = '#e8b23a') {
  const r = azar(semilla)
  let d = ''
  for (let x = desde; x < hasta; x += (3.4 + r() * 4) * s) { const h = (34 + r() * 18) * s, g = (r() - 0.35) * 10 * s; d += raya(`M${f(x)} ${f(y)}Q${f(x)} ${f(y - h * 0.6)} ${f(x + g)} ${f(y - h)}`, mezcla(c, '#7a4a10', 0.3), 1.8 * s) + parte(ovalo(0, -7, 3.4, 10, r() < 0.4 ? mezcla(c, '#ffffff', 0.25) : c) + raya('M-2 -15L-4 -22M0 -16V-24M2 -15L4 -22', c, 1), x + g, y - h + 4, g * 2.4, s) }
  return d
}

// ── Cielo
export const NUBE = '<path d="M-52 16a15 15 0 0 1 3 -29a26 26 0 0 1 48 -9a20 20 0 0 1 33 9a15 15 0 0 1 9 29Z" fill="#fff6d2" opacity=".5"/>'
export const nubarron = (c) => `<path d="M-120 30a30 30 0 0 1 4 -58a44 44 0 0 1 76 -26a52 52 0 0 1 90 4a40 40 0 0 1 62 28a28 28 0 0 1 8 52Z" fill="${c}"/>`
export const rayos = (n, R) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, b = a + (Math.PI / n) * 0.95
  return `<path d="M0 0L${f(Math.cos(a) * R)} ${f(Math.sin(a) * R)}L${f(Math.cos(b) * R)} ${f(Math.sin(b) * R)}Z"/>`
}).join('')
export function estrellas(semilla, n, [x0, y0, w, h], c = '#fff6d2') {
  const r = azar(semilla)
  return Array.from({ length: n }, (_, i) => { const x = x0 + r() * w, y = y0 + r() * h; return i % 6 ? disco(x, y, 0.8 + r() * 1.1, c, 0.85) : estrella(x, y, 3.6 + r() * 2.6, c, 4) }).join('')
}
export const luna = (r, c = '#fff1c4') => disco(0, 0, r * 1.7, c, 0.1) + disco(0, 0, r * 1.32, c, 0.14) + disco(0, 0, r, c) + disco(-r * 0.3, -r * 0.2, r * 0.18, '#000', 0.06) + disco(r * 0.32, r * 0.28, r * 0.24, '#000', 0.06) + disco(r * 0.12, -r * 0.5, r * 0.11, '#000', 0.06)
export const RELAMPAGO = pieza('M12 -90L-22 -8L-2 -12L-20 74L30 -28L8 -24L34 -90Z', '#fff1b0', 0)

// ── Agua. Devuelve la capa: olas con cresta de un lado al otro; `pica` las afila (0 calma, 1 tormenta).
export function oleaje({ semilla, desde, hasta, y, alto = 8, cada = 70, c, borde, pica = 0 }) {
  const r = azar(semilla), n = Math.ceil((hasta - desde) / cada)
  let x = desde, d = `M${f(x)} ${f(y)}`, espuma = ''
  for (let i = 0; i < n; i++) {
    const h = alto * (0.7 + r() * 0.6), px = x + cada * (0.5 + 0.22 * pica), py = y - h * (1 + pica), fin = x + cada
    d += `C${f(x + cada * 0.24)} ${f(y)} ${f(px - cada * 0.2)} ${f(py)} ${f(px)} ${f(py)}C${f(px + cada * (0.2 - 0.22 * pica))} ${f(py)} ${f(px + cada * (0.1 - 0.12 * pica))} ${f(y)} ${f(fin)} ${f(y)}`
    if (borde && r() < 0.55) { const a = x + cada * 0.3, b = y + 14 + r() * 26; espuma += raya(`M${f(a)} ${f(b)}q${f(cada * 0.12)} -5 ${f(cada * 0.24)} 0t${f(cada * 0.2)} 0`, borde, 2.4, 0.45) }
    x = fin
  }
  const arriba = y - alto * 3
  return { caja: [desde, arriba, n * cada, 560 - arriba], dibujo: `<path d="${d}V560H${f(desde)}Z" fill="${c}"/>${borde ? raya(d, borde, 3, 0.8) : ''}${espuma}` }
}

// ── Cueva en la roca: `atras` es el hueco y `frente`, el monte con la boca abierta, así alguien puede entrar o salir.
// La boca va de −46 a 46 y mide 118. La piedra redonda que la tapa se hace rodar girándola.
const BOCA = 'M-46 4V-66Q-44 -116 2 -118Q46 -114 46 -64V4Z'
export const cueva = (c = '#a9886a') => {
  const claro = mezcla(c, '#ffffff', 0.18), oscuro = mezcla(c, '#2a1206', 0.3)
  const monte = 'M-214 6Q-206 -54 -168 -78Q-150 -128 -96 -146Q-60 -190 4 -184Q70 -192 106 -150Q160 -128 176 -78Q212 -50 220 6Z'
  return {
    atras: `<path d="M-50 6V-120H50V6Z" fill="${mezcla(c, '#160803', 0.84)}"/><path d="M-50 6Q-24 -10 0 -8Q26 -10 50 6Z" fill="${mezcla(c, '#160803', 0.66)}"/>`,
    frente: `<path d="${monte}${BOCA}" fill="#000" opacity=".17" fill-rule="evenodd" transform="translate(3 4)"/><path d="${monte}${BOCA}" fill="${c}" fill-rule="evenodd"/>` +
      `<path d="M-168 -78Q-150 -128 -96 -146Q-60 -190 4 -184Q-30 -160 -52 -128Q-92 -124 -112 -84Q-140 -88 -168 -78Z" fill="${claro}"/><path d="M106 -150Q160 -128 176 -78Q212 -50 220 6H148Q152 -40 124 -66Q128 -112 106 -150Z" fill="${oscuro}" opacity=".55"/>` +
      raya(BOCA.replace('Z', ''), oscuro, 6) + raya('M-150 -30Q-128 -40 -104 -34M-128 -6Q-108 -14 -84 -8M74 -120Q92 -112 98 -94M84 -40Q104 -44 118 -30M-78 -108Q-70 -96 -72 -82', oscuro, 3, 0.6),
  }
}
export const piedraRedonda = (r = 62, c = '#c2a585') => disco(3, 5, r, '#000', 0.2) + disco(0, 0, r, c) + disco(0, 0, r * 0.8, mezcla(c, '#ffffff', 0.16)) +
  raya(`M${f(-r * 0.5)} ${f(-r * 0.2)}Q${f(-r * 0.2)} ${f(-r * 0.4)} ${f(r * 0.1)} ${f(-r * 0.24)}M${f(r * 0.1)} ${f(r * 0.42)}Q${f(r * 0.36)} ${f(r * 0.34)} ${f(r * 0.46)} ${f(r * 0.08)}M${f(-r * 0.36)} ${f(r * 0.4)}L${f(-r * 0.2)} ${f(r * 0.18)}`, mezcla(c, '#2a1206', 0.35), 3)
