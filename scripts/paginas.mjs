// Una página por pasaje, para que WhatsApp y las demás muestren el versículo al pegar el enlace:
// dist/p/PSA.23.1/ y dist/p/PSA.23.1/nbv/. Y una por historia: dist/p/historia-goliat/. Quien la abre pasa directo a la app.
// Corre después de `vite build`. Con PAGINAS=6 hace solo unas pocas, para probar.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import sharp from 'sharp'
import wawoff2 from 'wawoff2'
import { CITA, CITAS } from '../src/datos/citas.js'
import { LIBRO } from '../src/datos/libros.js'
import { HISTORIAS, refHistoria } from '../src/datos/historias.js'
import { ESCENAS } from '../src/escenas/lista.js'
import { PORTADAS, portadaDe } from '../src/escenas/portadas.js'
import { PALETAS } from '../src/lib/paletas.js'
import { leerRef, nombreRef } from '../src/lib/ref.js'
import { CON_PAGINA, rutaDe } from '../src/lib/enlace.js'
import { cortar, LOCALES, VERSIONES } from '../src/lib/biblia.js'
import { aspectoDe } from '../src/lib/aspecto.js'
import { arte } from '../src/lib/arte.js'

const SITIO = 'https://rollobiblia.com'
const dist = new URL('../dist/', import.meta.url)
const W = 1200
const H = 630
const MARGEN = 64

const requerir = createRequire(import.meta.url)
const letra = async (peso) => {
  const datos = await wawoff2.decompress(readFileSync(requerir.resolve(`@fontsource/alegreya-sans/files/alegreya-sans-latin-${peso}-normal.woff2`)))
  return opentype.parse(datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength))
}
const fuentes = { 500: await letra(500), 800: await letra(800) }

// El texto se dibuja como trazos: así no depende de las letras instaladas donde se compile.
const trazos = (t, x, y, px, peso, color) => `<path fill="${color}" d="${fuentes[peso].getPath(t, x, y, px).toPathData(1)}"/>`
const medir = (t, px, peso) => fuentes[peso].getAdvanceWidth(t, px)

function renglones(t, px, peso, ancho) {
  const salida = []
  let actual = ''
  for (const w of t.split(/\s+/)) {
    const prueba = actual ? `${actual} ${w}` : w
    if (actual && medir(prueba, px, peso) > ancho) { salida.push(actual); actual = w } else actual = prueba
  }
  return [...salida, actual]
}

function dibujo(ref, texto, version) {
  const cita = CITA[ref]
  const { paleta: p, motivo, semilla } = aspectoDe(ref, texto)
  const alto = 172
  const suelo = 58
  const ancho = Math.round((W / alto) * 360)
  const partes = cita?.pregunta ? [[cita.pregunta, 800], [texto, 500]] : [[texto, cita ? 500 : 800]]
  const arriba = 144
  const sitio = H - suelo - alto - arriba
  let px = 74
  let filas
  let fin
  do {
    px -= 2
    let y = arriba
    filas = partes.flatMap(([t, peso], i) => {
      if (i) y += px * 0.3
      return renglones(t, px, peso, W - MARGEN * 2).map((l) => { const f = { l, peso, y: y + px * 0.86 }; y += px * 1.1; return f })
    })
    fin = y
  } while (px > 26 && fin > arriba + sitio)
  // Lo que no entra termina en puntos suspensivos; en la app está completo.
  const caben = filas.filter((f) => f.y <= arriba + sitio)
  if (caben.length < filas.length) caben.at(-1).l = `${caben.at(-1).l.replace(/[\s,;:.]*\s*\S*$/, '')}…`
  const x = cita ? MARGEN : MARGEN + 86
  const firma = 'rollobiblia.com'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${p.campo}"/>
    <svg x="0" y="${H - suelo - alto}" width="${W}" height="${alto}" viewBox="0 0 ${ancho} 360" preserveAspectRatio="none" overflow="visible">${arte(motivo, p, semilla, ancho)}</svg>
    <rect y="${H - suelo - 1}" width="${W}" height="${suelo + 1}" fill="${p.hondo}"/>
    ${cita ? '' : `<circle cx="${MARGEN + 34}" cy="88" r="34" fill="${p.hondo}"/>${(() => { const s = LIBRO[leerRef(ref).libro].abrev; return trazos(s, MARGEN + 34 - medir(s, 26, 800) / 2, 97, 26, 800, '#ffffff') })()}`}
    ${trazos(cita?.autor ?? nombreRef(ref), x, 84, 38, 800, p.tinta)}
    ${trazos(cita?.detalle ?? VERSIONES[version].nombre, x, 116, 26, 500, p.tinta)}
    ${caben.map((f) => trazos(f.l, MARGEN, f.y, px, f.peso, p.tinta)).join('')}
    ${trazos(firma, (W - medir(firma, 32, 800)) / 2, H - 19, 32, 800, '#ffffff')}
  </svg>`
}

const limpio = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function pagina(ref, texto, version, ruta) {
  const cita = CITA[ref]
  return armarPagina({
    ref, version, ruta, titulo: limpio(cita?.pregunta ?? cita?.autor ?? nombreRef(ref)), cuerpo: limpio(texto),
    pie: limpio(cita ? `${cita.autor}. ${cita.detalle}` : VERSIONES[version].credito ?? VERSIONES[version].nombre),
  })
}

function armarPagina({ ref, version, ruta, titulo, cuerpo, pie, abre = '/' }) {
  const url = `${SITIO}/${ruta}`
  const destino = JSON.stringify(`#p=${ref}&v=${version}`)
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} | Rollo Biblia</title>
<meta name="description" content="${cuerpo}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Rollo Biblia">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${cuerpo}">
<meta property="og:image" content="${url}imagen.jpg">
<meta property="og:image:width" content="${W}">
<meta property="og:image:height" content="${H}">
<meta name="twitter:card" content="summary_large_image">
<script>
var de = /[?&]de=([a-z0-9._]{3,20})(&|$)/.exec(location.search)
var v = /[?&]v=([a-z0-9]{2,10})(&|$)/.exec(location.search)
location.replace('${abre}' + (v ? ${destino}.replace(/v=.*/, 'v=' + v[1]) : ${destino}) + (de ? '&de=' + de[1] : ''))
</script>
</head>
<body>
<h1>${titulo}</h1>
<p>${cuerpo}</p>
<p>${pie}</p>
<p><a href="/">Leer en Rollo Biblia</a></p>
</body>
</html>
`
}

// La vista previa de una historia: la escena de su portada, con el título en el cielo.
async function dibujoHistoria({ id, titulo }) {
  const p = PALETAS[ESCENAS[id].color], alto = H - 58
  const escena = portadaDe(await ESCENAS[id].bajar(), PORTADAS[id], alto, W / alto)
  let px = 74
  while (medir(titulo, px, 800) > W - MARGEN * 2) px -= 2
  const firma = 'rollobiblia.com'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    ${escena}
    <rect y="${alto - 1}" width="${W}" height="${H - alto + 1}" fill="${p.hondo}"/>
    ${trazos('Una historia de la Biblia', MARGEN, 78, 32, 500, p.tinta)}
    ${trazos(titulo, MARGEN, 88 + px * 0.86, px, 800, p.tinta)}
    ${trazos(firma, (W - medir(firma, 32, 800)) / 2, H - 19, 32, 800, '#ffffff')}
  </svg>`
}

const libros = new Map()
const libro = (v, l) => {
  const k = `${v}/${l}`
  if (!libros.has(k)) libros.set(k, JSON.parse(readFileSync(new URL(`../public/biblia/${k}.json`, import.meta.url))))
  return libros.get(k)
}
const textoDe = (v, ref) => {
  // Una referencia mal escrita tiene que frenar la publicación, no salir en blanco.
  const t = textoCrudo(v, ref)
  if (!t) throw new Error(`Sin texto: ${v} ${ref}`)
  return t
}
const textoCrudo = (v, ref) => {
  const partes = leerRef(ref)
  return cortar(libro(v, partes.libro), partes)
}

const refs = [...CON_PAGINA]
let trabajos = [
  ...refs.flatMap((ref) => LOCALES.map((version) => ({ ref, version, texto: textoDe(version, ref) }))),
  ...CITAS.map((c) => ({ ref: c.id, version: 'rv1909', texto: c.texto })),
]
if (process.env.PAGINAS) trabajos = trabajos.filter((_, i) => i % Math.ceil(trabajos.length / process.env.PAGINAS) === 0)

const inicio = Date.now()
let peso = 0
// Quien tiene guardada una versión de antes de las historias compartidas abriría esa, que descarta el enlace y queda en Inicio.
// abrir.html es la misma app, pero no la responde lo guardado (navigateFallbackDenylist): siempre llega la última.
copyFileSync(new URL('index.html', dist), new URL('abrir.html', dist))
for (const h of HISTORIAS) {
  const ref = refHistoria(h.id), ruta = rutaDe(ref), carpeta = new URL(ruta, dist)
  mkdirSync(carpeta, { recursive: true })
  writeFileSync(new URL('index.html', carpeta), armarPagina({ ref, version: 'nbv', ruta, titulo: limpio(h.titulo), cuerpo: limpio(h.intro), pie: 'Una historia de la Biblia, ilustrada y con música.', abre: '/abrir.html' }))
  const { size } = await sharp(Buffer.from(await dibujoHistoria(h))).jpeg({ quality: 80, mozjpeg: true }).toFile(new URL('imagen.jpg', carpeta).pathname)
  peso += size
}
const cola = [...trabajos]
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
  for (let t; (t = cola.shift());) {
    const ruta = rutaDe(t.ref, t.version)
    const carpeta = new URL(ruta, dist)
    mkdirSync(carpeta, { recursive: true })
    writeFileSync(new URL('index.html', carpeta), pagina(t.ref, t.texto, t.version, ruta))
    const { size } = await sharp(Buffer.from(dibujo(t.ref, t.texto, t.version))).jpeg({ quality: 76, mozjpeg: true }).toFile(new URL('imagen.jpg', carpeta).pathname)
    peso += size
    // Los enlaces que se compartieron en la Versión Biblia Libre siguen abriendo el pasaje.
    if (t.version === 'nbv' && !Object.hasOwn(CITA, t.ref)) {
      const vieja = new URL(rutaDe(t.ref, 'vbl'), dist)
      mkdirSync(vieja, { recursive: true })
      writeFileSync(new URL('index.html', vieja), pagina(t.ref, t.texto, t.version, ruta))
    }
  }
}))
console.log(`${trabajos.length + HISTORIAS.length} páginas, ${(peso / 1e6).toFixed(1)} MB de imágenes, ${((Date.now() - inicio) / 1000).toFixed(1)} s`)
