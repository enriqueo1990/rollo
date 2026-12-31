// La música de las historias: que cada una tenga la suya, que cierre bien y que no salte de clima en medio de nada.
import test from 'node:test'
import assert from 'node:assert/strict'
import { HISTORIAS } from '../src/datos/historias.js'
import { CLIMAS, PARTITURA, climaEn } from '../src/escenas/musica.js'
import { conMusica } from '../src/escenas/lista.js'
import { compas, dibujarNota } from '../src/lib/musica.js'

test('todas las historias tienen música, y ninguna sobra', () => {
  assert.deepEqual(Object.keys(PARTITURA).sort(), HISTORIAS.map((h) => h.id).sort())
})

for (const { id, titulo, partes } of HISTORIAS) test(`${titulo}: sus climas existen y van en orden, dentro de la historia`, () => {
  const { climas } = PARTITURA[id]
  assert.equal(climas[0][0], 0)
  climas.forEach(([t, cual], i) => {
    assert.ok(CLIMAS[cual], cual)
    assert.ok(t <= partes.length + 1, `${cual} en ${t}`)
    if (i) { assert.ok(t > climas[i - 1][0], `${cual} en ${t}`); assert.notEqual(cual, climas[i - 1][1]) }
    assert.equal(climaEn(id, t), cual)
  })
})

for (const [nombre, c] of Object.entries(CLIMAS)) test(`${nombre}: cada compás cierra y nada desafina`, () => {
  for (const [b, notas] of (c.canto ?? []).entries()) {
    assert.equal(notas.reduce((s, [, d]) => s + d, 0), c.pulsos, `compás ${b}`)
    // La primera nota de cada compás es de su acorde.
    assert.ok([0, 2, 4].includes((((notas[0][0] - c.acordes[b]) % 7) + 7) % 7), `compás ${b}`)
  }
  if (c.canto) assert.equal(c.canto.length, c.acordes.length)
  for (const p of Object.values(PARTITURA)) for (let n = -2; n < 16; n++) for (const q of compas(p, nombre, n)) {
    assert.ok(q.t >= 0 && q.t < c.pulsos)
    if (q.i === 'tambor') continue
    // Ni tan grave que el teléfono no lo dé, ni tan agudo que moleste.
    assert.ok(q.m >= 38 && q.m <= 91, `${q.i} ${q.m}`)
    assert.ok([0, 2, 4, 5, 7, 9, 11].includes((((q.m - p.tono) % 12) + 12) % 12), `${q.i} ${q.m}`)
  }
})

test('las notas dibujadas empiezan y terminan en silencio', () => {
  for (const tipo of ['arpa', 'caja', 'campana']) {
    const d = dibujarNota(tipo, 72)
    assert.equal(Math.abs(d[0]), 0)
    assert.equal(Math.abs(d.at(-1)), 0)
    assert.ok(d.every((x) => Math.abs(x) < 1.3))
  }
})

test('en Para ti la música espera a que la persona empiece la historia', () => {
  assert.equal(conMusica({ tipo: 'historia', escena: 'belen' }), false)
  assert.equal(conMusica({ tipo: 'historia', escena: 'belen', sola: true }), true)
  assert.equal(conMusica({ tipo: 'verso', escena: 'belen' }), true)
  assert.equal(conMusica({ tipo: 'verso' }), false)
  assert.equal(conMusica(undefined), false)
})
