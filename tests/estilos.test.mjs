import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const leer = (ruta) => readFileSync(new URL(`../src/${ruta}`, import.meta.url), 'utf8')
const partes = readdirSync(new URL('../src/estilos/', import.meta.url)).filter((n) => n.endsWith('.css'))
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const css = [...partes.map((n) => `estilos/${n}`), 'rulo-vivo.css', 'juego.css'].map(leer).map(sinComentarios).join('\n')

// Dos @keyframes con el mismo nombre no avisan: gana el último y rompe la animación del otro.
const nombres = [...css.matchAll(/@keyframes\s+([^\s{]+)/g)].map((m) => m[1])

test('cada @keyframes tiene un nombre propio', () => {
  assert.deepEqual(nombres.filter((n, i) => nombres.indexOf(n) !== i), [])
})

test('toda animación usada existe', () => {
  const usadas = [...css.matchAll(/animation(?:-name)?:\s*([^;}]+)/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(',').map((p) => p.trim().split(/\s+/)[0]))
  assert.deepEqual([...new Set(usadas)].filter((n) => n !== 'none' && !nombres.includes(n)), [])
})

test('estilos.css carga todas las partes', () => {
  assert.deepEqual(partes.filter((n) => !leer('estilos.css').includes(`./estilos/${n}`)), [])
})

// Una clase es de una sola parte: dos con el mismo nombre se pisan sin avisar. La de las escenas de Explorar
// se llamó como la de las historias de los amigos, y les tapó el nombre, el botón de cerrar y la respuesta.
test('ninguna clase se define en dos partes', () => {
  const duenas = {}
  for (const n of partes) for (const [, c] of sinComentarios(leer(`estilos/${n}`)).matchAll(/^\.([\w-]+)\s*\{/gm)) (duenas[c] ??= new Set()).add(n)
  assert.deepEqual(Object.entries(duenas).filter(([, en]) => en.size > 1).map(([c, en]) => `.${c}: ${[...en].join(', ')}`), [])
})

// ── El sistema: las medidas y los colores salen de estilos/tokens.css. Uno nuevo se agrega ahí, con nombre. ──
const tokens = sinComentarios(leer('estilos/tokens.css'))
const buscar = (regla, permitido = () => false) => partes.filter((n) => n !== 'tokens.css').flatMap((n) =>
  sinComentarios(leer(`estilos/${n}`)).split('\n').flatMap((linea, i) => [...linea.matchAll(regla)].map((m) => m[0]).filter((v) => !permitido(v, linea, n)).map((v) => `${n}:${i + 1} ${v}`)))

test('ningún color suelto', () => {
  // El negro de una máscara no es un color, y las dos series del panel de administración son de un gráfico.
  assert.deepEqual(buscar(/#[0-9a-f]{3,8}\b/gi, (v, linea) => (v === '#000' && linea.includes('mask')) || linea.includes('--nuevos')), [])
})

test('ninguna letra fuera de la escala', () => {
  assert.deepEqual(buscar(/font-size:\s*(?:\d[\d.]*(?:px|rem)|clamp\(\s*\d)[^;}]*/g), [])
})

test('ninguna curva de movimiento suelta', () => {
  assert.deepEqual(buscar(/cubic-bezier\([^)]*\)/g), [])
})

test('las esquinas salen de la escala', () => {
  assert.deepEqual(buscar(/border-radius:\s*[^;}]*?\b[1-9]\d*px[^;}]*/g, (_, __, n) => n === 'admin.css'), []) // las barras de los gráficos
})

test('toda variable usada está definida', () => {
  const definidas = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
  const jsx = readdirSync(new URL('../src/', import.meta.url)).filter((n) => /\.jsx?$/.test(n)).map(leer).join('\n') + leer('lib/teclado.js')
  for (const m of jsx.matchAll(/['"](--[\w-]+)['"]/g)) definidas.add(m[1])
  assert.deepEqual([...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))].filter((v) => !definidas.has(v)), [])
})

// Contraste: 4,5 para leer, 3 para ver el borde de un campo o un ícono (WCAG AA).
const lista = (selector) => {
  const desde = tokens.indexOf(selector)
  assert.notEqual(desde, -1, `falta ${selector}`)
  return Object.fromEntries([...tokens.slice(desde, tokens.indexOf('}', desde)).matchAll(/(--[\w-]+):\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]))
}
const luz = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4))
  return .2126 * r + .7152 * g + .0722 * b
}
const PARES = [
  [4.5, 'texto', ['fondo', 'superficie', 'suave', 'suave-fuerte', 'aviso']],
  [4.5, 'tenue', ['fondo', 'superficie', 'suave']],
  [4.5, 'accion', ['fondo', 'superficie', 'suave']],
  [4.5, 'sobre-accion', ['accion', 'accion-fuerte']],
  [4.5, 'peligro', ['fondo', 'superficie', 'peligro-suave']],
  [4.5, 'sobre-resaltador', ['resaltador']],
  [4.5, 'sobre-oracion', ['oracion']],
  [4.5, 'papel-tenue', ['papel']],
  [3, 'marco', ['fondo', 'superficie']],
  [3, 'corazon', ['fondo', 'superficie']],
]
const marca = lista(':root {'), claro = { ...marca, ...lista(':root, [data-tema=claro] {') }, oscuro = { ...claro, ...lista('[data-tema=oscuro] {') }
for (const [nombre, tema] of Object.entries({ claro, oscuro, 'oscuro, en un panel': { ...oscuro, ...lista('[data-tema=oscuro] .hoja {') } })) {
  test(`se lee bien: ${nombre}`, () => {
    const valor = (n) => { const v = tema[`--${n}`]; return v.startsWith('var(') ? tema[v.slice(4, -1)] : v }
    const flojos = PARES.flatMap(([minimo, letra, fondos]) => fondos.map((f) => {
      const [a, b] = [luz(valor(letra)), luz(valor(f))].sort((x, y) => y - x)
      return [`${letra} sobre ${f}`, (a + .05) / (b + .05), minimo]
    })).filter(([, r, minimo]) => r < minimo).map(([n, r]) => `${n}: ${r.toFixed(2)}`)
    assert.deepEqual(flojos, [])
  })
}
