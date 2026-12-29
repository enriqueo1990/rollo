// Dibuja las dos imágenes para invitar: public/invitacion.jpg (para un estado o una historia) y public/vista.jpg
// (lo que se ve al pegar rollobiblia.com). Se corre a mano cuando cambia el diseño: node scripts/invitacion.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import crear from 'qrcode-generator'
import sharp from 'sharp'
import wawoff2 from 'wawoff2'
import { arte } from '../src/lib/arte.js'
import { PALETAS } from '../src/lib/paletas.js'

const requerir = createRequire(import.meta.url)
const letra = async (peso) => {
  const d = await wawoff2.decompress(readFileSync(requerir.resolve(`@fontsource/alegreya-sans/files/alegreya-sans-latin-${peso}-normal.woff2`)))
  return opentype.parse(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))
}
const fuentes = { 500: await letra(500), 800: await letra(800) }
const texto = (t, x, y, px, peso, color, centro) => `<path fill="${color}" d="${fuentes[peso].getPath(t, centro ? x - fuentes[peso].getAdvanceWidth(t, px) / 2 : x, y, px).toPathData(1)}"/>`
const p = PALETAS.find((x) => x.campo === '#0b5673') ?? PALETAS[0]
const icono = (await sharp(readFileSync(new URL('../public/icono-512.png', import.meta.url))).png().toBuffer()).toString('base64')
const sello = (x, y, l) => `<clipPath id="r"><rect x="${x}" y="${y}" width="${l}" height="${l}" rx="${l * .23}"/></clipPath><image clip-path="url(#r)" href="data:image/png;base64,${icono}" x="${x}" y="${y}" width="${l}" height="${l}"/>`
const paisaje = (W, H, alto, suelo) => {
  const ancho = Math.round((W / alto) * 360)
  return `<rect width="${W}" height="${H}" fill="${p.campo}"/><svg x="0" y="${H - suelo - alto}" width="${W}" height="${alto}" viewBox="0 0 ${ancho} 360" preserveAspectRatio="none" overflow="visible">${arte('colinas', p, 100000000007, ancho)}</svg><rect y="${H - suelo - 1}" width="${W}" height="${suelo + 1}" fill="${p.hondo}"/>`
}
const guardar = (nombre, W, H, dentro) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${dentro}</svg>`)).jpeg({ quality: 84, mozjpeg: true }).toFile(new URL(`../public/${nombre}`, import.meta.url).pathname)

// El código lleva a la app, no a una persona: esta imagen se publica donde la ve cualquiera.
const q = crear(0, 'M')
q.addData('https://rollobiblia.com')
q.make()
const n = q.getModuleCount()
let d = ''
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
const qr = (x, y, l) => `<rect x="${x}" y="${y}" width="${l}" height="${l}" rx="36" fill="#fff"/><g transform="translate(${x + l * .09} ${y + l * .09}) scale(${(l * .82) / n})"><path shape-rendering="crispEdges" fill="${p.hondo}" d="${d}"/></g>`

const a = await guardar('invitacion.jpg', 1080, 1920, `${paisaje(1080, 1920, 520, 130)}${sello(84, 262, 150)}
  ${texto('Lee la Biblia', 80, 560, 150, 800, p.tinta)}${texto('deslizando', 80, 700, 150, 800, p.tinta)}
  ${texto('Rollo Biblia es gratis y sin anuncios.', 84, 800, 54, 500, p.tinta)}${texto('Entra y empieza, sin crear una cuenta.', 84, 868, 54, 500, p.tinta)}
  ${qr(84, 950, 420)}${texto('rollobiblia.com', 540, 1856, 60, 800, '#ffffff', true)}`)
const b = await guardar('vista.jpg', 1200, 630, `${paisaje(1200, 630, 210, 62)}${sello(64, 62, 104)}
  ${texto('Lee la Biblia deslizando', 62, 268, 94, 800, p.tinta)}${texto('Gratis, sin anuncios y sin crear una cuenta.', 64, 330, 42, 500, p.tinta)}
  ${texto('rollobiblia.com', 600, 610, 34, 800, '#ffffff', true)}`)
console.log(a.size, b.size)
