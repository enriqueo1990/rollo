// Rulo, la oveja de Rollo Biblia: se llama así por el rulo de la frente, que es un rollo. La usan el ícono (scripts/icono.mjs), la app (src/rulo.jsx), el juego
// y las promociones (scripts/promos.mjs). Es la misma de los stickers y de la animada (src/lib/rulo-vivo.js), con las mismas medidas: la cabeza mide 119 de radio.
// Se entrega en un cuadro de 1024; `poner` la lleva a su lugar.
export const N = '#0c2238', C = '#fff6e3', RULO = '#e2a52e', SOL = '#ffc64a'
const CORAL = '#ff8a5c', BLANCO = '#fff', FILO = 8, SOMBRA = '#efd6a6'

const esp = (cx, cy, R, v, g, c, a0) => { const n = Math.round(v * 48), p = []; for (let k = 0; k <= n; k++) { const t = k / n, a = a0 + t * v * 2 * Math.PI, r = R * (1 - t * .88); p.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`) } return `<path d="M${p.join('L')}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>` }
// Lana: nueve copos alrededor de un centro. mas: lo que crece para hacer de contorno.
const lanas = (cx, cy, d, centro, color, mas = 0) => `<g fill="${color}">${Array.from({ length: 9 }, (_, k) => { const a = .35 + k * 2 * Math.PI / 9; return `<circle cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(cy + (d + 3) * Math.sin(a)).toFixed(1)}" r="${42 + mas}"/>` }).join('')}<circle cx="${cx}" cy="${cy}" r="${centro}"/></g>`
const trazo = (d, g) => `<path d="${d}" fill="none" stroke="${BLANCO}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`

const OJOS = {
  abiertos: (x, y) => [-24, 24].map((o) => `<circle cx="${o}" cy="24" r="13" fill="${BLANCO}"/><circle cx="${o + x}" cy="${25 + y}" r="6" fill="${N}"/>`).join(''),
  feliz: () => trazo('M-35 28q11 -14 22 0M13 28q11 -14 22 0', 5.5),
  dormida: () => trazo('M-35 23q11 11 22 0M13 23q11 11 22 0', 5.5),
}
const BOCAS = {
  cerrada: trazo('M-11 50q5.5 8 11 0q5.5 8 11 0', 4.5),
  abierta: `<path transform="translate(0 47) scale(1.3)" d="M-13 0H13Q13 18 0 18Q-13 18 -13 0Z" fill="${CORAL}" stroke="${BLANCO}" stroke-width="4" stroke-linejoin="round"/>`,
}
// Con el centro en 0,0. lana: color de la lana; rulo: color del rollo (null: una oveja cualquiera, sin rollo); mira: hacia dónde van los ojos, hasta 5 por lado.
const contorno = lanas(0, 0, 66, 76, N, FILO)
const testa = ({ lana = C, rulo = RULO, ojos = 'abiertos', boca = 'cerrada', mira = [0, 0] } = {}) => lanas(0, 0, 66, 76, lana)
  + [-1, 1].map((s) => `<ellipse cx="${s * 70}" cy="4" rx="27" ry="14" fill="${N}" transform="rotate(${s * 24} ${s * 70} 4)"/>`).join('')
  + `<circle cx="0" cy="20" r="62" fill="${N}"/>${OJOS[ojos](...mira)}${BOCAS[boca]}<circle cx="0" cy="-57" r="49" fill="${lana}"/>${rulo ? esp(0, -60, 34, 2.15, 12, rulo, Math.PI * .12) : ''}`

export const cabeza = (o) => `<g transform="translate(512 570) scale(2.85)">${contorno}${testa(o)}</g>`
// De cuerpo entero y de frente. El contorno va por fuera de toda ella; entre la cabeza y el cuerpo solo hay sombra. telefono: el color de la pantalla que tiene entre las patas.
export function oveja({ telefono, ...o } = {}) {
  const pata = (x, y, l, giro = 0) => `<rect x="${x - 13}" y="${y - 13}" width="26" height="${l}" rx="13" fill="${N}" transform="rotate(${giro} ${x} ${y})"/>`
  const cuerpo = lanas(200, 300, 62, 74, o.lana ?? C)
  return `<g transform="translate(-22 93.6) scale(2.67)">${pata(171, 351, 90)}${pata(229, 351, 90)}${lanas(200, 300, 62, 74, N, FILO)}<g transform="translate(200 172)">${contorno}</g>${cuerpo}<clipPath id="rulo-cuerpo">${cuerpo.replace(/<\/?g[^>]*>/g, '')}</clipPath><g clip-path="url(#rulo-cuerpo)">${lanas(200, 185, 66, 76, o.lana ? '#0c223833' : SOMBRA)}</g>`
    + (telefono ? '' : pata(116, 268, 76, 28) + pata(284, 268, 76, -28))
    + `<g transform="translate(200 172)">${testa(o)}</g>`
    + (telefono ? `<rect x="173" y="282" width="54" height="86" rx="9" fill="${N}"/><rect x="177.5" y="287" width="45" height="76" rx="5" fill="${telefono}"/><g fill="${N}"><circle cx="171" cy="328" r="12"/><circle cx="229" cy="328" r="12"/></g>` : '')
    + '</g>'
}
// El dibujo va de y=235 (la lana de arriba) a y=1236 (patas): `alto` es esa altura en la imagen, y (x, y) el punto donde pisa.
export const poner = (dibujo, x, y, alto, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${alto / 1000}) translate(-512 -1236)">${dibujo}</g>`
export const icono = (fondo = SOL, rulo = RULO, r = 230, k = 1.2) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${r}" fill="${fondo}"/><g transform="translate(512 520) scale(${k}) translate(-512 -570)">${cabeza({ rulo, ojos: 'feliz', boca: 'abierta' })}</g></svg>`
