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

// Lo que la app le mejora al dibujo de esa página, que es también el del video y por eso no se toca allá: contorno por fuera, sombra bajo la cabeza,
// ojos en blanco y patas un poco más largas. Son las mismas medidas de los stickers (diseno/stickers/rulo-marca.mjs) y de la cabeza quieta (src/lib/oveja.js).
const TINTA = '#0c2238', CREMA = '#fff6e3', SOMBRA = '#efd6a6', BLANCO = '#fff', FILO = 8
const cambia = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`Esperaba una sola vez ${a.slice(0, 60)}`); return s.replace(a, () => b) }
const discos = (clase) => { const m = dibujo.match(new RegExp(`<g class="${clase}"><g fill="${CREMA}">((?:<circle[^>]*/>)+)</g>`)); if (!m) throw new Error(`No encontré la lana de ${clase}`); return m[1] }
const crecen = (s) => s.replace(/ r="([\d.]+)"/g, (_, r) => ` r="${+r + FILO}"`)
const cuerpo = discos('rv-cuerpo'), cabeza = discos('rv-cabeza'), COLA = '<g class="rv-echada"><circle cx="50" cy="352" r="17"'
// El contorno va detrás de todo y con las clases de cada parte, para que la siga cuando se mueve.
const contorno = `<g fill="${TINTA}">${cambia(COLA, 'r="17"', `r="${17 + FILO}"`)}/></g><g class="rv-pose-cuerpo"><g class="rv-cuerpo">${crecen(cuerpo)}</g></g><g class="rv-pose-cabeza"><g class="rv-cabeza">${crecen(cabeza)}</g></g></g>`
const sombreado = `<clipPath id="rv-lana">${cuerpo}</clipPath><g clip-path="url(#rv-lana)" class="rv-sombreado"><g fill="${SOMBRA}" transform="translate(0 13)" class="rv-pose-cabeza"><g class="rv-cabeza">${cabeza}</g></g></g>`
dibujo = cambia(dibujo, `<g fill="${CREMA}">${cuerpo}</g>`, `<g fill="${CREMA}">${cuerpo}</g>${sombreado}`)
dibujo = cambia(dibujo, '<g class="rv-todo">', `<g class="rv-todo">${contorno}`)
dibujo = dibujo.replace(/(<g[^>]*class="rv-patas">)(.*?)<\/g>/, (_, a, d) => `${a}${d.replaceAll('height="72"', 'height="90"')}</g>`)
// Las delanteras, un poco más afuera: si no, se pegan al contorno.
dibujo = cambia(cambia(dibujo, '<rect x="104" y="262" width="24"', '<rect x="95" y="262" width="24"'), '<rect x="272" y="262" width="24"', '<rect x="281" y="262" width="24"')
dibujo = dibujo.replace(/(<circle cx="(?:176|224)" cy="196" r="13" fill=")[^"]+/g, `$1${BLANCO}`)
dibujo = cambia(dibujo, `<g fill="none" stroke="${CREMA}" stroke-width="6.5"`, `<g fill="none" stroke="${BLANCO}" stroke-width="6.5"`)
dibujo = cambia(dibujo, 'cy="414" rx="96"', 'cy="430" rx="96"')
// El copete, un pelo más chico: si no, pisa el contorno de arriba. El rulo no cambia.
dibujo = cambia(dibujo, '<circle cx="200" cy="112" r="50"', '<circle cx="200" cy="115" r="49"')

// Los movimientos. Cada regla queda dentro de .rulo-vivo y cada animación lleva un nombre propio, para no chocar con las de la app.
const GESTOS = ['saluda', 'abraza', 'ora', 'gracias', 'celebra', 'lee', 'guina', 'picara', 'salta', 'triste', 'enojada', 'duerme', 'animo', 'amen']
const lineas = entre('/* Cada pieza gira o se estira desde su propio punto de apoyo. */', '  @media (prefers-reduced-motion').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('/*'))
  // El llanto y el humo se mueven solo en su gesto: en los demás están escondidos y gastarían batería.
  .map((l) => l.replace(/^(?=\.chorro|#charco \{|#boca-triste \{)/, '.triste ').replace(/^(?=#marca-enojo g)/, '.enojada '))
const nombres = lineas.filter((l) => l.startsWith('@keyframes')).map((l) => l.split(/\s+/)[1])
const css = lineas.map((l) => {
  if (l.startsWith('@keyframes')) return l.replace(/^@keyframes (\S+)/, '@keyframes rv-$1')
  const corte = l.indexOf('{'), cuerpo = l.slice(corte).replace(/animation(?:-name)?:[^;}]*/g, (d) => nombres.reduce((x, n) => x.replace(new RegExp(`(?<![\\w-])${n}(?![\\w-])`, 'g'), `rv-${n}`), d))
  const quien = l.slice(0, corte).split(',').map((s) => { s = s.trim(); const g = GESTOS.find((x) => s.startsWith(`.${x} `) || s.startsWith(`.${x}.`)); return (g ? `.rulo-vivo.rv-${g}${s.slice(g.length + 1)}` : `.rulo-vivo ${s}`).replace(/#([\w-]+)/g, '.rv-$1') }).join(', ')
  return `${quien} ${cuerpo}`
})
writeFileSync(new URL('../src/lib/rulo-vivo.js', import.meta.url), `// Hecho por scripts/rulo-vivo.mjs a partir de diseno/rulo-simple.html. No se edita a mano.\nexport const GESTOS = ${JSON.stringify(['quieta', ...GESTOS])}\nexport const DIBUJO = ${JSON.stringify(dibujo)}\n`)
writeFileSync(new URL('../src/rulo-vivo.css', import.meta.url), `/* Hecho por scripts/rulo-vivo.mjs a partir de diseno/rulo-simple.html. No se edita a mano. */\n.rulo-vivo { display: block; flex: none; overflow: visible; }\n${css.join('\n')}\n/* El contorno y la sombra giran con su parte: para eso giran todos desde el mismo punto, y no desde el centro de cada uno. */\n.rulo-vivo .rv-cuerpo { transform-box: view-box; transform-origin: 200px 403px; }\n.rulo-vivo .rv-cabeza { transform-box: view-box; transform-origin: 200px 258px; }\n.rulo-vivo.rv-duerme .rv-sombreado { display: none; }\n@media (prefers-reduced-motion: reduce) { .rulo-vivo:not(.rv-celebra), .rulo-vivo:not(.rv-celebra) * { animation: none !important; } .rulo-vivo .rv-espiral { stroke-dashoffset: 0; } }\n`)
console.log(`${css.length} reglas, ${nombres.length} animaciones, dibujo de ${dibujo.length} letras`)
