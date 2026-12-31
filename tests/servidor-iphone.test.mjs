// Los avisos de la app de iPhone (ios/), que el servidor manda por Apple.
import assert from 'node:assert/strict'
import { generateKeyPairSync, verify } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { dir, api, alta, avisos, grupoDe } from './servidor.mjs'

test('los avisos de la app de iPhone van por Apple', async () => {
  const febe = await alta('febe'); const apolo = await alta('apolo')
  const aparato = 'ab'.repeat(32)
  assert.equal((await api('llaveAvisos', { token: febe })).apple, false, 'sin la llave de Apple no se ofrecen')
  assert.equal((await api('recibirAvisos', { token: febe, destino: `apns:${aparato}` })).estado, 400, 'ni se registran')
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  writeFileSync(join(dir, 'apns.p8'), privateKey.export({ type: 'pkcs8', format: 'pem' }))
  writeFileSync(join(dir, 'apns.json'), JSON.stringify({ equipo: 'EQUIPO', llave: 'LLAVE' }))
  assert.equal((await api('llaveAvisos', { token: febe })).apple, true)
  for (const malo of ['apns:zz', `apns:${aparato}/../x`, `otro:${aparato}`]) assert.equal((await api('recibirAvisos', { token: febe, destino: malo })).estado, 400, malo)
  assert.equal((await api('recibirAvisos', { token: febe, destino: `apns:${aparato}` })).estado, 200)
  await api('enviar', { token: apolo, con: 'febe', ref: 'PSA.23.1' }); await api('aceptar', { token: febe, con: 'apolo' }); avisos.length = 0

  await api('enviar', { token: apolo, con: 'febe', texto: 'hola' }); await api('enviar', { token: apolo, con: 'febe', texto: 'mira', ref: 'PSA.23.1' })
  assert.equal(avisos.length, 2)
  const [uno, dos] = avisos.map((a) => JSON.parse(a.cuerpo))
  assert.equal(avisos[0].url, `/3/device/${aparato}`)
  assert.equal(avisos[0].h['apns-topic'], 'com.rollobiblia.app')
  assert.deepEqual([uno.aps.alert, uno.aps['thread-id'], uno.aps['mutable-content'], uno.rollo.con], [{ title: 'APOLO', body: 'hola' }, 'chat-apolo', undefined, 'apolo'])
  assert.deepEqual([dos.aps.alert.body, dos.aps['mutable-content'], dos.rollo.ref], ['Te envió\nmira', 1, 'PSA.23.1'])
  assert.equal(avisos[0].h.authorization, avisos[1].h.authorization, 'la credencial se reusa')
  const [c, d, firma] = avisos[0].h.authorization.replace('bearer ', '').split('.')
  assert.ok(verify('sha256', Buffer.from(`${c}.${d}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(firma, 'base64url')))
  assert.deepEqual([JSON.parse(Buffer.from(c, 'base64url')).kid, JSON.parse(Buffer.from(d, 'base64url')).iss], ['LLAVE', 'EQUIPO'])
  // Sin permiso para mostrarlo, lo escrito tampoco viaja a Apple.
  await api('preferirAvisos', { token: febe, detalle: false, hora: null }); avisos.length = 0
  await api('enviar', { token: apolo, con: 'febe', texto: 'secreto' })
  assert.ok(!avisos[0].cuerpo.toString().includes('secreto'))
  // Un aparato dado de baja se olvida.
  const viejo = 'de'.repeat(32)
  await api('preferirAvisos', { token: febe, detalle: true, hora: null }); await api('recibirAvisos', { token: febe, destino: `apns-dev:${viejo}` }); avisos.length = 0
  await api('enviar', { token: apolo, con: 'febe', texto: 'a' }); await api('enviar', { token: apolo, con: 'febe', texto: 'b' })
  assert.equal(avisos.filter((a) => a.url.endsWith(viejo)).length, 1)
})

test('los avisos de un grupo también llegan a la app de iPhone, juntos y sin lo escrito si no se quiere', async () => {
  const { t, id, entra, dice } = await grupoDe('iph', ['beto'])
  writeFileSync(join(dir, 'apns.p8'), generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' }))
  writeFileSync(join(dir, 'apns.json'), JSON.stringify({ equipo: 'EQUIPO', llave: 'LLAVE' }))
  const aparato = 'ca'.repeat(32)
  await entra('beto'); await api('recibirAvisos', { token: t.beto, destino: `apns:${aparato}` })
  const llega = async (texto) => {
    avisos.length = 0
    await dice('ana', texto); await new Promise((r) => setTimeout(r, 400))
    return JSON.parse(avisos.find((a) => a.url.endsWith(aparato)).cuerpo)
  }
  const uno = await llega('hola a todos')
  assert.deepEqual([uno.aps.alert, uno.aps['thread-id'], uno.rollo.grupo], [{ title: 'Los del jueves', body: 'IPH.ANA: hola a todos' }, `grupo-${id}`, id])
  await api('preferirAvisos', { token: t.beto, detalle: false, hora: null })
  assert.equal((await llega('secreto')).aps.alert.body, 'IPH.ANA escribió')
})
