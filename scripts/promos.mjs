// Dibuja las promociones para instalar la app, con la oveja de protagonista: diseno/promos/*.jpg y una hoja
// con todas. Se corre a mano: node scripts/promos.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import opentype from 'opentype.js'
import crear from 'qrcode-generator'
import sharp from 'sharp'
import wawoff2 from 'wawoff2'
import { arte } from '../src/lib/arte.js'
import { PALETAS } from '../src/lib/paletas.js'
import { oveja, cabeza, poner, icono, N, C, SOL, RULO } from '../src/lib/oveja.js'

const requerir = createRequire(import.meta.url)
const letra = async (peso) => {
  const d = await wawoff2.decompress(readFileSync(requerir.resolve(`@fontsource/alegreya-sans/files/alegreya-sans-latin-${peso}-normal.woff2`)))
  return opentype.parse(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))
}
const fuentes = { 500: await letra(500), 800: await letra(800) }
const ancho = (t, px, peso) => fuentes[peso].getAdvanceWidth(t, px)
// Varias líneas, una por elemento; `centro` las centra en x.
const texto = (lineas, x, y, px, peso, color, { centro = false, salto = 1.02 } = {}) => [].concat(lineas).map((t, i) =>
  `<path fill="${color}" d="${fuentes[peso].getPath(t, centro ? x - ancho(t, px, peso) / 2 : x, y + i * px * salto, px).toPathData(1)}"/>`).join('')
const pastilla = (t, x, y, px, fondo, color) => { const w = ancho(t, px, 800) + px * 1.3; return `<rect x="${x}" y="${y}" width="${w}" height="${px * 1.9}" rx="${px * .95}" fill="${fondo}"/>${texto(t, x + px * .65, y + px * 1.28, px, 800, color)}` }

const q = crear(0, 'M'); q.addData('https://rollobiblia.com'); q.make()
const n = q.getModuleCount()
let puntos = ''
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) puntos += `M${x} ${y}h1v1h-1z`
const qr = (x, y, l) => `<rect x="${x}" y="${y}" width="${l}" height="${l}" rx="${l * .09}" fill="#fff"/><g transform="translate(${x + l * .09} ${y + l * .09}) scale(${(l * .82) / n})"><path shape-rendering="crispEdges" fill="${N}" d="${puntos}"/></g>`

const sello = `data:image/png;base64,${(await sharp(Buffer.from(icono()), { density: 150 }).resize(400).png().toBuffer()).toString('base64')}`
const azar = (s) => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648
const loma = (W, y, alto, color, fase = 0) => `<path fill="${color}" d="M0 ${y + alto * .5}C${W * (.2 + fase)} ${y - alto * .4} ${W * (.45 + fase)} ${y - alto * .3} ${W * .62} ${y + alto * .25}S${W * .9} ${y + alto * .6} ${W} ${y + alto * .1}V9999H0z"/>`
// Un teléfono con una tarjeta de la app adentro, tal como se ve al leer.
const telefono = (x, y, w, id, lineas, cita, p = PALETAS[0], motivo = 'ovejas') => {
  const h = w * 2.05, m = w * .04, wi = w - m * 2, hi = h - m * 2, px = w * .098
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .15}" fill="${N}"/><clipPath id="${id}"><rect x="${x + m}" y="${y + m}" width="${wi}" height="${hi}" rx="${w * .115}"/></clipPath>`
    + `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.campo}"/><svg x="${x + m}" y="${y + m + hi - wi}" width="${wi}" height="${wi}" viewBox="0 0 360 360" overflow="visible">${arte(motivo, p, 42, 360)}</svg>`
    + `${texto(lineas, x + w * .13, y + h * .2, px, 800, p.tinta, { salto: 1.12 })}${texto(cita, x + w * .13, y + h * .2 + lineas.length * px * 1.12 + px * .5, px * .62, 500, p.tinta)}</g>`
    + `<rect x="${x + w * .36}" y="${y + m * 1.7}" width="${w * .28}" height="${w * .06}" rx="${w * .03}" fill="${N}"/>`
}

const piezas = {}
const pieza = (nombre, W, H, dentro) => { piezas[nombre] = { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${dentro}</svg>` } }
const pie = (W, H, color, alto = 150, fondo) => `${fondo ? `<rect y="${H - alto}" width="${W}" height="${alto}" fill="${fondo}"/>` : ''}${texto('rollobiblia.com', W / 2, H - alto * .37, alto * .43, 800, color, { centro: true })}`

// 0. Rulo se presenta.
pieza('0-soy-rulo', 1080, 1920, `<rect width="1080" height="1920" fill="${SOL}"/>
  ${texto(['Hola,', 'soy Rulo'], 78, 300, 190, 800, N)}
  ${texto(['El rulo de mi frente es un rollo:', 'ahí llevo la Biblia para leerla contigo.'], 82, 620, 56, 500, N, { salto: 1.22 })}
  ${texto('el rollo', 330, 800, 60, 800, N)}
  ${poner(oveja({ ojos: 'feliz', rubor: true }), 540, 1750, 890)}
  <path d="M560 782C700 776 742 880 664 968" fill="none" stroke="${N}" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 26"/><path d="M700 962l-40 10 2-42" fill="none" stroke="${N}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  ${pie(1080, 1920, N, 140)}`)
// 1. El rebaño mira el teléfono; la nuestra también, pero pasta en otro lado.
{
  const p = PALETAS[3], gris = '#c3cdc0'
  pieza('1-mejor-pasto', 1080, 1920, `<rect width="1080" height="1920" fill="${p.campo}"/><circle cx="930" cy="170" r="100" fill="${p.c}"/>
    ${texto(['Mismo scroll.', 'Mejor pasto.'], 78, 400, 168, 800, p.hondo)}
    ${texto(['Lee la Biblia deslizando,', 'como en tus redes.'], 82, 720, 60, 500, p.hondo, { salto: 1.2 })}
    ${loma(1080, 1080, 200, '#a9c66f')}
    ${[[170, 1190, 300], [470, 1130, 270], [760, 1160, 290], [990, 1230, 310]].map(([x, y, a]) => poner(oveja({ lana: gris, rulo: null, mira: [0, 16], telefono: '#9fb0c4' }), x, y, a)).join('')}
    ${loma(1080, 1370, 240, p.a, .1)}
    ${poner(oveja({ ojos: 'feliz', rubor: true, telefono: SOL }), 560, 1750, 700)}
    ${pie(1080, 1920, '#ffffff', 150, p.hondo)}`)
}
// 2. De noche, en vez de contar ovejas.
{
  const p = PALETAS[4], r = azar(7)
  pieza('2-cuenta-versiculos', 1080, 1920, `<rect width="1080" height="1920" fill="${p.campo}"/>
    ${Array.from({ length: 46 }, () => `<circle cx="${(r() * 1080).toFixed(0)}" cy="${(r() * 1150).toFixed(0)}" r="${(2 + r() * 4).toFixed(1)}" fill="${p.tinta}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`).join('')}
    <circle cx="870" cy="270" r="118" fill="${p.b}"/><circle cx="822" cy="236" r="104" fill="${p.campo}"/>
    ${texto(['Cuenta versículos,', 'no ovejas.'], 78, 520, 124, 800, p.tinta)}
    ${texto(['Si igual vas a deslizar antes de dormir,', 'que sea algo que te deje en paz.'], 82, 790, 54, 500, p.tinta, { salto: 1.22 })}
    <rect x="78" y="890" width="924" height="272" rx="44" fill="${p.hondo}"/>
    ${texto(['«En paz me acostaré,', 'y asimismo dormiré».'], 128, 990, 64, 800, p.tinta, { salto: 1.15 })}${texto('Salmos 4:8', 128, 1124, 44, 500, p.b)}
    ${loma(1080, 1600, 160, p.a, .05)}
    ${texto('z', 760, 1420, 64, 800, p.c)}${texto('z', 830, 1350, 92, 800, p.c)}${texto('z', 915, 1270, 124, 800, p.c)}
    ${poner(oveja({ ojos: 'dormida', rubor: true }), 500, 1800, 570, -4)}
    ${pie(1080, 1920, '#ffffff', 150, p.hondo)}`)
}
// 3. El Salmo 23 lo dice una oveja.
pieza('3-mi-pastor', 1080, 1080, `<rect width="1080" height="1080" fill="${SOL}"/>
  ${texto(['Lee la Biblia', 'deslizando'], 70, 160, 124, 800, N)}
  ${texto('Gratis, sin anuncios y sin crear una cuenta.', 74, 352, 44, 500, N)}
  ${poner(oveja({ mira: [-14, -6], rubor: true }), 770, 1330, 860)}
  ${telefono(86, 410, 310, 't3', ['Jehová es', 'mi pastor;', 'nada me', 'faltará.'], 'Salmos 23:1')}
  ${pastilla('rollobiblia.com', 560, 950, 46, N, C)}`)
// 4 y 5. Cómo instalarla: la oveja pide un lugar entre las apps.
const instalar = (nombre, donde, pasos) => {
  const tonos = ['#27486b', '#31597f', '#1d3a5a', '#3a6890'], X = 240, Y = 640, w = 480, g = 96, sep = (w - 56 - g * 4) / 3
  let grilla = ''
  for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) {
    const x = X + 28 + c * (g + sep), y = Y + 70 + f * (g + 44)
    grilla += f === 2 && c === 1
      ? `<circle cx="${x + g / 2}" cy="${y + g / 2}" r="${g * .92}" fill="${SOL}" opacity=".28"/><image href="${sello}" x="${x - 14}" y="${y - 14}" width="${g + 28}" height="${g + 28}"/>`
      : `<rect x="${x}" y="${y}" width="${g}" height="${g}" rx="${g * .24}" fill="${tonos[(f * 3 + c) % 4]}"/>`
  }
  let y = 1490
  const lista = pasos.map((lineas, i) => { const y0 = y; y += 62 * lineas.length + 50; return `<circle cx="126" cy="${y0 - 18}" r="44" fill="${N}"/>${texto(String(i + 1), 126, y0, 54, 800, SOL, { centro: true })}${texto(lineas, 200, y0, 54, 800, N, { salto: 1.15 })}` }).join('')
  pieza(nombre, 1080, 1920, `<rect width="1080" height="1920" fill="${SOL}"/>
    ${texto(['Hazme un lugar', 'entre tus apps'], 78, 260, 142, 800, N)}
    ${texto(['Rollo Biblia se instala desde el navegador,', 'sin pasar por la tienda.'], 82, 480, 50, 500, N, { salto: 1.22 })}
    ${poner(cabeza({ mira: [-18, 2], rubor: true }), 815, 1310, 470, 12)}
    <rect x="${X}" y="${Y}" width="${w}" height="640" rx="64" fill="${N}"/><rect x="${X + 14}" y="${Y + 14}" width="${w - 28}" height="612" rx="52" fill="#12304d"/>${grilla}
    ${[[-70, -30, -24], [0, -62, 0], [70, -30, 24]].map(([dx, dy, a]) => `<rect x="${X + 28 + g + sep + g / 2 + dx - 5}" y="${Y + 70 + 2 * (g + 44) + dy - 34}" width="10" height="30" rx="5" fill="${SOL}" transform="rotate(${a} ${X + 28 + g + sep + g / 2 + dx} ${Y + 70 + 2 * (g + 44) + dy - 19})"/>`).join('')}
    ${pastilla(donde, 78, 1318, 40, N, C)}${lista}${pie(1080, 1920, N, 140)}${texto('Rulo', 880, 1262, 58, 800, N, { centro: true })}`)
}
instalar('4-instalar-iphone', 'En iPhone', [['Abre rollobiblia.com en Safari'], ['Toca Compartir'], ['Elige «Agregar a inicio»']])
instalar('5-instalar-android', 'En Android', [['Abre rollobiblia.com en Chrome'], ['Toca los tres puntos'], ['Elige «Agregar a la', 'pantalla principal»']])
// 6. Para proyectar o imprimir: el código se escanea desde lejos.
{
  const p = PALETAS[0]
  pieza('6-pantalla', 1920, 1080, `<rect width="1920" height="1080" fill="${p.campo}"/><circle cx="1090" cy="170" r="90" fill="${p.b}"/>
    ${texto(['Lee la Biblia', 'deslizando'], 110, 250, 170, 800, p.tinta)}
    ${texto(['Gratis, sin anuncios y sin crear una cuenta.'], 114, 520, 56, 500, p.tinta)}
    ${loma(1920, 940, 150, p.a, .2)}${loma(1920, 1030, 90, p.hondo, -.1)}
    ${qr(114, 590, 330)}${texto(['Apunta la cámara', 'y empieza.'], 490, 700, 60, 800, p.tinta, { salto: 1.15 })}${texto('rollobiblia.com', 490, 850, 52, 800, p.b)}
    ${poner(oveja({ ojos: 'feliz', rubor: true }), 1420, 1010, 780)}
    ${texto('Rulo te espera adentro', 1420, 150, 50, 800, p.b, { centro: true })}`)
}
// 7. La oveja perdida, con el teléfono encendido en lo oscuro.
{
  const p = PALETAS[0]
  pieza('7-te-perdiste', 1080, 1080, `<defs><radialGradient id="luz"><stop offset="0" stop-color="${SOL}" stop-opacity=".5"/><stop offset="1" stop-color="${SOL}" stop-opacity="0"/></radialGradient></defs>
    <rect width="1080" height="1080" fill="${p.hondo}"/>
    ${texto(['¿Te perdiste', 'deslizando?'], 74, 190, 128, 800, p.tinta)}
    ${texto(['Hay un Pastor que deja las noventa y nueve', 'y sale a buscarte.'], 78, 400, 48, 500, p.tinta, { salto: 1.22 })}${texto('Lucas 15:4', 78, 540, 40, 500, p.b)}
    <circle cx="760" cy="850" r="330" fill="url(#luz)"/>
    ${poner(oveja({ mira: [0, 16], telefono: SOL }), 760, 1010, 400)}
    ${texto('rollobiblia.com', 78, 1010, 50, 800, p.b)}`)
}

// 10. Qué es, con capturas de la app (diseno/promos/capturas).
{
  const p = PALETAS[0], w = 292, h = w * 800 / 390
  const captura = (archivo, i, lineas) => {
    const x = 78 + i * (w + 24), y = 440, src = `data:image/jpeg;base64,${readFileSync(new URL(`../diseno/promos/capturas/${archivo}.jpg`, import.meta.url)).toString('base64')}`
    return `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="41" fill="${C}"/><clipPath id="c${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34"/></clipPath><image clip-path="url(#c${i})" href="${src}" x="${x}" y="${y}" width="${w}" height="${h}"/>`
      + texto(lineas, x + w / 2, y + h + 62, 37, 800, p.b, { centro: true, salto: 1.14 })
  }
  pieza('10-que-es', 1080, 1350, `<rect width="1080" height="1350" fill="${p.hondo}"/>
    ${texto(['La Biblia, con el gesto', 'de tus redes'], 74, 146, 98, 800, p.tinta)}
    ${texto(['Cada vez que deslizas, aparece la frase que sigue', 'del mismo versículo.'], 78, 326, 43, 500, p.tinta, { salto: 1.2 })}
    ${captura('frase-1', 0, ['Lees una frase'])}${captura('frase-2', 1, ['Deslizas y sigue'])}${captura('explorar', 2, ['O buscas tú'])}
    ${texto(['Gratis, sin anuncios y sin crear una cuenta.', 'En NBLA, NVI, NTV, Nueva Biblia Viva y RV 1909.'], 78, 1176, 41, 500, p.tinta, { salto: 1.25 })}
    ${texto('rollobiblia.com', 78, 1306, 52, 800, p.b)}`)
}
// 11 y 12. Instalar paso a paso, con el dibujo de lo que hay que tocar. Los nombres de los botones cambian con cada
// versión de Safari y de Chrome: revisarlos antes de volver a publicarlas.
{
  const X = 684, A = 318, H = 178, gris = '#d9d3c3', medio = '#8a8f96'
  const puntos3 = (x, y, r, sep, vertical) => [-1, 0, 1].map((k) => `<circle cx="${x + (vertical ? 0 : k * sep)}" cy="${y + (vertical ? k * sep : 0)}" r="${r}" fill="${N}"/>`).join('')
  const compartir = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-10 -8H-20V28H20V-8H10M0 12V-32M-12 -21L0 -33L12 -21"/></g>`
  const mas = (x, y) => `<rect x="${x - 21}" y="${y - 21}" width="42" height="42" rx="11" fill="none" stroke="${N}" stroke-width="5"/><path d="M${x - 10} ${y}h20M${x} ${y - 10}v20" stroke="${N}" stroke-width="5" stroke-linecap="round"/>`
  const halo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SOL}"/>`
  // Cada dibujo se hace en un cuadro de A × H.
  const direccion = `<rect x="22" y="55" width="${A - 44}" height="68" rx="34" fill="#fff"/>${texto('rollobiblia.com', A / 2, 100, 36, 800, N, { centro: true })}`
  const menu = (dibujo, lineas) => `<rect x="18" y="${H / 2 - 52}" width="${A - 36}" height="104" rx="22" fill="${SOL}"/>${dibujo}${texto(lineas, 88, H / 2 + (lineas.length > 1 ? -5 : 10), lineas.length > 1 ? 26 : 29, 800, N, { salto: 1.1 })}`
  const DIBUJOS = {
    direccion,
    iphone2: `${halo(82, 89, 52)}${puntos3(82, 89, 7, 21)}<path d="M150 89h26m-11 -11l11 11l-11 11" fill="none" stroke="${medio}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>${halo(240, 89, 52)}${compartir(240, 91, .95)}`,
    iphone3: menu(mas(54, H / 2), ['Agregar a inicio']),
    iphone4: `<image href="${sello}" x="24" y="45" width="88" height="88"/>${pastilla('Agregar', 134, 57, 34, N, C)}`,
    android2: `<rect x="22" y="55" width="206" height="68" rx="34" fill="#fff"/>${texto('rollobiblia…', 44, 99, 31, 500, N)}${halo(270, 89, 40)}${puntos3(270, 89, 6.5, 18, true)}`,
    android3: menu(mas(54, H / 2), ['Agregar a la', 'pantalla principal']),
    android4: `<image href="${sello}" x="24" y="45" width="88" height="88"/>${pastilla('Instalar', 134, 57, 34, N, C)}`,
  }
  const paso = (nombre, titulo, pasos) => pieza(nombre, 1080, 1350, `<rect width="1080" height="1350" fill="${SOL}"/>
    ${texto(titulo, 74, 150, 112, 800, N)}
    ${texto('No está en la tienda: se instala desde el navegador.', 78, 334, 41, 500, N)}
    ${poner(cabeza({ mira: [-14, 14], rubor: true }), 866, 436, 420, 8)}
    ${pasos.map(([dibujo, lineas, nota], i) => {
      const y = 382 + i * (H + 26), alto = lineas.length * 54 + (nota?.length ?? 0) * 40, y0 = y + (H - alto) / 2 + 42
      return `<rect x="58" y="${y}" width="964" height="${H}" rx="40" fill="${C}"/><circle cx="126" cy="${y + H / 2}" r="42" fill="${N}"/>${texto(String(i + 1), 126, y + H / 2 + 18, 54, 800, SOL, { centro: true })}`
        + texto(lineas, 196, y0, 47, 800, N, { salto: 1.12 }) + (nota ? texto(nota, 196, y0 + lineas.length * 53 - 6, 34, 500, N, { salto: 1.14 }) : '')
        + `<path d="M${X - 6} ${y}h${1022 - X + 6 - 40}a40 40 0 0 1 40 40v${H - 80}a40 40 0 0 1 -40 40h-${1022 - X + 6 - 40}z" fill="${gris}"/><g transform="translate(${X + 7} ${y})">${DIBUJOS[dibujo]}</g>`
    }).join('')}
    ${texto('Listo: Rulo ya está entre tus apps.', 540, 1284, 50, 800, N, { centro: true })}`)
  paso('11-iphone-paso-a-paso', ['Instálala en', 'tu iPhone'], [
    ['direccion', ['Abre rollobiblia.com', 'en Safari']],
    ['iphone2', ['Toca los tres puntos', 'y «Compartir»'], ['¿Sin puntos? Toca Compartir.']],
    ['iphone3', ['Elige «Agregar', 'a inicio»'], ['Si no aparece, toca «Ver más».']],
    ['iphone4', ['Toca «Agregar»'], ['Está arriba, a la derecha.']],
  ])
  paso('12-android-paso-a-paso', ['Instálala en', 'tu Android'], [
    ['direccion', ['Abre rollobiblia.com', 'en Chrome']],
    ['android2', ['Toca los tres puntos'], ['Están arriba, a la derecha.']],
    ['android3', ['Elige «Agregar a la', 'pantalla principal»']],
    ['android4', ['Toca «Instalar»'], ['Y confirma, si te lo pide.']],
  ])
}

const D = new URL('../diseno/promos/', import.meta.url)
for (const [nombre, { svg }] of Object.entries(piezas)) await sharp(Buffer.from(svg)).jpeg({ quality: 90, mozjpeg: true }).toFile(new URL(`${nombre}.jpg`, D).pathname)
// La hoja: todas juntas, para elegir de un vistazo.
const alto = 640, sep = 24
let x = sep
const partes = await Promise.all(Object.values(piezas).map(async ({ svg, W, H }) => { const w = Math.round(W * alto / H), o = { input: await sharp(Buffer.from(svg)).resize({ height: alto }).png().toBuffer(), left: x, top: sep }; x += w + sep; return o }))
await sharp({ create: { width: x, height: alto + sep * 2, channels: 3, background: '#e9e4d8' } }).composite(partes).png().toFile(new URL('hoja.png', D).pathname)
console.log(Object.keys(piezas).join(', '))
