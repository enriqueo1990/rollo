// Lleva a la app el Rulo animado que se prueba en diseno/rulo-simple.html: saca de ahí el dibujo y los movimientos y escribe
// src/lib/rulo-vivo.js y src/rulo-vivo.css. Se corre a mano cuando cambia ese archivo: node scripts/rulo-vivo.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const html = readFileSync(new URL('../diseno/rulo-simple.html', import.meta.url), 'utf8')
const entre = (a, b) => html.slice(html.indexOf(a) + a.length, html.indexOf(b, html.indexOf(a)))

// El dibujo. La lana y el rulo, que en la página de prueba se arman al cargar, van ya calculados.
const lana = (cx, cy, R, r, n, centro) => Array.from({ length: n }, (_, k) => { const a = .35 + k * 2 * Math.PI / n; return `<circle cx="${(cx + R * Math.cos(a)).toFixed(1)}" cy="${(cy + R * Math.sin(a)).toFixed(1)}" r="${r}"/>` }).join('') + `<circle cx="${cx}" cy="${cy}" r="${centro}"/>`
const p = []
for (let k = 0; k <= 104; k++) { const t = k / 104, a = Math.PI * .12 + t * 2.15 * 2 * Math.PI, r = 34 * (1 - t * .88); p.push(`${(200 + r * Math.cos(a)).toFixed(1)} ${(112 + r * Math.sin(a)).toFixed(1)}`) }
let dibujo = entre('aria-label="Rulo, una oveja con un rulo enrollado en la frente">', '</svg>')
  .replace('<g id="lana-cuerpo" fill="#fff6e3"></g>', `<g fill="#fff6e3">${lana(200, 300, 62, 42, 9, 74)}</g>`)
  .replace('<g id="lana-cabeza" fill="#fff6e3"></g>', `<g fill="#fff6e3">${lana(200, 172, 66, 42, 9, 76)}</g>`)
  .replace('<path id="espiral"', `<path id="espiral" d="M${p.join('L')}"`)
  .replace(/<(\w+)([^>]*?) id="([\w-]+)"([^>]*)>/g, (_, e, a, id, b) => { const cierra = b.endsWith('/'), resto = a + (cierra ? b.slice(0, -1) : b), c = resto.match(/ class="([^"]*)"/); return `<${e}${resto.replace(/ class="[^"]*"/, '')} class="rv-${id}${c ? ` ${c[1]}` : ''}"${cierra ? '/' : ''}>` })
  .replace(/>\s+</g, '><').trim()
if (/ id="/.test(dibujo) || !dibujo.includes('rv-espiral" ') && !dibujo.includes('class="rv-espiral"')) throw new Error('El dibujo no salió como se esperaba')

// Los movimientos. Cada regla queda dentro de .rulo-vivo y cada animación lleva un nombre propio, para no chocar con las de la app.
const GESTOS = ['saluda', 'abraza', 'ora', 'gracias', 'celebra', 'lee', 'guina', 'picara', 'salta', 'triste', 'enojada', 'duerme', 'animo', 'amen']
const lineas = entre('/* Cada pieza gira o se estira desde su propio punto de apoyo. */', '  @media (prefers-reduced-motion').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('/*'))
const nombres = lineas.filter((l) => l.startsWith('@keyframes')).map((l) => l.split(/\s+/)[1])
const css = lineas.map((l) => {
  if (l.startsWith('@keyframes')) return l.replace(/^@keyframes (\S+)/, '@keyframes rv-$1')
  const corte = l.indexOf('{'), cuerpo = l.slice(corte).replace(/animation(?:-name)?:[^;}]*/g, (d) => nombres.reduce((x, n) => x.replace(new RegExp(`(?<![\\w-])${n}(?![\\w-])`, 'g'), `rv-${n}`), d))
  const quien = l.slice(0, corte).split(',').map((s) => { s = s.trim(); const g = GESTOS.find((x) => s.startsWith(`.${x} `) || s.startsWith(`.${x}.`)); return (g ? `.rulo-vivo.rv-${g}${s.slice(g.length + 1)}` : `.rulo-vivo ${s}`).replace(/#([\w-]+)/g, '.rv-$1') }).join(', ')
  return `${quien} ${cuerpo}`
})
writeFileSync(new URL('../src/lib/rulo-vivo.js', import.meta.url), `// Hecho por scripts/rulo-vivo.mjs a partir de diseno/rulo-simple.html. No se edita a mano.\nexport const GESTOS = ${JSON.stringify(['quieta', ...GESTOS])}\nexport const DIBUJO = ${JSON.stringify(dibujo)}\n`)
writeFileSync(new URL('../src/rulo-vivo.css', import.meta.url), `/* Hecho por scripts/rulo-vivo.mjs a partir de diseno/rulo-simple.html. No se edita a mano. */\n.rulo-vivo { display: block; flex: none; overflow: visible; }\n.rulo-vivo.sticker { overflow: hidden; }\n.rulo-vivo.rv-pausa, .rulo-vivo.rv-pausa * { animation-play-state: paused !important; }\n${css.join('\n')}\n@media (prefers-reduced-motion: reduce) { .rulo-vivo:not(.rv-celebra), .rulo-vivo:not(.rv-celebra) * { animation: none !important; } .rulo-vivo .rv-espiral { stroke-dashoffset: 0; } }\n`)
console.log(`${css.length} reglas, ${nombres.length} animaciones, dibujo de ${dibujo.length} letras`)
