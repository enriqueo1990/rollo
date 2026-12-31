// Lo que cada persona pega sobre su tarjeta: stickers dibujados aquí, emojis y palabras.
// Van dentro de la receta, 8 letras cada uno: qué es (2), dónde (2 + 2), tamaño (1) y giro (1), en base 36.
// Las listas solo crecen por el final: una tarjeta ya enviada apunta a su lugar en ellas.
import { circulo, elipse, estrella, hoja, linea, oveja, trazo } from './trazos.js'
import { STICKERS as RULOS, archivoDe } from '../datos/stickers.js'

export const MAXIMO = 12
const [rojo, amarillo, naranja, azul, celeste, verde, lila, rosa, crema, cafe, noche] =
  ['#d3203f', '#f7c948', '#e88b0c', '#1f7fa8', '#8fd3ee', '#2e9a74', '#8a66dd', '#ef6fae', '#fff1c4', '#8a5a2b', '#14202e']
const alrededor = (n, f) => Array.from({ length: n }, (_, i) => f((Math.PI * 2 * i) / n)).join('')

export const STICKERS = [
  ['Corazón', trazo('M50 88C50 88 10 64 10 36A21 21 0 0 1 50 27A21 21 0 0 1 90 36C90 64 50 88 50 88Z', rojo)],
  ['Sol', estrella(50, 50, 47, amarillo, 12) + circulo(50, 50, 24, naranja)],
  ['Estrella', trazo('M50 6L63 36L95 39L71 61L78 93L50 76L22 93L29 61L5 39L37 36Z', amarillo)],
  ['Paloma', trazo('M12 50C26 40 44 46 54 52C62 38 74 34 84 41L95 46L84 50C82 68 66 78 46 76L10 86L27 69C19 64 14 58 12 50Z', celeste) + trazo('M38 60C30 38 40 18 58 8C66 26 66 46 58 64Z', azul) + circulo(79, 45, 2.6, noche)],
  ['Corona', trazo('M14 80L8 30L31 50L50 18L69 50L92 30L86 80Z', amarillo) + trazo('M14 70H86V83H14Z', naranja) + circulo(50, 58, 5, rojo) + circulo(29, 62, 4, azul) + circulo(71, 62, 4, azul)],
  ['Flor', alrededor(6, (a) => circulo(50 + Math.cos(a) * 25, 50 + Math.sin(a) * 25, 17, rosa)) + circulo(50, 50, 15, amarillo)],
  ['Pez', trazo('M8 50C26 22 58 22 77 46L94 28V72L77 54C58 78 26 78 8 50Z', azul) + linea('M42 34C50 44 50 56 42 66', celeste, 5) + circulo(26, 46, 4, noche)],
  ['Rama de olivo', linea('M20 88C40 66 58 44 74 14', cafe, 5) + hoja(34, 72, 34, 15, 190, verde) + hoja(42, 62, 34, 15, 10, verde) + hoja(52, 48, 32, 14, 200, verde) + hoja(60, 38, 30, 14, 15, verde) + hoja(72, 18, 26, 12, 290, verde)],
  ['Vela', trazo('M34 44H66V88H34Z', crema) + trazo('M34 60C42 68 50 54 66 62V44H34Z', '#ffe08a') + trazo('M50 6C66 22 63 38 50 40C37 38 34 22 50 6Z', naranja) + trazo('M50 20C57 28 56 36 50 37C44 36 43 28 50 20Z', amarillo) + trazo('M24 84H76V93H24Z', cafe)],
  ['Arcoíris', [[rojo, 40], [amarillo, 30], [verde, 20], [azul, 10]].map(([c, r]) => linea(`M${50 - r} 72A${r} ${r} 0 0 1 ${50 + r} 72`, c, 9)).join('') + circulo(10, 76, 10, celeste) + circulo(22, 78, 8, celeste) + circulo(90, 76, 10, celeste) + circulo(78, 78, 8, celeste)],
  ['Oveja', oveja(43, 50, 1.5, crema, noche, 1)],
  ['Nube', circulo(28, 60, 18, celeste) + circulo(48, 44, 24, celeste) + circulo(72, 56, 20, celeste) + trazo('M28 56H72V78H28Z', celeste)],
  ['Cruz', trazo('M41 6H59V32H84V50H59V94H41V50H16V32H41Z', cafe)],
  ['Biblia', trazo('M6 26H94V84H6Z', rojo) + trazo('M50 26C38 16 22 16 11 20V76C24 72 38 72 50 80Z', crema) + trazo('M50 26C62 16 78 16 89 20V76C76 72 62 72 50 80Z', '#ffffff') + linea('M20 34C28 32 36 33 42 36M20 46C28 44 36 45 42 48M58 36C64 33 72 32 80 34M58 48C64 45 72 44 80 46', cafe, 3)],
  ['Ancla', linea('M50 30V86M30 42H70M14 58C16 78 32 86 50 86C68 86 84 78 86 58', azul, 9) + linea('M50 10A9 9 0 1 1 49.9 10', azul, 7)],
  ['Luna', trazo('M62 8A43 43 0 1 0 90 66A36 36 0 0 1 62 8Z', lila) + estrella(74, 34, 11, amarillo, 5)],
  ['Brillos', estrella(38, 42, 34, amarillo, 4) + estrella(76, 70, 20, amarillo, 4) + estrella(78, 22, 14, amarillo, 4)],
  ['Mariposa', elipse(28, 36, 22, 17, rosa, 25) + elipse(72, 36, 22, 17, rosa, -25) + elipse(32, 68, 16, 13, lila, -25) + elipse(68, 68, 16, 13, lila, 25) + linea('M50 28V78', noche, 6) + linea('M50 28C46 16 40 12 35 12M50 28C54 16 60 12 65 12', noche, 3)],
  ['Cinta', trazo('M2 38H98V62H2Z', rosa) + [12, 34, 56, 78].map((x) => trazo(`M${x} 38H${x + 9}L${x + 1} 62H${x - 8}Z`, crema)).join('')],
  ...RULOS.map(([g, n]) => [`Rulo: ${n}`, null, archivoDe(g), g]), // los mismos del chat; ya traen su borde
]
// En qué orden se ofrecen: Rulo primero. El lugar en la lista (que es lo que viaja) no cambia.
export const ORDEN_STICKERS = STICKERS.map((_, i) => i).sort((a, b) => STICKERS[b][0].startsWith('Rulo: ') - STICKERS[a][0].startsWith('Rulo: '))

export const EMOJIS = ['😍', '🥹', '😭', '😂', '😊', '😇', '🥰', '😎', '🤗', '😌', '🥳', '😮', '🤔', '😴', '🫶', '🙌', '🙏', '👏', '💪', '👑', '❤️', '🧡', '💛', '💚', '💙', '💜', '🩷', '💖', '💯', '✨', '🔥', '⭐', '🌈', '☀️', '🌙', '⚡',
  '🌸', '🌻', '🌷', '🌿', '🍀', '🌊', '⛰️', '🦋', '🐑', '🦁', '🕊️', '🐶', '🐱', '🐻', '🍓', '🍞', '🍇', '🍕', '🧁', '🎉', '🎈', '🎁', '🎀', '🎵', '🎧', '⚽', '🏀', '🎨', '📖', '✏️', '🕯️', '⚓', '🚀', '💌', '💎', '✝️']

export const PALABRAS = [
  ['Amén', rojo], ['No temas', azul], ['Dios es fiel', verde], ['Gracias, Dios', lila], ['Para ti', rosa], ['Te quiero', rojo],
  ['Hoy sí', naranja], ['Dios contigo', azul], ['Oro por ti', lila], ['Justo hoy', verde], ['Mi favorito', noche], ['¡Vamos!', naranja],
]

const de36 = (n, largo) => Math.round(n).toString(36).padStart(largo, '0')
const LUGAR = 1295 // zz
const entre = (n, a, b) => Math.min(b, Math.max(a, n))
export const ladoDe = (t) => 90 + t * 16 // en una tarjeta de 1080 de ancho

// Los stickers y los emojis ocupan dos letras de lista: entran 72 de cada uno.
export const idSticker = (i) => `${'sr'[Math.floor(i / 36)]}${de36(i % 36, 1)}`
// Con qué nombre se cuenta cuánto lo usa: Rulo suma lo mismo desde el chat que desde una tarjeta.
export const claveDe = (i) => STICKERS[i][3] ?? idSticker(i)
export const idEmoji = (i) => `${'ef'[Math.floor(i / 36)]}${de36(i % 36, 1)}`
export const idPalabra = (i) => `p${de36(i, 1)}`

// Lo que cada uno escribe: pocas y cortas. Viajan aparte, al final de la receta, y el sticker (t0, t1) dice cuál es.
export const MAX_FRASES = 2
export const LARGO_FRASE = 24
export const COLORES_FRASE = [rojo, azul, verde, lila, naranja, noche]
export const idFrase = (i) => `t${i}`
export const limpiarFrase = (t) => [...String(t).replace(/[\p{Cc}\s]+/gu, ' ').trim()].slice(0, LARGO_FRASE).join('').trim()
const a64 = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const de64 = (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))
export const frasesATexto = (frases = []) => frases.slice(0, MAX_FRASES).map(([c, t]) => `.~${c}${a64(t)}`).join('')
export function frasesDe(trozos = []) {
  const l = []
  for (const s of trozos.slice(0, MAX_FRASES)) {
    if (!/^~[0-5][A-Za-z0-9_-]{2,128}$/.test(s)) return []
    try { const t = limpiarFrase(de64(s.slice(2))); if (!t) return []; l.push([+s[1], t]) } catch { return [] }
  }
  return l
}

export function queEs(id, frases = []) {
  const n = parseInt(id[1], 36)
  if (id[0] === 't') return frases[n] && { tipo: 'palabra', nombre: frases[n][1], color: COLORES_FRASE[frases[n][0]] ?? noche, propia: true }
  if ('sr'.includes(id[0])) { const s = STICKERS['sr'.indexOf(id[0]) * 36 + n]; return s && { tipo: 'sticker', nombre: s[0], svg: s[1], archivo: s[2], clave: s[3] ?? id } }
  if (id[0] === 'p') return PALABRAS[n] && { tipo: 'palabra', nombre: PALABRAS[n][0], color: PALABRAS[n][1] }
  const e = 'ef'.includes(id[0]) && EMOJIS['ef'.indexOf(id[0]) * 36 + n]
  return e ? { tipo: 'emoji', nombre: e } : undefined
}

export const aTexto = (adornos) => adornos.slice(0, MAXIMO).map(({ id, x, y, t, g }) =>
  id + de36(entre(x, 0, 1) * LUGAR, 2) + de36(entre(y, 0, 1) * LUGAR, 2) + de36(entre(t, 0, 35), 1) + de36(((Math.round(g / 10) % 36) + 36) % 36, 1)).join('')

// Lo que no se entiende (de una versión más nueva, o dañado) se salta.
export function deTexto(s, frases) {
  if (!s || !/^([a-z0-9]{8}){1,12}$/.test(s)) return []
  return s.match(/.{8}/g).map((a) => ({
    id: a.slice(0, 2), x: parseInt(a.slice(2, 4), 36) / LUGAR, y: parseInt(a.slice(4, 6), 36) / LUGAR, t: parseInt(a[6], 36), g: parseInt(a[7], 36) * 10,
  })).filter((a) => queEs(a.id, frases))
}

// El borde blanco de los stickers de papel: el mismo dibujo, más gordo y en blanco, por debajo. Y una sombra leve, que los despega del fondo.
const borde = (svg) => svg.includes('<filter') ? '' : svg
  .replace(/stroke="#[^"]+" stroke-width="([\d.]+)"/g, (_, g) => `stroke="#fff" stroke-width="${+g + 12}"`)
  .replace(/fill="#[^"]+"/g, 'fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"')
export const svgDe = (svg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 120 120" width="480" height="480"><filter id="sombra-sticker" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.5" flood-color="#0a1420" flood-opacity=".3"/></filter><g filter="url(#sombra-sticker)">${borde(svg)}${svg}</g></svg>`

export const imagenDe = (svg) => cargar(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
function cargar(ruta) {
  return new Promise((ok, mal) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => mal(new Error('No se pudo dibujar'))
    img.src = ruta
  })
}

// El mismo dibujo en el editor, en la historia, en el chat y en la imagen que sale de la app.
export async function dibujarAdorno(id, lado, frases) {
  const q = queEs(id, frases)
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  if (q.tipo === 'palabra') {
    const px = lado * 0.3
    const letra = `800 ${px}px "Alegreya Sans", "Trebuchet MS", sans-serif`
    await document.fonts.load(letra)
    ctx.font = letra
    const b = px * 0.14
    c.width = Math.ceil(ctx.measureText(q.nombre).width + px * 1.1 + b * 2)
    c.height = Math.ceil(px * 1.55 + b * 2)
    const pastilla = (m, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(m, m, c.width - m * 2, c.height - m * 2, px * 0.42); ctx.fill() }
    pastilla(0, '#fff')
    pastilla(b, q.color)
    ctx.font = letra
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(q.nombre, c.width / 2, c.height / 2 + px * 0.29)
    return c
  }
  c.width = c.height = Math.ceil(lado)
  if (q.archivo) ctx.drawImage(await cargar(q.archivo), lado * 0.04, lado * 0.04, lado * 0.92, lado * 0.92)
  else if (q.tipo === 'sticker') ctx.drawImage(await imagenDe(svgDe(q.svg)), 0, 0, lado, lado)
  else {
    ctx.font = `${lado * 0.78}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(q.nombre, lado / 2, lado * 0.54)
  }
  return c
}
