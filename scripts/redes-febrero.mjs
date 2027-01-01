// Las publicaciones de enero y febrero de 2027: placas y carruseles en 4:5. node scripts/redes-febrero.mjs [carpeta] [comienzo del nombre]
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import sharp from 'sharp'
import wawoff2 from 'wawoff2'
import { LIBRO } from '../src/datos/libros.js'
import { arte } from '../src/lib/arte.js'
import { ESCENAS } from '../src/escenas/lista.js'
import { PORTADAS, portadaDe } from '../src/escenas/portadas.js'
import { HISTORIA } from '../src/datos/historias.js'
import { aspectoDe } from '../src/lib/aspecto.js'
import { cortar } from '../src/lib/biblia.js'
import { N, SOL } from '../src/lib/oveja.js'
import { PALETAS } from '../src/lib/paletas.js'
import { leerRef, nombreRef } from '../src/lib/ref.js'
import { empezar } from '../diseno/stickers/piezas.mjs'
import { BOCA, cabeza, contornoCabeza, OJO, pata, rulo } from '../diseno/stickers/rulo-marca.mjs'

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

empezar('febrero')
const H = 1350, y = 90, NOCHE = PALETAS[4]
const incrustar = async (datos, w, h, x0, y0) => `<image x="${x0}" y="${y0}" width="${w}" height="${h}" href="data:image/png;base64,${(await sharp(datos, { density: 220 }).resize(w * 2, h * 2, { fit: 'contain', background: '#0000' }).png().toBuffer()).toString('base64')}"/>`
const sticker = (id, lado, x0, y0) => incrustar(readFileSync(new URL(`../public/stickers/${id}.svg`, import.meta.url)), lado, lado, x0, y0)
// Una escena de la app a toda la placa. alto: cuánto entra; más grande, gente más chica y más cielo para el texto.
const escena = async (id, t, alto, x = 0) => (await sharp(Buffer.from(portadaDe(await ESCENAS[id].bajar(), { ...PORTADAS[id], pie: PORTADAS[id].pie + alto * 120 / H - 8, t, alto, x }, H, W / H))).resize(W, H, { fit: 'fill' }).png().toBuffer()).toString('base64')
const deFondo = (b) => `<image width="${W}" height="${H}" href="data:image/png;base64,${b}"/>`
const quepa = (t, w, libre, max, peso = 800, salto = 1.12) => { let px = max + 2, l; do { px -= 2; l = renglones(t, px, peso, w) } while (l.length * px * salto > libre || l.some((r) => ancho(r, px, peso) > w)); return { px, l, h: l.length * px * salto } }
const bloque = (t, x0, y0, w, libre, max, color, peso = 800) => { const q = quepa(t, w, libre, max, peso); return texto(q.l, x0, y0 + q.px * .82, q.px, peso, color, { salto: 1.12 }) }
const tarjeta = (t, cita, y0, p, max = 54) => { const q = quepa(t, W - M * 2 - 88, 420, max, 800, 1.15); return `<rect x="${M}" y="${y0}" width="${W - M * 2}" height="${q.h + 140}" rx="44" fill="${p.hondo}"/>${texto(q.l, M + 44, y0 + 50 + q.px * .8, q.px, 800, '#ffffff', { salto: 1.15 })}${texto(cita, M + 44, y0 + q.h + 100, 40, 500, p === PALETAS[5] ? p.c : p.b)}` }
const fondo = (c) => `<rect width="${W}" height="${H}" fill="${c}"/>`
const limpia = (t) => t.replace(/^―\s*/, '').trim()
const estrellas = (n, desde, hasta, c, s = 7) => { const r = azar(s); return Array.from({ length: n }, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(desde + r() * (hasta - desde)).toFixed(0)}" r="${(2 + r() * 4).toFixed(1)}" fill="${c}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`).join('') }
const puntos = (n, i, c) => Array.from({ length: n }, (_, k) => `<rect x="${M + k * ((W - M * 2 + 14) / n)}" y="44" width="${(W - M * 2 + 14) / n - 14}" height="10" rx="5" fill="${c}" opacity="${k <= i ? 1 : .3}"/>`).join('')

const pasaje = (ref) => {
  const t = biblia(ref), { paleta: p, motivo, semilla } = aspectoDe(ref, t), alto = Math.round(H * .3), w = Math.round((W / alto) * 360)
  return `${fondo(p.campo)}<svg y="${H - 120 - alto}" width="${W}" height="${alto}" viewBox="0 0 ${w} 360" preserveAspectRatio="none" overflow="visible">${arte(motivo, p, semilla, w)}</svg>
    <circle cx="${M + 58}" cy="${y + 58}" r="58" fill="${p.hondo}"/>${texto(LIBRO[leerRef(ref).libro].abrev, M + 58, y + 73, 42, 800, '#ffffff', { centro: true })}
    ${texto(nombreRef(ref), M + 144, y + 56, 58, 800, p.tinta)}${texto('Nueva Biblia Viva', M + 144, y + 102, 38, 500, p.tinta)}
    ${bloque(t, M, y + 180, W - M * 2, H - 120 - alto - y - 260, 92, p.tinta)}${pie(H, p.hondo, '#ffffff', true)}`
}
// Las pantallas de la app van siempre en el mismo teléfono: igual tamaño e igual lugar. Las capturas son de 390 x 590; el pie tapa el borde de abajo.
const CAPTURAS = process.env.CAPTURAS ?? new URL('../diseno/redes/capturas/', import.meta.url).pathname
const TEL = { w: 560, y: 306, barra: 50 }
const telefono = async (cual) => {
  const { w, y, barra } = TEL, x = (W - w) / 2, alto = Math.round(590 * w / 390), img = sharp(`${CAPTURAS}/${cual}.png`)
  const [r, v, a] = await img.clone().extract({ left: 4, top: 6, width: 1, height: 1 }).removeAlpha().raw().toBuffer(), claro = r * .3 + v * .6 + a * .1 > 140, tinta = claro ? N : '#ffffff'
  const b = (await img.resize(w * 2, alto * 2, { fit: 'fill' }).png().toBuffer()).toString('base64')
  return `<rect x="${x - 20}" y="${y - 20}" width="${w + 40}" height="${H}" rx="84" fill="${N}"/><rect x="${x - 15}" y="${y - 15}" width="${w + 30}" height="${H}" rx="79" fill="none" stroke="#ffffff" stroke-opacity=".28" stroke-width="3"/><clipPath id="tel"><rect x="${x}" y="${y}" width="${w}" height="${H}" rx="64"/></clipPath>
  <g clip-path="url(#tel)"><rect x="${x}" y="${y}" width="${w}" height="${H}" fill="rgb(${r},${v},${a})"/><image x="${x}" y="${y + barra}" width="${w}" height="${alto}" href="data:image/png;base64,${b}"/></g>
  <rect x="${W / 2 - 70}" y="${y + 15}" width="140" height="34" rx="17" fill="#000000"/>${texto('9:41', x + 52, y + 42, 27, 800, tinta)}
  <rect x="${x + w - 92}" y="${y + 21}" width="40" height="21" rx="6" fill="none" stroke="${tinta}" stroke-width="3"/><rect x="${x + w - 87}" y="${y + 26}" width="24" height="11" rx="2" fill="${tinta}"/><rect x="${x + w - 49}" y="${y + 27}" width="4" height="9" rx="2" fill="${tinta}"/>`
}
// Una lámina que muestra la app: dos renglones de título y el teléfono.
const muestra = (titulo, color, cual, lugar, cred = false) => async () => {
  const p = PALETAS[color]
  return `${fondo(p.campo)}${lugar ? puntos(lugar[1], lugar[0], p.tinta) : ''}${texto(titulo, M, 150, 82, 800, p.tinta)}${await telefono(cual)}${pie(H, p.hondo, '#ffffff', cred)}`
}
// Rulo con el celular de frente a quien mira: una mano lo sostiene y la otra desliza. Los ojos van a la pantalla.
const celular = (p) => `<g transform="translate(318 322) rotate(7) scale(.9)"><rect x="-70" y="-122" width="140" height="244" rx="25" fill="${N}" stroke="#ffffff" stroke-width="5"/><clipPath id="celu"><rect x="-57" y="-109" width="114" height="218" rx="14"/></clipPath><g clip-path="url(#celu)"><rect x="-57" y="-109" width="114" height="218" fill="${p.campo}"/><circle cx="18" cy="38" r="21" fill="${SOL}"/><path fill="${p.a}" d="M-57 62Q-20 30 14 58T57 48V110H-57z"/><path fill="${p.hondo}" d="M-57 88Q0 66 57 90V110H-57z"/>${[[-76, 84], [-54, 66], [-32, 78]].map(([y, w]) => `<rect x="-44" y="${y}" width="${w}" height="12" rx="6" fill="${p.tinta}"/>`).join('')}</g><rect x="-17" y="-103" width="34" height="9" rx="4.5" fill="${N}"/></g>`
const conTelefono = (p = PALETAS[3]) => `${rulo({ cara: OJO.abiertos(7, 7) + BOCA.abierta(1.1), brazos: [null, null] })}${celular(p)}${pata(0, [-84, 178, 122, 300], '#fff6e4', 5) + pata(0, [-84, 178, 122, 300])}${pata(1, [70, 30, 388, 348], '#fff6e4', 5) + pata(1, [70, 30, 388, 348])}`
const saluda = () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.3), brazos: [[36, 78], [-138, 92]], giro: -4 })
const P = {}
P['L0-lanzamiento-1'] = () => `${fondo(SOL)}${puntos(8, 0, N)}${texto(['Rollo es una app', 'para leer la Biblia', 'deslizando.'], M, 210, 126, 800, N)}${texto(['El mismo gesto de siempre,', 'ahora con la Palabra de Dios.'], M + 4, 560, 54, 500, N, { salto: 1.2 })}${poner(conTelefono(), 470, H - 118, 560)}${pie(H, N, SOL)}`
P['L0-lanzamiento-2'] = muestra(['Deslizas, y aparece', 'la frase que sigue.'], 9, 'verso', [1, 8], true)
P['L0-lanzamiento-3'] = muestra(['Hay historias enteras,', 'dibujadas.'], 1, 'goliat', [2, 8], true)
P['L0-lanzamiento-4'] = muestra(['Te pregunta', 'cómo llegas hoy.'], 0, 'explorar', [3, 8], true)
P['L0-lanzamiento-5'] = muestra(['Le mandas un pasaje', 'a un amigo.'], 6, 'chat', [4, 8], true)
P['L0-lanzamiento-6'] = muestra(['Armas un grupo', 'y se mandan pasajes.'], 7, 'grupo', [5, 8], true)
P['L0-lanzamiento-7'] = muestra(['Juegas, y cada camino', 'trae un pasaje.'], 3, 'juego', [6, 8])
P['L0-lanzamiento-8'] = () => `${fondo(SOL)}${puntos(8, 7, N)}${texto(['Ábrela', 'y empieza.'], M, 230, 168, 800, N)}${texto(['Por ahora, en la web. Pronto,', 'en las tiendas oficiales.'], M + 4, 490, 56, 500, N, { salto: 1.2 })}${poner(saluda(), 560, H - 118, 600)}${pie(H, N, SOL)}`
P['A1-por-que-1'] = () => `${fondo(PALETAS[6].campo)}${puntos(5, 0, PALETAS[6].tinta)}${texto(['¿Por qué hacer', 'otra app de', 'la Biblia?'], M, 220, 138, 800, PALETAS[6].tinta)}${loma(H - 330, 150, PALETAS[6].a, .05)}${poner(rulo({ cara: OJO.abiertos(-3, -5) + BOCA.w(), brazos: [[30, 70], [-130, 84]] }), 760, H - 118, 560)}${pie(H, PALETAS[6].hondo, '#ffffff')}`
for (const [i, color, t, dibujo] of [
  [2, 8, 'Tenemos necesidad de leer la Palabra de Dios.', () => rulo({ cara: OJO.dormida() + BOCA.w(), brazos: [[38, 62], [-38, 62]], alFrente: [1, 1] })],
  [3, 1, 'Y nos estamos acostumbrando a hacer scrolling todo el tiempo.', () => conTelefono()],
  [4, 0, 'Rollo combina las dos cosas, para que la atención no se disperse tanto mientras leemos.', () => rulo({ cara: OJO.feliz() + BOCA.abierta(1.2), brazos: [[130, 84], [-130, 84]] })],
  [5, 7, 'El contenido principal de toda la app es la propia Escritura.', () => saluda()],
]) P[`A1-por-que-${i}`] = () => { const p = PALETAS[color]; return `${fondo(p.campo)}${puntos(5, i - 1, p.tinta)}${bloque(t, M, 130, W - M * 2, 560, 124, p.tinta)}${loma(H - 300, 140, p.a, .05)}${poner(dibujo(), 760, H - 118, 440)}${pie(H, p.hondo, '#ffffff')}` }
P['A2-grupo-1'] = () => { const p = PALETAS[3]; return `${fondo(p.campo)}${puntos(3, 0, p.tinta)}${texto(['¿Qué lee tu', 'grupo de jóvenes', 'esta semana?'], M, 210, 124, 800, p.tinta)}${loma(H - 300, 140, p.a, .05)}${[[300, 420, 0], [800, 420, 1], [550, 500, 2]].map(([x, a, i]) => poner(rulo({ cara: [OJO.feliz() + BOCA.abierta(1.2), OJO.guino() + BOCA.w(), OJO.abiertos(0, 3) + BOCA.abierta(1.1)][i], brazos: [[[40, 70], [-130, 84]], [[130, 84], [-40, 70]], [[36, 70], [-36, 70]]][i] }), x, H - 118, a)).join('')}${pie(H, p.hondo, '#ffffff')}` }
P['A2-grupo-2'] = muestra(['Arman un grupo y', 'hablan de lo que leen.'], 9, 'grupo', [1, 3], true)
P['A2-grupo-3'] = () => { const p = PALETAS[0]; return `${fondo(p.campo)}${puntos(3, 2, p.tinta)}${texto(['Así se arma'], M, 220, 146, 800, p.tinta)}${['Cada uno crea su cuenta.', 'Invitas a tus amigos.', 'En Mensajes, creas el grupo.', 'Entran hasta 30 personas.'].map((t, i) => `<rect x="${M}" y="${330 + i * 210}" width="${W - M * 2}" height="180" rx="44" fill="${i % 2 ? p.a : p.hondo}"/>${texto(t, M + 50, 442 + i * 210, 66, 800, '#ffffff')}`).join('')}${pie(H, p.hondo, '#ffffff')}` }
P['A3-orar'] = muestra(['Pídele a un amigo', 'que ore por ti.'], 4, 'orar')
P['A4-amigos'] = muestra(['Tus amigos también', 'suben versículos.'], 5, 'amiga', null, true)
P['A5-pasaje-de-hoy'] = muestra(['Hoy tú y tus amigos', 'leen lo mismo.'], 7, 'eco', null, true)
for (const [i, como, navegador, pasos] of [[1, 'iPhone', 'Safari', ['Toca Compartir', 'Elige «Agregar a inicio»']], [2, 'Android', 'Chrome', ['Toca los tres puntos', 'Elige «Agregar a la pantalla principal»']]]) P[`A6-instalar-${i}`] = async () => {
  const icono = (await sharp(readFileSync(new URL('../public/icono-512.png', import.meta.url))).resize(360).png().toBuffer()).toString('base64')
  return `${fondo(SOL)}${puntos(2, i - 1, N)}${texto(['Hazme un lugar', 'entre tus apps.'], M, 200, 128, 800, N)}${texto(`En ${como}`, M, 420, 60, 500, N)}
  <rect x="${W - M - 212}" y="360" width="212" height="212" rx="56" fill="${N}"/><clipPath id="ic"><rect x="${W - M - 200}" y="372" width="188" height="188" rx="46"/></clipPath><image x="${W - M - 200}" y="372" width="188" height="188" clip-path="url(#ic)" href="data:image/png;base64,${icono}"/>
  ${[`Abre rollobiblia.com en ${navegador}`, ...pasos].map((t, k) => { const q = quepa(t, 680, 160, 62); return `<rect x="${M}" y="${620 + k * 196}" width="${W - M * 2}" height="172" rx="44" fill="#ffffff"/><circle cx="${M + 86}" cy="${706 + k * 196}" r="48" fill="${N}"/>${texto(String(k + 1), M + 86, 726 + k * 196, 60, 800, SOL, { centro: true })}${texto(q.l, M + 166, 706 + k * 196 - q.h / 2 + q.px * .86, q.px, 800, N, { salto: 1.12 })}` }).join('')}${pie(H, N, SOL)}`
}
P['01-manana-o-noche'] = async () => `${fondo(SOL)}<rect y="675" width="${W}" height="675" fill="${NOCHE.campo}"/>${estrellas(34, 690, 1180, NOCHE.tinta)}
  ${texto(['¿Lees de', 'mañana…'], M, 250, 138, 800, N)}${await sticker('cafe', 500, 560, 130)}
  ${texto(['…o de', 'noche?'], 590, 900, 138, 800, '#ffffff')}${await sticker('duerme', 480, 60, 700)}${pie(H, NOCHE.hondo, '#ffffff')}`
const adivina = (id, t, alto, x, tinta, hondo) => async () => `${deFondo(await escena(id, t, alto, x))}${texto(['¿Qué historia', 'es esta?'], M, y + 120, 146, 800, tinta)}${pie(H, hondo, '#ffffff')}`
P['02-adivina-zaqueo'] = adivina('zaqueo', 1.8, 520, 20, '#1b290d', '#29421a')
P['04-santiago-1'] = () => pasaje('JAS.1.5')
{
  const frase = (i, n, t) => () => { const p = PALETAS[n]; return `${fondo(p.campo)}${puntos(7, i, p.tinta)}${bloque(`«${t}»`, M, 330, W - M * 2, 560, 150, p.tinta)}${texto('¿Está en la Biblia?', M, 1110, 62, 500, p.tinta)}${pie(H, p.hondo, '#ffffff')}` }
  const sale = (i, n, r, t, v, c) => () => { const p = PALETAS[n]; return `${fondo(p.campo)}${puntos(7, i, p.tinta)}${texto(r, M, 320, 230, 800, p.tinta)}${bloque(t, M, 390, W - M * 2, 250, 58, p.tinta, 500)}${tarjeta(v, c, 680, p)}${pie(H, p.hondo, '#ffffff', true)}` }
  P['05-esta-en-la-biblia-1'] = async () => `${fondo(SOL)}${puntos(7, 0, N)}${texto(['¿Está en', 'la Biblia?'], M, 250, 190, 800, N)}${texto(['Tres frases.', 'Piensa antes de deslizar.'], M + 4, 520, 62, 500, N, { salto: 1.2 })}${poner(rulo({ cara: OJO.abiertos(-3, -3) + BOCA.o(), brazos: [[-130, 84], [130, 84]] }), 560, H - 120, 600)}${pie(H, N, SOL)}`
  P['05-esta-en-la-biblia-2'] = frase(1, 0, 'Ayúdate, que Dios te ayudará.')
  P['05-esta-en-la-biblia-3'] = sale(2, 0, 'No.', 'Es un refrán. Sobre la salvación, Pablo escribió:', `«${biblia('ROM.5.6')}»`, 'Romanos 5:6')
  P['05-esta-en-la-biblia-4'] = frase(3, 3, 'Hay tiempo para todo.')
  P['05-esta-en-la-biblia-5'] = sale(4, 3, 'Sí.', 'Así empieza un poema muy conocido:', `«${biblia('ECC.3.1')}»`, 'Eclesiastés 3:1')
  P['05-esta-en-la-biblia-6'] = frase(5, 7, 'Al que madruga, Dios lo ayuda.')
  P['05-esta-en-la-biblia-7'] = sale(6, 7, 'No.', 'También es un refrán. Un salmo habla de madrugar:', `«${biblia('PSA.127.2')}»`, 'Salmos 127:2')
}
P['06-con-cual-llegas'] = async () => {
  const s = await Promise.all(['gracias', 'cafe', 'triste', 'ora', 'pena', 'duerme'].map((id, i) => sticker(id, 310, 45 + (i % 3) * 340, 400 + Math.floor(i / 3) * 410)))
  const n = s.map((_, i) => `<circle cx="${92 + (i % 3) * 340}" cy="${440 + Math.floor(i / 3) * 410}" r="38" fill="${SOL}"/>${texto(String(i + 1), 92 + (i % 3) * 340, 457 + Math.floor(i / 3) * 410, 52, 800, N, { centro: true })}`)
  return `${fondo('#eef6f6')}${texto(['¿Con cuál', 'llegas hoy?'], M, y + 110, 138, 800, N)}${s.join('')}${n.join('')}${pie(H, N, SOL)}`
}
P['07-completa-proverbios'] = () => {
  const p = PALETAS[6], t = biblia('PRO.17.17').replace('hermano.', '').trim(), q = quepa(t, W - M * 2, 600, 104), u = q.l.at(-1), x0 = M + ancho(u + ' ', q.px, 800), yy = 430 + q.px * .82 + (q.l.length - 1) * q.px * 1.12
  const cabe = x0 + 380 < W - M, bx = cabe ? x0 : M, by = cabe ? yy : yy + q.px * 1.3
  return `${fondo(p.campo)}${texto('Completa el versículo', M, y + 90, 76, 500, p.tinta)}${texto(q.l, M, 430 + q.px * .82, q.px, 800, p.tinta, { salto: 1.12 })}
  <rect x="${bx}" y="${by - q.px * .82}" width="420" height="${q.px * 1.05}" rx="26" fill="#ffffff"/>${texto('?', bx + 210, by, q.px, 800, p.hondo, { centro: true })}
  ${loma(H - 330, 150, p.a, .05)}${poner(rulo({ cara: OJO.abiertos(3, -5) + BOCA.w(), brazos: [[-60, 70], [-150, 84]] }), 240, H - 118, 340)}${pie(H, p.hondo, '#ffffff', true)}`
}
{
  const T = '#08263f', hondo = '#29421a', capa = (k, n, t, alto, x, dentro, cred = true) => async () => `${deFondo(await escena('bartimeo', t, alto, x))}<rect width="${W}" height="${H}" fill="url(#cielo)"/><defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#d3e5e6"/><stop offset=".52" stop-color="#d3e5e6" stop-opacity="0"/></linearGradient></defs>${puntos(5, k, T)}${dentro}${pie(H, hondo, '#ffffff', cred)}`
  const v = (k, ref, t, x, alto) => capa(k, 5, t, alto, x, `${texto(nombreRef(ref), M, y + 70, 46, 500, T)}${bloque(biblia(ref).replace(/―\s*/g, '—'), M, y + 110, W - M * 2, 470, 78, T)}`)
  P['08-bartimeo-1'] = capa(0, 5, .8, 440, 20, `${texto(['Le dijeron', 'que se callara.'], M, y + 150, 142, 800, T)}${texto('Gritó más fuerte.', M, y + 390, 70, 500, T)}`, false)
  P['08-bartimeo-2'] = v(1, 'MRK.10.46-47', .8, 20, 560)
  P['08-bartimeo-3'] = v(2, 'MRK.10.48', 1.8, 30, 470)
  P['08-bartimeo-4'] = v(3, 'MRK.10.49-50', 2.8, 30, 600)
  P['08-bartimeo-5'] = capa(4, 5, 2.95, 560, 30, `${texto(nombreRef('MRK.10.51'), M, y + 70, 46, 500, T)}${bloque('—¿Qué quieres que te haga? —le preguntó Jesús.', M, y + 110, W - M * 2, 330, 100, T)}${texto('¿Y qué le pidió?', M, y + 510, 64, 500, T)}`)
}
P['10-oracion-marcos-9'] = () => {
  const p = PALETAS[4]
  return `${fondo(p.campo)}${estrellas(50, 40, 1000, p.tinta, 3)}${texto('Una oración para cuando dudas', M, y + 70, 62, 500, p.b)}${bloque(`«${limpia(biblia('MRK.9.24')).replace(/^.*?―\s*/, '').replace(/\.$/, '')}».`, M, 330, W - M * 2, 480, 150, '#ffffff')}
  ${texto(['Un padre, a Jesús', 'Marcos 9:24'], M, 860, 48, 500, p.c, { salto: 1.25 })}${loma(H - 320, 150, p.a, .05)}${poner(rulo({ cara: OJO.dormida() + BOCA.w(), brazos: [[38, 62], [-38, 62]], alFrente: [1, 1] }), 790, H - 130, 420)}${pie(H, p.hondo, '#ffffff', true)}`
}
P['11-romanos-5'] = () => pasaje('ROM.5.8')
P['12-jonas-cuatro-dias'] = async () => {
  const p = PALETAS[0], f = [['Jue 18', 'Jonás 1', 'El barco'], ['Vie 19', 'Jonás 2', 'El pez'], ['Sáb 20', 'Jonás 3', 'La ciudad'], ['Dom 21', 'Jonás 4', 'La planta']]
  return `${fondo(p.campo)}${texto(['Jonás,', 'en cuatro', 'días'], M, y + 80, 116, 800, '#ffffff')}${await sticker('jonas', 400, 640, 20)}
  ${f.map(([d, c, q], i) => `<rect x="${M}" y="${430 + i * 190}" width="${W - M * 2}" height="164" rx="44" fill="${i % 2 ? p.a : p.hondo}"/>${texto(d, M + 44, 532 + i * 190, 52, 500, '#ffffff')}${texto(c, M + 290, 532 + i * 190, 66, 800, '#ffffff')}${texto(q, M + 590, 532 + i * 190, 58, 500, p.b)}`).join('')}${pie(H, p.hondo, '#ffffff')}`
}
P['13-doce-historias'] = async () => {
  const ids = ['marrojo', 'jose', 'goliat', 'elias', 'leones', 'tormenta', 'pedro', 'bartimeo', 'manto', 'zaqueo', 'samaritano', 'prodigo'], w = 296, h = 185
  const c = await Promise.all(ids.map(async (id, i) => { const x0 = 66 + (i % 3) * 326, y0 = 340 + Math.floor(i / 3) * 218
    const b = (await sharp(readFileSync(new URL(`../public/historias/${id}.webp`, import.meta.url))).resize(w * 2, h * 2).png().toBuffer()).toString('base64')
    return `<clipPath id="c${i}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="26"/></clipPath><image x="${x0}" y="${y0}" width="${w}" height="${h}" clip-path="url(#c${i})" href="data:image/png;base64,${b}"/><circle cx="${x0 + 34}" cy="${y0 + 34}" r="27" fill="${SOL}"/>${texto(String(i + 1), x0 + 34, y0 + 47, 38, 800, N, { centro: true })}` }))
  return `${fondo('#eef6f6')}${texto(['¿Cuál nunca leíste', 'completa?'], M - 18, y + 90, 112, 800, N)}${c.join('')}${pie(H, N, SOL)}`
}
P['14-jonas-pregunta'] = () => {
  const p = PALETAS[5], t = biblia('JON.4.11').trim()
  return `${fondo(p.campo)}${texto(['El libro de Jonás', 'termina con una', 'pregunta.'], M, y + 90, 112, 800, p.tinta)}${tarjeta(`«${t.slice(0, 1).toUpperCase()}${t.slice(1)}»`, 'Jonás 4:11', 460, p, 50)}${loma(H - 260, 120, p.a, .05)}${texto(['Y no cuenta', 'qué respondió.'], M, 1010, 56, 500, p.tinta, { salto: 1.15 })}${poner(rulo({ cara: OJO.abiertos(-4, -5) + BOCA.recta(), brazos: [[30, 70], [-150, 70]] }), 860, H - 118, 290)}${pie(H, p.hondo, '#ffffff', true)}`
}
P['16-salmo-119'] = () => {
  const p = PALETAS[8]
  return `${fondo(p.campo)}${texto(['El salmo más largo', 'tiene 176 versículos.'], M, y + 80, 88, 500, p.tinta, { salto: 1.1 })}${texto(['En el último', 'hay una oveja.'], M, y + 320, 138, 800, p.b)}${tarjeta(`«${biblia('PSA.119.176')}»`, 'Salmos 119:176', 610, p, 50)}${loma(H - 300, 140, p.a, .05)}${poner(rulo({ cara: OJO.abiertos(0, -4) + BOCA.recta(), giro: 5 }), 800, H - 118, 300)}${pie(H, p.hondo, '#ffffff', true)}`
}
P['17-adivina-elias'] = adivina('elias', .7, 520, 10, '#431238', '#431238')

const D = process.argv[2] ?? new URL('../diseno/redes/febrero/', import.meta.url).pathname
mkdirSync(D, { recursive: true })
const pide = process.argv[3]
await Promise.all(Object.entries(P).filter(([n]) => !pide || n.startsWith(pide)).map(async ([n, f]) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${await f()}</svg>`, 'utf8'), { unlimited: true }).jpeg({ quality: 90, mozjpeg: true }).toFile(`${D}/${n}.jpg`)))
console.log(Object.keys(P).length)
