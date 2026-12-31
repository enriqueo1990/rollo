// Cada módulo tiene sus estilos: un archivo de src/estilos con sus dueños en la primera línea.
//   /* @modulo hoy.jsx @presta .historia a editor; .previa a perfil */
// Una clase es de un solo módulo. Lo que usan varios es una pieza (piezas.css) o se presta a la vista de todos.
// Nació de una falla: la escena de Explorar se llamó .escenario, como las historias de los amigos, y las tapó.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import postcss from 'postcss'
import { parseAst } from 'vite'

const src = new URL('../src/', import.meta.url)
const leer = (ruta) => readFileSync(new URL(ruta, src), 'utf8')
const COMUNES = ['estilos/base.css', 'estilos/piezas.css', 'rulo-vivo.css']
const clasesDe = (selector) => [...selector.matchAll(/\.(-?[\p{L}_][\p{L}\w-]*)/gu)].map((m) => m[1])

// ── Lo que dice un archivo de estilos: sus clases y cada selector completo, también los anidados. ──
export function selectores(css) {
  const salida = []
  postcss.parse(css).walkRules((r) => {
    if (r.parent.type === 'atrule' && r.parent.name.endsWith('keyframes')) return
    let partes = r.selectors
    for (let p = r.parent; p && p.type !== 'root'; p = p.parent) if (p.type === 'rule') partes = p.selectors.flatMap((a) => partes.map((b) => (b.includes('&') ? b.replaceAll('&', a) : `${a} ${b}`)))
    for (const s of partes) salida.push({ s, linea: r.source.start.line })
  })
  return salida
}

function modulo(nombre, css) {
  const cabeza = css.match(/^\/\* @modulo ([^@*]+?)(?: @presta ([^*]+?))? \*\//)
  const presta = {}
  for (const parte of cabeza?.[2]?.split(';') ?? []) {
    const [clases, a] = parte.split(' a ')
    for (const c of clasesDe(clases)) presta[c] = a.split(',').map((x) => x.trim())
  }
  return { nombre, corto: nombre.replace(/^.*\/|\.css$/g, ''), duenos: cabeza?.[1].split(',').map((x) => x.trim()) ?? [], presta, selectores: selectores(css) }
}

// ── Las clases que pone un componente: los textos de className, sin lo que solo se compara. ──
export function clasesUsadas(codigo) {
  const usadas = new Set()
  const textos = (n) => {
    if (!n || typeof n !== 'object') return []
    if (Array.isArray(n)) return n.flatMap(textos)
    if (n.type === 'Literal') return typeof n.value === 'string' ? [n.value] : []
    if (n.type === 'TemplateLiteral') return [n.quasis.map((q) => q.value.cooked).join('\0'), ...textos(n.expressions)]
    if (n.type === 'ConditionalExpression') return [...textos(n.consequent), ...textos(n.alternate)]
    if (n.type === 'LogicalExpression') return [...(n.operator === '&&' ? [] : textos(n.left)), ...textos(n.right)]
    if (n.type === 'BinaryExpression' && n.operator !== '+') return []
    return Object.entries(n).flatMap(([k, v]) => (k === 'type' ? [] : textos(v)))
  }
  const anotar = (t) => { for (const c of t.split(/\s+/)) if (c && !c.includes('\0')) usadas.add(c) }
  const andar = (n) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(andar)
    if (n.type === 'JSXAttribute' && ['className', 'clase'].includes(n.name.name)) textos(n.value).forEach(anotar)
    if (n.type === 'CallExpression' && n.callee.object?.property?.name === 'classList') textos(n.arguments).forEach(anotar)
    Object.values(n).forEach(andar)
  }
  andar(parseAst(codigo, { lang: 'jsx' }))
  return usadas
}

// ── Las reglas ──
export function revisar(comunes, modulos, codigos) {
  const fallas = []
  const comun = new Set(comunes.flatMap((css) => selectores(css)).flatMap(({ s }) => clasesDe(s)))
  const prestada = (c, a) => modulos.some((m) => m.presta[c]?.includes(a))
  const duenas = {}
  for (const m of modulos) for (const { s } of m.selectores) for (const c of clasesDe(s)) if (!comun.has(c) && !prestada(c, m.corto)) (duenas[c] ??= new Set()).add(m)
  for (const [c, ms] of Object.entries(duenas)) if (ms.size > 1) fallas.push(`.${c} está en ${[...ms].map((m) => m.nombre).join(' y ')}: ponle otro nombre a una`)
  const propia = (c, m) => duenas[c]?.has(m)
  for (const m of modulos) {
    for (const { s, linea } of m.selectores) if (!clasesDe(s).some((c) => propia(c, m)) && !/\[data-vista=/.test(s)) fallas.push(`${m.nombre}:${linea} «${s}» cambia algo de todos: empieza por una clase del módulo`)
    for (const c in m.presta) if (!propia(c, m)) fallas.push(`${m.nombre} presta .${c}, que no es suya`)
  }
  for (const [archivo, codigo] of Object.entries(codigos)) {
    for (const c of clasesUsadas(codigo)) {
      if (comun.has(c)) continue
      if (!duenas[c]) { fallas.push(`${archivo} usa .${c}, que no tiene estilo`); continue }
      const suyos = modulos.filter((m) => m.duenos.includes(archivo))
      if (![...duenas[c]].some((m) => suyos.includes(m)) && !suyos.some((m) => prestada(c, m.corto))) fallas.push(`${archivo} usa .${c}, que es de ${[...duenas[c]].map((m) => m.nombre).join(', ')}`)
    }
  }
  return fallas
}

const archivos = [...readdirSync(new URL('estilos/', src)).filter((n) => n.endsWith('.css') && n !== 'tokens.css').map((n) => `estilos/${n}`), 'juego.css'].filter((n) => !COMUNES.includes(n))
const modulos = archivos.map((n) => modulo(n, leer(n)))
const codigos = Object.fromEntries(readdirSync(src).filter((n) => n.endsWith('.jsx')).map((n) => [n, leer(n)]))

test('cada archivo de estilos dice de quién es', () => {
  assert.deepEqual(modulos.filter((m) => !m.duenos.length || m.duenos.some((d) => !existsSync(new URL(d, src)))).map((m) => m.nombre), [])
})

test('ningún módulo pisa a otro', () => {
  assert.deepEqual(revisar(COMUNES.map(leer), modulos, codigos), [])
})

test('ningún módulo usa la animación de otro', () => {
  const nombres = (n) => [...leer(n).matchAll(/@keyframes\s+([^\s{]+)/g)].map((m) => m[1])
  const comunes = COMUNES.flatMap(nombres)
  assert.deepEqual(archivos.flatMap((n) => {
    const suyas = [...comunes, ...nombres(n)]
    return [...leer(n).matchAll(/animation(?:-name)?:\s*([^;}]+)/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(',').map((p) => p.trim().split(/\s+/)[0])).filter((a) => a !== 'none' && !suyas.includes(a)).map((a) => `${n}: ${a}`)
  }), [])
})

// La prueba también se prueba: con las dos fallas que hubo, avisa.
test('avisa cuando dos módulos se pisan', () => {
  const a = modulo('a.css', '/* @modulo a.jsx */ .fondo { color: red; }'), con = (css, codigo = {}) => revisar(['.boton { color: red; }'], [a, modulo('b.css', `/* @modulo b.jsx */ ${css}`)], codigo)
  assert.equal(con('.fondo { top: 0; }').length, 1) // la misma clase en dos módulos
  assert.equal(con('.b { & .boton { top: 0; } } .boton { top: 0; }').length, 1) // una pieza cambiada para todos
  assert.equal(con('.b { top: 0; }', { 'b.jsx': 'const B = ({ x }) => <i className={x === "fondo" ? "b" : `b ${x}`} />' }).length, 0)
  assert.equal(con('.b { top: 0; }', { 'b.jsx': 'const B = ({ x }) => <i className={`b${x ? " fondo" : ""}`} />' }).length, 1) // la clase de otro
})
