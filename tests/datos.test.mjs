import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEMAS, PRIMERO } from '../src/datos/temas.js'
import { LIBROS } from '../src/datos/libros.js'
import { leerRef } from '../src/lib/ref.js'
import { trozos } from '../src/lib/trozos.js'
import { PALETAS } from '../src/lib/paletas.js'

const libro = (v, c) => JSON.parse(readFileSync(new URL(`../public/biblia/${v}/${c}.json`, import.meta.url)))
const VERSIONES = ['rv1909', 'vbl']

test('cada referencia de los temas existe en las dos versiones', () => {
  for (const v of VERSIONES) for (const r of [PRIMERO, ...TEMAS.flatMap((t) => t.refs)]) {
    const { libro: l, cap, desde, hasta } = leerRef(r)
    assert.ok(hasta - desde <= 2, `${r} es demasiado largo`)
    const vs = libro(v, l)[cap - 1]?.slice(desde - 1, hasta)
    assert.equal(vs?.filter(Boolean).length, hasta - desde + 1, `${v} ${r}`)
  }
})

test('ningún tema repite una referencia', () => {
  for (const t of TEMAS) assert.equal(new Set(t.refs).size, t.refs.length, t.id)
})

test('las frases conservan el texto completo de toda la Biblia', () => {
  for (const v of VERSIONES) for (const { codigo } of LIBROS) for (const t of libro(v, codigo).flat()) {
    const p = trozos(t)
    assert.equal(p.flat().join(' '), t)
    for (const f of p) assert.ok(f.length <= 11, `${codigo}: ${f.join(' ')}`)
  }
})

test('el texto contrasta con el fondo en cada paleta (AA o mejor)', () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  for (const p of PALETAS) {
    const [x, y] = [lum(p.campo), lum(p.tinta)].sort((a, b) => b - a)
    assert.ok((x + 0.05) / (y + 0.05) >= 7, `${p.campo}: ${(x + 0.05) / (y + 0.05)}`)
  }
})
