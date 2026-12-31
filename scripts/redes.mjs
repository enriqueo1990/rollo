// Dibuja lo de las redes: la foto de perfil, la portada de Facebook y las placas, en diseno/redes/. Se corre a mano: node scripts/redes.mjs
// Cada placa sale en 4:5 (publicación) y en 9:16 (historia y TikTok). El texto bíblico sale de public/biblia/nbv, no se copia a mano.
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import sharp from 'sharp'
import wawoff2 from 'wawoff2'
import { LIBRO } from '../src/datos/libros.js'
import { arte } from '../src/lib/arte.js'
import { aspectoDe } from '../src/lib/aspecto.js'
import { cortar } from '../src/lib/biblia.js'
import { N, SOL } from '../src/lib/oveja.js'
import { PALETAS } from '../src/lib/paletas.js'
import { leerRef, nombreRef } from '../src/lib/ref.js'
import { empezar } from '../diseno/stickers/piezas.mjs'
import { BOCA, cabeza, contornoCabeza, OJO, rulo } from '../diseno/stickers/rulo-marca.mjs'

const requerir = createRequire(import.meta.url)
const letra = async (peso) => {
  const d = await wawoff2.decompress(readFileSync(requerir.resolve(`@fontsource/alegreya-sans/files/alegreya-sans-latin-${peso}-normal.woff2`)))
  return opentype.parse(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))
}
const fuentes = { 500: await letra(500), 800: await letra(800) }
const ancho = (t, px, peso) => fuentes[peso].getAdvanceWidth(t, px)
const texto = (lineas, x, y, px, peso, color, { centro = false, salto = 1.02 } = {}) => [].concat(lineas).map((t, i) =>
  `<path fill="${color}" d="${fuentes[peso].getPath(t, centro ? x - ancho(t, px, peso) / 2 : x, y + i * px * salto, px).toPathData(1)}"/>`).join('')
const renglones = (t, px, peso, w) => t.split(/\s+/).reduce((l, p) => {
  const prueba = l.length ? `${l.at(-1)} ${p}` : p
  return l.length && ancho(prueba, px, peso) <= w ? [...l.slice(0, -1), prueba] : [...l, p]
}, [])

const W = 1080, M = 84
const CREDITO = 'Texto bíblico: Nueva Biblia Viva © 2006, 2008 Biblica, Inc. CC BY-SA 4.0' // lo pide su licencia
const biblia = (ref) => { const r = leerRef(ref); return cortar(JSON.parse(readFileSync(new URL(`../public/biblia/nbv/${r.libro}.json`, import.meta.url))), r) }
const azar = (s) => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648
const loma = (y, alto, color, fase = 0) => `<path fill="${color}" d="M0 ${y + alto * .5}C${W * (.2 + fase)} ${y - alto * .4} ${W * (.45 + fase)} ${y - alto * .3} ${W * .62} ${y + alto * .25}S${W * .9} ${y + alto * .6} ${W} ${y + alto * .1}V9999H0z"/>`
// La franja de abajo. En 9:16 las redes tapan esa zona con sus botones: ahí no va nada que haga falta leer.
const pie = (H, fondo, color, credito) => `<rect y="${H - 120}" width="${W}" height="120" fill="${fondo}"/>${texto('rollobiblia.com', W / 2, H - (credito ? 62 : 44), 48, 800, color, { centro: true })}${credito ? texto(CREDITO, W / 2, H - 24, 24, 500, color, { centro: true }) : ''}`

// Rulo es la de los stickers (diseno/stickers/rulo-marca.mjs). `alto` es lo que mide en la imagen; pisa en (x, y).
const poner = (dibujo, x, y, alto, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${alto / 400}) translate(-200 -448)">${dibujo}</g>`
const saluda = () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.3), brazos: [[36, 78], [-138, 92]], giro: -4 })
const telefono = `<rect x="158" y="262" width="84" height="132" rx="15" fill="${N}"/><rect x="166" y="271" width="68" height="114" rx="8" fill="${SOL}"/>`
empezar('redes')

const placas = {
  'historia-soy-rulo': (H, y) => `<rect width="${W}" height="${H}" fill="${SOL}"/>
    ${texto(['Hola,', 'soy Rulo'], M, y + 150, 170, 800, N)}
    ${texto(['El rulo de mi frente es un rollo:', 'ahí llevo la Biblia para leerla contigo.'], M + 4, y + 430, 54, 500, N, { salto: 1.22 })}
    ${poner(saluda(), 540, H - 150, H - y - 750)}${pie(H, N, SOL)}`,
  '05-te-perdiste': (H, y) => {
    const p = PALETAS[0]
    return `<defs><radialGradient id="luz"><stop offset="0" stop-color="${SOL}" stop-opacity=".5"/><stop offset="1" stop-color="${SOL}" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="${p.hondo}"/>${texto(['¿Te perdiste', 'deslizando?'], M, y + 120, 142, 800, p.tinta)}
    ${texto(['Hay un Pastor que deja las noventa y nueve', 'y sale a buscarte.'], M + 4, y + 360, 50, 500, p.tinta, { salto: 1.22 })}${texto('Lucas 15:4', M + 4, y + 500, 44, 800, p.b)}
    <circle cx="540" cy="${H - 390}" r="440" fill="url(#luz)"/>${poner(rulo({ cara: OJO.abiertos(0, 5) + BOCA.recta(), pecho: telefono, brazos: [[-52, 62, 112, 300], [52, 62, 288, 300]], alFrente: [1, 1] }), 540, H - 150, 540)}${pie(H, p.campo, p.tinta)}`
  },
  '08-cuenta-versiculos': (H, y) => {
    const p = PALETAS[4], r = azar(7), l = renglones(`«${biblia('PSA.4.8').replace(/\.$/, '')}».`, 54, 800, W - M * 2 - 88)
    return `<rect width="${W}" height="${H}" fill="${p.campo}"/>${Array.from({ length: 46 }, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H * .7).toFixed(0)}" r="${(2 + r() * 4).toFixed(1)}" fill="${p.tinta}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`).join('')}
    ${texto(['Cuenta versículos,', 'no ovejas.'], M, y + 110, 124, 800, p.tinta)}
    <rect x="${M}" y="${y + 300}" width="${W - M * 2}" height="${l.length * 62 + 130}" rx="44" fill="${p.hondo}"/>
    ${texto(l, M + 44, y + 380, 54, 800, p.tinta, { salto: 1.15 })}${texto('Salmos 4:8', M + 44, y + 380 + l.length * 62 + 10, 42, 500, p.b)}
    ${loma(H - 330, 160, p.a, .05)}${poner(rulo({ cara: OJO.dormida() + BOCA.w(), giro: 6 }), 500, H - 150, 480, -4)}
    ${texto('z', 740, H - 430, 60, 800, p.c)}${texto('z', 810, H - 490, 84, 800, p.c)}${texto('z', 890, H - 560, 112, 800, p.c)}${pie(H, p.hondo, '#ffffff', true)}`
  },
}
// Los pasajes, con el mismo paisaje y los mismos colores que les tocan en la app.
for (const [nombre, ref] of [['03-1-pedro-5', '1PE.5.6-7'], ['06-1-juan-1', '1JN.1.9'], ['09-mateo-11', 'MAT.11.28-30']]) {
  placas[nombre] = (H, y) => {
    const t = biblia(ref), { paleta: p, motivo, semilla } = aspectoDe(ref, t), alto = Math.round(H * .3), w = Math.round((W / alto) * 360)
    const libre = H - 120 - alto - y - 230
    let px = 92, l
    do { px -= 2; l = renglones(t, px, 800, W - M * 2) } while (l.length * px * 1.12 > libre)
    const s = LIBRO[leerRef(ref).libro].abrev
    return `<rect width="${W}" height="${H}" fill="${p.campo}"/><svg y="${H - 120 - alto}" width="${W}" height="${alto}" viewBox="0 0 ${w} 360" preserveAspectRatio="none" overflow="visible">${arte(motivo, p, semilla, w)}</svg>
    <circle cx="${M + 58}" cy="${y + 58}" r="58" fill="${p.hondo}"/>${texto(s, M + 58, y + 73, 42, 800, '#ffffff', { centro: true })}
    ${texto(nombreRef(ref), M + 144, y + 56, 58, 800, p.tinta)}${texto('Nueva Biblia Viva', M + 144, y + 102, 38, 500, p.tinta)}
    ${texto(l, M, y + 170 + px * .86, px, 800, p.tinta, { salto: 1.12 })}${pie(H, p.hondo, '#ffffff', true)}`
  }
}

const D = new URL('../diseno/redes/', import.meta.url)
mkdirSync(D, { recursive: true })
for (const [nombre, dibujar] of Object.entries(placas)) for (const [formato, H, y] of [['4x5', 1350, 90], ['9x16', 1920, 260]]) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${dibujar(H, y)}</svg>`)).jpeg({ quality: 90, mozjpeg: true }).toFile(new URL(`${nombre}-${formato}.jpg`, D).pathname)
}
// La portada de Facebook. La computadora le recorta arriba y abajo y el teléfono los costados: lo que importa va en el centro (de 180 a 1460 y de 60 a 660), con lugar abajo, a la izquierda y en el centro (de 650 a 970), para la foto de perfil.
{
  const p = PALETAS[0], [ancha, alta] = [1640, 720]
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ancha}" height="${alta}" viewBox="0 0 ${ancha} ${alta}"><rect width="${ancha}" height="${alta}" fill="${SOL}"/>
    <g transform="scale(${ancha / W} 1)">${loma(560, 120, p.b, .05)}${loma(630, 90, p.campo, -.05)}</g>
    ${texto(['Lee la Biblia', 'deslizando.'], 200, 180, 112, 800, N)}${texto('Con historias, amigos y juegos', 205, 358, 45, 500, N)}${texto('rollobiblia.com', 205, 412, 45, 800, N)}
    ${poner(saluda(), 1200, 650, 540)}</svg>`)).png().toFile(new URL('00-portada-facebook.png', D).pathname)
}
// Sin esquinas redondas: cada red la recorta en círculo.
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="-180 -186 360 360"><rect x="-180" y="-186" width="360" height="360" fill="${SOL}"/>${contornoCabeza()}${cabeza({ cara: OJO.abiertos() + BOCA.abierta(1.2) })}</svg>`)).png().toFile(new URL('00-perfil.png', D).pathname)
console.log(Object.keys(placas).join(', '))
