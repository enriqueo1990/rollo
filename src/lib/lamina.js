// Dibuja en un canvas la misma tarjeta que se ve en pantalla, con el versículo completo.
import { arte } from './arte.js'

export const FORMATOS = {
  historia: { nombre: 'Historia', W: 1080, H: 1920, arriba: 250, arte: 0.4 },
  publicacion: { nombre: 'Publicación', W: 1080, H: 1350, arriba: 96, arte: 0.36 },
}
const MARGEN = 84
const letra = (peso, px) => `${peso} ${px}px "Alegreya Sans", "Trebuchet MS", sans-serif`

function renglones(ctx, texto, ancho) {
  const salida = []
  let actual = ''
  for (const w of texto.split(/\s+/)) {
    const prueba = actual ? `${actual} ${w}` : w
    if (actual && ctx.measureText(prueba).width > ancho) { salida.push(actual); actual = w } else actual = prueba
  }
  return [...salida, actual]
}

function imagenDe(svg) {
  return new Promise((ok, mal) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => mal(new Error('No se pudo dibujar el paisaje'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

export async function dibujarLamina({ texto, titulo, subtitulo, sello, paleta, motivo, semilla }, formato) {
  const { W, H, arriba, arte: parte } = FORMATOS[formato]
  const lienzo = document.createElement('canvas')
  lienzo.width = W
  lienzo.height = H
  const ctx = lienzo.getContext('2d')
  await Promise.all([500, 700, 800].map((p) => document.fonts.load(letra(p, 40))))

  ctx.fillStyle = paleta.campo
  ctx.fillRect(0, 0, W, H)
  // Bajo el paisaje queda una franja de suelo para la firma.
  const suelo = 56
  ctx.fillStyle = paleta.hondo
  ctx.fillRect(0, H - suelo - 2, W, suelo + 2)
  const alto = Math.round(H * parte) - suelo
  const ancho = Math.round((W / alto) * 360)
  const aire = 60 // algunos dibujos asoman por encima de su marco
  const altoTotal = Math.round((alto * (360 + aire)) / 360)
  const img = await imagenDe(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${altoTotal}" viewBox="0 ${-aire} ${ancho} ${360 + aire}" preserveAspectRatio="none">${arte(motivo, paleta, semilla, ancho)}</svg>`,
  )
  ctx.drawImage(img, 0, H - suelo - altoTotal, W, altoTotal)

  // Encabezado: sello, referencia y versión
  const r = 58
  ctx.fillStyle = paleta.hondo
  ctx.beginPath()
  ctx.arc(MARGEN + r, arriba + r, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = letra(800, 42)
  ctx.fillText(sello, MARGEN + r, arriba + r + 2)
  ctx.fillStyle = paleta.tinta
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = letra(800, 54)
  ctx.fillText(titulo, MARGEN + r * 2 + 28, arriba + 54)
  ctx.font = letra(500, 38)
  ctx.fillText(subtitulo, MARGEN + r * 2 + 28, arriba + 102)

  // Versículo: el cuerpo más grande que quepa sobre el paisaje
  const y0 = arriba + r * 2 + 44
  const sitio = H - suelo - alto - y0 - 10
  let px = 124
  let lineas
  do {
    px -= 2
    ctx.font = letra(800, px)
    lineas = renglones(ctx, texto, W - MARGEN * 2)
  } while (px > 30 && (lineas.length * px * 1.08 > sitio || lineas.some((l) => ctx.measureText(l).width > W - MARGEN * 2)))
  lineas.forEach((l, i) => ctx.fillText(l, MARGEN, y0 + px * 0.86 + i * px * 1.08))

  ctx.fillStyle = '#fff'
  ctx.font = letra(700, 36)
  ctx.textAlign = 'center'
  ctx.fillText('Rollo', W / 2, H - 30)

  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo crear la imagen'))), 'image/png'))
}
