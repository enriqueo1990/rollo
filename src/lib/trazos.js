// Las formas con que se arman los paisajes: recortes sueltos, lomas, olas y estrellas.
export const H = 360
export const f = (n) => Math.round(n * 10) / 10
export const circulo = (x, y, r, c) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`
export const elipse = (x, y, rx, ry, c, giro = 0) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" transform="rotate(${f(giro)} ${f(x)} ${f(y)})"/>`
export const trazo = (d, c) => `<path d="${d}" fill="${c}"/>`
export const linea = (d, c, g) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round"/>`
// El recorte más claro: en campos claros la tinta es oscura, así que se usa blanco.
export const claro = (p) => (p.campo === '#ffffff' ? p.c : parseInt(p.campo.slice(1, 3), 16) > 160 ? '#ffffff' : p.tinta)
export const entre = (r, a, b) => a + r() * (b - a)

// Hoja de papel: dos curvas que se encuentran en las puntas.
export const hoja = (x, y, largo, ancho, giro, c) =>
  `<path d="M0 0Q${f(largo / 2)} ${f(-ancho)} ${f(largo)} 0Q${f(largo / 2)} ${f(ancho)} 0 0" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)})"/>`

export function loma(r, W, y, alto, c) {
  const n = Math.max(2, Math.round(W / 230))
  const paso = W / n
  const ys = Array.from({ length: n + 3 }, () => y + entre(r, -alto, alto))
  let d = `M0 ${H}V${f(ys[1])}`
  // Catmull-Rom: la curva pasa por cada altura sin quiebres.
  for (let i = 1; i <= n; i++) {
    const x = i * paso
    d += `C${f(x - paso * 0.67)} ${f(ys[i] + (ys[i + 1] - ys[i - 1]) / 6)} ${f(x - paso * 0.33)} ${f(ys[i + 1] - (ys[i + 2] - ys[i]) / 6)} ${f(x)} ${f(ys[i + 1])}`
  }
  return trazo(`${d}V${H}Z`, c)
}

export function olas(W, y, radio, c, fase) {
  let d = `M${f(-radio * 2 + fase)} ${H}V${y}`
  for (let x = -radio * 2 + fase; x < W + radio * 2; x += radio * 2) d += `q${radio} ${f(radio * 0.9)} ${radio * 2} 0`
  return trazo(`${d}V${H}Z`, c)
}

export function estrella(x, y, R, c, puntas = 8) {
  let d = ''
  for (let i = 0; i < puntas * 2; i++) {
    const a = (Math.PI * i) / puntas - Math.PI / 2
    const q = i % 2 ? R * 0.36 : R
    d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`
  }
  return trazo(`${d}Z`, c)
}

export function oveja(x, y, s, c, oscuro, lado) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * lado * 10) / 10} ${f(s * 10) / 10})">` +
    `<path d="M-13 8v17M-5 10v16M8 10v16M15 8v17" stroke="${oscuro}" stroke-width="4" stroke-linecap="round"/>` +
    circulo(-14, 0, 12, c) + circulo(-3, -7, 14, c) + circulo(11, -4, 13, c) + circulo(2, 5, 14, c) +
    elipse(25, -8, 10, 7, oscuro, 25) + elipse(17, -13, 6, 3, oscuro, -30) + '</g>'
}
