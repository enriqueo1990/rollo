import test from 'node:test'
import assert from 'node:assert/strict'
import { contarVisita, redDe } from '../src/lib/visita.js'

test('la red sale del enlace del perfil o de la página de la que viene', () => {
  const de = (search, hash, viene) => redDe({ search, hash }, viene)
  assert.equal(de('?r=ig', '', ''), 'ig')
  assert.equal(de('?r=tt', '#p=JHN.3.16', ''), 'tt')
  assert.equal(de('?r=fb', '', ''), 'fb')
  assert.equal(de('?r=cualquiera', '', ''), 'directo')
  assert.equal(de('', '#p=JHN.3.16', 'https://l.instagram.com/'), 'enlace')
  assert.equal(de('', '', 'https://l.instagram.com/?u=x'), 'ig')
  assert.equal(de('', '', 'https://www.tiktok.com/'), 'tt')
  for (const s of ['www', 'm', 'l', 'lm']) assert.equal(de('', '', `https://${s}.facebook.com/`), 'fb')
  assert.equal(de('', '', 'https://nofacebook.com/'), 'otra')
  assert.equal(de('', '', 'https://noinstagram.com/'), 'otra')
  assert.equal(de('', '', 'https://rollobiblia.com/p/PSA.23.1/'), 'directo')
  assert.equal(de('', '', ''), 'directo')
})

test('cada dispositivo cuenta una vez por día, siempre por la red que lo trajo', async () => {
  const datos = new Map(), caja = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) }
  const pedidos = [], antes = globalThis.fetch
  let ok = false
  globalThis.fetch = async (_, o) => { pedidos.push(JSON.parse(o.body)); return { ok } }
  try {
    const abrir = (red, dia, yaUsaba = false) => contarVisita('x', red, yaUsaba, caja, new Date(2027, 0, dia))
    await abrir('ig', 1); ok = true // el servidor no contestó: se prueba en la próxima
    await abrir('ig', 1); await abrir('directo', 1); await abrir('directo', 2)
    assert.deepEqual(pedidos, [{ accion: 'visita', red: 'ig', vuelve: false }, { accion: 'visita', red: 'ig', vuelve: false }, { accion: 'visita', red: 'ig', vuelve: true }])
    datos.clear(); await abrir('directo', 3, true)
    assert.equal(pedidos.at(-1).vuelve, true, 'quien ya la usaba antes del contador no es nuevo')
  } finally { globalThis.fetch = antes }
})
