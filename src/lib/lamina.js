// Dibuja en un canvas la misma tarjeta que se ve en pantalla, con el texto completo.
import { arte } from './arte.js'
import { CITA } from '../datos/citas.js'
import { LIBRO } from '../datos/libros.js'
import { VERSIONES } from './biblia.js'
import { leerRef, nombreRef } from './ref.js'

// Lo que va escrito alrededor del texto.
export function rotulos(ref, version) {
  const cita = CITA[ref]
  return {
    pregunta: cita?.pregunta, titulo: cita?.autor ?? nombreRef(ref),
    subtitulo: cita?.detalle ?? VERSIONES[version].nombre, sello: cita ? null : LIBRO[leerRef(ref).libro].abrev,
  }
}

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

export async function dibujarLamina({ pregunta, texto, titulo, subtitulo, sello, paleta, motivo, semilla }, formato, escala = 1) {
  const { W, H, arriba, arte: parte } = FORMATOS[formato]
  const lienzo = document.createElement('canvas')
  lienzo.width = W
  lienzo.height = H
  const ctx = lienzo.getContext('2d')
  await Promise.all([500, 700, 800].map((p) => document.fonts.load(letra(p, 40))))

  ctx.fillStyle = paleta.campo
  ctx.fillRect(0, 0, W, H)
  // Bajo el paisaje queda una franja de suelo para la firma.
  const suelo = 88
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
  const x = sello ? MARGEN + r * 2 + 28 : MARGEN
  if (sello) {
    ctx.fillStyle = paleta.hondo
    ctx.beginPath()
    ctx.arc(MARGEN + r, arriba + r, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = letra(800, 42)
    ctx.fillText(sello, MARGEN + r, arriba + r + 2)
  }
  ctx.fillStyle = paleta.tinta
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = letra(800, 54)
  ctx.fillText(titulo, x, arriba + 54)
  ctx.font = letra(500, 38)
  ctx.fillText(subtitulo, x, arriba + 102)

  // Texto: el cuerpo más grande que quepa sobre el paisaje. La pregunta va en negrita, aparte.
  const y0 = arriba + r * 2 + 44
  const sitio = H - suelo - alto - y0 - 10
  const partes = pregunta ? [[pregunta, 800], [texto, 500]] : [[texto, sello ? 800 : 500]]
  const util = W - MARGEN * 2
  // Los cuerpos con los que el texto no entra ni repartido sin huecos se saltan sin medir renglón por renglón.
  const minimo = partes.map(([t, peso]) => {
    ctx.font = letra(peso, 100)
    return [ctx.measureText(t.replace(/\s+/g, ' ')).width * 0.0098, ctx.measureText(' ').width / 100]
  })
  const sobra = (c) => minimo.reduce((n, [largo, hueco]) => n + Math.ceil(((largo + hueco) * c) / (util + hueco * c)), 0) * c * 1.08 > sitio
  let px = 124
  while (px > 32 && sobra(px - 2)) px -= 2
  let filas
  let cabe
  do {
    px -= 2
    let y = 0
    cabe = true
    filas = partes.flatMap(([t, peso], i) => {
      ctx.font = letra(peso, px)
      if (i) y += px * 0.4
      return renglones(ctx, t, util).map((l) => {
        if (ctx.measureText(l).width > util) cabe = false
        const fila = { l, peso, y }
        y += px * 1.08
        return fila
      })
    })
    if (y > sitio) cabe = false
  } while (px > 30 && !cabe)
  for (const { l, peso, y } of filas) {
    ctx.font = letra(peso, px)
    ctx.fillText(l, MARGEN, y0 + px * 0.86 + y)
  }

  ctx.fillStyle = '#fff'
  ctx.font = letra(800, 54)
  ctx.textAlign = 'center'
  ctx.fillText('rollobiblia.com', W / 2, H - 34)

  // Se achica ya dibujada: así es la misma imagen, y convertirla a PNG, que es lo que más tarda, cuesta mucho menos.
  let final = lienzo
  if (escala < 1) {
    final = document.createElement('canvas')
    final.width = Math.round(W * escala)
    final.height = Math.round(H * escala)
    const chico = final.getContext('2d')
    chico.imageSmoothingQuality = 'high'
    chico.drawImage(lienzo, 0, 0, final.width, final.height)
  }
  return new Promise((ok, mal) => final.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo crear la imagen'))), 'image/png'))
}
