import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

// Un teléfono de mentira: guarda los avisos a la vista, uno por etiqueta.
function telefono() {
  const oyentes = {}
  const vista = new Map()
  const self = {
    addEventListener: (t, f) => { oyentes[t] = f },
    navigator: { userAgent: 'Chrome' },
    clients: { matchAll: async () => [] },
    registration: {
      getNotifications: async ({ tag }) => (vista.has(tag) ? [vista.get(tag)] : []),
      showNotification: async (title, o) => { await null; vista.set(o.tag, { title, ...o }) },
    },
  }
  vm.runInNewContext(readFileSync(new URL('../public/avisos.js', import.meta.url), 'utf8'), { self, setTimeout, caches: {}, fetch: async () => { throw new Error('sin red') } })
  const llega = (a) => { let p; oyentes.push({ data: { json: () => a }, waitUntil: (x) => { p = x } }); return p }
  return { vista, llega }
}
const de = (con, dice) => ({ con, titulo: con, texto: 'Te escribió', ...(dice && { dice, solo: true }) })

test('varios mensajes de una persona van en un aviso, aunque lleguen juntos', async () => {
  const { vista, llega } = telefono()
  await llega(de('Ana', 'Hola'))
  assert.deepEqual([vista.get('chat-Ana').title, vista.get('chat-Ana').body], ['Ana', 'Hola'])
  await Promise.all([llega(de('Ana', '¿Estás?')), llega(de('Beto', 'Buenas')), llega(de('Ana', 'Mira\nesto'))])
  assert.deepEqual([vista.get('chat-Ana').title, vista.get('chat-Ana').body], ['Ana (3)', 'Hola\n¿Estás?\nMira esto'])
  assert.equal(vista.get('chat-Beto').body, 'Buenas')
  for (let i = 0; i < 5; i++) await llega(de('Ana', `n${i}`))
  assert.deepEqual([vista.get('chat-Ana').title, vista.get('chat-Ana').body], ['Ana (8)', 'n0\nn1\nn2\nn3\nn4'])
  // Al abrir el chat el aviso se cierra y la cuenta empieza de nuevo.
  vista.clear()
  await llega(de('Ana', 'Otra'))
  assert.equal(vista.get('chat-Ana').title, 'Ana')
})

test('sin permiso para mostrar lo escrito, no se repite la misma línea', async () => {
  const { vista, llega } = telefono()
  await llega(de('Ana')); await llega(de('Ana'))
  assert.deepEqual([vista.get('chat-Ana').title, vista.get('chat-Ana').body], ['Ana (2)', 'Te escribió'])
})
