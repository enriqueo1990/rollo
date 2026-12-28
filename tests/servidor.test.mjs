import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PUERTO = 5297
const dir = mkdtempSync(join(tmpdir(), 'rollo-'))
let php
const enviados = []
let brevoFalla = false
const brevo = createServer((q, r) => {
  let c = ''
  q.on('data', (d) => { c += d }).on('end', () => { enviados.push({ llave: q.headers['api-key'], ...JSON.parse(c) }); r.writeHead(brevoFalla ? 401 : 201).end('{}') })
})
const api = async (accion, datos = {}) => {
  const r = await fetch(`http://127.0.0.1:${PUERTO}/`, { method: 'POST', headers: { Origin: 'http://prueba' }, body: JSON.stringify({ accion, ...datos }) })
  return { estado: r.status, ...(await r.json()) }
}
const clave = 'una-clave-de-prueba'
const alta = async (usuario) => (await api('registro', { usuario, nombre: usuario.toUpperCase(), clave, edad: true })).token

before(async () => {
  brevo.listen(PUERTO + 1)
  php = spawn('php', ['-S', `127.0.0.1:${PUERTO}`, '-t', 'servidor/publico'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_ORIGENES: 'http://prueba', ROLLO_BREVO: 'llave', ROLLO_BREVO_URL: `http://127.0.0.1:${PUERTO + 1}/` }, stdio: 'ignore' })
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PUERTO}/`); return } catch { await new Promise((r) => setTimeout(r, 100)) } }
})
after(() => { php.kill(); brevo.close(); rmSync(dir, { recursive: true }) })

test('cuentas, mensajes, bloqueo y borrado', async () => {
  const ana = await alta('ana'); const beto = await alta('beto'); const caro = await alta('caro')
  assert.ok(ana && beto && caro)
  assert.equal((await api('registro', { usuario: 'ANA', nombre: 'x', clave, edad: true })).estado, 409)
  assert.equal((await api('registro', { usuario: 'a b', nombre: 'x', clave, edad: true })).estado, 400)
  assert.equal((await api('registro', { usuario: 'dani', nombre: 'x', clave: 'corta', edad: true })).estado, 400)
  assert.equal((await api('registro', { usuario: 'dani', nombre: 'x', clave })).estado, 400)
  assert.equal((await api('entrar', { usuario: 'ana', clave: 'mala' })).estado, 403)
  assert.equal((await api('entrar', { usuario: 'nadie', clave })).estado, 403)
  assert.ok((await api('entrar', { usuario: '@Ana', clave })).token)
  for (const a of ['chats', 'enviar', 'chat', 'buscar', 'borrarCuenta']) assert.equal((await api(a, { con: 'ana', token: 'falso' })).estado, 401)

  assert.deepEqual((await api('buscar', { token: ana, con: 'beto' })).persona, { usuario: 'beto', nombre: 'BETO' })
  assert.equal((await api('buscar', { token: ana, con: 'bet' })).estado, 404)
  assert.equal((await api('enviar', { token: ana, con: 'ana', texto: 'yo' })).estado, 404)
  assert.equal((await api('enviar', { token: ana, con: 'beto', texto: ' ' })).estado, 400)
  assert.equal((await api('enviar', { token: ana, con: 'beto', ref: '<script>' })).estado, 400)
  assert.equal((await api('enviar', { token: ana, con: 'beto', texto: 'ñ'.repeat(1001) })).estado, 400)
  assert.ok((await api('enviar', { token: ana, con: 'beto', texto: "Hola 🙏 '; DROP TABLE mensajes;--", ref: 'PSA.23.1-3' })).id)

  let { chats } = await api('chats', { token: beto })
  assert.equal(chats.length, 1); assert.equal(chats[0].nuevos, 1); assert.equal(chats[0].mio, false)
  const chat = await api('chat', { token: beto, con: 'ana' })
  assert.equal(chat.mensajes[0].texto, "Hola 🙏 '; DROP TABLE mensajes;--"); assert.equal(chat.mensajes[0].ref, 'PSA.23.1-3')
  assert.equal((await api('chats', { token: beto })).chats[0].nuevos, 0)
  await api('enviar', { token: beto, con: 'ana', texto: 'Gracias' })
  assert.deepEqual((await api('chat', { token: ana, con: 'beto', desde: chat.mensajes[0].id })).mensajes.map((m) => m.texto), ['Gracias'])

  // Un tercero no ve nada de esa conversación.
  assert.equal((await api('chats', { token: caro })).chats.length, 0)
  assert.equal((await api('chat', { token: caro, con: 'ana' })).mensajes.length, 0)

  await api('bloquear', { token: ana, con: 'beto', valor: true })
  assert.equal((await api('enviar', { token: beto, con: 'ana', texto: 'hola?' })).estado, 403)
  await api('bloquear', { token: ana, con: 'beto', valor: false })
  assert.ok((await api('enviar', { token: beto, con: 'ana', texto: 'hola' })).id)

  await api('salir', { token: caro })
  assert.equal((await api('chats', { token: caro })).estado, 401)
  assert.equal((await api('borrarCuenta', { token: ana, clave: 'mala' })).estado, 403)
  assert.equal((await api('borrarCuenta', { token: ana, clave })).estado, 200)
  assert.equal((await api('chats', { token: beto })).chats.length, 0)
  assert.equal((await api('entrar', { usuario: 'ana', clave })).estado, 403)
})

test('frena a quien prueba contraseñas', async () => {
  await alta('eva')
  const estados = []
  for (let i = 0; i < 11; i++) estados.push((await api('entrar', { usuario: 'eva', clave: `mala${i}` })).estado)
  assert.deepEqual([estados[9], estados[10]], [403, 429])
})

test('recuperar y cambiar la contraseña', async () => {
  const alta2 = await api('registro', { usuario: 'fede', nombre: 'Fede', clave, edad: true, correo: 'fede@prueba.test' })
  assert.equal(alta2.yo.correo, 'fede@prueba.test')
  const gabi = await alta('gabi')
  assert.deepEqual((await api('buscar', { token: gabi, con: 'fede' })).persona, { usuario: 'fede', nombre: 'Fede' }, 'el correo no se muestra a otros')
  assert.equal((await api('registro', { usuario: 'hugo', nombre: 'x', clave, edad: true, correo: 'mal' })).estado, 400)

  // Igual respuesta exista o no la cuenta, y solo sale un correo si hay a dónde.
  assert.deepEqual(await api('recuperar', { usuario: 'nadie' }), { estado: 200 })
  assert.deepEqual(await api('recuperar', { usuario: 'gabi' }), { estado: 200 })
  assert.equal(enviados.length, 0)
  await api('recuperar', { usuario: 'fede' })
  await api('recuperar', { usuario: 'fede' })
  assert.equal(enviados.length, 2)
  assert.equal(enviados[1].to[0].email, 'fede@prueba.test'); assert.equal(enviados[1].llave, 'llave')
  const [viejo, codigo] = enviados.map((m) => m.textContent.match(/#clave=([0-9a-f]{64})/)[1])
  const nueva = 'otra-clave-de-prueba'
  assert.equal((await api('restablecer', { codigo: viejo, nueva })).estado, 410, 'pedir otro anula el anterior')
  assert.equal((await api('restablecer', { codigo, nueva: 'corta' })).estado, 400)
  const r = await api('restablecer', { codigo, nueva })
  assert.ok(r.token)
  assert.equal((await api('restablecer', { codigo, nueva })).estado, 410, 'sirve una sola vez')
  assert.equal((await api('chats', { token: alta2.token })).estado, 401, 'cierra las sesiones de antes')
  assert.equal((await api('entrar', { usuario: 'fede', clave })).estado, 403)

  const otra = (await api('entrar', { usuario: 'fede', clave: nueva })).token
  assert.equal((await api('cambiarClave', { token: r.token, clave: 'mala', nueva: clave })).estado, 403)
  assert.equal((await api('cambiarClave', { token: r.token, clave: nueva, nueva: clave })).estado, 200)
  assert.equal((await api('chats', { token: r.token })).estado, 200)
  assert.equal((await api('chats', { token: otra })).estado, 401)
  assert.equal((await api('cambiarCorreo', { token: r.token, clave, correo: '' })).yo.correo, null)

  await api('cambiarCorreo', { token: gabi, clave, correo: 'gabi@prueba.test' })
  brevoFalla = true
  assert.equal((await api('recuperar', { usuario: 'gabi' })).estado, 502)
})
