// Paisajes por capas: un cielo, un encuadre (lejos, medio o cerca) y algo al frente, combinados por la semilla.
import { H, f, circulo, elipse, trazo, linea, claro, entre, hoja, loma, olas, estrella, oveja } from './trazos.js'

// Marca de las recetas con este dibujo: se suma a la semilla (que ocupa hasta 10 cifras) y el servidor acepta 12.
export const NUEVA = 1e11
export const marcar = (semilla) => NUEVA + (semilla >>> 0)

const uno = (r, lista) => lista[Math.floor(r() * lista.length)]
const canal = (h, i) => parseInt(h.slice(i, i + 2), 16)
const mezcla = (x, y, t) => '#' + [1, 3, 5].map((i) => Math.round(canal(x, i) * (1 - t) + canal(y, i) * t).toString(16).padStart(2, '0')).join('')
const oscuro = (p) => canal(p.campo, 1) * 0.3 + canal(p.campo, 3) * 0.59 + canal(p.campo, 5) * 0.11 < 120

// ── Cielos. (x, y) es el centro del sol o la luna; R, su tamaño.
const nube = (x, y, s, c) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 10) / 10})">` +
  trazo('M-46 14a14 14 0 0 1 4 -27a24 24 0 0 1 44 -9a18 18 0 0 1 30 9a14 14 0 0 1 8 27Z', c) + '</g>'
const ave = (x, y, s, c) => linea(`M${f(x - 13 * s)} ${f(y - 5 * s)}Q${f(x - 5 * s)} ${f(y - 9 * s)} ${f(x)} ${f(y)}Q${f(x + 5 * s)} ${f(y - 9 * s)} ${f(x + 13 * s)} ${f(y - 5 * s)}`, c, 3)

const CIELOS = {
  sol: (r, W, p, x, y, R) => circulo(x, y, R, p.b),
  halo: (r, W, p, x, y, R) => circulo(x, y, R * 1.45, mezcla(p.campo, p.b, 0.25)) + circulo(x, y, R * 1.2, mezcla(p.campo, p.b, 0.5)) + circulo(x, y, R * 0.92, p.b),
  rayos: (r, W, p, x, y, R) => {
    let s = ''
    const n = uno(r, [12, 14, 16])
    for (let i = 0; i < n; i++) s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f((i / n) * 360)})">${hoja(R * 0.95, 0, R * (i % 2 ? 0.6 : 0.9), 7, 0, p.b)}</g>`
    return s + circulo(x, y, R * 0.8, p.b)
  },
  nubes: (r, W, p, x, y, R) => {
    let s = circulo(x, y, R * 0.85, p.b)
    const n = Math.max(2, Math.round(W / 190))
    for (let i = 0; i < n; i++) s += nube(((i + entre(r, 0.25, 0.75)) / n) * W, entre(r, 45, 125), entre(r, 0.8, 1.4), i % 2 ? p.c : claro(p))
    return s
  },
  aves: (r, W, p, x, y, R) => {
    let s = circulo(x, y, R * 0.9, p.b)
    const x0 = x < W / 2 ? entre(r, W * 0.6, W * 0.75) : entre(r, W * 0.15, W * 0.35)
    const y0 = entre(r, 50, 85)
    for (let i = 0; i < 5; i++) s += ave(x0 + (i - 2) * 24 + entre(r, -5, 5), y0 + Math.abs(i - 2) * 13 + entre(r, -4, 4), entre(r, 0.75, 1.1), p.tinta)
    return s
  },
  luna: (r, W, p, x, y) => {
    const my = Math.min(y, 90)
    let s = circulo(x, my, 40, p.b) + circulo(x + 18, my - 11, 34, p.campo)
    const n = Math.round(W / 38)
    for (let i = 0; i < n; i++) {
      const ex = ((i + entre(r, 0.1, 0.9)) / n) * W
      const ey = entre(r, 14, 150)
      if (Math.hypot(ex - x, ey - my) > 60) s += r() > 0.5 ? estrella(ex, ey, entre(r, 6, 13), claro(p), 4) : circulo(ex, ey, entre(r, 1.8, 3.4), p.c)
    }
    return s
  },
}
const DE_DIA = ['sol', 'halo', 'rayos', 'nubes', 'aves']
// La noche pide un papel oscuro.
const cieloDe = (r, p, noche) => uno(r, noche && oscuro(p) ? [...DE_DIA, 'luna', 'luna'] : DE_DIA)

// ── Al frente, sobre el suelo, que está a la altura y.
const repartir = (r, W, cada, hacer) => {
  const n = Math.max(2, Math.round(W / cada))
  let s = ''
  for (let i = 0; i < n; i++) s += hacer(((i + entre(r, 0.2, 0.8)) / n) * W, i)
  return s
}
const FRENTES = {
  nada: () => '',
  pasto: (r, W, p, y) => repartir(r, W, 26, (x) => [-24, -6, 14].map((g) => hoja(x, y + 14, entre(r, 26, 52), 4, -90 + g + entre(r, -6, 6), p.hondo)).join('')),
  flores: (r, W, p, y) => repartir(r, W, 46, (x, i) => {
    const alto = entre(r, 34, 66)
    const c = i % 3 ? p.b : claro(p)
    let s = linea(`M${f(x)} ${f(y + 16)}V${f(y - alto + 16)}`, p.hondo, 3) + hoja(x, y + 2, 22, 6, -40, p.hondo) + hoja(x, y - 2, 22, 6, -140, p.hondo)
    for (let k = 0; k < 6; k++) s += hoja(x, y - alto + 16, 13, 5, k * 60 + 30, c)
    return s + circulo(x, y - alto + 16, 4, p.hondo)
  }),
  piedras: (r, W, p, y) => repartir(r, W, 170, (x) => {
    const a = entre(r, 16, 38)
    return trazo(`M${f(x - a)} ${f(y + 22)}Q${f(x - a)} ${f(y - a * 0.5)} ${f(x - a * 0.2)} ${f(y - a * 0.6)}Q${f(x + a)} ${f(y - a * 0.5)} ${f(x + a * 1.1)} ${f(y + 22)}Z`, p.hondo) +
      trazo(`M${f(x - a * 0.65)} ${f(y - a * 0.05)}Q${f(x - a * 0.5)} ${f(y - a * 0.42)} ${f(x - a * 0.1)} ${f(y - a * 0.42)}Q${f(x - a * 0.4)} ${f(y - a * 0.25)} ${f(x - a * 0.65)} ${f(y - a * 0.05)}Z`, mezcla(p.hondo, p.a, 0.5))
  }),
  cipreses: (r, W, p, y) => repartir(r, W, 130, (x) => [0, uno(r, [-26, 26])].map((d, k) => hoja(x + d, y + 18, entre(r, 88, 124) - k * 34, 17 - k * 4, -90, p.hondo)).join('')),
  juncos: (r, W, p, y) => repartir(r, W, 42, (x) => {
    const alto = entre(r, 50, 92)
    const g = entre(r, -8, 8)
    return linea(`M${f(x)} ${f(y + 20)}Q${f(x)} ${f(y - alto / 2)} ${f(x + g)} ${f(y - alto)}`, p.hondo, 3) + elipse(x + g, y - alto + 6, 5, 14, p.hondo, g) + hoja(x, y + 16, alto * 0.7, 5, -90 + g * 2 + 12, p.hondo)
  }),
}

// ── Piezas de cada paisaje.
const olivo = (x, y, s, p) =>
  linea(`M${f(x)} ${f(y + 6)}Q${f(x - 5 * s)} ${f(y - 16 * s)} ${f(x + 2 * s)} ${f(y - 34 * s)}`, p.hondo, 6 * s) +
  circulo(x - 15 * s, y - 40 * s, 17 * s, p.hondo) + circulo(x + 14 * s, y - 42 * s, 19 * s, p.hondo) + circulo(x, y - 56 * s, 19 * s, p.hondo)

function pico(r, x, y, m, p, c) {
  const punto = (t, lado) => `${f(x + m * t * lado)} ${f(y + (H - y) * t)}`
  const q = entre(r, 0.18, 0.28)
  const d = m * q
  return trazo(`M${f(x)} ${f(y)}L${punto(1, 1)}H${f(x - m)}Z`, c) +
    trazo(`M${f(x)} ${f(y)}L${punto(1, 1)}H${f(x + m * 0.1)}L${f(x - m * 0.08)} ${f(y + (H - y) * 0.45)}L${f(x + m * 0.07)} ${f(y + (H - y) * 0.25)}Z`, mezcla(c, p.hondo, 0.28)) +
    trazo(`M${f(x)} ${f(y)}L${punto(q, 1)}l${f(-d * 0.6)} -12l${f(-d * 0.5)} 16l${f(-d * 0.5)} -14L${punto(q, -1)}Z`, claro(p))
}

const barca = (x, y, s, giro, p) =>
  `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)}) scale(${f(s * 100) / 100})">` +
  trazo('M0 -102V-6H-56Z', claro(p)) + trazo('M8 -84V-6h38Z', p.b) + trazo('M-66 2H62q-14 34 -40 34h-52q-26 0 -36 -34Z', p.hondo) + '</g>'

// Cielo de noche para cualquier papel: h es hasta dónde bajan las estrellas; (x, y, R), el hueco de la luna.
const estrellado = (r, W, p, h, x, y, R, cada = 24) => {
  let s = ''
  const n = Math.round(W / cada)
  for (let i = 0; i < n; i++) {
    const ex = ((i + entre(r, 0.1, 0.9)) / n) * W
    const ey = entre(r, 14, h)
    if (Math.hypot(ex - x, ey - y) < R + 14) continue
    s += r() > 0.5 ? estrella(ex, ey, entre(r, 7, 17), r() > 0.45 ? p.b : claro(p), r() > 0.5 ? 8 : 4) : circulo(ex, ey, entre(r, 2, 4), p.c)
  }
  return s
}

const espiga = (x, y, s, giro, c) => {
  let g = linea(`M0 0V${f((H - y) / s)}`, c, 4) + hoja(0, 0, 26, 9, -90, c)
  for (let k = 0; k < 5; k++) g += hoja(0, 14 + k * 16, 26, 9, -52, c) + hoja(0, 14 + k * 16, 26, 9, -128, c)
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)} 0 ${f(H - y)}) scale(${f(s * 100) / 100})">${g}</g>`
}
const gavilla = (x, y, s, p, c) => {
  let g = ''
  for (const a of [-34, -20, -7, 7, 20, 34]) g += hoja(0, 6, 58, 6, -90 + a, c) + hoja(0, -2, 34, 5, 90 + a * 0.8, c)
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})">${g}${linea('M-9 2H9', p.hondo, 6)}</g>`
}

const racimo = (x, y, u, p, filas = 4) => {
  let s = linea(`M${f(x)} ${f(y - u * 2.4)}V${f(y)}`, p.hondo, u * 0.4)
  for (let i = 0; i < filas; i++) for (let k = 0; k < filas - i; k++) s += circulo(x + (k - (filas - 1 - i) / 2) * u * 1.75, y + i * u * 1.55, u, (i + k) % 3 ? p.b : mezcla(p.b, p.hondo, 0.4))
  return s
}
// Hoja de parra: cinco puntas desde el tallo.
const parra = (x, y, s, giro, c) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)})">` + [[-72, 0.72], [-36, 0.95], [0, 1.1], [36, 0.95], [72, 0.72]].map(([a, l]) => hoja(0, 0, s * l, s * 0.36, a, c)).join('') + '</g>'

const llama = (x, y, s, p) => [[1, p.b], [0.55, claro(p)]].map(([e, c]) =>
  `<path d="M0 0C-34 -26 -8 -56 2 -86C18 -56 38 -26 0 0Z" fill="${c}" transform="translate(${f(x)} ${f(y)}) scale(${f(s * e * 100) / 100})"/>`).join('')
// Lámpara de aceite, de barro. La llama sale en (x, y).
const candil = (x, y, s, p) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})">` +
  trazo('M-188 28c30 -34 96 -36 132 -26q34 6 64 -8l10 18c-26 22 -30 78 -86 78h-44c-40 0 -62 -30 -76 -62Z', p.hondo) +
  `<circle cx="-180" cy="46" r="24" fill="none" stroke="${p.hondo}" stroke-width="12"/>` + trazo('M-132 82h84l16 34h-116Z', p.hondo) +
  linea('M-142 26q34 -14 66 -9', mezcla(p.hondo, p.a, 0.5), 5) + '</g>' + llama(x, y, s, p)
const resplandor = (r, W, p, x, y, R) => {
  const tipo = uno(r, ['hojas', 'halo', 'chispas'])
  if (tipo === 'halo') return [1.9, 1.45, 1].map((k, i) => circulo(x, y, R * k, mezcla(p.campo, p.a, [0.3, 0.6, 1][i]))).join('')
  let s = ''
  if (tipo === 'hojas') for (let i = 0; i < 18; i++) s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(i * 20 + entre(r, -4, 4))})">${hoja(R * (i % 2 ? 1.2 : 1.36), 0, R * (i % 2 ? 0.6 : 0.9), 7, 0, i % 2 ? p.c : p.b)}</g>`
  else for (let i = 0; i < 22; i++) { const a = i * 2.4; const q = R * (1.15 + i * 0.055); s += i % 3 ? circulo(x + Math.cos(a) * q, y + Math.sin(a) * q, entre(r, 2.5, 5), i % 2 ? p.b : p.c) : estrella(x + Math.cos(a) * q, y + Math.sin(a) * q, entre(r, 7, 12), p.b, 4) }
  return s + circulo(x, y, R, p.a)
}

// Senda que se afina hacia el horizonte: nace en x0, abajo, y termina en (x1, y1).
function senda(x0, x1, y1, ancho, onda, vueltas, c) {
  const izq = []
  const der = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28
    const lejos = 1 - (1 - t) ** 1.7
    const y = H - (H - y1) * lejos
    const w = (ancho * (1 - lejos) + 4) / 2
    const x = x0 + (x1 - x0) * lejos + Math.sin(t * Math.PI * vueltas) * onda * (1 - lejos * 0.85)
    izq.push(`${f(x - w)} ${f(y)}`)
    der.unshift(`${f(x + w)} ${f(y)}`)
  }
  return trazo(`M${izq.join('L')}L${der.join('L')}Z`, c)
}

const casa = (r, x, y, w, c, luz, p) => {
  let s = trazo(`M${f(x)} ${f(y)}h${f(w + 1)}V${H}h${f(-w - 1)}Z`, c)
  const techo = r()
  if (techo > 0.6) s += trazo(`M${f(x + 6)} ${f(y + 1)}a${f(w / 2 - 6)} ${f(w / 2 - 6)} 0 0 1 ${f(w - 12)} 0Z`, c)
  else if (techo > 0.35) for (let k = 0; k < 4; k++) s += trazo(`M${f(x + (k * w) / 3.5)} ${f(y + 1)}v-9h${f(w / 7)}v9Z`, c)
  for (const q of w > 64 ? [0.27, 0.73] : [0.5]) s += trazo(`M${f(x + w * q - 6)} ${f(y + 42)}v-15a6 6 0 0 1 12 0v15Z`, r() > 0.4 ? luz : mezcla(c, p.hondo, 0.4))
  return s
}
const palmera = (x, y, s, p) => linea(`M${f(x)} ${f(y + 10)}Q${f(x + 10 * s)} ${f(y - 40 * s)} ${f(x + 2 * s)} ${f(y - 84 * s)}`, p.hondo, 6 * s) +
  [-170, -145, -105, -65, -30, -8, 20, 160].map((g) => hoja(x + 2 * s, y - 84 * s, 40 * s, 9 * s, g, p.hondo)).join('')

const pez = (x, y, L, giro, c, p, lado = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(giro)}) scale(${lado} 1)">${hoja(-L / 2, 0, L, L * 0.38, 0, c)}` +
  trazo(`M${f(L * 0.38)} 0l${f(L * 0.3)} ${f(-L * 0.2)}q${f(-L * 0.09)} ${f(L * 0.2)} 0 ${f(L * 0.4)}Z`, c) + circulo(-L * 0.29, -L * 0.035, L * 0.04, p.hondo) + '</g>'
const alga = (r, x, y, alto, c) => { let s = linea(`M${f(x)} ${f(y + 10)}Q${f(x + 12)} ${f(y - alto * 0.5)} ${f(x)} ${f(y - alto)}`, c, 4); for (let k = 0; k < 5; k++) s += hoja(x + 6 * Math.sin((k / 5) * Math.PI), y - alto * (0.15 + k * 0.19), 26, 7, k % 2 ? -35 : -145, c); return s }
const burbujas = (r, W, p, n) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${f(entre(r, 10, W - 10))}" cy="${f(entre(r, 20, 260))}" r="${f(entre(r, 3, 9))}" fill="none" stroke="${p.c}" stroke-width="2.5"/>`; return s }

export const CAPAS = {
  // Sin luna: en el mapa, las colinas son amanecer y vida nueva.
  colinas: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const cielo = CIELOS[cieloDe(r, p, false)]
    const frente = FRENTES[uno(r, ['nada', 'pasto', 'flores', 'piedras', 'cipreses'])]
    const x = W * entre(r, 0.2, 0.75)
    if (plano === 'lejos') {
      return cielo(r, W, p, x, entre(r, 110, 175), entre(r, 34, 46)) +
        loma(r, W, 195, 12, mezcla(p.campo, p.c, 0.6)) + loma(r, W, 220, 14, p.c) + loma(r, W, 250, 13, mezcla(p.c, p.a, 0.55)) + loma(r, W, 280, 12, p.a) +
        loma(r, W, 322, 8, p.hondo) + frente(r, W, p, 318)
    }
    if (plano === 'cerca') {
      const cx = W * entre(r, 0.3, 0.7)
      const y = entre(r, 135, 175)
      return cielo(r, W, p, x < W / 2 ? cx + W * 0.24 : cx - W * 0.24, y - 25, entre(r, 58, 78)) + loma(r, W, 235, 20, p.c) +
        trazo(`M0 ${H}V${f(y + 95)}C${f(cx * 0.45)} ${f(y + 70)} ${f(cx - W * 0.22)} ${f(y)} ${f(cx)} ${f(y)}S${f(cx + (W - cx) * 0.6)} ${f(y + 75)} ${W} ${f(y + 90)}V${H}Z`, p.a) +
        (r() > 0.35 ? olivo(cx, y, entre(r, 0.9, 1.25), p) : '') + loma(r, W, 320, 10, p.hondo) + frente(r, W, p, 316)
    }
    return cielo(r, W, p, x, 130, entre(r, 56, 80)) + loma(r, W, 185, 32, p.c) + loma(r, W, 238, 28, p.a) + loma(r, W, 310, 16, p.hondo) + frente(r, W, p, 305)
  },

  mar: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const cielo = CIELOS[cieloDe(r, p, true)]
    const x = W * entre(r, 0.25, 0.72)
    const lado = x > W / 2 ? W * entre(r, 0.2, 0.35) : W * entre(r, 0.6, 0.75)
    if (plano === 'lejos') { // agua quieta y el reflejo
      const h = entre(r, 175, 215)
      let s = cielo(r, W, p, x, h - entre(r, 10, 70), entre(r, 44, 66))
      if (r() > 0.5) s += trazo(`M${f(lado - 105)} ${f(h + 1)}Q${f(lado - 60)} ${f(h - 62)} ${f(lado - 20)} ${f(h - 40)}T${f(lado + 100)} ${f(h + 1)}Z`, mezcla(p.a, p.hondo, 0.35))
      s += trazo(`M0 ${f(h)}H${W}V${H}H0Z`, p.a) + trazo(`M0 ${f(h + 48)}Q${f(W / 2)} ${f(h + 36)} ${W} ${f(h + 52)}V${H}H0Z`, mezcla(p.a, p.hondo, 0.35))
      for (let i = 0; i < 6; i++) { const m = entre(r, 14, 46) * (1 - i * 0.08); s += linea(`M${f(x - m)} ${f(h + 12 + i * 14)}h${f(m * 2)}`, i % 2 ? p.c : p.b, 5) }
      if (r() > 0.3) s += barca(lado, h + 26, entre(r, 0.42, 0.6), 0, p)
      return s + olas(W, 318, 46, p.hondo, entre(r, 0, 46))
    }
    if (plano === 'cerca') { // oleaje grande
      const g = uno(r, [-1, 1]) * entre(r, 7, 13)
      return cielo(r, W, p, x, 85, entre(r, 38, 52)) + olas(W, 150, 58, mezcla(p.campo, p.c, 0.6), entre(r, 0, 58)) + olas(W, 185, 70, p.c, entre(r, 0, 70)) +
        (r() > 0.25 ? barca(W * entre(r, 0.35, 0.6), 218, entre(r, 0.95, 1.15), g, p) : '') +
        olas(W, 222, 64, p.a, entre(r, 0, 64)) + olas(W, 262, 74, mezcla(p.a, p.hondo, 0.5), entre(r, 0, 74)) + olas(W, 300, 60, p.hondo, entre(r, 0, 60))
    }
    return cielo(r, W, p, x, entre(r, 100, 160), entre(r, 52, 76)) + olas(W, 180, 34, p.c, entre(r, 0, 34)) +
      (r() > 0.25 ? barca(lado, 208, entre(r, 0.75, 1), entre(r, -4, 4), p) : '') + olas(W, 226, 40, p.a, entre(r, 0, 40)) + olas(W, 284, 46, mezcla(p.a, p.hondo, 0.5), entre(r, 0, 46)) + olas(W, 318, 52, p.hondo, entre(r, 0, 52)) +
      (r() > 0.6 ? loma(r, W, 318, 8, p.hondo) + FRENTES.juncos(r, W, p, 314) : '')
  },

  montes: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const cielo = CIELOS[cieloDe(r, p, true)]
    const frente = FRENTES[uno(r, ['nada', 'pasto', 'flores', 'piedras', 'cipreses'])]
    const x = W * entre(r, 0.2, 0.8)
    if (plano === 'lejos') { // cordillera en tres planos
      let s = cielo(r, W, p, x, entre(r, 75, 120), entre(r, 34, 48))
      for (const [y, c, cada] of [[165, mezcla(p.campo, p.a, 0.35), 74], [205, mezcla(p.campo, p.a, 0.7), 92], [248, p.a, 118]]) {
        let d = `M-60 ${H}V${y + 30}`
        for (let q = -60; q < W + cada; q += cada) d += `L${f(q + cada * entre(r, 0.35, 0.6))} ${f(y - entre(r, 8, 42))}L${f(q + cada)} ${f(y + entre(r, 12, 34))}`
        s += trazo(`${d}V${H}Z`, c)
      }
      return s + loma(r, W, 312, 10, p.hondo) + frente(r, W, p, 308)
    }
    if (plano === 'cerca') { // una sola cumbre
      const cx = W * entre(r, 0.35, 0.65)
      return cielo(r, W, p, cx + (x < W / 2 ? -1 : 1) * W * 0.27, entre(r, 70, 110), entre(r, 36, 50)) +
        pico(r, cx - 150, 190, 170, p, p.c) + pico(r, cx + 165, 175, 180, p, p.c) + pico(r, cx, entre(r, 28, 60), 230, p, p.a) + loma(r, W, 308, 14, p.hondo) + frente(r, W, p, 304)
    }
    let s = cielo(r, W, p, x, 80, entre(r, 38, 48))
    const n = Math.max(3, Math.round(W / 150))
    for (let i = 0; i <= n; i++) s += pico(r, (i / n) * W + entre(r, -20, 20), entre(r, 75, 150), entre(r, 105, 150), p, i % 2 ? p.a : p.c)
    return s + loma(r, W, 305, 16, p.hondo) + frente(r, W, p, 301)
  },

  // Siempre de noche: es la escena de la cruz, la espera y lo eterno.
  estrellas: (r, W, p) => {
    const x = W * entre(r, 0.2, 0.7)
    const luna = uno(r, ['creciente', 'llena', 'ninguna', 'fugaz'])
    const R = luna === 'llena' ? 46 : 52
    let s = ''
    if (luna === 'creciente') s = circulo(x, 95, R, p.b) + circulo(x + 23, 82, R * 0.86, p.campo)
    if (luna === 'llena') s = circulo(x, 90, R * 1.35, mezcla(p.campo, p.b, 0.22)) + circulo(x, 90, R, p.b) + [[-14, -10, 10], [16, 8, 7], [-6, 20, 6]].map(([a, b, q]) => circulo(x + a, 90 + b, q, mezcla(p.b, p.campo, 0.25))).join('')
    if (luna === 'fugaz') s = `<g transform="translate(${f(x)} 80) rotate(${f(entre(r, -32, -18))})">${hoja(0, 0, 130, 7, 0, mezcla(p.campo, p.b, 0.55))}${estrella(0, 0, 21, p.b, 8)}</g>`
    s += estrellado(r, W, p, 200, x, luna === 'fugaz' ? 70 : 92, luna === 'ninguna' ? -20 : luna === 'fugaz' ? 34 : R * 1.35, luna === 'ninguna' ? 17 : 26)
    const suelo = uno(r, ['lomas', 'montes', 'agua', 'pueblo'])
    if (suelo === 'montes') {
      let d = `M-40 ${H}V270`
      for (let q = -40; q < W + 90; q += 90) d += `L${f(q + entre(r, 32, 55))} ${f(entre(r, 200, 240))}L${q + 90} ${f(entre(r, 262, 282))}`
      return s + trazo(`${d}V${H}Z`, p.a) + loma(r, W, 312, 12, p.hondo) + FRENTES[uno(r, ['nada', 'cipreses', 'pasto'])](r, W, p, 308)
    }
    if (suelo === 'agua') {
      s += trazo(`M0 245H${W}V${H}H0Z`, p.a)
      for (let i = 0; i < 9; i++) { const m = entre(r, 8, 30); s += linea(`M${f(entre(r, 20, W - 80))} ${f(258 + i * 6)}h${f(m)}`, i % 2 ? p.b : p.c, 4) }
      return s + loma(r, W, 322, 10, p.hondo) + FRENTES.juncos(r, W, p, 318)
    }
    s += loma(r, W, 252, 18, p.a)
    if (suelo === 'pueblo') { let q = W * entre(r, 0.05, 0.4); for (let i = 0; i < 4; i++) { const w = entre(r, 40, 62); s += casa(r, q, entre(r, 228, 258), w, mezcla(p.a, p.hondo, 0.65), p.b, p); q += w - 1 } }
    return s + loma(r, W, 312, 12, p.hondo) + FRENTES[uno(r, ['nada', 'cipreses', 'pasto', 'piedras'])](r, W, p, 308)
  },

  trigo: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const x = W * entre(r, 0.25, 0.75)
    const cielo = CIELOS[cieloDe(r, p, false)]
    if (plano === 'lejos') { // la siega: surcos y gavillas
      let s = cielo(r, W, p, x, 105, entre(r, 46, 60)) + loma(r, W, 190, 14, p.c) + trazo(`M0 ${H}V215Q${f(W / 2)} 195 ${W} 215V${H}Z`, p.a)
      for (let i = -9; i <= 9; i++) s += linea(`M${f(W / 2 + i * 24)} ${f(209 + Math.abs(i) * 0.4)}L${f(W / 2 + i * 88)} ${H}`, mezcla(p.a, p.hondo, 0.22), 4)
      s += repartir(r, W, 105, (q, i) => gavilla(q, i % 2 ? 262 : 238, i % 2 ? 1 : 0.7, p, i % 2 ? p.b : p.c))
      return s + loma(r, W, 325, 8, p.hondo) + (r() > 0.5 ? repartir(r, W, 60, (q) => espiga(q, entre(r, 262, 285), 0.55, entre(r, -8, 8), p.hondo)) : '')
    }
    if (plano === 'cerca') {
      const g = uno(r, [-1, 1]) * entre(r, 3, 12)
      return cielo(r, W, p, x, 110, entre(r, 60, 82)) + loma(r, W, 275, 16, p.a) +
        repartir(r, W, 70, (q, i) => espiga(q, entre(r, 110, 170), 1.15, g + entre(r, -4, 4), i % 2 ? p.c : mezcla(p.a, p.hondo, 0.3))) +
        repartir(r, W, 125, (q, i) => espiga(q, entre(r, 55, 120), 1.9, g + entre(r, -4, 4), i % 2 ? p.b : p.hondo)) + loma(r, W, 328, 8, p.hondo)
    }
    const viento = entre(r, -13, 13)
    return cielo(r, W, p, x, 105, entre(r, 48, 68)) + loma(r, W, 245, 16, p.c) + loma(r, W, 285, 14, p.a) +
      repartir(r, W, 32, (q, i) => espiga(q, entre(r, 120, 200), entre(r, 0.8, 1), viento + entre(r, -5, 5), [p.b, p.hondo, p.a][i % 3])) + loma(r, W, 325, 10, p.hondo)
  },

  vid: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const x = W * entre(r, 0.25, 0.75)
    if (plano === 'lejos') { // la viña en la ladera
      let s = CIELOS[cieloDe(r, p, false)](r, W, p, x, 100, entre(r, 44, 60)) + loma(r, W, 185, 20, p.c) + trazo(`M0 ${H}V205Q${f(W / 2)} 180 ${W} 205V${H}Z`, mezcla(p.a, p.c, 0.35))
      for (const [y, u] of [[222, 9], [252, 13], [290, 18]]) {
        const c = mezcla(p.a, p.hondo, (y - 222) / 150)
        s += linea(`M0 ${y + u}H${W}`, p.hondo, 2)
        for (let q = entre(r, 0, u * 3); q < W + u * 2; q += u * 3.6) s += linea(`M${f(q)} ${y}v${f(u * 1.9)}`, p.hondo, u * 0.3) + circulo(q - u * 0.9, y, u, c) + circulo(q + u * 0.8, y - u * 0.2, u * 1.1, c) + circulo(q, y - u * 0.7, u, c) + circulo(q - u * 0.5, y + u * 0.6, u * 0.32, p.b) + circulo(q + u * 0.7, y + u * 0.5, u * 0.32, p.b)
      }
      return s + loma(r, W, 328, 6, p.hondo)
    }
    if (plano === 'cerca') { // un racimo grande
      const y = entre(r, 40, 62)
      let s = CIELOS[uno(r, ['sol', 'halo'])](r, W, p, x < W / 2 ? W * 0.8 : W * 0.2, 120, 52)
      s += linea(`M-10 ${f(y + entre(r, -10, 30))}Q${f(x)} ${f(y - 30)} ${W + 10} ${f(y + entre(r, -10, 40))}`, p.hondo, 10)
      s += parra(x - 12, y + 8, 105, 150, p.a) + parra(x + 14, y + 4, 95, 28, p.c) + racimo(x, y + 62, 18, p, 5) + parra(x + 4, y + 2, 62, 85, mezcla(p.a, p.hondo, 0.3))
      s += parra(x < W / 2 ? x + 165 : x - 165, y + 6, 72, 90, p.a) + racimo(x < W / 2 ? x + 120 : x - 120, y + 55, 10, p, 4)
      return s + loma(r, W, 312, 12, p.hondo) + FRENTES[uno(r, ['nada', 'pasto'])](r, W, p, 308)
    }
    let s = r() > 0.5 ? CIELOS[uno(r, ['sol', 'aves'])](r, W, p, x, 80, 44) : ''
    s += loma(r, W, 262, 16, mezcla(p.campo, p.c, 0.55))
    const n = Math.max(1, Math.round(W / 420)) // la rama que cruza
    const dir = uno(r, [-1, 1])
    for (let k = 0; k < n; k++) {
      const L = W / n
      const px = (t) => k * L + (dir > 0 ? t : 1 - t) * L
      const py = (t) => 190 - 95 * t + Math.sin(t * Math.PI * 2) * 22
      s += linea(`M${Array.from({ length: 21 }, (_, i) => `${f(px(i / 20))} ${f(py(i / 20))}`).join('L')}`, p.hondo, 7)
      for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; s += parra(px(t), py(t), entre(r, 46, 64), i % 2 ? entre(r, -120, -60) : entre(r, 60, 120), i % 3 ? p.a : p.c) }
      for (const t of [0.2, 0.52, 0.82]) if (r() > 0.2) s += racimo(px(t), py(t) + 30, entre(r, 9, 12), p)
    }
    return s + loma(r, W, 312, 14, p.hondo) + FRENTES[uno(r, ['nada', 'pasto', 'piedras'])](r, W, p, 308)
  },

  lampara: (r, W, p) => {
    const plano = uno(r, ['candil', 'candelero', 'varias', 'ventana'])
    if (plano === 'candelero') { // siete lámparas
      const x = W * entre(r, 0.4, 0.55)
      let s = resplandor(r, W, p, x, 105, 78)
      for (const k of [1, 2, 3]) s += `<path d="M${f(x - k * 38)} 118A${k * 38} ${k * 34} 0 0 0 ${f(x + k * 38)} 118" fill="none" stroke="${p.hondo}" stroke-width="9"/>`
      s += linea(`M${f(x)} 112V300`, p.hondo, 11) + trazo(`M${f(x - 50)} 312q50 -44 100 0Z`, p.hondo)
      for (let k = -3; k <= 3; k++) s += trazo(`M${f(x + k * 38 - 13)} 108h26l-7 15h-12Z`, p.hondo) + llama(x + k * 38, 108, 0.44, p)
      return s + loma(r, W, 312, 6, p.hondo)
    }
    if (plano === 'varias') {
      let s = loma(r, W, 285, 10, p.a) + loma(r, W, 318, 6, p.hondo)
      const n = Math.max(3, Math.round(W / 140))
      for (let i = 0; i < n; i++) { const e = entre(r, 0.46, 0.6); const lx = ((i + 0.5) / n) * W + 90 * e; const ly = 318 - 112 * e - (i % 2) * 34; s = [62, 42].map((q, k) => circulo(lx, ly - 40 * e, q, mezcla(p.campo, p.b, k ? 0.4 : 0.2))).join('') + s + candil(lx, ly, e, p) + trazo(`M${f(((i + 0.5) / n) * W - 52)} ${f(312 - (i % 2) * 34)}h104V${H}h-104Z`, p.hondo) }
      return s
    }
    if (plano === 'ventana') { // una luz en la noche
      const x = W * entre(r, 0.35, 0.5)
      return estrellado(r, W, p, 170, x, 190, 120, 26) + loma(r, W, 250, 18, p.a) + trazo(`M${f(x - 105)} ${H}V160L${f(x)} 105L${f(x + 105)} 160V${H}Z`, p.hondo) +
        trazo(`M${f(x - 42)} 268V196a42 42 0 0 1 84 0v72Z`, p.b) + trazo(`M${f(x - 30)} 268V198a30 30 0 0 1 60 0v70Z`, mezcla(p.b, claro(p), 0.55)) + candil(x + 15, 232, 0.26, { ...p, b: mezcla(p.b, p.hondo, 0.25) }) +
        trazo(`M${f(x - 50)} 262h100v9h-100Z`, mezcla(p.hondo, p.a, 0.4)) + loma(r, W, 318, 8, p.hondo) + FRENTES[uno(r, ['nada', 'pasto', 'flores'])](r, W, p, 314)
    }
    const e = entre(r, 0.8, 1.05)
    const x = W * 0.42 + 92 * e
    const y = 298 - 112 * e
    return resplandor(r, W, p, x, y - 44 * e, 70 * e) + candil(x, y, e, p) + loma(r, W, 303, 8, p.hondo)
  },

  camino: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca', 'dos'])
    const cielo = CIELOS[cieloDe(r, p, true)]
    const frente = FRENTES[uno(r, ['nada', 'pasto', 'flores', 'piedras'])]
    const x = W * entre(r, 0.32, 0.66)
    const l = uno(r, [-1, 1])
    if (plano === 'lejos') { // sube hasta los montes
      return cielo(r, W, p, x, 90, entre(r, 36, 48)) + pico(r, x - 120, 130, 130, p, p.c) + pico(r, x + 110, 115, 140, p, p.c) + loma(r, W, 225, 10, mezcla(p.c, p.a, 0.5)) + trazo(`M0 ${H}V240Q${f(W / 2)} 218 ${W} 240V${H}Z`, p.a) +
        senda(W * 0.5, x, 229, 80, 70 * l, 3.4, claro(p)) + loma(r, W, 338, 5, p.hondo) + frente(r, W, p, 334)
    }
    if (plano === 'cerca') { // recto, entre cipreses
      let s = cielo(r, W, p, W / 2, 125, entre(r, 56, 72)) + loma(r, W, 185, 10, p.c) + trazo(`M0 ${H}V200Q${f(W / 2)} 178 ${W} 200V${H}Z`, p.a) + senda(W / 2, W / 2, 189, 190, 0, 1, claro(p))
      for (const [y, d, a] of [[205, 30, 52], [228, 64, 84], [262, 116, 124], [318, 188, 178]]) for (const q of [-1, 1]) s += hoja(W / 2 + q * d, y + 8, a, a * 0.17, -90, mezcla(p.hondo, p.a, (318 - y) / 260))
      return s + loma(r, W, 340, 4, p.hondo)
    }
    if (plano === 'dos') { // la encrucijada
      return cielo(r, W, p, x, 105, entre(r, 46, 62)) + loma(r, W, 180, 18, p.c) + trazo(`M0 ${H}V205Q${f(W / 2)} 180 ${W} 205V${H}Z`, p.a) +
        senda(W * 0.48, W * 0.16, 198, 96, 0, 1, claro(p)) + senda(W * 0.48, W * 0.82, 198, 96, 0, 1, claro(p)) + olivo(W * 0.49, 246, 0.95, p) + loma(r, W, 338, 5, p.hondo) + frente(r, W, p, 334)
    }
    return cielo(r, W, p, x, 118, entre(r, 52, 72)) + loma(r, W, 170, 18, p.c) + trazo(`M0 ${H}V192Q${f(W / 2)} 156 ${W} 192V${H}Z`, p.a) +
      senda(W * entre(r, 0.35, 0.6), x, 177, 115, 62 * l, entre(r, 1.6, 2.6), claro(p)) +
      [0.07, 0.2, 0.84, 0.95].map((t) => (r() > 0.3 ? hoja(W * t, entre(r, 262, 300), entre(r, 80, 125), 17, -90, p.hondo) : '')).join('') + loma(r, W, 336, 6, p.hondo) + frente(r, W, p, 332)
  },

  // Sin figura humana: al Pastor lo cuentan el cayado y el redil.
  ovejas: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const cielo = CIELOS[cieloDe(r, p, true)]
    const x = W * entre(r, 0.25, 0.75)
    const lado = () => uno(r, [-1, 1])
    const cayado = (q, y, s) => linea(`M${f(q)} ${f(y)}V${f(y - 92 * s)}a${f(13 * s)} ${f(13 * s)} 0 0 1 ${f(26 * s)} 0v${f(9 * s)}`, p.hondo, 6 * s)
    if (plano === 'lejos') { // el rebaño en la ladera
      let s = cielo(r, W, p, x, 90, entre(r, 40, 54)) + loma(r, W, 170, 16, p.c) + trazo(`M0 ${H}V225Q${f(W * entre(r, 0.35, 0.65))} 150 ${W} 220V${H}Z`, p.a)
      for (let fila = 0; fila < 3; fila++) s += repartir(r, W, 62 + fila * 14, (q) => oveja(q, 232 + fila * 27 + entre(r, -6, 6), 0.4 + fila * 0.13, claro(p), p.hondo, lado()))
      return s + loma(r, W, 325, 8, p.hondo) + FRENTES[uno(r, ['nada', 'pasto', 'cipreses'])](r, W, p, 321)
    }
    if (plano === 'cerca') {
      const q = W * entre(r, 0.3, 0.5)
      const g = lado()
      return cielo(r, W, p, x, 80, entre(r, 44, 58)) + loma(r, W, 185, 20, p.c) + loma(r, W, 245, 14, p.a) + cayado(q - g * 118, 306, 1.7) +
        oveja(q, 232, 2.8, claro(p), p.hondo, g) + (r() > 0.4 ? oveja(q + g * 128, 272, 1.4, claro(p), p.hondo, -g) : '') + loma(r, W, 312, 8, p.hondo) + FRENTES[uno(r, ['nada', 'pasto', 'flores'])](r, W, p, 308)
    }
    let s = cielo(r, W, p, x, 85, entre(r, 42, 56)) + loma(r, W, 168, 22, p.c) + loma(r, W, 215, 16, p.a)
    const redil = r() > 0.55
    if (redil) for (let fila = 0; fila < 2; fila++) for (let q = -20 + fila * 17; q < W + 20; q += 35) s += elipse(q, 226 - fila * 15, 18, 9, mezcla(p.a, p.hondo, fila ? 0.45 : 0.6))
    else if (r() > 0.4) s += olivo(W * entre(r, 0.1, 0.8), 222, 1.15, p)
    s += repartir(r, W, 105, (q) => oveja(q, entre(r, 252, 278), entre(r, 0.95, 1.3), claro(p), p.hondo, lado()))
    if (r() > 0.5) s += cayado(W * entre(r, 0.1, 0.7), 312, 1.1)
    return s + loma(r, W, 316, 9, p.hondo) + FRENTES[uno(r, ['nada', 'pasto', 'flores'])](r, W, p, 312)
  },

  lluvia: (r, W, p) => {
    const plano = uno(r, ['aguacero', 'nubes', 'arroyo', 'arco'])
    const gotas = (y0, y1, n, giro, L) => { let s = ''; for (let i = 0; i < n; i++) s += hoja(((i * 0.618 + entre(r, 0, 0.05)) % 1) * W, entre(r, y0, y1), entre(r, L * 0.7, L * 1.2), 5, giro, [p.a, p.c, p.b][i % 7 === 0 ? 2 : i % 2]); return s }
    const giro = uno(r, [78, 90, 104])
    const brotes = (y) => repartir(r, W, 105, (x) => linea(`M${f(x)} ${y + 12}v${f(-entre(r, 46, 72))}`, p.hondo, 6) + hoja(x, y - 32, 50, 19, -34, p.hondo) + hoja(x, y - 40, 50, 19, -146, p.hondo))
    if (plano === 'arroyo') { // el árbol junto a las aguas
      const x = W * entre(r, 0.24, 0.42)
      return CIELOS[uno(r, ['sol', 'halo', 'rayos'])](r, W, p, W * 0.75, 90, entre(r, 38, 50)) + loma(r, W, 195, 16, p.c) + loma(r, W, 235, 10, p.a) +
        linea(`M${f(x)} 262Q${f(x - 10)} 205 ${f(x + 4)} 150`, p.hondo, 17) + linea(`M${f(x)} 200L${f(x + 40)} 150M${f(x - 2)} 190L${f(x - 38)} 145`, p.hondo, 8) +
        [[-46, 130, 34], [44, 134, 36], [0, 98, 46], [-26, 108, 34], [30, 104, 34]].map(([a, y, R]) => circulo(x + a, y, R, mezcla(p.a, p.hondo, 0.5))).join('') + [[-48, 128], [-14, 88], [22, 118], [48, 142], [8, 140], [-30, 152]].map(([a, y]) => circulo(x + a, y, 6.5, p.b)).join('') +
        trazo(`M0 262Q${f(W * 0.3)} 246 ${f(W * 0.55)} 268T${W} 262V326H0Z`, p.c) + Array.from({ length: 7 }, (_, i) => linea(`M${f(entre(r, 10, W - 70))} ${f(276 + i * 6)}h${f(entre(r, 22, 58))}`, i % 2 ? p.a : claro(p), 4)).join('') +
        loma(r, W, 322, 7, p.hondo) + FRENTES[uno(r, ['juncos', 'pasto', 'flores'])](r, W, p, 318)
    }
    if (plano === 'arco') { // el arco después de la lluvia
      const x = W * entre(r, 0.4, 0.6)
      const c = [p.b, mezcla(p.b, p.a, 0.5), p.a, p.c]
      return c.map((q, i) => circulo(x, 235, 178 - i * 19, q)).join('') + circulo(x, 235, 102, p.campo) + nube(x - 150, 210, 1.5, claro(p)) + nube(x + 142, 214, 1.3, claro(p)) +
        loma(r, W, 232, 6, p.c) + loma(r, W, 272, 12, p.a) + loma(r, W, 316, 9, p.hondo) + FRENTES[uno(r, ['flores', 'pasto', 'cipreses'])](r, W, p, 312)
    }
    if (plano === 'nubes') {
      let s = gotas(120, 225, Math.round(W / 11), giro, 30)
      s += repartir(r, W, 150, (x, i) => nube(x, entre(r, 72, 105), entre(r, 1.5, 2.1), i % 2 ? p.c : claro(p)))
      return s + loma(r, W, 262, 14, p.a) + loma(r, W, 306, 10, p.hondo) + (r() > 0.5 ? brotes(304) : FRENTES[uno(r, ['pasto', 'flores'])](r, W, p, 302))
    }
    let s = gotas(15, 225, Math.round(W / 8), giro, 38) // aguacero y charcos
    if (r() > 0.5) {
      s += trazo(`M0 268Q${f(W / 2)} 256 ${W} 268V${H}H0Z`, p.a)
      s += repartir(r, W, 90, (x) => { const y = entre(r, 284, 304); return [30, 17].map((k) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${k}" ry="${f(k * 0.3)}" fill="none" stroke="${claro(p)}" stroke-width="3"/>`).join('') })
      return s + loma(r, W, 330, 6, p.hondo) + FRENTES.juncos(r, W, p, 328)
    }
    return s + loma(r, W, 288, 14, p.hondo) + brotes(290)
  },

  ciudad: (r, W, p) => {
    const plano = uno(r, ['lejos', 'medio', 'cerca'])
    const cielo = CIELOS[cieloDe(r, p, true)]
    const x = W * entre(r, 0.3, 0.7)
    const hilera = (y, var_, c, luz, a = 48, b = 84) => { let s = ''; let q = -10 - entre(r, 0, 30); while (q < W) { const w = entre(r, a, b); s += casa(r, q, y + entre(r, -var_, var_), w, c, luz, p); q += w } return s }
    if (plano === 'lejos') { // asentada sobre un monte
      let s = cielo(r, W, p, x < W / 2 ? W * 0.8 : W * 0.2, 80, entre(r, 36, 48)) + loma(r, W, 235, 14, p.c)
      const c = mezcla(p.a, p.hondo, 0.35)
      let q = x - 92
      while (q < x + 80) { const w = entre(r, 28, 44); s += casa(r, q, 172 - 62 * (1 - Math.abs(q + w / 2 - x) / 110) + entre(r, -8, 8), w, uno(r, [c, mezcla(p.a, p.c, 0.35)]), p.b, p); q += w }
      s += trazo(`M${f(x - 118)} 190h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h12v8h20V245H${f(x - 118)}Z`, mezcla(p.a, p.hondo, 0.55))
      s += trazo(`M${f(x - 13)} 232v-20a13 13 0 0 1 26 0v20Z`, p.b)
      return s + trazo(`M0 ${H}V300C${f(x * 0.3)} 296 ${f(x - 175)} 227 ${f(x - 105)} 227H${f(x + 115)}C${f(x + 185)} 227 ${f(x + (W - x) * 0.7)} 296 ${W} 300V${H}Z`, p.a) + senda(x + uno(r, [-60, 60]), x, 229, 46, 30, 2.4, claro(p)) + loma(r, W, 326, 7, p.hondo) + FRENTES[uno(r, ['nada', 'cipreses', 'pasto'])](r, W, p, 322)
    }
    if (plano === 'cerca') { // la puerta abierta
      const q = W * entre(r, 0.36, 0.5)
      const muro = mezcla(p.a, p.hondo, 0.2)
      let s = cielo(r, W, p, q < W * 0.43 ? W * 0.82 : W * 0.12, 60, 36) + trazo(`M0 130H${W}V${H}H0Z`, muro)
      for (let k = 0; k < W; k += 44) s += trazo(`M${k} 131v-20h26v20Z`, muro)
      for (let i = 0; i < 5; i++) for (let k = (i % 2) * 34 - 20; k < W; k += 68) if (r() > 0.45) s += linea(`M${f(k)} ${152 + i * 32}h30`, mezcla(muro, p.hondo, 0.3), 4)
      s += trazo(`M${f(q - 74)} 312V190a74 74 0 0 1 148 0V312Z`, p.hondo) + trazo(`M${f(q - 58)} 312V192a58 58 0 0 1 116 0V312Z`, p.b) + trazo(`M${f(q - 58)} 312V192q0 -20 10 -34l26 26V326Z`, mezcla(p.hondo, p.a, 0.3)) + trazo(`M${f(q + 58)} 312V192q0 -20 -10 -34l-26 26V326Z`, mezcla(p.hondo, p.a, 0.3))
      return s + trazo(`M${f(q - 34)} 312h68l46 48h-160Z`, p.b) + trazo(`M0 312H${f(q - 34)}L${f(q - 80)} ${H}H0ZM${W} 312H${f(q + 34)}L${f(q + 80)} ${H}H${W}Z`, p.hondo) + trazo(`M0 346H${W}V${H}H0Z`, p.hondo) + (r() > 0.5 ? hoja(q - 112, 322, 118, 18, -90, p.hondo) + hoja(q + 112, 322, 118, 18, -90, p.hondo) : palmera(q + 118, 316, 1.35, p))
    }
    return cielo(r, W, p, x, 90, entre(r, 48, 70)) + hilera(165, 30, p.c, p.a) + hilera(225, 24, p.a, p.b) + (r() > 0.5 ? hilera(278, 12, mezcla(p.a, p.hondo, 0.6), p.b, 56, 96) : '') +
      loma(r, W, 322, 7, p.hondo) + (r() > 0.55 ? repartir(r, W, 190, (q) => palmera(q, 318, entre(r, 0.9, 1.3), p)) : FRENTES[uno(r, ['nada', 'cipreses', 'pasto'])](r, W, p, 318))
  },

  peces: (r, W, p) => {
    const plano = uno(r, ['cardumen', 'grande', 'red'])
    const g = uno(r, [-1, 1])
    const fondo = () => loma(r, W, 308, 12, p.hondo) + repartir(r, W, 95, (x) => alga(r, x, 306, entre(r, 48, 100), p.hondo))
    if (plano === 'grande') {
      const x = W * entre(r, 0.4, 0.5)
      const y = entre(r, 135, 165)
      let s = burbujas(r, W, p, Math.round(W / 45)) + pez(x, y, 250, entre(r, -8, 8), p.a, p, g)
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - (i % 2); k++) s += `<path d="M${f(x + g * (-18 + i * 27))} ${f(y - 24 + k * 22 + (i % 2) * 11)}q${g * 13} 9 0 18" fill="none" stroke="${p.c}" stroke-width="4" stroke-linecap="round"/>`
      s += repartir(r, W, 110, (q, i) => pez(q, i % 2 ? entre(r, 45, 70) : entre(r, 235, 262), entre(r, 38, 54), entre(r, -8, 8), i % 2 ? p.b : p.c, p, -g))
      return s + fondo()
    }
    if (plano === 'red') { // la barca arriba y los peces debajo
      const x = W * entre(r, 0.35, 0.55)
      let s = CIELOS[uno(r, ['sol', 'halo'])](r, W, p, x < W * 0.45 ? W * 0.78 : W * 0.2, 62, 34) + barca(x, 96, 0.72, entre(r, -4, 4), p) + olas(W, 112, 34, p.a, entre(r, 0, 34)) + olas(W, 150, 42, mezcla(p.a, p.hondo, 0.35), entre(r, 0, 42))
      s += repartir(r, W, 74, (q, i) => pez(q, i % 2 ? entre(r, 188, 212) : entre(r, 236, 268), entre(r, 52, 74), entre(r, -10, 10), i % 3 ? p.b : p.c, p, g))
      return s + fondo()
    }
    let s = burbujas(r, W, p, Math.round(W / 40))
    const filas = uno(r, [3, 4])
    const L = filas === 3 ? 72 : 54
    for (let i = 0; i < filas; i++) s += repartir(r, W, L * 1.5, (q, k) => pez(q, 45 + i * (210 / filas) + Math.sin((q / W) * 5 + i) * 16, L * entre(r, 0.85, 1.15), Math.cos((q / W) * 5 + i) * 9, [p.a, p.b, p.c][(i + k) % 3], p, i === 1 && filas === 3 ? -g : g))
    return s + fondo()
  },
}
