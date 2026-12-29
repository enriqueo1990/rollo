// Rulo, la oveja de Rollo Biblia: se llama así por el rulo de la frente, que es un rollo. La usan el ícono (scripts/icono.mjs), la app (src/rulo.jsx) y las
// promociones (scripts/promos.mjs). Se dibuja en un cuadro de 1024; `poner` la lleva a su lugar.
export const N = '#0c2238', C = '#fff6e3', RULO = '#e2a52e', SOL = '#ffc64a'

const esp = (cx, cy, R, v, g, c, a0) => { const n = Math.round(v * 48), p = []; for (let k = 0; k <= n; k++) { const t = k / n, a = a0 + t * v * 2 * Math.PI, r = R * (1 - t * .88); p.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`) } return `<path d="M${p.join('L')}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>` }
const copos = (cx, cy, rx, ry, r, n, a0 = .35) => Array.from({ length: n }, (_, k) => { const a = a0 + k * 2 * Math.PI / n; return `<circle cx="${(cx + rx * Math.cos(a)).toFixed(1)}" cy="${(cy + ry * Math.sin(a)).toFixed(1)}" r="${r}"/>` }).join('')

const OJOS = {
  abiertos: (x, y, c) => `<circle cx="${x}" cy="${y}" r="24" fill="${c}"/>`,
  feliz: (x, y, c) => `<path d="M${x - 26} ${y + 10}q26 -34 52 0" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`,
  dormida: (x, y, c) => `<path d="M${x - 26} ${y - 6}q26 30 52 0" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`,
}
// lana: color de la lana; rulo: color del rollo (null: una oveja cualquiera, sin rollo); mira: hacia dónde van los ojos.
export function cabeza({ lana = C, rulo = RULO, ojos = 'abiertos', mira = [0, 0], rubor = false } = {}) {
  const [mx, my] = mira
  return `<g fill="${lana}">${copos(512, 560, 205, 195, 128, 9)}<circle cx="512" cy="560" r="230"/></g>`
    + `<ellipse cx="330" cy="580" rx="76" ry="40" fill="${N}" transform="rotate(-24 330 580)"/><ellipse cx="694" cy="580" rx="76" ry="40" fill="${N}" transform="rotate(24 694 580)"/>`
    + `<ellipse cx="512" cy="612" rx="152" ry="180" fill="${N}"/>`
    + (rubor ? `<g fill="#ff8f7d" opacity=".5"><circle cx="418" cy="676" r="22"/><circle cx="606" cy="676" r="22"/></g>` : '')
    + OJOS[ojos](454 + mx, 616 + my, lana) + OJOS[ojos](570 + mx, 616 + my, lana)
    + `<circle cx="512" cy="398" r="142" fill="${lana}"/>${rulo ? esp(512, 398, 98, 2.15, 33, rulo, Math.PI * .12) : ''}`
}
// De cuerpo entero y de frente. telefono: el color de la pantalla que tiene entre las patas.
export function oveja({ telefono, ...o } = {}) {
  const lana = o.lana ?? C
  return `<g fill="${N}"><rect x="392" y="1060" width="64" height="176" rx="32"/><rect x="568" y="1060" width="64" height="176" rx="32"/></g>`
    + `<g fill="${lana}">${copos(512, 930, 232, 178, 118, 11, .1)}<ellipse cx="512" cy="930" rx="262" ry="205"/></g>`
    + cabeza(o)
    + (telefono ? `<rect x="440" y="836" width="144" height="232" rx="24" fill="${N}"/><rect x="452" y="850" width="120" height="204" rx="14" fill="${telefono}"/><g fill="${N}"><circle cx="436" cy="960" r="30"/><circle cx="588" cy="960" r="30"/></g>` : '')
}
// El dibujo va de y=235 (rulo) a y=1236 (patas): `alto` es esa altura en la imagen, y (x, y) el punto donde pisa.
export const poner = (dibujo, x, y, alto, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${alto / 1000}) translate(-512 -1236)">${dibujo}</g>`
export const icono = (fondo = SOL, rulo = RULO, r = 230, k = 1.13) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${r}" fill="${fondo}"/><g transform="translate(512 528) scale(${k}) translate(-512 -520)">${cabeza({ rulo })}</g></svg>`
