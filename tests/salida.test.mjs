import test from 'node:test'
import assert from 'node:assert/strict'
import { crearSalida } from '../src/lib/salida.js'

const estados = (s) => s.de('beto').map((x) => [x.texto, x.estado])

test('se ve al instante y sale en orden, de a uno', async () => {
  const salieron = []
  const s = crearSalida(async (_, d) => { await new Promise((r) => setTimeout(r, salieron.length ? 1 : 15)); salieron.push(d.texto); return { id: 1 } })
  s.mandar('beto', { texto: 'uno', tras: 5 })
  const fin = s.mandar('beto', { texto: 'dos', a: { id: 3 }, tras: 5 })
  assert.deepEqual(estados(s), [['uno', 'enviando'], ['dos', 'enviando']])
  await fin
  await new Promise((r) => setTimeout(r, 40))
  assert.deepEqual(salieron, ['uno', 'dos'])
  assert.deepEqual(estados(s), [['uno', 'enviado'], ['dos', 'enviado']])
})

test('si falla uno, los de atrás no se adelantan; al reintentar no se repite lo que sí llegó', async () => {
  let corte = true
  const salieron = []
  const s = crearSalida(async (_, d) => { await null; if (corte) throw new Error('No hay conexión'); salieron.push(d.texto) })
  const fin = s.mandar('beto', { texto: 'uno', tras: 5 })
  s.mandar('beto', { texto: 'dos', tras: 5 })
  await fin
  assert.deepEqual(estados(s), [['uno', 'fallo'], ['dos', 'fallo']])
  assert.equal(s.de('beto')[0].error, 'No hay conexión')
  corte = false
  // «uno» había llegado: solo se perdió la respuesta.
  await s.reintentar('beto', async () => { assert.deepEqual([...s.llegaron('beto', [{ id: 6, mio: true, texto: 'uno' }])], [6]) })
  assert.deepEqual(salieron, ['dos'])
})

test('no se confunde con lo que ya estaba ni con lo de la otra persona', async () => {
  const s = crearSalida(async () => ({}))
  await s.mandar('beto', { texto: 'Amén', tras: 5 })
  assert.equal(s.llegaron('beto', [{ id: 4, mio: true, texto: 'Amén' }, { id: 6, mio: false, texto: 'Amén' }]).size, 0)
  assert.equal(s.llegaron('beto', [{ id: 7, mio: true, texto: 'Amén' }]).size, 1)
  assert.deepEqual(s.de('beto'), [])
})

test('al cambiar de cuenta no queda nada por salir', async () => {
  let n = 0
  const s = crearSalida(async () => { n++; await new Promise((r) => setTimeout(r, 5)) })
  const fin = s.mandar('beto', { texto: 'uno', tras: 0 })
  s.mandar('beto', { texto: 'dos', tras: 0 })
  s.vaciar()
  await fin
  assert.equal(n, 1)
})
