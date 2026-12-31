import test from 'node:test'
import assert from 'node:assert/strict'
import { MUESTRAS } from '../diseno/piezas.js'
import * as animales from '../src/escenas/animales.js'
import { GESTOS, marcha, multitud, persona } from '../src/escenas/gente.js'
import { aplanar } from '../src/escenas/papel.js'
import { valor } from '../src/lib/escenario.js'

const todas = (capas) => capas.flatMap((c) => [c, ...todas(c.hijos ?? [])])
const ROTO = /NaN|undefined|Infinity|\[object|null/

for (const { nombre, ancho, armar } of MUESTRAS) test(`${nombre}: se dibuja entera y todo da números en cualquier momento`, () => {
  const { planos } = armar({ ancho, foco: 0 })
  for (const c of todas(planos.flatMap((p) => p.capas))) {
    assert.doesNotMatch(c.dibujo ?? '', ROTO)
    if (c.dibujo) assert.ok(c.caja?.length === 4 && c.caja.every(Number.isFinite), 'cada dibujo lleva su caja')
    for (let t = 0; t <= 8; t += 0.25) for (const k of ['x', 'y', 'g', 'e', 'lado', 'o']) if (c[k] !== undefined) assert.ok(Number.isFinite(valor(c[k], t)), `${k} en ${t}`)
    for (const k of ['x', 'y', 'g', 'e', 'lado', 'o']) if (Array.isArray(c[k])) c[k].forEach(([t], i) => i && assert.ok(t >= c[k][i - 1][0], `las claves de ${k} van en orden`))
  }
})

// La cadera baja lo justo: los pies de cada postura quedan en el suelo, aunque se incline el torso.
test('en toda postura la falda queda en el suelo, y al cambiar se ve una sola a la vez', () => {
  const ropa = { tunica: '#aa5500', faja: '#331100', larga: true }
  const CADERA = -50, hasta = { pie: 47, rodillas: 27, sentado: 25, suelo: 12 }
  const cuerpo = (p) => p.hijos[1].hijos[0]
  for (const [postura, largo] of Object.entries(hasta)) {
    const c = cuerpo(persona({ ...ropa, postura, pose: GESTOS.teme }))
    assert.ok(Math.abs(CADERA + valor(c.y, 0) + largo) <= 4, postura)
  }
  const c = cuerpo(persona({ ...ropa, postura: [[0, 'pie'], [2, 'rodillas'], [4, 'suelo'], [6, 'pie']] }))
  const faldas = c.hijos.filter((h) => h.dibujo && h.caja[2] > 100)
  assert.equal(faldas.length, 3)
  for (const [t, y] of [[1, 0], [3, 23], [5, 38], [7, 0]]) {
    assert.equal(faldas.filter((f) => valor(f.o, t) > 0).length, 1, `en ${t}`)
    assert.equal(valor(c.y, t), y)
  }
  for (let t = 0; t < 8; t += 0.01) assert.ok(faldas.filter((f) => valor(f.o, t) > 0.5).length === 1, `en ${t}`)
})

test('una multitud sale siempre igual, con gente distinta, y es un solo dibujo', () => {
  const a = multitud(7, 8, 50, { gestos: ['clama'], carga: true })
  assert.deepEqual(a, multitud(7, 8, 50, { gestos: ['clama'], carga: true }))
  assert.notEqual(a.dibujo, multitud(8, 8, 50, { gestos: ['clama'], carga: true }).dibujo)
  assert.equal(a.hijos, undefined)
})

test('los animales caminan con las patas cruzadas y quietos las tienen derechas', () => {
  const x = [[0, 0], [1, 200, 'recta']], andar = marcha(x, 84)
  for (const [nombre, animal] of Object.entries(animales)) {
    const patas = (c) => c.hijos.at(-1).hijos.filter((h) => typeof h.g === 'function' && h.caja[3] === 110 && h.caja[2] === 50)
    const p = patas(animal({ x, andar }))
    assert.equal(p.length, 4, nombre)
    const [atrasLejos, lejos, atras, cerca] = p.map((h) => valor(h.g, 0.36))
    assert.ok(Math.abs(cerca) > 3 && Math.sign(cerca) === -Math.sign(lejos) && Math.sign(atras) === -Math.sign(atrasLejos), nombre)
    assert.doesNotMatch(aplanar(animal({ x: 0 })), ROTO)
  }
})
