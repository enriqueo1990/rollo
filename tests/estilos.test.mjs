import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Dos @keyframes con el mismo nombre no avisan: gana el último y rompe la animación del otro.
const css = ['estilos', 'rulo-vivo', 'juego'].map((n) => readFileSync(new URL(`../src/${n}.css`, import.meta.url), 'utf8')).join('\n')
const nombres = [...css.matchAll(/@keyframes\s+([^\s{]+)/g)].map((m) => m[1])

test('cada @keyframes tiene un nombre propio', () => {
  assert.deepEqual(nombres.filter((n, i) => nombres.indexOf(n) !== i), [])
})

test('toda animación usada existe', () => {
  const usadas = [...css.matchAll(/animation(?:-name)?:\s*([^;}]+)/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(',').map((p) => p.trim().split(/\s+/)[0]))
  assert.deepEqual([...new Set(usadas)].filter((n) => n !== 'none' && !nombres.includes(n)), [])
})
