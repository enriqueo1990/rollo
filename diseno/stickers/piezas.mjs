// Las piezas con que se dibujan los stickers de Rulo: lana, objetos y letras. Rulo está en rulo-marca.mjs. Todo sale como SVG quieto, sin fuentes ni filtros.
export const T = '#0c2238', L = '#fff6e3', LS = '#efd6a6', O = '#e2a52e', OS = '#b97d14', C = '#ff8a5c', CS = '#e0653a', R = '#ff5d7a', RS = '#d93558', A = '#2aa9c9', AS = '#1a7f9c',
  Y = '#ffc64a', YS = '#eb9f1f', V = '#4fae5b', VS = '#358544', M = '#7a55c7', MS = '#5a389f', K = '#8f5d36', KS = '#6b4022', B = '#ffffff', BS = '#cfdbe6', CE = '#5cc8f0', CES = '#2fa3d2',
  D = '#4b83d6', DS = '#2f5fab', ROJO = '#a01f3f', TELA = '#e4574c', TELAS = '#b73a3a'

let serie = 0, prefijo = 's'
export const empezar = (p) => { serie = 0; prefijo = p }
const id = () => `${prefijo}${(serie++).toString(36)}`
const n = (x) => +(+x).toFixed(1)

export const g = (t, ...s) => `<g transform="${t}">${s.join('')}</g>`
export const p = (d, f = 'none', w = 0, s = T, x = '') => `<path d="${d}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${x ? ' ' + x : ''}/>`
export const c = (x, y, r, f, w = 0, s = T) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}"` : ''}/>`
export const e = (x, y, a, b, f, w = 0, s = T, t = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}"` : ''}${t ? ` transform="${t}"` : ''}/>`
export const recorte = (forma, dentro) => { const i = id(); return `<clipPath id="${i}">${forma}</clipPath><g clip-path="url(#${i})">${dentro}</g>` }

// Una forma con volumen: contorno de tinta, color pleno y una media luna de sombra abajo a la derecha. `extra` va recortado a la forma.
export const vol = (d, col, som, { w = 8, dx = -6, dy = -7, extra = '' } = {}) =>
  p(d, T, w * 2) + recorte(p(d), p(d, som) + g(`translate(${dx} ${dy})`, p(d, col)) + extra)

// Lana: nube de copos desiguales. bultos = [[x, y, r], ...]
export const lana = (bultos, { col = L, som = LS, w = 8, dx = -8, dy = -9, extra = '' } = {}) => {
  const b = (x) => bultos.map(([X, Y2, r]) => c(X, Y2, r + x, col)).join('')
  const s = (f) => bultos.map(([X, Y2, r]) => c(X, Y2, r, f)).join('')
  return bultos.map(([X, Y2, r]) => c(X, Y2, r + w, T)).join('') + recorte(b(0), s(som) + g(`translate(${dx} ${dy})`, s(col)) + extra)
}
export const polar = (cx, cy, lista, kx = 1, ky = 1) => lista.map(([a, d, r]) => [cx + kx * d * Math.cos(a * Math.PI / 180), cy + ky * d * Math.sin(a * Math.PI / 180), r])

// El rulo de la frente, con el centro de la cabeza en 0,0. Es el de la app: no se toca.
export const ESP = 'M31.6 -47.5L29.5 -43.6L26.9 -40.1L23.9 -37L20.5 -34.3L16.9 -32.1L13 -30.5L9 -29.3L4.9 -28.7L.8 -28.6L-3.3 -29L-7.2 -30L-10.9 -31.5L-14.4 -33.4L-17.5 -35.7L-20.3 -38.4L-22.7 -41.4L-24.7 -44.6L-26.2 -48.1L-27.3 -51.7L-27.9 -55.3L-27.9 -59L-27.6 -62.6L-26.7 -66.1L-25.4 -69.4L-23.7 -72.4L-21.7 -75.2L-19.3 -77.7L-16.7 -79.9L-13.8 -81.6L-10.8 -83L-7.6 -83.9L-4.4 -84.4L-1.2 -84.5L2 -84.1L5 -83.4L7.9 -82.3L10.6 -80.8L13 -79L15.2 -77L17.1 -74.7L18.6 -72.2L19.7 -69.5L20.5 -66.8L21 -64L21 -61.3L20.7 -58.6L20.1 -56L19.1 -53.5L17.8 -51.2L16.3 -49.1L14.6 -47.3L12.6 -45.7L10.5 -44.4L8.2 -43.5L5.9 -42.8L3.6 -42.5L1.3 -42.4L-1 -42.7L-3.2 -43.3L-5.2 -44.1L-7.1 -45.2L-8.8 -46.4L-10.3 -47.9L-11.6 -49.6L-12.6 -51.3L-13.4 -53.1L-13.9 -55L-14.1 -56.9L-14.1 -58.8L-13.8 -60.6L-13.4 -62.4L-12.7 -64L-11.8 -65.5L-10.7 -66.8L-9.5 -67.9L-8.2 -68.9L-6.9 -69.7L-5.4 -70.2L-3.9 -70.6L-2.5 -70.7L-1 -70.6L.3 -70.4L1.6 -70L2.8 -69.4L3.9 -68.7L4.9 -67.9L5.7 -67L6.3 -66L6.8 -64.9L7.1 -63.9L7.3 -62.8L7.3 -61.8L7.2 -60.8L7 -59.9L6.6 -59L6.1 -58.2L5.6 -57.6L5 -57L4.3 -56.6L3.6 -56.2L3 -56L2.3 -55.9L1.6 -55.9L1 -56'

export const linea = (d, w = 7, f = L) => p(d, 'none', w, f)
export const gota = (x, y, k = 1, a = 0, f = CE, s = CES) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, vol('M0 -22C10 -8 14 0 13 7C12 16 6 20 0 20C-6 20 -12 16 -13 7C-14 0 -10 -8 0 -22Z', f, s, { w: 5 / k, dx: -3, dy: -3 }))
export const chispa = (x, y, k = 1, f = Y, s = YS) => g(`translate(${x} ${y}) scale(${k})`, vol('M0 -26Q4 -5 24 0Q4 5 0 26Q-4 5 -24 0Q-4 -5 0 -26Z', f, s, { w: 5 / k, dx: -2, dy: -2 }))
export const corazon = (x, y, k, a = 0, f = R, s = RS) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, vol('M0 -14C-10 -36 -44 -30 -42 2C-40 26 -12 38 0 50C12 38 40 26 42 2C44 -30 10 -36 0 -14Z', f, s, { w: 8 / k, dx: -4, dy: -4 }))
// Una frase que se ajusta al ancho y baila un poco.
export const frase = (t, y, { x = 200, ancho = 440, max = 165, giro = -4, ...o } = {}) => {
  const W = [...t].reduce((a, ch) => a + glifos[ch].av - 1, 1), alto = Math.min(max, ancho / W * 100)
  return letras(t, x, y, +alto.toFixed(1), { giro, arco: 6, panza: 0.08, baile: [...t].map((ch, i) => i === 0 && '¡¿'.includes(ch) ? [-6, -8, 0.92] : i === t.length - 1 && '!?'.includes(ch) ? [7, 0] : [[-3, 0], [3, 0], [0, 0], [-2, -1], [2, 1]][i % 5]), ...o })
}

// Las letras. glifos = { letra: { av, trazos: [[[x, y], ...], ...] } } a 100 de alto de fuente, con la línea base en 0.
let glifos = {}
export const ponerGlifos = (x) => { glifos = x }
// arco: cuánto sube el centro · panza: cuánto crecen las del centro · baile: giro y salto por letra
export const letras = (t, x, y, alto, { f = Y, s = YS, giro = 0, arco = 0, panza = 0, abre = 0, aire = -1, baile = [], borde = 0.095, fondo = 0.095, w } = {}) => {
  const k = alto / 100, pos = []; let ax = 0
  for (const ch of t) { const gl = glifos[ch]; if (!gl) throw new Error('Falta la letra ' + ch); pos.push([ax, gl]); ax += gl.av + aire }
  const W = ax - aire
  const signo = (l) => Math.sign(l.reduce((a, [x0, y0], j) => { const [x1, y1] = l[(j + 1) % l.length]; return a + x0 * y1 - x1 * y0 }, 0)), fuera = []
  const d = pos.map(([px, gl], i) => {
    const [r = 0, sy = 0, es = 1] = baile[i] ?? [], a = r * Math.PI / 180, cx = gl.av / 2, cy = -32
    const lleno = gl.trazos.length && signo(gl.trazos.reduce((a, z) => z.length > a.length ? z : a))
    return gl.trazos.map((tr) => { const uno = 'M' + tr.map(([X, Y2]) => {
      let dx = (X - cx) * es, dy = (Y2 - cy) * es; const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a)
      let ux = px + cx + rx, uy = cy + ry + sy
      const u = 2 * ux / W - 1, q = 1 - u * u
      uy = uy * (1 + panza * q + abre * u) - arco * q
      return `${n((ux - W / 2) * k)} ${n(uy * k)}`
    }).join('L') + 'Z'; if (signo(tr) === lleno) fuera.push(uno); return uno }).join('')
  }).join('')
  const i = id(), j2 = id(), use = (x2 = '', q = i) => `<use href="#${q}" ${x2}/>`, bw = n(alto * borde * 2), pasos = 4
  return g(`translate(${x} ${y}) rotate(${giro})`, `<defs><path id="${i}" d="${d}"/><path id="${j2}" d="${fuera.join('')}"/></defs>`,
    `<g fill="${T}" stroke="${T}" stroke-width="${bw}" stroke-linejoin="round">${Array.from({ length: pasos + 1 }, (_, j) => use(`y="${n(alto * fondo * j / pasos)}"`, j2)).join('')}</g>`,
    recorte(use(), use(`fill="${s}"`) + use(`fill="${f}" x="${n(-alto * 0.022)}" y="${n(-alto * 0.05)}"`)))
}
