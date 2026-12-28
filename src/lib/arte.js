// Paisajes de papel recortado, generados por semilla. Lienzo de ancho W y alto 360,
// con el suelo siempre en p.hondo para que se funda con la barra de navegación.
import { azar } from './azar.js'

const H = 360
const f = (n) => Math.round(n * 10) / 10
const circulo = (x, y, r, c) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`
const elipse = (x, y, rx, ry, c, giro = 0) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" transform="rotate(${f(giro)} ${f(x)} ${f(y)})"/>`
const trazo = (d, c) => `<path d="${d}" fill="${c}"/>`
const linea = (d, c, g) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round"/>`
// El recorte más claro: en campos claros la tinta es oscura, así que se usa blanco.
const claro = (p) => (p.campo === '#ffffff' ? p.c : parseInt(p.campo.slice(1, 3), 16) > 160 ? '#ffffff' : p.tinta)
const entre = (r, a, b) => a + r() * (b - a)

// Hoja de papel: dos curvas que se encuentran en las puntas.
const hoja = (x, y, largo, ancho, giro, c) =>
  `<path d="M0 0Q${f(largo / 2)} ${f(-ancho)} ${f(largo)} 0Q${f(largo / 2)} ${f(ancho)} 0 0" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)})"/>`

function loma(r, W, y, alto, c) {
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

function olas(W, y, radio, c, fase) {
  let d = `M${f(-radio * 2 + fase)} ${H}V${y}`
  for (let x = -radio * 2 + fase; x < W + radio * 2; x += radio * 2) d += `q${radio} ${f(radio * 0.9)} ${radio * 2} 0`
  return trazo(`${d}V${H}Z`, c)
}

function estrella(x, y, R, c, puntas = 8) {
  let d = ''
  for (let i = 0; i < puntas * 2; i++) {
    const a = (Math.PI * i) / puntas - Math.PI / 2
    const q = i % 2 ? R * 0.36 : R
    d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`
  }
  return trazo(`${d}Z`, c)
}

function oveja(x, y, s, c, oscuro, lado) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * lado * 10) / 10} ${f(s * 10) / 10})">` +
    `<path d="M-13 8v17M-5 10v16M8 10v16M15 8v17" stroke="${oscuro}" stroke-width="4" stroke-linecap="round"/>` +
    circulo(-14, 0, 12, c) + circulo(-3, -7, 14, c) + circulo(11, -4, 13, c) + circulo(2, 5, 14, c) +
    elipse(25, -8, 10, 7, oscuro, 25) + elipse(17, -13, 6, 3, oscuro, -30) + '</g>'
}

const MOTIVOS = {
  colinas: (r, W, p) =>
    circulo(entre(r, W * 0.2, W * 0.7), 130, entre(r, 62, 88), p.b) +
    loma(r, W, 180, 34, p.c) + loma(r, W, 235, 30, p.a) + loma(r, W, 305, 20, p.hondo),

  mar: (r, W, p) => {
    const bx = entre(r, W * 0.25, W * 0.6)
    return circulo(W * entre(r, 0.35, 0.7), 170, 82, p.b) + olas(W, 172, 34, p.c, entre(r, 0, 34)) +
      trazo(`M${f(bx)} 100V196H${f(bx - 56)}Z`, claro(p)) + trazo(`M${f(bx + 8)} 118V196h38Z`, p.b) +
      trazo(`M${f(bx - 66)} 204H${f(bx + 62)}q-14 34 -40 34h-52q-26 0 -36 -34Z`, p.hondo) +
      olas(W, 222, 40, p.a, entre(r, 0, 40)) + olas(W, 280, 46, p.hondo, entre(r, 0, 46))
  },

  montes: (r, W, p) => {
    let s = circulo(W * entre(r, 0.2, 0.8), 80, 40, p.b)
    const n = Math.max(3, Math.round(W / 150))
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * W + entre(r, -20, 20)
      const y = entre(r, 60, 130)
      const m = entre(r, 105, 150)
      s += trazo(`M${f(x)} ${f(y)}L${f(x + m)} ${H}H${f(x - m)}Z`, i % 2 ? p.a : p.c)
      const q = 0.24
      s += trazo(`M${f(x)} ${f(y)}L${f(x + m * q)} ${f(y + (H - y) * q)}l${f(-m * q * 0.6)} -12l${f(-m * q * 0.5)} 16l${f(-m * q * 0.5)} -14L${f(x - m * q)} ${f(y + (H - y) * q)}Z`, claro(p))
    }
    return s + loma(r, W, 300, 18, p.hondo)
  },

  trigo: (r, W, p) => {
    let s = circulo(W * entre(r, 0.25, 0.75), 120, 70, p.c) + loma(r, W, 285, 14, p.a)
    const n = Math.round(W / 34)
    for (let i = 0; i <= n; i++) {
      const x = i * 34 + entre(r, -8, 8)
      const y = entre(r, 60, 170)
      const giro = entre(r, -9, 9)
      const c = i % 3 === 0 ? p.b : i % 3 === 1 ? p.hondo : p.a
      let g = linea(`M0 0V${f(H - y)}`, c, 4) + hoja(0, 0, 26, 9, -90, c)
      for (let k = 0; k < 5; k++) g += hoja(0, 14 + k * 16, 26, 9, -52, c) + hoja(0, 14 + k * 16, 26, 9, -128, c)
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)} 0 ${f(H - y)})">${g}</g>`
    }
    return s + loma(r, W, 325, 10, p.hondo)
  },

  estrellas: (r, W, p) => {
    const mx = W * entre(r, 0.2, 0.65)
    let s = circulo(mx, 105, 58, p.b) + circulo(mx + 26, 90, 50, p.campo)
    const n = Math.round(W / 34)
    for (let i = 0; i < n; i++) {
      const x = ((i + entre(r, 0.1, 0.9)) / n) * W
      const y = entre(r, 14, 215)
      if (Math.hypot(x - mx, y - 105) < 82) continue
      s += r() > 0.45 ? estrella(x, y, entre(r, 9, 22), r() > 0.4 ? p.b : claro(p), r() > 0.5 ? 8 : 4) : circulo(x, y, entre(r, 2.5, 5), p.c)
    }
    return s + loma(r, W, 255, 26, p.a) + loma(r, W, 308, 18, p.hondo)
  },

  vid: (r, W, p) => {
    let s = ''
    const n = Math.max(1, Math.round(W / 420))
    for (let k = 0; k < n; k++) {
      const x0 = (k * W) / n - 20
      const L = W / n + 60
      const y = entre(r, 105, 135)
      s += linea(`M${f(x0)} ${f(y + 90)}Q${f(x0 + L * 0.4)} ${f(y - 70)} ${f(x0 + L)} ${f(y + 10)}`, p.hondo, 7)
      for (let i = 1; i < 10; i++) {
        const t = i / 10
        const px = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * (x0 + L * 0.4) + t * t * (x0 + L)
        const py = (1 - t) ** 2 * (y + 90) + 2 * t * (1 - t) * (y - 70) + t * t * (y + 10)
        s += hoja(px, py, entre(r, 56, 78), 22, (i % 2 ? -60 : 48) + entre(r, -14, 14), i % 3 ? p.a : p.c)
        if (i % 4 === 2) {
          for (let f1 = 0; f1 < 4; f1++) for (let c = 0; c < 4 - f1; c++) s += circulo(px + (c - (3 - f1) / 2) * 19, py + 26 + f1 * 17, 11, (f1 + c) % 3 ? p.b : p.hondo)
        }
      }
    }
    return s + loma(r, W, 310, 16, p.hondo)
  },

  lampara: (r, W, p) => {
    const x = W * 0.42
    const llama = (e, c) => trazo(`M${f(x + 92)} ${f(176)}c${f(-34 * e)} ${f(-26 * e)} ${f(-8 * e)} ${f(-56 * e)} ${f(2 * e)} ${f(-86 * e)}c${f(16 * e)} ${f(30 * e)} ${f(38 * e)} ${f(56 * e)} ${f(-2 * e)} ${f(86 * e)}Z`, c)
    let s = ''
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 360 + entre(r, -4, 4)
      s += `<g transform="translate(${f(x + 92)} 130) rotate(${f(a)})">${hoja(i % 2 ? 88 : 100, 0, i % 2 ? 46 : 70, 7, 0, i % 2 ? p.c : p.b)}</g>`
    }
    return s + circulo(x + 92, 130, 72, p.a) + llama(1, p.b) + llama(0.55, claro(p)) +
      trazo(`M${f(x - 96)} 204c30 -34 96 -36 132 -26q34 6 64 -8l10 18c-26 22 -30 78 -86 78h-44c-40 0 -62 -30 -76 -62Z`, p.hondo) +
      `<circle cx="${f(x - 88)}" cy="222" r="24" fill="none" stroke="${p.hondo}" stroke-width="12"/>` +
      trazo(`M${f(x - 40)} 258h84l16 34h-116Z`, p.hondo) + loma(r, W, 300, 10, p.hondo)
  },

  camino: (r, W, p) => {
    const x = W * entre(r, 0.35, 0.65)
    const l = r() > 0.5 ? 1 : -1
    return circulo(x, 122, 70, p.b) + loma(r, W, 165, 16, p.c) + trazo(`M0 ${H}V190Q${f(W / 2)} 150 ${W} 190V${H}Z`, p.a) +
      trazo(`M${f(x - 5)} 171C${f(x + 80 * l)} 205 ${f(x - 130 * l)} 225 ${f(x - 70)} ${H}H${f(x + 110)}C${f(x - 50 * l)} 235 ${f(x + 110 * l)} 205 ${f(x + 5)} 171Z`, claro(p)) +
      [0.08, 0.2, 0.82, 0.94].map((t) => {
        const y = entre(r, 205, 255)
        return linea(`M${f(W * t)} ${f(y)}v50`, p.hondo, 6) + hoja(W * t, y + 28, 96, 26, -90, p.hondo)
      }).join('') + loma(r, W, 330, 8, p.hondo)
  },

  ovejas: (r, W, p) => {
    let s = circulo(W * entre(r, 0.55, 0.85), 85, 46, p.b) + loma(r, W, 165, 24, p.c) + loma(r, W, 215, 18, p.a)
    const n = Math.max(3, Math.round(W / 110))
    for (let i = 0; i < n; i++) s += oveja(((i + 0.5) / n) * W + entre(r, -16, 16), entre(r, 205, 262), entre(r, 0.95, 1.35), claro(p), p.hondo, r() > 0.5 ? 1 : -1)
    return s + loma(r, W, 312, 12, p.hondo)
  },

  lluvia: (r, W, p) => {
    let s = ''
    const n = Math.round(W / 26)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * W + entre(r, -6, 6)
      for (let k = 0; k < 3; k++) s += hoja(x, 20 + k * 82 + entre(r, 0, 46), entre(r, 26, 44), 8, 104, [p.a, p.c, p.b][(i + k) % 3 === 0 && r() > 0.5 ? 2 : (i + k) % 2])
    }
    s += loma(r, W, 285, 14, p.hondo)
    const m = Math.max(3, Math.round(W / 120))
    for (let i = 0; i < m; i++) {
      const x = ((i + 0.5) / m) * W + entre(r, -12, 12)
      s += linea(`M${f(x)} 300V232`, p.hondo, 6) + hoja(x, 248, 52, 20, -34, p.hondo) + hoja(x, 240, 52, 20, -146, p.hondo)
    }
    return s
  },

  ciudad: (r, W, p) => {
    let s = circulo(W * entre(r, 0.3, 0.7), 105, 78, p.b)
    for (const [base, c, puerta] of [[0, p.c, p.a], [1, p.a, p.hondo]]) {
      let x = -10 - entre(r, 0, 30)
      while (x < W) {
        const w = entre(r, 48, 86)
        const y = entre(r, 120, 190) + base * 58
        s += trazo(`M${f(x)} ${f(y)}h${f(w + 1)}V${H}h${f(-w - 1)}Z`, c)
        if (r() > 0.55) s += trazo(`M${f(x + 6)} ${f(y + 1)}a${f(w / 2 - 6)} ${f(w / 2 - 6)} 0 0 1 ${f(w - 12)} 0Z`, c)
        s += trazo(`M${f(x + w / 2 - 7)} ${f(y + 46)}v-18a7 7 0 0 1 14 0v18Z`, puerta)
        x += w
      }
    }
    return s + loma(r, W, 315, 10, p.hondo)
  },

  peces: (r, W, p) => {
    let s = ''
    const cols = Math.max(3, Math.round(W / 120))
    for (let fila = 0; fila < 3; fila++) for (let i = 0; i <= cols; i++) {
      const x = ((i + (fila % 2 ? 0.5 : 0)) / cols) * W + entre(r, -12, 12)
      const y = 60 + fila * 78 + entre(r, -12, 12)
      const L = entre(r, 66, 92)
      const c = [p.a, p.b, p.c][(i + fila) % 3]
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(entre(r, -12, 6))})">${hoja(-L / 2, 0, L, 30, 0, c)}` +
        trazo(`M${f(L / 2 - 9)} 0l26 -17q-8 17 0 34Z`, c) + circulo(-L / 2 + 17, -3, 3.6, p.hondo) + '</g>'
    }
    return s + olas(W, 288, 40, p.hondo, entre(r, 0, 40))
  },
}

export const NOMBRES_MOTIVO = Object.keys(MOTIVOS)

// La ilustración escucha al texto: si el versículo habla del mar, aparece el mar.
// Se busca en el texto en minúsculas, sin puntuación y con un espacio a cada lado de las palabras:
// \b no sirve porque toma las letras con tilde como un corte («María» daría «mar»).
const PISTAS = [
  ['ovejas', / (ovejas?|pastor|rebaño|cordero|manada) /],
  ['vid', / (vid|vides|viñas?|pámpanos?|uvas?|frutos?|higuera|oliva|(el|del|de|al|su|tu|mi|con|sin|en|mucho|buen|pan y|beb[a-zñáéíóú]+) vino|vino (nuevo|añejo|dulce|y (aceite|sidra|leche))) /],
  ['trigo', / (pan|trigo|siega|siegan?|sembr[a-zñáéíóú]+|semilla|simiente|espigas?|grano) /],
  ['peces', / (peces|pez|pescado|pescados|pescadores) /],
  ['lampara', / (lámparas?|luz|lumbre|lumbreras?|alumbra|alumbran|alumbrará|alumbre|candelero) /],
  ['estrellas', / (estrellas?|noche|luna|tinieblas) /],
  ['mar', / (mar|olas|barco|nave|navío|ondas|ancla|abismo) /],
  ['lluvia', / (lluvias?|aguas?|sedientos?|ríos?|fuentes?|hierba|flor|(ten[a-zñáéíóú]+|tien[a-zñáéíóú]+|tuv[a-zñáéíóú]+|hambre y|la|mi|su|de|con) sed) /],
  ['montes', / (montes?|montañas?|collados?|roca|peña|alturas) /],
  ['camino', / (caminos?|senda|sendas|andar|anduv[a-zñáéíóú]+|pasos) /],
  ['ciudad', / (ciudad|casa|templo|torre|jerusalem|jerusalén|sión|sion|puertas|muros?) /],
  ['colinas', / (sol|mañana|tierra|aurora) /],
]
// Palabras de la lista que aquí significan otra cosa: parir, el día siguiente, una familia, la harina, un hijo, la brea.
const OTRO_SENTIDO = / (a luz|día de mañana|casa de (israel|judá|jacob|josé|david|saúl|leví|aarón)|flor de (la )?harina|fruto de(l| su| tu| mi) vientre|él vino|pez (y betún|ardiente)|en pez)(?= )/g
export function motivoDe(texto) {
  const t = ` ${texto.toLowerCase().replace(/[^a-zñáéíóúü]+/g, ' ')} `.replace(OTRO_SENTIDO, '')
  return PISTAS.find(([, re]) => re.test(t))?.[0]
}

const cache = new Map()
export function arte(motivo, paleta, semilla, W) {
  const clave = `${motivo}|${paleta.campo}${paleta.hondo}|${semilla}|${W}`
  if (!cache.has(clave)) {
    if (cache.size > 60) cache.clear()
    cache.set(clave, MOTIVOS[motivo](azar(semilla), W, paleta))
  }
  return cache.get(clave)
}
