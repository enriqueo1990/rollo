// El dibujo de Camino a casa: recortes de papel sobre un lienzo, con los colores de PALETAS. Cada versículo tiene su paisaje;
// al pasar de uno a otro, los colores y las lomas se van transformando sin corte.
import { cabeza, N, C, RULO } from './oveja.js'
import { COSAS } from './juego.js'

// rasgos: noche (estrellas y luna), sombra (la oscuridad con luz alrededor de Rulo), pico (lomas o peñascos), agua
// (el lago detrás del camino), lejosA y medioA (altura de las lomas), solY (altura del sol) y solR (su tamaño).
export const PAISAJES = {
  pasto: { cielo: '#cbdc9f', tinta: '#1b290d', sol: '#f9b233', nube: '#f3f8df', lejos: '#a9c574', medio: '#7fa348', suelo: '#29421a', borde: '#c4dc86', cosa: '#1f3413', luz: '#e8623c', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0, agua: 0, lejosA: 96, medioA: 46, solY: 150, solR: 44 },
  aguas: { cielo: '#a8dbf7', tinta: '#08263f', sol: '#f7b52c', nube: '#ffffff', lejos: '#d9f0fc', medio: '#7cc1ea', suelo: '#0c3a63', borde: '#8fdde0', cosa: '#0a2c4d', luz: '#ffffff', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0, agua: 1, lejosA: 116, medioA: 72, solY: 205, solR: 34 },
  sendas: { cielo: '#ffb59f', tinta: '#3f0f20', sol: '#fff0cf', nube: '#ffd9c4', lejos: '#f58c8c', medio: '#dd5672', suelo: '#431238', borde: '#ffd59a', cosa: '#381030', luz: '#ffd59a', aire: '#7a2a63',
    noche: 0, sombra: 0, pico: 0.12, agua: 0, lejosA: 130, medioA: 58, solY: 118, solR: 62 },
  valle: { cielo: '#211f5c', tinta: '#eeedff', sol: '#fadb6a', nube: '#2c2a70', lejos: '#35328a', medio: '#4a46a8', suelo: '#100e33', borde: '#6f6be0', cosa: '#0b0926', luz: '#fadb6a', aire: '#a6a3f5',
    noche: 1, sombra: 1, pico: 1, agua: 0, lejosA: 250, medioA: 112, solY: 330, solR: 26 },
  mesa: { cielo: '#5d2b89', tinta: '#f9efff', sol: '#ffe9b0', nube: '#6d3a9b', lejos: '#7a41ad', medio: '#9a5fcd', suelo: '#2d104a', borde: '#f4b942', cosa: '#260b40', luz: '#f4b942', aire: '#f4b942',
    noche: 0.85, sombra: 0, pico: 0.25, agua: 0, lejosA: 120, medioA: 60, solY: 300, solR: 30 },
  casa: { cielo: '#f7c948', tinta: '#2e1c00', sol: '#fff6d6', nube: '#fde08a', lejos: '#f0ac2b', medio: '#e0851a', suelo: '#5c2c05', borde: '#fff1b0', cosa: '#4a2203', luz: '#c8421e', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0, agua: 0, lejosA: 110, medioA: 50, solY: 170, solR: 78 },
  desierto: { cielo: '#fbdca6', tinta: '#3b1d04', sol: '#ffffff', nube: '#fff0d2', lejos: '#efbb74', medio: '#dc9650', suelo: '#6b3310', borde: '#ffe3ad', cosa: '#45200a', luz: '#c8421e', aire: '#fff6e0',
    noche: 0, sombra: 0, pico: 0.18, agua: 0, lejosA: 120, medioA: 54, solY: 230, solR: 40 },
  montes: { cielo: '#a5e3e0', tinta: '#062c3d', sol: '#ffc64a', nube: '#ffffff', lejos: '#e6f8f6', medio: '#4fb3bf', suelo: '#0b4358', borde: '#d3f5f1', cosa: '#07303f', luz: '#ffc64a', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0.92, agua: 0, lejosA: 285, medioA: 96, solY: 300, solR: 36 },
  cumbre: { cielo: '#0b5673', tinta: '#f0fafa', sol: '#ffe9b0', nube: '#126684', lejos: '#1b7d98', medio: '#2f9ab3', suelo: '#062c3d', borde: '#8fdde0', cosa: '#041f2c', luz: '#ffc64a', aire: '#8fdde0',
    noche: 0.9, sombra: 0, pico: 0.92, agua: 0, lejosA: 265, medioA: 100, solY: 330, solR: 28 },
  mar: { cielo: '#0d3c66', tinta: '#eaf6ff', sol: '#ffe9b0', nube: '#164c7c', lejos: '#17558a', medio: '#d0a566', suelo: '#5a3a1c', borde: '#f3d49b', cosa: '#3a2410', luz: '#ff8a5c', aire: '#bfe6ff',
    noche: 0.7, sombra: 0, pico: 0, agua: 0, lejosA: 60, medioA: 34, solY: 400, solR: 24, muros: 1 },
  cielo: { cielo: '#e3d5fb', tinta: '#281453', sol: '#ffc64a', nube: '#ffffff', lejos: '#c5adf1', medio: '#9a78e6', suelo: '#371c70', borde: '#f6efff', cosa: '#2a1358', luz: '#ef6fae', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0.6, agua: 0, lejosA: 190, medioA: 70, solY: 250, solR: 40, nubes: 1 },
  noche: { cielo: '#21163a', tinta: '#fff0d0', sol: '#fadb6a', nube: '#2e2049', lejos: '#3f2c5c', medio: '#5f4482', suelo: '#140b24', borde: '#d99a45', cosa: '#0d0718', luz: '#ffc64a', aire: '#ffc64a',
    noche: 0.8, sombra: 1.25, pico: 0, agua: 0, lejosA: 130, medioA: 62, solY: 340, solR: 22 },
  tormenta: { cielo: '#40586b', tinta: '#f2f8fc', sol: '#7d95a6', nube: '#2c4152', lejos: '#4b6679', medio: '#688ba3', suelo: '#14242f', borde: '#a9cbdf', cosa: '#0e1b24', luz: '#cfe6f2', aire: '#dcecf5',
    noche: 0, sombra: 0, pico: 0.3, agua: 1, lejosA: 120, medioA: 70, solY: 260, solR: 30, lluvia: 1, nubes: 1 },
  granate: { cielo: '#8f1c3e', tinta: '#ffeef0', sol: '#f9b233', nube: '#a52a4e', lejos: '#b93257', medio: '#dc3f66', suelo: '#480a1d', borde: '#f7a8b8', cosa: '#2f0511', luz: '#f9b233', aire: '#f7a8b8',
    noche: 0, sombra: 0, pico: 0.45, agua: 0, lejosA: 170, medioA: 64, solY: 190, solR: 46 },
  redil: { cielo: '#0f5240', tinta: '#e6fbf1', sol: '#f5d556', nube: '#176049', lejos: '#1c7a5c', medio: '#2eaa80', suelo: '#062a20', borde: '#98e0bf', cosa: '#041d16', luz: '#f5d556', aire: '#f5d556',
    noche: 0.55, sombra: 0, pico: 0, agua: 0, lejosA: 100, medioA: 54, solY: 270, solR: 32 },
  ciudad: { cielo: '#ffe9b8', tinta: '#3b2300', sol: '#ffffff', nube: '#fff8e4', lejos: '#f8d284', medio: '#f0b54a', suelo: '#7a4a08', borde: '#fff8dc', cosa: '#5a3403', luz: '#c8421e', aire: '#ffffff',
    noche: 0, sombra: 0, pico: 0, agua: 0, lejosA: 100, medioA: 48, solY: 175, solR: 84 },
}
// Lo que hay al final de cada camino, y cómo se anuncia.
export const METAS = { casa: '¡En casa!', ciudad: '¡Llegó a la ciudad!', tiendas: '¡Del otro lado!', puerto: '¡En el puerto!', roca: '¡Firme en la roca!', redil: '¡En el redil!' }
const COLORES = ['cielo', 'tinta', 'sol', 'nube', 'lejos', 'medio', 'suelo', 'borde', 'cosa', 'luz', 'aire']
const RASGOS = ['noche', 'sombra', 'pico', 'agua', 'lejosA', 'medioA', 'solY', 'solR', 'muros', 'lluvia', 'nubes']
const canales = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const VALORES = Object.fromEntries(Object.entries(PAISAJES).map(([id, p]) => [id, { muros: 0, lluvia: 0, nubes: 0, ...p, ...Object.fromEntries(COLORES.map((c) => [c, canales(p[c])])) }]))
export const paisajeDe = (e) => e.tramos[Math.min(e.verso, e.tramos.length - 1)].paisaje

const TAU = Math.PI * 2
const PAPELITOS = ['#ff8a5c', '#2aa9c9', '#fff6e3', '#e2a52e', '#ef6fae']
const suerte = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const vuelta = (x, m) => ((x % m) + m) % m

// La cabeza es la misma del ícono, pasada una sola vez a imagen.
const caras = {}
function cara(ojos, rulo = RULO) {
  const id = ojos + rulo
  if (!caras[id]) {
    caras[id] = new Image()
    caras[id].src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 225 704 690" width="264" height="259">${cabeza({ ojos, rulo })}</svg>`)}`
  }
  return caras[id]
}

export function crearDibujo(lienzo, { quieto = false } = {}) {
  const g = lienzo.getContext('2d', { alpha: false })
  ;['abiertos', 'feliz', 'dormida'].forEach((o) => cara(o))
  cara('feliz', null)
  let w = 390, h = 844, k = 1, S = 680, RX = 90, t = 0
  let p = null // el paisaje de este momento, a medio camino entre dos
  let papeles = [], giro = 0, tiembla = 0, junto = 0, luzR = 0, estela = []
  const col = {}

  function medir() {
    const W = lienzo.clientWidth || 390, H = lienzo.clientHeight || 844, d = Math.min(2, devicePixelRatio || 1)
    k = Math.max(0.7, Math.min(1.5, W / 340, H / 800))
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d)
    g.setTransform(d * k, 0, 0, d * k, 0, 0)
    w = W / k; h = H / k
    S = h - Math.max(h * 0.19, 112 / k)
    RX = Math.max(84, Math.min(200, w * 0.23))
    return { ancho: w - RX, suelo: S * k }
  }

  // ── Piezas sueltas. Todas se apoyan en (0, 0) y crecen hacia arriba.
  const disco = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill() }
  const discos = (l, c) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of l) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU) } g.fill() }
  // El contorno de la lana, como el de la cabeza: los mismos discos, un poco más grandes, por detrás.
  const filo = (l, mas) => l.map(([x, y, r]) => [x, y, r + mas])
  const oval = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill() }
  const poli = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
  const caja = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill() }
  const raya = (pts, c, a) => { g.strokeStyle = c; g.lineWidth = a; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
  const hoja = (x, y, largo, ancho, r, c) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(largo / 2, -ancho, largo, 0); g.quadraticCurveTo(largo / 2, ancho, 0, 0); g.fill(); g.restore() }
  const astro = (x, y, r, puntas, c, r0 = 0, q = 0.36) => { const l = []; for (let i = 0; i < puntas * 2; i++) { const a = (Math.PI * i) / puntas + r0, m = i % 2 ? r * q : r; l.push([x + Math.cos(a) * m, y + Math.sin(a) * m]) } poli(l, c) }
  const en = (x, y, hacer, s = 1, r = 0) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); hacer(); g.restore() }

  const suave = (X, s) => 0.5 + 0.3 * Math.sin(X / 118 + s) + 0.2 * Math.sin(X / 61 + s * 2.3)
  const peña = (X, s) => { const c = 46, i = Math.floor(X / c), f = X / c - i, a = suerte(i + s * 31), b = suerte(i + 1 + s * 31); return a + (b - a) * f }
  const altura = (X, s, alto) => alto * (0.35 + 0.65 * (suave(X, s) * (1 - p.pico) + peña(X, s) * p.pico))
  function lomas(X, s, alto, c) {
    g.fillStyle = c
    g.beginPath()
    g.moveTo(-10, S + 6)
    // Los puntos van atados al terreno y no a la pantalla: así las puntas de las peñas no tiemblan.
    for (let x = Math.floor((X - 10) / 11.5) * 11.5; x < X + w + 24; x += 11.5) g.lineTo(x - X, S - altura(x, s, alto))
    g.lineTo(w + 20, S + 6)
    g.fill()
  }

  const ovejita = (s) => en(0, 0, () => {
    raya([[-7, -8], [-7, 0]], col.fondo, 3); raya([[7, -8], [7, 0]], col.fondo, 3)
    discos([[-8, -12, 8], [0, -16, 9], [8, -13, 8], [0, -10, 8]], C)
    oval(15, -13, 6, 4.4, col.fondo, 0.5)
  }, s)
  const cipres = (s, c = col.fondo) => en(0, 0, () => { hoja(0, 0, 74, 19, -Math.PI / 2, c) }, s)
  const olivo = (s, c, c2) => en(0, 0, () => { raya([[0, 0], [-2, -16], [3, -30]], c2, 6); discos([[-13, -36, 14], [2, -46, 17], [16, -35, 13], [2, -32, 13]], c) }, s)
  const palma = (s, c) => en(0, 0, () => { raya([[0, 0], [3, -24], [1, -52]], c, 5); for (const a of [-2.9, -2.35, -1.57, -0.8, -0.25]) hoja(1, -52, 30, 7, a, c) }, s)
  const junco = (s, c) => en(0, 0, () => { for (const [x, a] of [[-8, 34], [0, 48], [9, 29]]) { raya([[x, 0], [x + 2, -a]], c, 2.6); raya([[x + 2, -a - 2], [x + 2.6, -a - 13]], c, 6.5) } hoja(3, 0, 34, 5, -1.1, c); hoja(-3, 0, 28, 5, -2.1, c) }, s)
  const seco = (s, c) => en(0, 0, () => { raya([[0, 0], [2, -30], [-3, -58]], c, 6); raya([[2, -28], [18, -48], [20, -62]], c, 3.6); raya([[0, -40], [-16, -54]], c, 3.2) }, s)
  const ojos = (n) => { if (Math.sin(t * 1.3 + n) > -0.86) { oval(-5, 0, 3, 2.3, '#fadb6a', 0.35); oval(5, 0, 3, 2.3, '#fadb6a', -0.35) } }
  const casita = (s, n) => en(0, 0, () => { caja(-17, -24, 34, 24, 2, col.nube); caja(-20, -28, 40, 5, 2, col.fondo); caja(-6, -15, 12, 15, [6, 6, 0, 0], n % 2 ? col.luz : col.fondo) }, s)
  const lampara = (x, y) => { disco(x, y, 13 + Math.sin(t * 5 + x) * 1.2, `${PAISAJES.mesa.borde}44`); hoja(x, y + 5, 15 + Math.sin(t * 9 + x) * 2, 5, -Math.PI / 2, '#ffd97a'); oval(x, y + 7, 7, 3.6, col.luz) }
  const barco = (s) => en(0, 0, () => { poli([[-26, -12], [26, -12], [17, 0], [-17, 0]], col.cosa); poli([[-2, -15], [-2, -56], [-24, -15]], '#ffffff'); poli([[3, -15], [3, -48], [20, -15]], '#ffc64a') }, s)
  const mesa = () => {
    raya([[-46, 0], [-46, -34]], col.fondo, 7); raya([[46, 0], [46, -34]], col.fondo, 7)
    caja(-64, -44, 128, 11, 4, col.fondo)
    poli([[-54, -44], [54, -44], [48, -22], [34, -30], [18, -21], [0, -30], [-18, -21], [-34, -30], [-48, -22]], '#fff6e3')
    oval(-24, -51, 17, 8, '#e2a052'); raya([[-31, -53], [-28, -49]], '#8a4a12', 2); raya([[-23, -55], [-20, -50]], '#8a4a12', 2)
    poli([[6, -68], [26, -68], [22, -56], [10, -56]], '#f4b942'); caja(14, -57, 4, 9, 0, '#f4b942'); caja(9, -48, 14, 4, 2, '#f4b942')
    // «Mi copa rebosa».
    oval(16, -68, 10, 3, '#8f1c3e'); const c = vuelta(t * 26, 22); disco(7, -66 + c, 2, '#8f1c3e'); disco(25, -66 + vuelta(c + 11, 22), 2, '#8f1c3e')
    lampara(46, -58); lampara(-52, -58)
  }

  const tienda = (s, n) => en(0, 0, () => { poli([[-26, 0], [0, -34], [26, 0]], n % 2 ? '#fff6e3' : col.luz); poli([[-7, 0], [0, -20], [7, 0]], col.fondo); raya([[-3, -38], [0, -33], [3, -38]], col.fondo, 2.4) }, s)
  const peñon = (s) => en(0, 0, () => { poli([[-22, 0], [-14, -20], [0, -31], [15, -18], [23, 0]], col.fondo) }, s)

  // Lo que hay sobre las lomas de cada paisaje.
  const ADORNO = {
    pasto: (n, s) => (n < 0.42 ? ovejita(s) : n < 0.75 ? olivo(s, col.fondo, col.fondo) : null),
    aguas: (n, s) => (n < 0.5 ? junco(s * 1.1, col.fondo) : n < 0.68 ? palma(s, col.fondo) : null),
    sendas: (n, s) => (n < 0.62 ? cipres(s * 1.1) : n < 0.8 ? olivo(s, col.fondo, col.fondo) : null),
    valle: (n, s) => (n < 0.4 ? seco(s, col.fondo) : null),
    mesa: (n, s, i) => (vuelta(i, 3) === 0 ? mesa() : n < 0.6 ? cipres(s, col.fondo) : null),
    casa: (n, s, i) => (n < 0.45 ? casita(s * 1.1, i) : n < 0.75 ? cipres(s) : ovejita(s)),
    desierto: (n, s) => (n < 0.3 ? peñon(s) : n < 0.45 ? seco(s * 0.8, col.fondo) : n < 0.6 ? palma(s, col.fondo) : null),
    montes: (n, s) => (n < 0.4 ? cipres(s * 0.9) : n < 0.6 ? ovejita(s) : n < 0.75 ? peñon(s) : null),
    cumbre: (n, s) => (n < 0.4 ? cipres(s * 0.9) : n < 0.6 ? peñon(s) : null),
    mar: (n, s) => (n < 0.3 ? estrellaDeMar(s) : n < 0.7 ? alga(s) : null),
    cielo: (n, s) => (n < 0.35 ? cipres(s * 0.8) : n < 0.6 ? peñon(s) : null),
    noche: (n, s) => (n < 0.35 ? olivo(s, col.fondo, col.fondo) : n < 0.6 ? cipres(s) : null),
    tormenta: (n, s) => (n < 0.55 ? junco(s * 1.1, col.fondo) : null),
    granate: (n, s, i) => (n < 0.5 ? cipres(s * 1.1) : n < 0.65 ? casita(s, i) : null),
    redil: (n, s) => (n < 0.7 ? ovejita(s) : olivo(s, col.fondo, col.fondo)),
    ciudad: (n, s, i) => (n < 0.6 ? casita(s * 1.3, i) : n < 0.85 ? palma(s * 1.1, col.fondo) : ovejita(s)),
  }
  const estrellaDeMar = (s) => astro(0, -7, 9 * s, 5, col.luz, -0.3, 0.45)
  const alga = (s) => { for (const [x, a] of [[-6, 30], [0, 44], [7, 26]]) { const m = Math.sin(t * 1.8 + x) * 5; g.strokeStyle = '#2eaa80'; g.lineWidth = 4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + m, (-a * s) / 2, x - m, -a * s); g.stroke() } }
  const adorno = (i, nombre) => ADORNO[nombre](suerte(i * 3.7), 0.75 + suerte(i * 1.3) * 0.5, i)

  // ── Lo que estorba
  const COSA = {
    piedra: (c) => { poli([[1, 0], [4, -15], [15, -26], [28, -23], [37, -9], [38, 0]], col.cosa); poli([[8, -14], [16, -22], [25, -20], [19, -13]], col.medio) },
    zarza: (c) => {
      const l = [[0, 0]]
      for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI, m = i % 2 ? 1.06 : 0.68; l.push([23 + Math.cos(a) * 24 * m, -Math.sin(a) * 33 * m - 1]) }
      poli([...l, [46, 0]], col.cosa)
      disco(15, -13, 3.4, col.luz); disco(28, -18, 3.4, col.luz); disco(33, -8, 3, col.luz)
    },
    tronco: () => { caja(0, -27, 58, 27, 13, col.cosa); raya([[18, -19], [42, -19]], col.medio, 2.6); raya([[24, -9], [48, -9]], col.medio, 2.6); disco(11, -13.5, 11, col.borde); g.strokeStyle = col.cosa; g.lineWidth = 2; g.beginPath(); g.arc(11, -13.5, 6, 0, TAU); g.stroke() },
    roca: () => { poli([[0, 0], [7, -28], [12, -23], [21, -52], [29, -30], [33, -34], [40, 0]], col.cosa); poli([[21, -52], [22, -8], [13, -22]], col.medio) },
    cantaro: () => {
      g.fillStyle = col.cosa; g.beginPath(); g.moveTo(9, -42); g.lineTo(21, -42); g.lineTo(20, -34); g.quadraticCurveTo(34, -25, 27, -8); g.quadraticCurveTo(24, 0, 20, 0); g.lineTo(10, 0); g.quadraticCurveTo(6, 0, 3, -8); g.quadraticCurveTo(-4, -25, 10, -34); g.fill()
      raya([[4, -20], [10, -15], [15, -20], [20, -15], [26, -20]], col.luz, 2.8)
    },
    cerca: () => { for (const x of [5, 20, 35]) { poli([[x - 4.5, 0], [x - 4.5, -34], [x, -41], [x + 4.5, -34], [x + 4.5, 0]], col.cosa) } raya([[-2, -27], [42, -27]], col.cosa, 5); raya([[-2, -13], [42, -13]], col.cosa, 5); raya([[1, -28], [39, -28]], col.luz, 1.6) },
    lobo: (c) => {
      const f = t * 13 + c.n
      for (const [x, o] of [[14, 0], [20, 2], [38, 3.4], [44, 5]]) raya([[x, -14], [x + Math.sin(f + o) * 8, -Math.max(0, Math.cos(f + o)) * 5 - 1]], col.cosa, 4.6)
      poli([[12, -27], [32, -31], [49, -26], [47, -12], [30, -10], [12, -12]], col.cosa)
      poli([[44, -26], [60, -32 + Math.sin(f) * 3], [62, -24 + Math.sin(f) * 3], [46, -17]], col.cosa)
      poli([[20, -30], [14, -34], [13, -43], [7, -36], [4, -40], [2, -31], [-9, -22], [-6, -18], [6, -18], [18, -16]], col.cosa)
    },
    rama: (c) => {
      raya([[36, 0], [32, -44], [38, -80]], col.medio, 13)
      g.globalAlpha = 0.25; raya([[36, 0], [32, -44], [38, -80]], col.cosa, 13); g.globalAlpha = 1
      const m = Math.sin(t * 1.6 + c.n) * 1.5
      discos([[10, -62 + m, 20], [31, -60 - m, 22], [51, -63 + m, 20], [18, -88, 24], [44, -90, 25], [31, -102, 20]], col.cosa)
      for (const [x, y] of [[8, -58], [30, -53], [50, -60], [22, -84], [46, -86]]) disco(x, y + m, 3.6, col.luz)
    },
    rodada: (c) => en(18, -17.5, () => { poli([[-18, -4], [-12, -14], [0, -18], [13, -13], [18, 1], [12, 14], [-2, 18], [-14, 11]], col.cosa); poli([[-10, -8], [1, -13], [9, -7], [-1, -2]], col.medio); raya([[-6, 7], [3, 9]], col.medio, 2.6) }, 1, c.x / 18),
    ola: (c) => {
      const m = Math.sin(t * 5 + c.n) * 2
      g.fillStyle = '#1f74b5'; g.beginPath(); g.moveTo(-14, 2); g.quadraticCurveTo(2, -4, 6, -20 + m); g.quadraticCurveTo(12, -42 + m, 36, -36 + m); g.quadraticCurveTo(24, -28, 32, -18); g.quadraticCurveTo(44, -3, 80, 2); g.fill()
      g.strokeStyle = '#eaf6ff'; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -20 + m); g.quadraticCurveTo(12, -40 + m, 35, -35 + m); g.stroke()
      disco(3, -30 + m, 2.6, '#eaf6ff'); disco(-5, -22 - m, 2, '#eaf6ff'); raya([[18, -11], [34, -7]], '#8fd0f5', 2.6)
    },
    coral: () => { for (const [x, a, d] of [[21, 40, 0], [10, 28, -6], [32, 30, 6]]) { raya([[21, 0], [x, -a * 0.5], [x + d, -a + 4]], '#c8324f', 8.5) } raya([[10, -14], [3, -22]], '#c8324f', 6.5); raya([[32, -16], [40, -22]], '#c8324f', 6.5); for (const [x, y] of [[21, -33], [5, -20], [37, -24], [21, -12]]) disco(x, y, 2, '#ffb59f') },
    arco: () => {
      // Dos pilares al fondo; lo que estorba es la piedra de arriba, que sigue hacia el cielo.
      g.globalAlpha = 0.45; caja(-8, -44, 12, 44, 0, col.cosa); caja(44, -44, 12, 44, 0, col.cosa); g.globalAlpha = 1
      poli([[-10, -250], [58, -250], [58, -38], [44, -38], [36, -47], [24, -50], [12, -47], [4, -38], [-10, -38]], col.cosa)
      for (let i = 0; i < 6; i++) { const y = -78 - i * 30; raya([[-5, y], [53, y]], col.medio, 1.8); raya([[i % 2 ? 14 : 32, y], [i % 2 ? 14 : 32, y + 26]], col.medio, 1.8) }
      caja(-15, -262, 78, 14, 3, col.cosa); disco(24, -62, 4.5, col.luz)
    },
    ave: (c) => {
      const a = Math.sin(t * 12 + c.n)
      en(22, -52, () => {
        for (const l of [-1, 1]) poli([[0, -4], [l * 13, -11 * a - 6], [l * 30, -15 * a], [l * 22, 1 - 7 * a], [l * 15, 6 - 5 * a], [l * 8, 5]], col.cosa)
        oval(0, 0, 7, 10, col.cosa); poli([[-6, -7], [-5, -15], [0, -9], [5, -15], [6, -7]], col.cosa)
      })
    },
  }
  function foso(c) {
    const a = COSAS[c.tipo].w, agua = c.tipo === 'arroyo'
    g.save()
    g.beginPath()
    if (agua) { g.moveTo(0, -3); g.quadraticCurveTo(6, 40, 26, 46); g.lineTo(a - 26, 46); g.quadraticCurveTo(a - 6, 40, a, -3) } else [[0, -3], [9, 30], [4, 62], [24, h], [a - 18, h], [a - 9, 70], [a - 14, 34], [a, -3]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
    g.clip()
    g.fillStyle = col.cielo; g.fillRect(0, -4, a, h)
    if (agua) {
      g.fillStyle = '#2f8fd0'; g.beginPath(); g.moveTo(-20, 60)
      for (let x = -20; x <= a + 20; x += 4) g.lineTo(x, 7 + Math.sin(x / 7 + t * 4) * 2.2)
      g.lineTo(a + 20, 60); g.fill()
      raya([[22 + Math.sin(t * 2) * 5, 19], [46 + Math.sin(t * 2) * 5, 19]], '#dff4ff', 2.6); raya([[50 - Math.sin(t * 2) * 5, 30], [66 - Math.sin(t * 2) * 5, 30]], '#dff4ff', 2.6)
    } else { g.fillStyle = '#05041a'; g.fillRect(0, 8, a, h) }
    g.restore()
  }

  // ── Lo que se recoge
  const rollo = (brillo = true) => {
    if (brillo) { astro(0, 0, 31 + Math.sin(t * 5) * 2, 10, '#ffd97a', t * 0.7, 0.62); disco(0, 0, 20, '#fff0c2') }
    caja(-11, -10, 22, 20, 1, '#fffdf4')
    raya([[-6, -4.5], [6, -4.5]], '#b98324', 1.8); raya([[-6, 0], [6, 0]], '#b98324', 1.8); raya([[-6, 4.5], [2, 4.5]], '#b98324', 1.8)
    for (const x of [-12, 12]) { caja(x - 3.5, -14, 7, 28, 3.5, '#c9861a'); caja(x - 1.5, -17, 3, 34, 1.5, '#8a5608') }
  }
  // Con el gancho hacia abajo, como lo tiende quien está arriba.
  const cayado = (largo, a = 6) => {
    // El largo se pierde hacia arriba: no cruza el texto y no se ve quién lo sostiene.
    const pinta = (c) => { if (largo < 100) return c; const d = g.createLinearGradient(0, -230, 0, -90); d.addColorStop(0, `${c}00`); d.addColorStop(1, c); return d }
    for (const [c, m] of [['#7a4a10', a + 3], [RULO, a]]) { g.strokeStyle = pinta(c); g.lineWidth = m; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, -Math.min(largo, 230)); g.lineTo(22, -24); g.arc(0, -24, 22, 0, Math.PI); g.lineTo(-22, -31); g.stroke() }
  }

  // ── Rulo
  function bola() {
    const l = []
    for (let i = 0; i < 8; i++) l.push([Math.cos((i / 8) * TAU) * 13, Math.sin((i / 8) * TAU) * 13, 8.5])
    discos(filo(l, 1.5), N)
    discos([...l, [0, 0, 16]], C)
    g.strokeStyle = RULO; g.lineWidth = 4.4; g.lineCap = 'round'; g.beginPath()
    for (let i = 0; i <= 50; i++) { const q = i / 50, a = q * 2.1 * TAU, r = 13 * (1 - q * 0.88); g.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
    g.stroke()
  }
  function cuerpo(e, { ojos: o = 'abiertos', parado = false, colgado = false } = {}) {
    const f = e.x / 15, aire = e.y > 1 || colgado
    const sube = aire || parado ? 0 : Math.abs(Math.sin(f)) * 2.4
    ;[[-15, 0], [-8, 2.1], [9, 3.3], [16, 5.2]].forEach(([x, d], i) => {
      let px, py
      if (colgado) { px = x + Math.sin(t * 3 + d) * 2; py = 1 } else if (parado) { px = x; py = 0 } else if (aire) { px = x + (i < 2 ? -9 : 9); py = -7 + (i % 2) * 3 } else { px = x + Math.sin(f + d) * 10; py = -Math.max(0, Math.cos(f + d)) * 8 }
      raya([[x, -18], [px, py - 3]], N, 6.4)
    })
    en(0, -sube, () => {
      const l = [[-27, -37, 7]]
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; l.push([Math.cos(a) * 19 - 1, -31 + Math.sin(a) * 11, 9.6]) }
      const bajo = l.map(([x, y, r]) => [x, y + 3, r])
      discos(filo([...l, ...bajo], 1.5), N)
      discos(bajo, '#e8d6ae')
      discos([...l, [-1, -32, 17]], C)
      const im = cara(o), q = colgado || parado ? 0 : Math.max(-0.2, Math.min(0.22, -e.vy / 3200))
      if (im.complete) en(19, -47, () => g.drawImage(im, -24, -23.5, 48, 47), 1, q)
    })
  }
  // Donde hay alas, se abren al planear.
  const alas = (abre) => { const m = Math.sin(t * 9) * 0.12 * abre; for (const [x, c, d] of [[-9, '#e8d6ae', 0.16], [-3, '#ffffff', 0]]) for (let i = 0; i < 4; i++) hoja(x, -40, (26 + i * 9) * (0.35 + 0.65 * abre), 6.5, Math.PI + 0.12 + (i * 0.26 + 0.1) * abre + m + d, c) }
  const cordero = (f, y) => en(0, -y, () => {
    for (const [x, d] of [[-8, 0], [-3, 2], [5, 3.3], [9, 5]]) raya([[x, -10], [x + (y > 1 ? (x < 0 ? -5 : 5) : Math.sin(f + d) * 6), y > 1 ? -4 : -Math.max(0, Math.cos(f + d)) * 5 - 1.6]], N, 3.8)
    const l = [[-11, -18, 7], [-3, -21, 8], [6, -19, 8], [0, -14, 8], [-16, -21, 4]]
    discos(filo(l, 1), N)
    discos(l, C)
    const im = cara('feliz', null)
    if (im.complete) g.drawImage(im, -1, -41, 27, 26.5)
  })

  function casa() {
    const pulso = 1 + Math.sin(t * 2) * 0.02
    // La luz sale de la casa, pero no pisa el suelo.
    g.save(); g.beginPath(); g.rect(-400, -h, 800, h - 3); g.clip()
    g.globalAlpha = 0.5
    astro(0, -46, 190 * pulso, 14, '#fff6d6', t * 0.12, 0.5)
    g.globalAlpha = 1
    disco(0, -46, 96 * pulso, '#fff1b0')
    g.restore()
    palma(1.7, col.cosa)
    en(-104, 0, () => palma(1.45, col.cosa)); en(104, 0, () => palma(1.6, col.cosa))
    caja(-78, -98, 156, 98, 3, '#fff6e3'); caja(-86, -108, 172, 13, 4, '#c8421e')
    caja(-34, -134, 68, 28, 3, '#fff6e3'); caja(-40, -142, 80, 11, 4, '#c8421e')
    caja(-31, -76, 62, 76, [31, 31, 0, 0], '#c8421e'); caja(-25, -69, 50, 69, [25, 25, 0, 0], '#ffd35c')
    for (const x of [-55, 55]) caja(x - 9, -72, 18, 24, [9, 9, 2, 2], '#ffc64a')
  }

  const resplandor = (y = -46) => {
    const pulso = 1 + Math.sin(t * 2) * 0.02
    g.save(); g.beginPath(); g.rect(-400, -h, 800, h - 3); g.clip()
    g.globalAlpha = 0.5; astro(0, y, 190 * pulso, 14, '#fff6d6', t * 0.12, 0.5); g.globalAlpha = 1
    disco(0, y, 96 * pulso, '#fff1b0'); g.restore()
  }
  const META = {
    casa,
    ciudad: () => {
      resplandor(-60)
      for (const [x, a, l] of [[-150, 96, 44], [-104, 134, 40], [104, 128, 42], [150, 92, 44]]) { caja(x - l / 2, -a, l, a, 2, '#fff6e3'); poli([[x - l / 2 - 5, -a], [x, -a - 26], [x + l / 2 + 5, -a]], '#e2a52e'); caja(x - 6, -a + 18, 12, 18, [6, 6, 0, 0], '#ffc64a') }
      caja(-84, -112, 168, 112, 0, '#fffdf4'); for (let x = -84; x < 80; x += 28) caja(x + 3, -126, 19, 17, 2, '#fffdf4')
      caja(-38, -88, 76, 88, [38, 38, 0, 0], '#e2a52e'); caja(-31, -80, 62, 80, [31, 31, 0, 0], '#fff1b0')
      for (const x of [-60, 60]) { disco(x, -66, 9, '#2aa9c9'); disco(x, -36, 9, '#ef6fae') }
    },
    tiendas: () => { resplandor(); en(-118, 0, () => tienda(2.1, 0)); en(112, 0, () => tienda(2.3, 1)); en(-66, 0, () => palma(1.5, col.cosa)); en(0, 0, () => tienda(3, 1)); poli([[-26, 0], [0, -72], [26, 0]], '#ffd35c'); en(172, 0, () => palma(1.5, col.cosa)) },
    puerto: () => {
      resplandor()
      // El faro y el barco, ya quieto.
      poli([[64, 0], [72, -132], [100, -132], [108, 0]], '#fff6e3'); poli([[68, -50], [70, -82], [102, -82], [104, -50]], '#c8421e'); caja(68, -152, 36, 21, 3, '#ffc64a'); poli([[62, -151], [86, -174], [110, -151]], '#c8421e')
      caja(-60, -84, 104, 84, 3, '#fff6e3'); poli([[-70, -82], [-8, -118], [54, -82]], '#c8421e'); caja(-26, -64, 52, 64, [26, 26, 0, 0], '#ffd35c')
      en(-126, Math.sin(t * 1.6) * 2, () => barco(1.5))
    },
    roca: () => {
      resplandor(-90)
      poli([[-150, 0], [-128, -34], [-88, -50], [92, -50], [132, -30], [152, 0]], col.cosa); poli([[-118, -32], [-84, -44], [-30, -44], [-52, -26]], col.medio)
      en(0, -48, () => en(0, 0, casa, 0.72))
      // Los escalones, desde el camino.
      for (let i = 0; i < 4; i++) caja(-30 + i * 3, -13 * (i + 1), 60 - i * 6, 14, 2, i % 2 ? '#e8d6ae' : '#fff6e3')
    },
    redil: () => {
      resplandor()
      for (const [x, y, s] of [[-92, -12, 1.5], [-58, -16, 1.3], [70, -14, 1.5], [104, -10, 1.3]]) en(x, y, () => ovejita(s))
      for (const x of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = 30 + suerte(i) * 8; caja(x * (42 + i * 13) - 7, -a, 15, a, 5, i % 2 ? '#d9b98a' : '#efd9ae') } raya([[x * 34, 0], [x * 34, -86]], '#7a4a10', 9) }
      raya([[-42, -86], [42, -86]], '#7a4a10', 9); en(0, -92, () => { g.rotate(Math.PI); cayado(44, 7) }, 0.8)
    },
  }

  // ── Papelitos: polvo, festejos y salpicones.
  function soltar(n, x, y, colores, fuerza = 200, arriba = 120) {
    if (quieto) n = Math.ceil(n / 4)
    for (let i = 0; i < n && papeles.length < 160; i++) { const a = Math.random() * TAU, v = fuerza * (0.3 + Math.random() * 0.7); papeles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - arriba, r: 2.5 + Math.random() * 4, a, va: (Math.random() - 0.5) * 14, c: colores[i % colores.length], v: 0.7 + Math.random() * 0.7 }) }
  }
  function papelitos(dt, corre) {
    papeles = papeles.filter((q) => (q.v -= dt) > 0)
    for (const q of papeles) {
      q.vy += 620 * dt; q.vx *= 1 - dt; q.x += (q.vx - corre) * dt; q.y += q.vy * dt; q.a += q.va * dt
      en(q.x, q.y, () => { g.fillStyle = q.c; g.fillRect(-q.r, -q.r * 0.6, q.r * 2, q.r * 1.2) }, Math.min(1, q.v * 3), q.a)
    }
  }

  function evento(tipo, e) {
    const x = RX, y = S - e.y
    if (tipo === 'salto' || tipo === 'pisa') soltar(4, x - 8, S - 2, [col.borde ?? '#fff'], 60, 50)
    if (tipo === 'vuelta') { giro = 1; soltar(6, x, y - 10, [C], 90, 0) }
    if (tipo === 'frase') soltar(16, x + 20, y - 40, ['#ffd97a', '#fffdf4', '#e2a52e'], 210, 130)
    if (tipo === 'cayado') soltar(12, x + 20, y - 40, [RULO, '#fff6e3'], 180, 120)
    if (tipo === 'verso' || tipo === 'llego') for (let i = 0; i < 3; i++) soltar(tipo === 'llego' ? 26 : 12, x + i * w * 0.24, S - 170 - i * 30, PAPELITOS, 260, 190)
    if (tipo === 'rescate') tiembla = 0.25
    if (tipo === 'cae') { tiembla = 0.4; soltar(14, x, y - 24, e.causa === 'arroyo' ? ['#2f8fd0', '#dff4ff'] : [C, col.cosa], 230, 160) }
  }

  // ── Un cuadro. verso: el paisaje que toca; dt 0 vuelve a dibujar sin avanzar.
  function cuadro(e, dt) {
    t += dt
    const lugar = paisajeDe(e), va = VALORES[lugar]
    if (!p) p = Object.fromEntries([...COLORES.map((c) => [c, [...va[c]]]), ...RASGOS.map((r) => [r, va[r]])])
    const q = 1 - Math.exp(-dt * 1.9)
    for (const c of COLORES) { for (let i = 0; i < 3; i++) p[c][i] += (va[c][i] - p[c][i]) * q; col[c] = `rgb(${p[c].map(Math.round)})` }
    for (const r of RASGOS) p[r] += (va[r] - p[r]) * q
    // Lo del fondo va a medio tono: lo oscuro es solo lo que estorba.
    col.fondo = `rgb(${p.medio.map((v, i) => Math.round(v * 0.5 + p.suelo[i] * 0.5))})`
    giro = Math.max(0, giro - dt * 2.4)
    tiembla = Math.max(0, tiembla - dt)
    const corre = e.fase === 'llego' ? 0 : e.v, X = e.x
    g.save()
    g.fillStyle = col.cielo; g.fillRect(0, 0, w, h)
    if (tiembla && !quieto) g.translate(Math.sin(t * 70) * tiembla * 12, Math.cos(t * 57) * tiembla * 8)

    // Cielo
    if (p.noche > 0.02) for (let i = 0; i < 34; i++) {
      const x = vuelta(suerte(i) * (w + 60) - X * 0.012, w + 60) - 30, y = suerte(i + 50) * (S - 120), r = (i % 4 ? 1.9 : 7) * (0.8 + 0.3 * Math.sin(t * 2 + i))
      g.globalAlpha = p.noche * (y < S * 0.52 ? 0.42 : 0.95) // detrás del texto, apenas
      i % 4 ? disco(x, y, r, col.tinta) : astro(x, y, r, 4, i % 8 ? col.tinta : col.sol, 0, 0.3)
    }
    g.globalAlpha = 1
    const sx = w * 0.74, sy = S - p.solY
    if (p.noche < 0.98) { g.globalAlpha = 0.28 * (1 - p.noche); disco(sx, sy, p.solR * 1.75 + Math.sin(t) * 2, col.sol); disco(sx, sy, p.solR * 1.35, col.sol); g.globalAlpha = 1 }
    disco(sx, sy, p.solR, col.sol)
    if (p.noche > 0.02) disco(sx + p.solR * 0.45, sy - p.solR * 0.28, p.solR * 0.86 * Math.min(1, p.noche * 1.1), col.cielo)
    // «Emprenderán vuelo como águilas»
    if (e.planea) for (let i = 0; i < 3; i++) en(vuelta(i * 170 + 80 - X * 0.08 + t * 12, w + 160) - 80, S - 300 + i * 46 + Math.sin(t + i * 2) * 9, () => { const a = Math.sin(t * 2.2 + i) * 5; g.fillStyle = col.fondo; g.beginPath(); g.moveTo(-34, -7 - a); g.quadraticCurveTo(-14, -13, 0, 0); g.quadraticCurveTo(14, -13, 34, -7 - a); g.quadraticCurveTo(14, -3, 5, 6); g.lineTo(0, 13); g.lineTo(-5, 6); g.quadraticCurveTo(-14, -3, -34, -7 - a); g.fill() }, 1 - i * 0.2)
    for (let i = 0; i < 3 + Math.round(p.nubes * 3); i++) en(vuelta(i * (w * 0.5 + 90) + 60 - X * 0.05 - t * 4, w * 1.5 + 270) - 90, S - 235 - ((i * 67) % 120), () => discos([[-26, 0, 13], [-6, -9, 19], [17, -4, 15], [32, 2, 10], [4, 3, 13]], col.nube), 0.9 + i * 0.15)

    lomas(X * 0.13, 1.7, p.lejosA, col.lejos)
    // «Las aguas como muro»: dos paños de mar, con sus peces, que se levantan al entrar.
    if (p.muros > 0.02) for (const [n, talla, c, v] of [[0, 330, '#17609c', 0.18], [1, 235, '#2482c6', 0.3]]) {
      const alto = talla * Math.min(1, S / 620) ** 1.6 // en una pantalla baja no llegan al texto
      const y0 = S - alto * p.muros, X0 = X * v
      g.fillStyle = c; g.beginPath(); g.moveTo(-10, S + 5)
      for (let x = -10; x <= w + 14; x += 7) g.lineTo(x, y0 + Math.sin((x + X0) / 26 + t * 1.4 + n) * 7 + Math.sin((x + X0) / 11 - t) * 3)
      g.lineTo(w + 14, S + 5); g.fill()
      g.strokeStyle = n ? '#dff4ff' : '#5fb2e6'; g.lineWidth = 5; g.beginPath()
      for (let x = -10; x <= w + 14; x += 7) g.lineTo(x, y0 + Math.sin((x + X0) / 26 + t * 1.4 + n) * 7 + Math.sin((x + X0) / 11 - t) * 3)
      g.stroke()
      for (let i = 0; i < 6; i++) { const f = suerte(i + n * 9 + 2), d = i % 2 ? 1 : -1; en(vuelta(f * (w + 80) - X0 + t * 14 * d * (0.6 + f), w + 80) - 40, S - 50 - suerte(i + n * 5) * (alto - 95) * p.muros + Math.sin(t * 2 + i) * 4, () => { g.scale(d, 1); const k = n ? ['#ffc64a', '#ff8a5c'][i % 2] : '#4a9bd4'; hoja(-13, 0, 26, 9, 0, k); poli([[-10, 0], [-20, -6 + Math.sin(t * 9 + i) * 2], [-20, 6 + Math.sin(t * 9 + i) * 2]], k); if (n) disco(7, -1.4, 1.5, N) }) }
    }
    // «Junto a aguas de reposo»
    if (p.agua > 0.02) {
      const y = S - 50 * p.agua
      g.fillStyle = p.lluvia > 0.5 ? '#2b5f85' : '#3b8fd4'; g.beginPath(); g.moveTo(-5, S + 5)
      for (let x = -5; x <= w + 10; x += 6) g.lineTo(x, y + Math.sin((x + X * 0.25) / (13 + p.lluvia * 12) + t * (1 + p.lluvia * 2)) * (1.6 + p.lluvia * 7))
      g.lineTo(w + 10, S + 5); g.fill()
      if (e.meta === 'puerto' && e.casa === null) en(w * 0.72, y + 4 + Math.sin(t * (1 + p.lluvia * 2)) * (2 + p.lluvia * 7), () => { g.rotate(Math.sin(t * (1 + p.lluvia * 1.6)) * (0.03 + p.lluvia * 0.2)); barco(1.15) })
      for (let i = 0; i < 9; i++) { const x = vuelta(suerte(i + 9) * (w + 120) - X * 0.25, w + 120) - 60, l = 12 + suerte(i) * 26 + Math.sin(t * 1.5 + i) * 5; raya([[x, y + 9 + (i % 4) * 10], [x + l, y + 9 + (i % 4) * 10]], i % 3 ? '#8fd0f5' : '#ffffff', 2.8) }
    }
    const medioA = p.medioA * (1 - p.agua * 0.86), X2 = X * 0.42
    lomas(X2, 4.1, medioA, col.medio)
    for (let i = Math.floor((X2 - 80) / 104); i * 104 < X2 + w + 80; i++) {
      const x = i * 104 + suerte(i) * 40
      en(x - X2, S - altura(x, 4.1, medioA) + 4, () => adorno(i, lugar))
    }

    // El suelo, con su borde de color
    g.fillStyle = col.suelo; g.fillRect(-20, S, w + 40, h - S + 20)
    g.fillStyle = col.borde; g.fillRect(-20, S - 2, w + 40, 7)
    for (let i = Math.floor((X - RX) / 47); i * 47 < X + w; i++) {
      const x = i * 47 - X + RX, y = S + 24 + suerte(i + 3) * Math.max(20, h - S - 46), n = suerte(i)
      g.globalAlpha = 0.3
      n < 0.5 ? oval(x, y, 3 + n * 9, 2.4, col.borde) : raya([[x, y], [x + 8 + n * 14, y]], col.borde, 2.6)
      g.globalAlpha = 1
      if (n > 0.62) { hoja(x, S + 1, 11 + n * 5, 3.4, -1.9, col.borde); hoja(x, S + 1, 14, 3.4, -1.3, col.borde) }
    }

    if (e.casa !== null) en(e.casa - X + RX, S + 1, META[e.meta])
    const pone = (c, hacer) => { const x = c.x - X + RX; if (x > -140 && x < w + 120) en(x, S, hacer) }
    for (const c of e.cosas) if (COSAS[c.tipo]) pone(c, () => (COSAS[c.tipo].foso ? foso(c) : COSA[c.tipo](c)))

    // Los que lo siguen
    if (dt) { estela.push([X, e.y]); if (estela.length > 110) estela.shift() }
    junto += (e.siguen - junto) * (1 - Math.exp(-dt * 1.6))
    if (junto > 0.02) for (let i = 0; i < Math.ceil(junto - 0.02); i++) { const d = 48 + i * 32, falta = Math.max(0, 1 - Math.max(0, junto - i)); const pas = estela.findLast((s) => s[0] <= X - d) ?? [0, 0]; en(RX - d - falta * 170, S, () => cordero(X / 9 + d, e.fase === 'llego' ? Math.max(0, Math.sin(t * 7 + d)) * 9 : pas[1])) }

    // Rulo, su sombra y, si hace falta, el cayado
    g.globalAlpha = 0.24; if (e.y >= 0) oval(RX, S + 3, 25 - Math.min(14, e.y / 14), 4, '#000'); g.globalAlpha = 1
    let y = S - e.y, cuelga = false, gancho = null, r = 0
    if (e.fase === 'cae') {
      r = e.t < 0.95 ? Math.min(1, e.t * 2.6) * 1.35 : 0
      const baja = Math.min(1, Math.max(0, (e.t - 0.55) / 0.45)), sube = Math.min(1, Math.max(0, (e.t - 1.05) / 0.8)), s = 1 - (1 - sube) ** 3
      cuelga = e.t > 0.95
      y -= s * (74 - Math.min(0, e.y))
      gancho = -(1 - baja) * (S + 60)
      if (cuelga && !quieto) r = Math.sin(t * 2.2) * 0.1 * s
    } else if (e.rescate) { gancho = 0; cuelga = true; r = Math.sin(t * 6) * 0.08 }
    else if (e.inmune && !e.rescate) g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 26)
    if (e.fase === 'llego') y -= Math.max(0, Math.sin(t * 6)) * 13
    en(RX, y, () => {
      if (e.rueda) en(0, -21, bola, 1, X / 20)
      else if (giro && !e.planeando) en(0, -30, bola, 1.05, (1 - giro) * TAU * 1.0 + X / 60)
      else if (e.fase === 'cae' && !cuelga) en(0, -16, () => en(0, 24, () => cuerpo(e, { ojos: 'dormida', parado: true })), 1, r)
      else {
        const a = e.pisa ? 1 - Math.sin((e.pisa / 0.16) * Math.PI) * 0.13 : e.y > 1 && !cuelga ? 1 + Math.min(0.1, Math.abs(e.vy) / 7000) : 1
        g.rotate(cuelga ? r : 0)
        g.scale(2 - a, a)
        if (e.planeando) alas(1)
        cuerpo(e, { ojos: cuelga || e.fase === 'llego' || e.espera > 1 ? 'feliz' : 'abiertos', colgado: cuelga, parado: e.fase === 'llego' })
      }
      if (gancho !== null) en(0, gancho, () => cayado(h + 100))
    })
    g.globalAlpha = 1

    // «Aunque ande en valle de sombra»: la luz va con él.
    const claro = e.luz ? (e.frases.slice(0, e.verso).reduce((a, b) => a + b, 0) + e.frase) * 14 + 14 : 0
    luzR += (claro - luzR) * q
    if (p.sombra > 0.02) for (const [i, R] of [112, 158, 212].entries()) {
      g.fillStyle = `rgba(6,5,28,${0.25 * p.sombra})`
      g.beginPath(); g.rect(-20, -20, w + 40, h + 40); g.arc(RX + 34, S - 36 - e.y * 0.5, R + Math.sin(t * 2.4 + i) * 4 + Math.max(0, 1 - p.sombra) * 300 + luzR, 0, TAU, true); g.closePath(); g.moveTo(sx + p.solR * (1.5 + i * 0.5), sy); g.arc(sx, sy, p.solR * (1.5 + i * 0.5), 0, TAU, true); g.fill('evenodd')
    }
    // Lo que se ve en lo oscuro: los ojos de lejos, los de cerca y lo que hay que recoger.
    if (['valle', 'mesa', 'noche', 'redil'].includes(lugar)) for (let i = Math.floor((X2 - 40) / 130); i * 130 < X2 + w + 40; i++) if (suerte(i + 77) < 0.5) { const x = i * 130 + 60; g.globalAlpha = 0.85; en(x - X2, S - altura(x, 4.1, medioA) + 20, () => ojos(i * 2)); g.globalAlpha = 1 }
    for (const c of e.cosas) {
      if (c.tipo === 'lobo') pone(c, () => { oval(3, -29, 3.4, 2.4, '#fadb6a', 0.3) })
      if (c.tipo === 'ave') pone(c, () => { disco(19, -58, 1.9, '#fadb6a'); disco(25, -58, 1.9, '#fadb6a') })
      if (c.tipo === 'rollo') en(c.x - X + RX, S - c.y + Math.sin(t * 3.4) * 4, () => rollo())
      if (c.tipo === 'cayado') en(c.x - X + RX, S - c.y + Math.sin(t * 3.4) * 4, () => { astro(0, 0, 36, 10, `${C}cc`, t * 0.6, 0.7); en(3, -6, () => { g.rotate(Math.PI); cayado(52, 9) }, 0.52) })
    }

    // El aire: semillas, hojas, chispas
    g.globalAlpha = 0.75
    if (!quieto) for (let i = 0; i < 13; i++) {
      const v = 0.5 + suerte(i + 20), x = vuelta(suerte(i) * w - X * 0.55 * v - t * 16 * v, w + 40) - 20, z = vuelta(suerte(i + 40) * 260 + t * 13 * v * (lugar === 'mesa' || lugar === 'noche' ? -1 : 1), 260)
      p.noche > 0.5 ? disco(x, S - 250 + z, 1.4 + v, col.aire) : hoja(x, S - 250 + z, 8 + v * 3, 2.6, t * v + i, col.aire)
    }
    g.globalAlpha = 1
    if (p.lluvia > 0.02) { g.globalAlpha = 0.5 * p.lluvia; for (let i = 0; i < (quieto ? 14 : 46); i++) { const v = 0.7 + suerte(i + 5) * 0.6, x = vuelta(suerte(i) * (w + 60) - t * 210 * v - X * 0.6, w + 60) - 20, z = vuelta(suerte(i + 60) * S + (quieto ? 0 : t * 760 * v), S); raya([[x, z], [x - 5, z + 17 * v]], col.aire, 1.8) } g.globalAlpha = 1 }
    papelitos(dt, corre)
    // Al frente, muy cerca, pasan unas hojas grandes.
    if (!quieto) for (let i = Math.floor((X * 1.5) / 560); i * 560 < X * 1.5 + w + 200; i++) { const x = i * 560 + suerte(i) * 200 - X * 1.5; for (const [d, l, a] of [[0, 92, -1.9], [8, 116, -1.5], [18, 84, -1.1]]) hoja(x + d, h + 12, l * Math.min(1, (h - S) / 150), 13, a, col.cosa) }
    g.restore()
  }

  // nuevo: otro camino, así que el paisaje cambia de una vez.
  return { medir, cuadro, evento, limpiar: (nuevo) => { papeles = []; estela = []; giro = 0; junto = 0; if (nuevo) p = null } }
}
