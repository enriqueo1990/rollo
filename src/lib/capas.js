// Paisajes por capas: un cielo, un encuadre (lejos, medio o cerca) y algo al frente, combinados por la semilla.
import { H, f, circulo, elipse, trazo, linea, claro, entre, hoja, loma, olas, estrella } from './trazos.js'

// Marca de las recetas con este dibujo: se suma a la semilla (que ocupa hasta 10 cifras) y el servidor acepta 12.
export const NUEVA = 1e11
export const marcar = (motivo, semilla) => (CAPAS[motivo] ? NUEVA + (semilla >>> 0) : undefined)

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
}
