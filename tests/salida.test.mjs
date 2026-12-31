import test from 'node:test'
import assert from 'node:assert/strict'
import { crearCaja, crearSalida } from '../src/lib/salida.js'

const estados = (s) => s.de('beto').map((x) => [x.texto, x.estado])

test('se ve al instante y sale en orden, de a uno', async () => {
  const salieron = []
  const s = crearSalida(async (_, d) => { await new Promise((r) => setTimeout(r, salieron.length ? 1 : 15)); salieron.push(d.texto); return { id: 1 } })
  s.mandar('beto', { texto: 'uno' })
  const fin = s.mandar('beto', { texto: 'dos', a: { id: 3 } })
  assert.deepEqual(estados(s), [['uno', 'enviando'], ['dos', 'enviando']])
  await fin
  for (let i = 0; i < 200 && estados(s)[1][1] !== 'enviado'; i++) await new Promise((r) => setTimeout(r, 10)) // con la máquina ocupada tarda más
  assert.deepEqual(salieron, ['uno', 'dos'])
  assert.deepEqual(estados(s), [['uno', 'enviado'], ['dos', 'enviado']])
})

const disco = () => { const m = new Map(); return { setItem: (k, v) => m.set(k, v), getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size } } }
const pausa = (ms = 5) => new Promise((r) => setTimeout(r, ms))
const rechazo = () => Object.assign(new Error('No puedes escribirle'), { estado: 403 })

test('sin conexión esperan en orden y salen solos, con la misma clave', async () => {
  let corte = true
  const pedidos = []
  const s = crearSalida(async (_, d) => { await null; pedidos.push(d); if (corte) throw new Error('No hay conexión') }, null, () => 20)
  const fin = s.mandar('beto', { texto: 'uno' })
  s.mandar('beto', { texto: 'dos' })
  await fin
  assert.deepEqual(estados(s), [['uno', 'espera'], ['dos', 'espera']])
  corte = false
  await s.mandar('beto', { texto: 'tres' })
  assert.deepEqual(pedidos.map((d) => d.texto), ['uno', 'uno', 'dos', 'tres'])
  assert.equal(pedidos[0].clave, pedidos[1].clave)
  corte = true
  await s.mandar('beto', { texto: 'cuatro' })
  corte = false
  await pausa(80)
  assert.equal(estados(s).at(-1)[1], 'enviado', 'sin tocar nada')
})

test('un rechazo se muestra y no se insiste', async () => {
  let n = 0
  const s = crearSalida(async () => { n++; throw rechazo() }, null, () => 1)
  await s.mandar('beto', { texto: 'uno' })
  await pausa(20)
  assert.deepEqual([n, ...estados(s)], [1, ['uno', 'fallo']])
  assert.equal(s.de('beto')[0].error, 'No puedes escribirle')
  await s.reintentar('beto')
  assert.equal(n, 2)
})

test('se reconoce lo que llegó por su clave, no por el texto', async () => {
  const s = crearSalida(async () => ({}))
  await s.mandar('beto', { texto: 'Amén' })
  const { clave } = s.de('beto')[0]
  assert.equal(s.llegaron('beto', [{ id: 4, mio: true, texto: 'Amén' }, { id: 6, mio: false, texto: 'Amén' }]).size, 0)
  assert.deepEqual([...s.llegaron('beto', [{ id: 7, mio: true, texto: 'Amén', clave }])], [7])
  assert.deepEqual(s.de('beto'), [])
})

test('cerrar la app no pierde lo que faltaba salir, y es de cada cuenta', async () => {
  const d = disco()
  const sinRed = async () => { throw new Error('No hay conexión') }
  const antes = crearSalida(sinRed, crearCaja(d), () => 1e6)
  antes.cargar('ana')
  await antes.mandar('beto', { texto: 'uno', a: { id: 3 } })
  const salieron = []
  const abrir = () => crearSalida(async (_, x) => { salieron.push([x.con, x.texto, x.responde]) }, crearCaja(d))
  abrir().cargar('caro'); await pausa()
  assert.deepEqual(salieron, [])
  abrir().cargar('ana'); await pausa()
  assert.deepEqual(salieron, [['beto', 'uno', 3]])
  assert.equal(d.length, 0)
  // La primera seguía abierta en otra pestaña: no lo manda de nuevo.
  antes.insistir(); await pausa()
  assert.deepEqual(estados(antes), [])
})

test('salir de la cuenta borra lo pendiente del dispositivo', async () => {
  const d = disco()
  const s = crearSalida(async () => { throw new Error('No hay conexión') }, crearCaja(d), () => 1e6)
  s.cargar('ana')
  await s.mandar('beto', { texto: 'uno' })
  assert.equal(s.pendiente(), false, 'está anotado: recargar no lo pierde')
  s.olvidar(); s.vaciar()
  assert.equal(d.length, 0)
})

test('al cambiar de cuenta no queda nada por salir', async () => {
  let n = 0
  const s = crearSalida(async () => { n++; await new Promise((r) => setTimeout(r, 5)) })
  const fin = s.mandar('beto', { texto: 'uno' })
  s.mandar('beto', { texto: 'dos' })
  s.vaciar()
  await fin
  assert.equal(n, 1)
})
