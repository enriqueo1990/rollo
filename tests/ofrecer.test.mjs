import test from 'node:test'
import assert from 'node:assert/strict'

// Un navegador de mentira: solo lo que usa lib/avisos.js, con un reloj que se mueve a mano.
const caja = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() } }
const DIA = 864e5
let hoy = Date.UTC(2027, 0, 1)
Date.now = () => hoy
let pidio = 0
globalThis.localStorage = caja()
globalThis.sessionStorage = caja()
globalThis.addEventListener ??= () => {}
globalThis.window = globalThis
globalThis.document = { addEventListener() {}, hidden: true }
globalThis.setInterval = () => 0 // api.js pregunta cada tanto, y la prueba no terminaría
globalThis.PushManager = class {}
globalThis.Notification = { permission: 'default', requestPermission: async () => { pidio++; return 'default' } }
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'prueba', platform: '', maxTouchPoints: 0, serviceWorker: { getRegistration: async () => undefined } } })
globalThis.fetch = async () => { throw new Error('sin red') }

const { conviene, ofrecido, MAXIMO } = await import('../src/lib/ofrecer.js')
const { ofrecerAvisos, ahoraNo, limpiarAviso } = await import('../src/lib/avisos.js')
const { guardar, leer } = await import('../src/lib/guardado.js')
const visita = (dias = 0) => { hoy += dias * DIA; sessionStorage.clear() }

test('avisos: tras «Ahora no» se esperan dos semanas, y son tres veces como mucho', () => {
  let o = ofrecido(undefined, 'entrar', 0)
  assert.equal(conviene(undefined, 'entrar', 0), true)
  o = { ...o, no: 0 }
  for (const m of ['entrar', 'envio']) {
    assert.equal(conviene(o, m, 14 * DIA - 1), false, m)
    assert.equal(conviene(o, m, 14 * DIA), true, m)
  }
  o = ofrecido(ofrecido(o, 'entrar', 14 * DIA), 'entrar', 28 * DIA)
  assert.equal(o.n, MAXIMO)
  for (const m of ['entrar', 'envio']) assert.equal(conviene(o, m, 900 * DIA), false)
})

test('avisos: al entrar, otra vez al mandar algo, y nunca dos en la misma visita', async () => {
  assert.deepEqual(await ofrecerAvisos('ana', ['entrar']), { estado: 'apagados', momento: 'entrar' })
  assert.equal(await ofrecerAvisos('ana', ['envio']), null, 'misma visita')
  visita(1)
  assert.equal(await ofrecerAvisos('ana', ['entrar']), null, 'al entrar, no en cada visita')
  assert.deepEqual(await ofrecerAvisos('ana', ['envio', 'entrar']), { estado: 'apagados', momento: 'envio' })
  ahoraNo('ana')
  visita(13)
  assert.equal(await ofrecerAvisos('ana', ['envio', 'entrar']), null)
  visita(1)
  assert.equal(await ofrecerAvisos('ana', ['envio']), null, 'al mandar algo se ofrece una sola vez')
  assert.equal((await ofrecerAvisos('ana', ['entrar'])).momento, 'entrar')
  visita(400)
  assert.equal(await ofrecerAvisos('ana', ['envio', 'entrar']), null, 'ya fueron tres')
  assert.equal((await ofrecerAvisos('beto', ['entrar'])).momento, 'entrar', 'cada cuenta lleva la suya')
  assert.equal(pidio, 0, 'el permiso solo se pide al tocar')
})

test('avisos: dos pedidos a la vez ofrecen uno solo', async () => {
  visita()
  const r = await Promise.all([ofrecerAvisos('caro', ['entrar']), ofrecerAvisos('caro', ['envio'])])
  assert.equal(r.filter(Boolean).length, 1)
})

test('avisos: bloqueados se explican, y con ellos activos o sin soporte no se ofrece nada', async () => {
  visita()
  Notification.permission = 'denied'
  assert.equal((await ofrecerAvisos('dani', ['entrar'])).estado, 'bloqueados')
  assert.equal(pidio, 0)
  visita()
  delete globalThis.PushManager
  assert.equal(await ofrecerAvisos('eva', ['entrar']), null)
  assert.equal(leer().avisosOfrecidos.eva, undefined, 'lo que no se mostró no cuenta')
})

test('avisos: el «Ahora no» de antes, sin fecha, espera dos semanas desde hoy', async () => {
  globalThis.PushManager = class {}
  Notification.permission = 'default'
  visita()
  guardar({ avisosNo: true })
  assert.equal(await ofrecerAvisos('fede', ['entrar']), null)
  visita(14)
  assert.equal((await ofrecerAvisos('fede', ['entrar'])).momento, 'entrar')
  assert.equal(leer().avisosOfrecidos.fede.n, 2)
})

test('avisos: al leer una conversación se cierran todos sus avisos, y solo los suyos', async () => {
  const cerrados = []
  const avisos = ['chat-ana', 'chat-ana~1-1', 'chat-ana~1-2', 'chat-ana.b~1-3', 'grupo-7~1-4', 'grupo-71~1-5', 'dia'].map((tag) => ({ tag, close: () => cerrados.push(tag) }))
  navigator.serviceWorker.getRegistration = async () => ({ getNotifications: async () => avisos })
  await limpiarAviso('ana')
  assert.deepEqual(cerrados.splice(0), ['chat-ana', 'chat-ana~1-1', 'chat-ana~1-2'])
  await limpiarAviso('#7')
  assert.deepEqual(cerrados, ['grupo-7~1-4'])
})
