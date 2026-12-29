import test from 'node:test'
import assert from 'node:assert/strict'

// Cada pestaña es otra copia del módulo sobre el mismo almacenamiento. Los avisos entre pestañas llegan solo si se piden,
// porque una pestaña dormida puede perdérselos.
let oidos = [], n = 0
const datos = new Map()
let lleno = false
globalThis.localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => { if (lleno) throw new Error('lleno'); datos.set(k, v) } }
globalThis.addEventListener = (tipo, f) => { if (tipo === 'storage') oidos.push(f) }
async function pestaña() {
  oidos = []
  const m = await import(`../src/lib/guardado.js?pestaña=${++n}`)
  const mios = oidos
  return { ...m, leer: m.leer, avisar: () => mios.forEach((f) => f({ key: 'rollo' })) }
}
const enDisco = () => JSON.parse(datos.get('rollo'))

test('dos pestañas no se pisan: cada una guarda encima de lo último, aunque no le haya llegado el aviso', async () => {
  datos.clear()
  const a = await pestaña(), b = await pestaña()
  a.alternarCorazon('JHN.3.16'); b.alternarCorazon('PSA.23.1')
  a.guardarNota('JHN.3.16', 'mía'); b.guardarNota('PSA.23.1', 'otra')
  a.guardar({ rulo: { ...a.leer().rulo, visto: 2 } }); b.guardar({ letra: 2 })
  assert.deepEqual(Object.keys(enDisco().corazones).sort(), ['JHN.3.16', 'PSA.23.1'])
  assert.deepEqual(enDisco().notas, { 'JHN.3.16': 'mía', 'PSA.23.1': 'otra' })
  assert.equal(enDisco().rulo.visto, 2); assert.equal(enDisco().letra, 2)
})

test('quitar un corazón en una pestaña no lo revive la otra', async () => {
  datos.clear()
  const a = await pestaña()
  a.alternarCorazon('JHN.3.16')
  const b = await pestaña()
  a.alternarCorazon('JHN.3.16'); b.guardar({ gestos: true })
  assert.deepEqual(enDisco().corazones, {}); assert.ok(enDisco().quitados['JHN.3.16'])
})

test('con el aviso, la otra pestaña lo muestra; la versión que está leyendo no le cambia, pero queda guardada', async () => {
  datos.clear()
  const a = await pestaña(), b = await pestaña()
  a.alternarCorazon('JHN.3.16'); a.guardar({ version: 'rv1909' })
  b.avisar()
  assert.ok(b.leer().corazones['JHN.3.16'])
  assert.equal(b.leer().version, 'nbv')
  b.guardar({ gestos: true })
  assert.equal(b.leer().version, 'nbv'); assert.equal(enDisco().version, 'rv1909')
  assert.equal((await pestaña()).leer().version, 'rv1909')
})

test('sin espacio, lo de esta visita sigue en memoria', async () => {
  datos.clear()
  const a = await pestaña()
  a.guardar({ gestos: true })
  lleno = true
  a.alternarCorazon('JHN.3.16'); a.guardar({ lado: true })
  lleno = false
  assert.ok(a.leer().corazones['JHN.3.16']); assert.ok(a.leer().lado)
})
