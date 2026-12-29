// Los stickers de Rulo para pegar en una tarjeta: un cuadro quieto de cada gesto de diseno/rulo-simple.html, sin fondo.
// Escribe src/lib/rulo-pegatinas.js. Se corre a mano cuando cambia ese archivo; abre Chrome con puppeteer-core, que este proyecto
// no trae: RULO_PUPPETEER dice en qué carpeta está instalado.   node scripts/rulo-pegatinas.mjs
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const rq = createRequire(process.env.RULO_PUPPETEER ?? '/Users/ibg/Developer/proyectos/leetubiblia/')
const m = await import(rq.resolve('puppeteer-core')), pp = m.default ?? m
// Gesto, nombre y el momento (ms) en que se toma el cuadro.
const GESTOS = [['saluda', 'Hola', 1500], ['abraza', 'Te quiero', 1300], ['ora', 'Estoy orando', 1500], ['gracias', '¡Gracias, Señor!', 2100], ['animo', '¡Ánimo!', 1750], ['amen', 'Amén', 1500], ['celebra', '¡Bien!', 1700],
  ['salta', '¡Sí!', 1750], ['lee', 'Leyendo', 1500], ['guina', 'Guiño', 1600], ['picara', 'Pícara', 1500], ['triste', 'Triste', 1600], ['enojada', 'Enojada', 1600], ['duerme', 'Buenas noches', 3000]]
const pagina = fileURLToPath(new URL('../diseno/rulo-simple.html', import.meta.url))
const b = await pp.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
const salida = await Promise.all(GESTOS.map(async ([gesto, nombre, ms], i) => {
  const p = await b.newPage()
  await p.setViewport({ width: 800, height: 900 })
  await p.goto(`file://${pagina}?estado=${gesto}`)
  await new Promise((r) => setTimeout(r, ms))
  const svg = await p.evaluate((i) => {
    const raiz = document.querySelector('#rulo'), NS = 'http://www.w3.org/2000/svg', n = (x) => +x.toFixed(2)
    const FUERA = ['sombra', 'gloria'] // sin piso ni rayos: va pegado sobre cualquier fondo
    const hex = (c) => { const v = c.match(/[\d.]+/g); return v ? '#' + v.slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join('') : c }
    const base = raiz.appendChild(document.createElementNS(NS, 'g')), M0 = base.getCTM(); base.remove()
    const ser = (el, pm) => {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || FUERA.includes(el.id) || +cs.opacity < 0.06) return ''
      const m = el.getCTM(), l = pm.inverse().multiply(m)
      const quieto = Math.abs(l.a - 1) + Math.abs(l.d - 1) + Math.abs(l.b) + Math.abs(l.c) + Math.abs(l.e) + Math.abs(l.f) < 0.005
      let at = quieto ? '' : ` transform="matrix(${[l.a, l.b, l.c, l.d, l.e, l.f].map((x) => +x.toFixed(4)).join(' ')})"`
      for (const a of el.attributes) if (!['id', 'class', 'style', 'transform', 'opacity', 'role', 'aria-label'].includes(a.name)) at += ` ${a.name}="${a.value}"`
      if (+cs.opacity < 0.99) at += ` opacity="${n(+cs.opacity)}"`
      if (cs.strokeDasharray !== 'none' && cs.stroke !== 'none') at += ` stroke-dasharray="${cs.strokeDasharray.replace(/px/g, '')}" stroke-dashoffset="${cs.strokeDashoffset.replace('px', '')}"`
      const hijos = [...el.children].map((h) => ser(h, m)).join('')
      if (!el.children.length && el.tagName === 'g') return ''
      if (el.children.length && !hijos) return ''
      const dentro = el.children.length ? hijos : el.tagName === 'text' ? el.textContent : null
      return dentro === null ? `<${el.tagName}${at}/>` : `<${el.tagName}${at}>${dentro}</${el.tagName}>`
    }
    const dibujo = [...raiz.children].map((h) => ser(h, M0)).join('')
    // Lo que ocupa, para llevarlo a un cuadro de 100.
    const g = raiz.appendChild(document.createElementNS(NS, 'g')); g.innerHTML = dibujo
    const c = g.getBBox(); g.remove()
    const margen = 10, lado = Math.max(c.width, c.height) + margen * 2, k = 100 / lado
    const tx = 50 - (c.x + c.width / 2) * k, ty = 50 - (c.y + c.height / 2) * k
    // El borde blanco de sticker: la silueta engordada y de esquinas redondas, por debajo.
    const filtro = `<filter id="rb${i}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="${n(4.2 / k)}"/><feComponentTransfer><feFuncA type="linear" slope="26" intercept="-2.6"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="over" result="gordo"/><feMorphology in="SourceAlpha" operator="dilate" radius="${n(2.6 / k)}"/><feGaussianBlur stdDeviation="${n(1.1 / k)}"/><feComponentTransfer><feFuncA type="linear" slope="14" intercept="-5"/></feComponentTransfer><feComposite in2="gordo" operator="over" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    return `${filtro}<g filter="url(#rb${i})" transform="translate(${n(tx)} ${n(ty)}) scale(${+k.toFixed(4)})">${dibujo}</g>`
  }, i)
  await p.close()
  return [`Rulo: ${nombre}`, svg.replace(/(\d+\.\d{2})\d+/g, '$1')]
}))
await b.close()
writeFileSync(new URL('../src/lib/rulo-pegatinas.js', import.meta.url), `// Hecho por scripts/rulo-pegatinas.mjs a partir de diseno/rulo-simple.html. No se edita a mano.\n// El orden no cambia: una tarjeta ya enviada apunta a su lugar en la lista.\nexport const RULOS = ${JSON.stringify(salida, null, 1)}\n`)
console.log(salida.map(([nombre, s]) => `${nombre}: ${s.length}`).join('\n'))
