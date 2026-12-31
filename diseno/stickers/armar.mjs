// Arma los stickers: traza las letras, dibuja cada uno, le calcula el borde como una curva y escribe public/stickers/*.svg, que son los que usa la app.
// Usa Chrome con puppeteer-core, que este proyecto no trae: RULO_PUPPETEER dice en qué carpeta está.   node diseno/stickers/armar.mjs [clave ...]
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { empezar, ESP, ponerGlifos, T } from './piezas.mjs'
import { STICKERS } from './dibujos.mjs'

const aqui = (x) => fileURLToPath(new URL(x, import.meta.url))
const rq = createRequire(process.env.RULO_PUPPETEER ?? import.meta.url)
const m = await import(rq.resolve('puppeteer-core')), pp = m.default ?? m
const b = await pp.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })

// Contorno de un campo f (>0 adentro) por cuadros que marchan; devuelve lazos de puntos.
const abrir = async () => {
  const pag = await b.newPage()
  pag.on('console', (x) => console.log(x.text())); pag.on('pageerror', (x) => console.log('ERROR', x.message))
  await pag.goto('about:blank')
  await pag.evaluate(() => {
  window.lazos = (f, W, H) => {
    const en = (x, y) => f[y * W + x], seg = new Map(), clave = (p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`
    const cruce = (x0, y0, x1, y1) => { const a = en(x0, y0), z = en(x1, y1), t = a / (a - z); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] }
    const une = (p, q) => { const k = clave(p); if (clave(q) === k) return; (seg.get(k) ?? seg.set(k, []).get(k)).push(q) }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const v = (en(x, y) > 0) * 8 + (en(x + 1, y) > 0) * 4 + (en(x + 1, y + 1) > 0) * 2 + (en(x, y + 1) > 0) * 1
      if (v === 0 || v === 15) continue
      const N = () => cruce(x, y, x + 1, y), E = () => cruce(x + 1, y, x + 1, y + 1), S = () => cruce(x, y + 1, x + 1, y + 1), O = () => cruce(x, y, x, y + 1)
      const casos = { 1: [[S, O]], 2: [[E, S]], 3: [[E, O]], 4: [[N, E]], 5: [[N, O], [S, E]], 6: [[N, S]], 7: [[N, O]], 8: [[O, N]], 9: [[S, N]], 10: [[O, S], [E, N]], 11: [[E, N]], 12: [[O, E]], 13: [[S, E]], 14: [[O, S]] }
      for (const [p, q] of casos[v]) une(p(), q())
    }
    const r = []
    while (seg.size) {
      const ini = seg.keys().next().value; let k = ini; const l = []
      while (seg.has(k)) { const a = seg.get(k), q = a.pop(); if (!a.length) seg.delete(k); l.push(q); k = clave(q); if (k === ini) break }
      if (l.length > 8) r.push(l)
    }
    return r
  }
  window.area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2
  // Distancia exacta al punto encendido más cercano (Felzenszwalb).
  window.distancia = (on, W, H) => {
    const INF = 1e12, d = new Float64Array(W * H); for (let i = 0; i < d.length; i++) d[i] = on[i] ? 0 : INF
    const una = (g, N) => { const v = new Int32Array(N), z = new Float64Array(N + 1), o = new Float64Array(N); let k = 0; z[0] = -INF; z[1] = INF
      for (let q = 1; q < N; q++) { let s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (k > 0 && s <= z[k]) { k--; s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]) } k++; v[k] = q; z[k] = s; z[k + 1] = INF }
      k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + g[v[k]] } return o }
    for (let x = 0; x < W; x++) { const c = new Float64Array(H); for (let y = 0; y < H; y++) c[y] = d[y * W + x]; const o = una(c, H); for (let y = 0; y < H; y++) d[y * W + x] = o[y] }
    for (let y = 0; y < H; y++) d.set(una(d.subarray(y * W, y * W + W), W), y * W)
    return d.map(Math.sqrt)
  }
  })
  return pag
}
const pag = await abrir()

// 1. Letras: se trazan una vez desde Lilita One (licencia OFL) y quedan guardadas como contornos.
const LETRAS = 'abcdefghijklmnñopqrstuvwxyzáéíóúüABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚ¡!¿?.,… '
const archivo = aqui('glifos.json')
if (!existsSync(archivo)) {
  await pag.evaluate(async () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Lilita+One&display=swap'; document.head.append(l); await new Promise((r) => { l.onload = r }); await document.fonts.load('60px "Lilita One"', '¡Ja!') })
  const gl = await pag.evaluate((LETRAS) => {
    const F = 600, W = 900, H = 1000, X = 120, Y = 700, r = {}
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d', { willReadFrequently: true }); x.font = `${F}px "Lilita One"`
    const simple = (l, eps) => { const q = [...l]; const rdp = (a, z) => { let m = 0, im = -1; const [x0, y0] = q[a], [x1, y1] = q[z], h = Math.hypot(x1 - x0, y1 - y0); for (let i = a + 1; i < z; i++) { const d = h ? Math.abs((x1 - x0) * (y0 - q[i][1]) - (x0 - q[i][0]) * (y1 - y0)) / h : Math.hypot(q[i][0] - x0, q[i][1] - y0); if (d > m) { m = d; im = i } } return m > eps ? [...rdp(a, im), ...rdp(im, z).slice(1)] : [q[a], q[z]] }; return rdp(0, q.length - 1) }
    for (const ch of LETRAS) {
      x.clearRect(0, 0, W, H); x.fillText(ch, X, Y); const a = x.getImageData(0, 0, W, H).data, f = new Float64Array(W * H); for (let i = 0; i < f.length; i++) f[i] = a[i * 4 + 3] / 255 - 0.5
      r[ch] = { av: +(x.measureText(ch).width / F * 100).toFixed(2), trazos: lazos(f, W, H).map((l) => simple([...l, l[0]], 0.9).map(([a, b]) => [+((a - X) / F * 100).toFixed(2), +((b - Y) / F * 100).toFixed(2)])) }
    }
    return r
  }, LETRAS)
  writeFileSync(archivo, JSON.stringify(gl))
}
ponerGlifos(JSON.parse(readFileSync(archivo, 'utf8')))

// 2. Cada sticker: el dibujo, y su borde medido sobre la silueta (se agranda, se cierran los huecos, se suaviza).
const cuales = process.argv.slice(2)
const SALIDA = aqui('../../public/stickers/')
mkdirSync(SALIDA, { recursive: true })
// Los trazos largos, de punto a punto y no desde el origen: pesan casi la mitad. El rulo queda tal cual.
const corto = (d) => {
  if (d === ESP || !/^[MLCZ\d .-]+$/.test(d)) return d
  let x = 0, y = 0, r = ''
  for (const [, letra, resto] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    if (letra === 'Z') { r += 'z'; continue }
    const v = resto.trim().split(/ +|(?=-)/).map(Number), dif = v.map((a, i) => Math.round((a - (i % 2 ? y : x)) * 10) / 10)
    if (letra === 'M') { r += `M${v.join(' ')}`; [x, y] = v; continue }
    r += letra.toLowerCase() + dif.map((a, i) => (i && a >= 0 ? ' ' : '') + String(a).replace(/^(-?)0\./, '$1.')).join('')
    x = Math.round((x + dif.at(-2)) * 10) / 10; y = Math.round((y + dif.at(-1)) * 10) / 10
  }
  return r
}
// Un trazo que se repite (el borde va cinco veces) se escribe una sola vez. Los que ya tienen nombre se quedan: un recorte no acepta una copia de otra copia.
const sinRepetir = (svg, k) => {
  const veces = {}; for (const [, d] of svg.matchAll(/<path(?! id=)[^>]* d="([^"]{80,})"/g)) veces[d] = (veces[d] ?? 0) + 1
  const lista = Object.keys(veces).filter((d) => veces[d] > 1), cual = new Map(lista.map((d, i) => [d, `t-${k}${i}`]))
  const cuerpo = svg.replace(/<path(?! id=)((?: (?!d=)[\w-]+="[^"]*")*) d="([^"]{80,})"/g, (todo, antes, d) => cual.has(d) ? `<use${antes} href="#${cual.get(d)}"` : todo)
  return (`<defs>${lista.map((d) => `<path id="${cual.get(d)}" d="${d}"/>`).join('')}</defs>${cuerpo}`).replace(/ d="([^"]{80,})"/g, (_, d) => ` d="${corto(d)}"`)
}
const cola = STICKERS.filter((s) => !cuales.length || cuales.includes(s.clave))
// Cuatro a la vez, cada uno en su pestaña.
const trabajar = async (pag) => { for (let s; (s = cola.shift());) await hacer(pag, s) }
const hacer = async (pag, s) => {
  empezar(s.clave + '-'); const arte = s.dibujo()
  const { d, caja } = await pag.evaluate(async (arte, NETO, CIERRE) => {
    const E = 1.5, X0 = -260, Y0 = -260, L = 1000, W = L * E, H = L * E
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0} ${Y0} ${L} ${L}" width="${W}" height="${H}">${arte}</svg>`); await im.decode()
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d'); x.drawImage(im, 0, 0, W, H)
    const a = x.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H); for (let i = 0; i < on.length; i++) on[i] = a[i * 4 + 3] > 127
    const d1 = distancia(on, W, H), lejos = new Uint8Array(W * H), G = (NETO + CIERRE) * E; for (let i = 0; i < lejos.length; i++) lejos[i] = d1[i] > G
    const d2 = distancia(lejos, W, H), f = new Float64Array(W * H); for (let i = 0; i < f.length; i++) f[i] = d2[i] - CIERRE * E
    const todos = lazos(f, W, H).sort((p, q) => Math.abs(area(q)) - Math.abs(area(p))), l = todos[0]
    const islas = todos.filter((t) => Math.sign(area(t)) === Math.sign(area(l)) && Math.abs(area(t)) > 900).length; if (islas > 1) console.log('  ojo: quedan', islas, 'islas')
    // Puntos parejos, suavizado y curva.
    const pts = l.map(([a, b]) => [a / E + X0, b / E + Y0]); const lar = [0]; for (let i = 1; i <= pts.length; i++) lar.push(lar[i - 1] + Math.hypot(pts[i % pts.length][0] - pts[i - 1][0], pts[i % pts.length][1] - pts[i - 1][1]))
    const tot = lar.at(-1), N = Math.round(tot / 3), par = []; for (let i = 0, j = 0; i < N; i++) { const t = tot * i / N; while (lar[j + 1] < t) j++; const u = (t - lar[j]) / (lar[j + 1] - lar[j] || 1), p = pts[j], q = pts[(j + 1) % pts.length]; par.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]) }
    const sg = 3.2, sua = par.map((_, i) => { let sx = 0, sy = 0, w = 0; for (let k = -10; k <= 10; k++) { const g = Math.exp(-k * k / (2 * sg * sg)), p = par[(i + k + N) % N]; sx += p[0] * g; sy += p[1] * g; w += g } return [sx / w, sy / w] })
    const fin = sua.filter((_, i) => i % 4 === 0), M = fin.length, n = (v) => +v.toFixed(1)
    let d = `M${fin[0].map(n).join(' ')}`; for (let i = 0; i < M; i++) { const p0 = fin[(i - 1 + M) % M], p1 = fin[i], p2 = fin[(i + 1) % M], p3 = fin[(i + 2) % M]; d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}` }
    const xs = fin.map((p) => p[0]), ys = fin.map((p) => p[1])
    return { d: d + 'Z', caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  }, arte, 17, 52)
  const [x0, y0, x1, y1] = caja, lado = Math.max(x1 - x0, y1 - y0) + 26, vb = [(x0 + x1 - lado) / 2, (y0 + y1 - lado) / 2 + 3, lado, lado].map((v) => +v.toFixed(1)).join(' ')
  const k = s.clave
  const fondo = `<path d="${d}" fill="${T}" opacity=".22" transform="translate(0 9)"/><path d="${d}" fill="${T}" stroke="${T}" stroke-width="9" stroke-linejoin="round"/><clipPath id="bo-${k}"><path d="${d}"/></clipPath><g clip-path="url(#bo-${k})"><path class="b2" d="${d}" fill="${s.borde[1]}"/><path class="b1" d="${d}" fill="${s.borde[0]}" transform="translate(-4 -5)"/></g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${vb}">${sinRepetir(fondo + arte, k)}</svg>`
  writeFileSync(`${SALIDA}${k}.svg`, svg)
  console.log(k, (svg.length / 1024).toFixed(0) + ' KB', `${Math.round(x1 - x0)}×${Math.round(y1 - y0)}`)
}
await Promise.all([pag, ...await Promise.all(Array.from({ length: Math.min(3, cola.length - 1) }, abrir))].map(trabajar))
await b.close()
