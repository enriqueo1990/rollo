import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEMAS, PRIMERO } from '../src/datos/temas.js'
import { LIBROS } from '../src/datos/libros.js'
import { leerRef, refValida } from '../src/lib/ref.js'
import { trozos } from '../src/lib/trozos.js'
import { PALETAS } from '../src/lib/paletas.js'
import { CITAS } from '../src/datos/citas.js'
import { siguienteCita } from '../src/lib/citas.js'
import { aspecto, aspectoDe, aReceta, deReceta } from '../src/lib/aspecto.js'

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
  for (const p of [...PALETAS, ...[0, 1, 2, 3, 4].map((base) => aspecto({ tipo: 'cita', base, semilla: 1 }, 0).paleta)]) {
    const [x, y] = [lum(p.campo), lum(p.tinta)].sort((a, b) => b - a)
    assert.ok((x + 0.05) / (y + 0.05) >= 7, `${p.campo}: ${(x + 0.05) / (y + 0.05)}`)
  }
})

test('cada tema tiene citas con fuente, sin repetir y de largo razonable', () => {
  assert.equal(new Set(CITAS.map((c) => c.id)).size, CITAS.length)
  for (const { id } of TEMAS) assert.equal(CITAS.filter((c) => c.tema === id).length, 4, id)
  for (const c of CITAS) {
    assert.ok(c.autor && c.detalle && c.texto, c.id)
    assert.ok(`${c.pregunta ?? ''} ${c.texto}`.length <= 420, `${c.id} es demasiado larga`)
    assert.match(c.texto, /[.!?]$/, c.id)
  }
})

test('la cita sigue el tema del pasaje y no se repite', () => {
  const todos = TEMAS.map((t) => t.id)
  const salen = Array.from({ length: 5 }, () => siguienteCita(['ansiedad'], todos))
  assert.ok(salen.slice(0, 4).every((c) => c.tema === 'ansiedad'))
  assert.notEqual(salen[4].tema, 'ansiedad')
  while (siguienteCita([], todos)) salen.push(1)
  assert.equal(salen.length, CITAS.length)
})

test('solo se abren referencias que existen', () => {
  for (const r of [...TEMAS.flatMap((x) => x.refs), ...CITAS.map((c) => c.id)]) assert.ok(refValida(r), r)
  for (const r of ['PSA.151.1', '__proto__', 'XXX.1.1', 'PSA.1.9-2', 'cita:nada', '', null, 3]) assert.ok(!refValida(r), String(r))
})

test('la receta de una tarjeta la reproduce igual', () => {
  for (const [ref, tipo] of [['PSA.23.1', 'verso'], ['cita:H1', 'cita']]) for (let base = 0; base < 12; base++) {
    const v = aspecto({ tipo, base, semilla: 4294967295, ref }, 2)
    const r = aReceta(ref, v, 'vbl')
    assert.match(r, /^\d{1,2}\.[a-z]{2,14}\.\d{1,12}\.[a-z0-9]{2,10}$/)
    assert.deepEqual(deReceta(ref, r, ''), { ...v, version: 'vbl' })
  }
  for (const mala of [null, '99.camino.1.vbl', '1.nada.1.vbl', 'x']) assert.deepEqual(deReceta('PSA.23.1', mala, 'x'), aspectoDe('PSA.23.1', 'x'))
})
