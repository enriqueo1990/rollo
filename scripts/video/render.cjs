// Dibuja un video (promo, amigos o rulo) cuadro por cuadro.
//   node scripts/video/render.cjs promo hoja 0,2.5,12   capturas sueltas, para revisar: .video/hoja/
//   node scripts/video/render.cjs promo trozo 0 600     cuadros 0 a 599 (30 por segundo): .video/cuadros-promo/
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const RAIZ = path.resolve(__dirname, '../..'), SALE = RAIZ + '/.video'
fs.mkdirSync(SALE, { recursive: true })

// La página: las escenas, con el dibujo y los gestos de Rulo tomados de diseno/rulo-simple.html.
function pagina(video) {
  const h = fs.readFileSync(RAIZ + '/diseno/rulo-simple.html', 'utf8')
  const entre = (a, b) => { const i = h.indexOf(a), j = h.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`rulo-simple.html cambió: falta «${i < 0 ? a : b}»`); return h.slice(i, j) }
  // El teléfono que sostiene al principio, en el lugar del pergamino.
  const tel = '<g id="tel"><rect x="162" y="270" width="76" height="112" rx="13" fill="#0c2238" stroke="#ffc64a" stroke-width="5"/><path d="M192 282h16" stroke="#ffc64a" stroke-width="4" stroke-linecap="round"/></g>'
  const rulo = entre('<svg id="rulo"', '</main>').replace('<g id="pergamino">', () => tel + '<g id="pergamino">').replaceAll('Avenir Next, system-ui, sans-serif', 'Alegreya Sans')
  const letras = [500, 700, 800].map((w) => `@font-face{font-family:'Alegreya Sans';font-weight:${w};src:url(file://${RAIZ}/node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-${w}-normal.woff2)}`).join('')
  // Los toques que anotó grabar.cjs en cada clip.
  const toques = {}
  for (const f of fs.existsSync(SALE + '/clips') ? fs.readdirSync(SALE + '/clips') : []) if (f.endsWith('.json')) toques[f.slice(0, -5)] = JSON.parse(fs.readFileSync(`${SALE}/clips/${f}`))
  return fs.readFileSync(`${__dirname}/${video}.html`, 'utf8')
    .replace('/*GUION*/', () => fs.readFileSync(`${__dirname}/${video}.json`, 'utf8')).replace('/*TIEMPOS*/', () => fs.readFileSync(`${SALE}/${video}.json`, 'utf8'))
    .replace('/*TOQUES*/', () => JSON.stringify(toques)).replace('/*FACES*/', () => letras).replace('/*RULO_CSS*/', () => entre('/* Cada pieza gira', '@media (prefers-reduced-motion')).replace('<!--RULO-->', () => rulo).replace('/*RULO_JS*/', () => entre('const lana =', 'const poner') + '\n')
}

(async () => {
  const [, , video, modo, a, z] = process.argv
  const archivo = `${SALE}/video-${process.pid}.html`
  fs.writeFileSync(archivo, pagina(video))
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] })
  try {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
    p.on('pageerror', (e) => console.error(e.message))
    await p.goto('file://' + archivo)
    await p.evaluate(() => Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 40px "Alegreya Sans"`))))
    const sacar = async (t, como) => { await p.evaluate((t) => cuadro(t), t); await p.screenshot(como) }
    await p.evaluate(() => cuadro(0.5))
    if (modo === 'hoja') {
      fs.rmSync(SALE + '/hoja', { recursive: true, force: true })
      for (const t of a.split(',')) await sacar(+t, { path: `${SALE}/hoja/${String(Math.round(t * 100)).padStart(5, '0')}.png` })
    } else for (let f = +a; f < +z; f++) await sacar(f / 30, { path: `${SALE}/cuadros-${video}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 })
  } finally { await b.close(); fs.rmSync(archivo, { force: true }) }
})().catch((e) => { console.error(e.message); process.exit(1) })
