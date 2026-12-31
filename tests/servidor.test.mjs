import { CAMINO, invitacionDe, juegoDe } from '../src/datos/juegos.js'
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { EDADES, GENEROS, PAISES } from '../src/datos/sobre.js'
import { REDES } from '../src/lib/visita.js'
import { PLANES } from '../src/datos/planes.js'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { promisify } from 'node:util'
import { createDecipheriv, createECDH, createPublicKey, generateKeyPairSync, hkdfSync, randomBytes, verify } from 'node:crypto'
import { spawn, execFile, execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { CITA } from '../src/datos/citas.js'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const PUERTO = Number(process.env.PUERTO_PRUEBAS) || 5297 // y los tres siguientes
const dir = mkdtempSync(join(tmpdir(), 'rollo-'))
let php
const enviados = []
let brevoFalla = false
const brevo = createServer((q, r) => {
  let c = ''
  q.on('data', (d) => { c += d }).on('end', () => { enviados.push({ llave: q.headers['api-key'], ...JSON.parse(c) }); r.writeHead(brevoFalla ? 401 : 201).end('{}') })
})
const api = async (accion, datos = {}) => {
  const r = await fetch(`http://127.0.0.1:${PUERTO}/`, { method: 'POST', headers: { Origin: 'http://prueba', ...(accion === 'registro' && { 'X-Real-IP': `10.0.0.${Math.floor(Math.random() * 250)}` }) }, body: JSON.stringify({ accion, ...datos }) })
  return { estado: r.status, ...(await r.json()) }
}
const clave = 'una-clave-de-prueba'
// Se aceptan enviándose un pasaje cada uno.
const amistar = async (a, usuarioA, b, usuarioB) => {
  assert.ok((await api('enviar', { token: a, con: usuarioB, ref: 'GEN.1.1' })).id)
  assert.ok((await api('enviar', { token: b, con: usuarioA, ref: 'GEN.1.1' })).id)
}
const alta = async (usuario) => (await api('registro', { usuario, nombre: usuario.toUpperCase(), clave, edad: true })).token

// Hace de Apple o Google: guarda lo que llega. Las rutas /baja responden que el aparato ya no existe.
const avisos = []
const empuje = createServer((q, r) => {
  const partes = []
  q.on('data', (d) => partes.push(d)).on('end', () => { avisos.push({ url: q.url, h: q.headers, cuerpo: Buffer.concat(partes) }); r.writeHead(q.url === '/baja' || q.url.endsWith('de'.repeat(32)) ? 410 : 201).end() })
})
before(async () => {
  empuje.listen(PUERTO + 2)
  brevo.listen(PUERTO + 1)
  php = spawn('php', ['-S', `127.0.0.1:${PUERTO}`, '-t', 'servidor/publico'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_ORIGENES: 'http://prueba', ROLLO_BREVO: 'llave', ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_AVISOS_PRUEBA: `http://127.0.0.1:${PUERTO + 2}/`, ROLLO_APNS: dir, ROLLO_APNS_PRUEBA: `http://127.0.0.1:${PUERTO + 2}`, ROLLO_BREVO_URL: `http://127.0.0.1:${PUERTO + 1}/` }, stdio: 'ignore' })
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PUERTO}/`); return } catch { await new Promise((r) => setTimeout(r, 100)) } }
})
after(() => { php.kill(); brevo.close(); empuje.close(); rmSync(dir, { recursive: true }) })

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

  assert.deepEqual((await api('buscar', { token: ana, con: 'beto' })).persona, { usuario: 'beto', nombre: 'BETO', bio: '', foto: null, portada: null, color: null, fijados: [] })
  assert.equal((await api('buscar', { token: ana, con: 'bet' })).estado, 404)
  assert.equal((await api('enviar', { token: ana, con: 'ana', texto: 'yo' })).estado, 404)
  assert.equal((await api('enviar', { token: ana, con: 'beto', texto: ' ' })).estado, 400)
  assert.equal((await api('enviar', { token: ana, con: 'beto', ref: '<script>' })).estado, 400)
  assert.equal((await api('enviar', { token: ana, con: 'beto', texto: 'ñ'.repeat(1001) })).estado, 400)
  await amistar(ana, 'ana', beto, 'beto')
  await api('chat', { token: beto, con: 'ana' })
  assert.ok((await api('enviar', { token: ana, con: 'beto', texto: "Hola 🙏 '; DROP TABLE mensajes;--", ref: 'PSA.23.1-3' })).id)

  let { chats } = await api('chats', { token: beto })
  assert.equal(chats.length, 1); assert.equal(chats[0].nuevos, 1); assert.equal(chats[0].mio, false)
  const chat = await api('chat', { token: beto, con: 'ana' })
  assert.equal(chat.mensajes[2].texto, "Hola 🙏 '; DROP TABLE mensajes;--"); assert.equal(chat.mensajes[2].ref, 'PSA.23.1-3')
  assert.equal((await api('chats', { token: beto })).chats[0].nuevos, 0)
  await api('enviar', { token: beto, con: 'ana', texto: 'Gracias' })
  assert.deepEqual((await api('chat', { token: ana, con: 'beto', desde: chat.mensajes[2].id })).mensajes.map((m) => m.texto), ['Gracias'])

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

// Lo que se manda después de responder tarda un momento.
const llegan = async (n) => { for (let i = 0; i < 100 && enviados.length < n; i++) await new Promise((r) => setTimeout(r, 20)); assert.equal(enviados.length, n) }

test('recuperar y cambiar la contraseña', async () => {
  const alta2 = await api('registro', { usuario: 'fede', nombre: 'Fede', clave, edad: true, correo: 'fede@prueba.test' })
  await llegan(1); enviados.length = 0 // el de confirmar
  assert.equal(alta2.yo.correo, 'fede@prueba.test')
  const gabi = await alta('gabi')
  assert.deepEqual((await api('buscar', { token: gabi, con: 'fede' })).persona, { usuario: 'fede', nombre: 'Fede', bio: '', foto: null, portada: null, color: null, fijados: [] }, 'el correo no se muestra a otros')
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

test('los correos usan los colores de la app y llevan el mismo enlace en el botón, escrito y en texto plano', async () => {
  brevoFalla = false; enviados.length = 0
  await api('registro', { usuario: 'carta', nombre: 'Carta', clave, edad: true, correo: 'carta@prueba.test' })
  await llegan(1)
  await api('recuperar', { usuario: 'carta' })
  const tokens = readFileSync('src/estilos/tokens.css', 'utf8').toLowerCase()
  assert.equal(enviados.length, 2)
  for (const { htmlContent: html, textContent } of enviados) {
    const enlace = textContent.match(/https:\S+/)[0]
    assert.equal(html.split(enlace).length - 1, 2); assert.ok(html.includes(`href="${enlace}"`)); assert.ok(html.includes('@carta'))
    const sueltos = [...new Set(html.replaceAll(enlace, '').match(/#[0-9a-f]{6}\b/gi))].filter((c) => !tokens.includes(c) && c !== '#ffffff')
    assert.deepEqual(sueltos, [], 'colores que no son de la app')
  }
})

test('el correo se confirma con el enlace que llega', async () => {
  brevoFalla = false; enviados.length = 0
  const enlace = () => enviados.at(-1).textContent.match(/#correo=([0-9a-f]{64})/)[1]
  const { token, yo } = await api('registro', { usuario: 'conf.uno', nombre: 'Uno', clave, edad: true, correo: 'conf@prueba.test' })
  assert.deepEqual([yo.confirmado, yo.rescate], [false, false])
  await llegan(1)
  assert.equal(enviados[0].to[0].email, 'conf@prueba.test')
  assert.equal((await api('confirmarCorreo', { codigo: 'x' })).estado, 410)
  const viejo = enlace()
  await api('pedirConfirmacion', { token }); await llegan(2)
  assert.equal((await api('confirmarCorreo', { codigo: viejo })).estado, 410, 'pedir otro anula el anterior')
  assert.deepEqual([(await api('confirmarCorreo', { codigo: enlace() })).estado, (await api('confirmarCorreo', { codigo: enlace() })).estado], [200, 200], 'sin sesión, y dos veces da lo mismo')
  assert.equal((await api('chats', { token })).yo.confirmado, true)
  await api('pedirConfirmacion', { token }); await llegan(2)
  // Guardar el mismo no lo vuelve a pedir; otro, sí, y el enlace del anterior ya no confirma nada.
  assert.equal((await api('cambiarCorreo', { token, clave, correo: 'conf@prueba.test' })).yo.confirmado, true)
  const delAnterior = enlace()
  assert.equal((await api('cambiarCorreo', { token, clave, correo: 'otro.conf@prueba.test' })).yo.confirmado, false)
  await llegan(3)
  assert.equal((await api('confirmarCorreo', { codigo: delAnterior })).estado, 410)
  // Recuperar la contraseña desde el correo también lo confirma.
  await api('recuperar', { usuario: 'conf.uno' })
  assert.equal((await api('restablecer', { codigo: enviados.at(-1).textContent.match(/#clave=([0-9a-f]{64})/)[1], nueva: clave })).yo.confirmado, true)
  // A una misma dirección no se le manda sin fin, y la cuenta se crea igual.
  enviados.length = 0
  for (const n of [1, 2, 3, 4]) assert.ok((await api('registro', { usuario: `conf.r${n}`, nombre: 'R', clave, edad: true, correo: 'Ajeno@prueba.test' })).token)
  await llegan(3); await new Promise((r) => setTimeout(r, 200)); await llegan(3)
  enviados.length = 0
})

test('sin correo, un código devuelve la cuenta una sola vez', async () => {
  const token = await alta('resc.uno'); await alta('resc.dos')
  assert.equal((await api('crearRescate', { token, clave: 'mala' })).estado, 403)
  const primero = (await api('crearRescate', { token, clave })).codigo
  const { codigo, yo } = await api('crearRescate', { token, clave })
  assert.match(codigo, /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/); assert.equal(yo.rescate, true)
  assert.ok(!JSON.stringify(enBase((bd) => bd.prepare("SELECT * FROM usuarios WHERE usuario = 'resc.uno'").get())).includes(codigo.replaceAll('-', '')), 'se guarda la huella')
  const nueva = 'otra-clave-de-prueba'
  const usar = (datos) => api('usarRescate', { usuario: 'resc.uno', codigo, nueva, ...datos })
  assert.deepEqual([(await usar({ codigo: primero })).estado, (await usar({ usuario: 'resc.dos' })).estado, (await usar({ usuario: 'nadie' })).estado, (await usar({ codigo: '' })).estado], [403, 403, 403, 403])
  assert.equal((await usar({ nueva: 'corta' })).estado, 400, 'una contraseña corta no lo gasta')
  // Copiado a mano: en minúsculas, sin guiones y con las letras que se confunden.
  const r = await usar({ codigo: ` ${codigo.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l')} ` })
  assert.ok(r.token); assert.equal(r.yo.rescate, false)
  assert.equal((await api('chats', { token })).estado, 401, 'cierra las sesiones de antes')
  assert.ok((await api('entrar', { usuario: 'resc.uno', clave: nueva })).token)
  assert.equal((await usar()).estado, 403, 'ya se usó')
  for (let i = 0; i < 10; i++) await usar({ codigo: 'x' })
  assert.equal((await usar({ codigo: 'x' })).estado, 429)
})

test('al crear la cuenta se puede pedir el código en lugar de dejar un correo', async () => {
  const alCrear = (usuario, mas) => api('registro', { usuario, nombre: 'Nueva', clave, edad: true, ...mas })
  const { token, yo, codigo } = await alCrear('naci.uno', { rescate: true })
  assert.ok(token); assert.deepEqual([yo.rescate, yo.correo], [true, null])
  assert.ok((await api('usarRescate', { usuario: 'naci.uno', codigo, nueva: 'otra-clave-de-prueba' })).token)
  // Una app instalada antes no elige: su cuenta se crea igual, sin código.
  const vieja = await alCrear('naci.dos', {})
  assert.ok(vieja.token); assert.deepEqual([vieja.yo.rescate, 'codigo' in vieja], [false, false])
})

test('se entra y se recupera la contraseña también con el correo', async () => {
  brevoFalla = false
  const correo = 'Un.Correo.Bastante.Largo@prueba.test'
  await api('registro', { usuario: 'correo1', nombre: 'Uno', clave, edad: true, correo })
  await api('registro', { usuario: 'correo2', nombre: 'Dos', clave: 'otra-clave-distinta', edad: true, correo })
  assert.equal((await api('entrar', { usuario: correo.toLowerCase(), clave })).yo.usuario, 'correo1')
  assert.equal((await api('entrar', { usuario: ` ${correo} `, clave: 'otra-clave-distinta' })).yo.usuario, 'correo2', 'entra a la cuenta de esa contraseña')
  assert.equal((await api('entrar', { usuario: correo, clave: 'mala' })).estado, 403)
  assert.equal((await api('entrar', { usuario: 'nadie@prueba.test', clave })).estado, 403)
  const antes = enviados.length
  assert.deepEqual(await api('recuperar', { usuario: 'nadie@prueba.test' }), { estado: 200 })
  assert.equal(enviados.length, antes)
  assert.deepEqual(await api('recuperar', { usuario: correo }), { estado: 200 })
  assert.deepEqual(enviados.slice(antes).map((m) => m.textContent.match(/@(correo\d)/)[1]), ['correo1', 'correo2'])
})

// Lo que hace el navegador al recibir un aviso (RFC 8291).
function descifrar(cuerpo, ecdh, secreto) {
  const sal = cuerpo.subarray(0, 16)
  const suya = cuerpo.subarray(21, 86)
  const ikm = hkdfSync('sha256', ecdh.computeSecret(suya), secreto, Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), suya]), 32)
  const d = createDecipheriv('aes-128-gcm', Buffer.from(hkdfSync('sha256', ikm, sal, 'Content-Encoding: aes128gcm\0', 16)), Buffer.from(hkdfSync('sha256', ikm, sal, 'Content-Encoding: nonce\0', 12)))
  d.setAuthTag(cuerpo.subarray(-16))
  const claro = Buffer.concat([d.update(cuerpo.subarray(86, -16)), d.final()])
  assert.equal(claro.at(-1), 2)
  return JSON.parse(claro.subarray(0, -1))
}

test('avisa a quien recibe, cifrado', async () => {
  const ines = await alta('ines'); const juan = await alta('juan')
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys()
  const secreto = randomBytes(16)
  const datos = { publica: ecdh.getPublicKey('base64url'), secreto: secreto.toString('base64url') }
  const base = `http://127.0.0.1:${PUERTO + 2}`
  const { llave } = await api('llaveAvisos', { token: juan })
  for (const destino of ['https://malo.example/x', 'http://127.0.0.1/x', 'https://fcm.googleapis.com.malo.example/x', 'https://fcm.googleapis.com@malo.example/x']) {
    assert.equal((await api('recibirAvisos', { token: juan, destino, ...datos })).estado, 400, destino)
  }
  for (const destino of ['https://fcm.googleapis.com/fcm/send/a:b', 'https://web.push.apple.com/Qx', 'https://updates.push.services.mozilla.com/wpush/v2/g']) {
    assert.equal((await api('recibirAvisos', { token: ines, destino, ...datos })).estado, 200, destino)
  }
  await api('quitarAvisos', { token: ines })
  assert.equal((await api('recibirAvisos', { token: juan, destino: `${base}/tel`, ...datos })).estado, 200)
  assert.equal((await api('recibirAvisos', { token: juan, destino: `${base}/baja`, ...datos })).estado, 200)

  // La primera vez, el aviso no dice quién es.
  await api('enviar', { token: ines, con: 'juan', ref: 'PSA.23.1' })
  assert.deepEqual(descifrar(avisos.pop().cuerpo, ecdh, secreto), { titulo: 'Quieren conectar contigo', texto: 'Te comparten', ref: 'PSA.23.1', version: null, nuevos: 1 })
  await api('aceptar', { token: juan, con: 'ines' }); await api('chat', { token: juan, con: 'ines' }); avisos.length = 0
  // Con una invitación tampoco lo dice, y si la rechaza nadie se entera.
  const ivo = await alta('inv.ivo')
  await api('invitar', { token: ivo, con: 'juan' }); await api('invitar', { token: ivo, con: 'juan' })
  assert.equal(avisos.filter((a) => a.url === '/tel').length, 1, 'repetirla no vuelve a avisar')
  assert.deepEqual(descifrar(avisos.pop().cuerpo, ecdh, secreto), { con: 'inv.ivo', titulo: 'Tienes una invitación', texto: 'Alguien quiere conectar contigo. Mira quién es', nuevos: 1 })
  await api('ocultar', { token: juan, con: 'inv.ivo' }); avisos.length = 0
  assert.equal((await api('recibirAvisos', { token: juan, destino: `${base}/baja`, ...datos })).estado, 200)

  for (let i = 0; i < 12; i++) await api('enviar', { token: ines, con: 'juan', texto: 'secreto', ref: i % 2 ? 'PSA.23.1' : '' })
  const alTel = avisos.filter((a) => a.url === '/tel')
  assert.equal(alTel.length, 12)
  assert.equal(avisos.filter((a) => a.url === '/baja').length, 1, 'el aparato dado de baja se olvida')
  // Un sticker de Rulo: el aviso no muestra su código.
  await api('enviar', { token: ines, con: 'juan', texto: ':rulo-celebra:' })
  const deSticker = descifrar(avisos.filter((a) => a.url === '/tel').pop().cuerpo, ecdh, secreto)
  assert.equal(deSticker.texto, 'Te mandó un sticker'); assert.equal(deSticker.dice, undefined)
  // Una invitación a jugar tampoco.
  await api('enviar', { token: ines, con: 'juan', texto: CAMINO })
  const deJuego = descifrar(avisos.filter((a) => a.url === '/tel').pop().cuerpo, ecdh, secreto)
  assert.equal(deJuego.texto, `Te invita a jugar ${juegoDe(CAMINO)}`); assert.equal(deJuego.dice, undefined)
  await api('enviar', { token: ines, con: 'juan', texto: invitacionDe({ caminos: { pastor: { llego: 1 }, perdida: { llego: 2 } } }) })
  const conAvance = descifrar(avisos.filter((a) => a.url === '/tel').pop().cuerpo, ecdh, secreto)
  assert.equal(conAvance.texto, 'Te invita a jugar Camino a casa. Ya llegó al final del camino 2'); assert.equal(conAvance.dice, undefined)
  assert.deepEqual(descifrar(alTel[0].cuerpo, ecdh, secreto), { con: 'ines', titulo: 'INES', texto: 'Te escribió', dice: 'secreto', solo: true, nuevos: 1 })
  assert.deepEqual(descifrar(alTel[1].cuerpo, ecdh, secreto), { con: 'ines', titulo: 'INES', texto: 'Te envió', ref: 'PSA.23.1', version: null, dice: 'secreto', nuevos: 2 })
  const p = Buffer.from(llave, 'base64url')
  const publica = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: p.subarray(1, 33).toString('base64url'), y: p.subarray(33).toString('base64url') } })
  for (const a of alTel) { // varias, porque la firma a veces trae ceros de más o de menos
    const [, jwt, k] = a.h.authorization.match(/^vapid t=(.+), k=(.+)$/)
    const [c, d, firma] = jwt.split('.')
    assert.equal(k, llave)
    assert.ok(verify('sha256', Buffer.from(`${c}.${d}`), { key: publica, dsaEncoding: 'ieee-p1363' }, Buffer.from(firma, 'base64url')))
    assert.equal(JSON.parse(Buffer.from(d, 'base64url')).aud, base)
  }
  // Sin permiso para mostrarlo, el mensaje ni siquiera viaja. Y un pedido de oración, nunca.
  await api('preferirAvisos', { token: juan, detalle: false, hora: null }); avisos.length = 0
  await api('enviar', { token: ines, con: 'juan', texto: 'secreto' })
  assert.equal(descifrar(avisos.pop().cuerpo, ecdh, secreto).dice, undefined)
  await api('preferirAvisos', { token: juan, detalle: true, hora: null })
  await api('enviar', { token: ines, con: 'juan', texto: 'mi abuela', oracion: true })
  assert.ok(!JSON.stringify(descifrar(avisos.pop().cuerpo, ecdh, secreto)).includes('abuela'))
  // La historia se avisa una vez por día; reaccionar muestra el emoji.
  await api('ponerHoy', { token: ines, ref: 'JHN.3.16', vista: '3.mar.1.vbl' }); await api('ponerHoy', { token: ines, ref: 'PSA.1.1' })
  assert.equal(avisos.length, 1)
  assert.deepEqual(descifrar(avisos.pop().cuerpo, ecdh, secreto), { hoy: 'ines', titulo: 'INES', texto: 'Subió a su historia', ref: 'JHN.3.16', version: 'vbl', nuevos: 17 })
  await api('ponerHoy', { token: juan, ref: 'PSA.1.1' }); await api('responderHoy', { token: ines, con: 'juan', texto: '🙏' })
  assert.equal(descifrar(avisos.pop().cuerpo, ecdh, secreto).texto, 'Reaccionó 🙏 a tu historia:')

  // Quien mostró su código sabe quién se conectó.
  const { pase } = await api('abrirCodigo', { con: 'juan', codigo: (await api('codigo', { token: juan })).codigo })
  await api('conectar', { token: await alta('cod.ivi'), con: 'juan', pase })
  const conecto = descifrar(avisos.pop().cuerpo, ecdh, secreto)
  assert.deepEqual([conecto.con, conecto.titulo, conecto.texto], ['cod.ivi', 'COD.IVI', 'Se conectó contigo con tu código. Ya pueden escribirse'])

  // Pasaje de hoy: a su hora local, una vez, y hasta dos horas tarde.
  assert.equal((await api('preferirAvisos', { token: juan, detalle: true, hora: 480, zona: 'Nada/Nada' })).estado, 400)
  await api('preferirAvisos', { token: juan, detalle: true, hora: 480, zona: 'America/Argentina/Buenos_Aires' })
  const diario = async (iso) => {
    const antes = avisos.length
    await promisify(execFile)('php', ['servidor/diario.php'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_API_PHP: `${process.cwd()}/servidor/publico/index.php`, ROLLO_AHORA: String(Date.parse(iso) / 1000) } })
    return avisos.length - antes
  }
  assert.deepEqual([await diario('2027-03-02T10:50:00Z'), await diario('2027-03-02T11:00:00Z'), await diario('2027-03-02T11:10:00Z'), await diario('2027-03-03T13:30:00Z'), await diario('2027-03-04T12:50:00Z')], [0, 1, 0, 0, 1])
  assert.equal(descifrar(avisos.pop().cuerpo, ecdh, secreto).dia, true)
  avisos.length = 0

  await api('salir', { token: juan })
  await api('enviar', { token: ines, con: 'juan', texto: 'otro' })
  assert.equal(avisos.length, 0, 'sin sesión no hay avisos')
})

test('los avisos de la app de iPhone van por Apple', async () => {
  const febe = await alta('febe'); const apolo = await alta('apolo')
  const aparato = 'ab'.repeat(32)
  assert.equal((await api('llaveAvisos', { token: febe })).apple, false, 'sin la llave de Apple no se ofrecen')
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

test('responder a un mensaje y ponerle un corazón', async () => {
  const lia = await alta('lia'); const mar = await alta('mar'); const noe = await alta('noe')
  const { id } = await api('enviar', { token: lia, con: 'mar', ref: 'PSA.23.1', vista: '3.camino.123.vbl' })
  assert.equal((await api('corazon', { token: mar, id, valor: true })).estado, 403, 'antes de aceptar no se reacciona')
  await api('aceptar', { token: mar, con: 'lia' })
  assert.equal((await api('enviar', { token: lia, con: 'mar', ref: 'PSA.23.1', vista: '3.<b>.1.vbl' })).estado, 400)
  const pegado = `3.camino.123.rv1909.${'s0iiiig0'.repeat(12)}`
  assert.ok((await api('ponerHoy', { token: lia, ref: 'PSA.23.1', vista: pegado })).estado !== 400, 'con stickers')
  assert.equal((await api('chats', { token: mar })).chats[0].hoy.vista, pegado)
  // Texto propio sobre la tarjeta: pasa si es corto y limpio; no pasa con insultos, ni largo, ni roto.
  const b64 = (t) => Buffer.from(t).toString('base64url')
  const conTexto = (t, c = 1) => `3.camino.123.rv1909.t0iiiig0.~${c}${b64(t)}`
  assert.ok((await api('ponerHoy', { token: lia, ref: 'PSA.23.1', vista: conTexto('Para Mar, con cariño 💛') })).estado !== 400, 'con texto propio')
  assert.equal((await api('chats', { token: mar })).chats[0].hoy.vista, conTexto('Para Mar, con cariño 💛'))
  for (const mala of [conTexto('sos una puta'), conTexto('p.u.t.a'), conTexto('x'.repeat(25)), conTexto('hola', 9), '3.camino.123.rv1909.t0iiiig0.~1%%%%', `3.camino.123.rv1909.t0iiiig0.~1${Buffer.from([0xff, 0xfe, 0xfd]).toString('base64url')}`, `${conTexto('a')}${'.~1' + b64('b')}${'.~1' + b64('c')}`]) {
    assert.equal((await api('ponerHoy', { token: lia, ref: 'PSA.23.1', vista: mala })).estado, 400, mala)
    assert.equal((await api('enviar', { token: lia, con: 'mar', ref: 'PSA.23.1', vista: mala })).estado, 400, mala)
  }
  await api('ponerHoy', { token: lia, ref: 'PSA.23.1', vista: pegado })
  for (const mala of [`${pegado}s0iiiig0`, `${pegado}a`, '3.camino.123.rv1909.', '3.camino.123.rv1909.S0IIIIG0']) assert.equal((await api('ponerHoy', { token: lia, ref: 'PSA.23.1', vista: mala })).estado, 400, mala)
  const { id: ajeno } = await api('enviar', { token: lia, con: 'noe', ref: 'GEN.1.1' })
  assert.equal((await api('enviar', { token: mar, con: 'lia', texto: 'no', responde: ajeno })).estado, 404, 'no se cita otra conversación')
  assert.equal((await api('enviar', { token: mar, con: 'lia', texto: 'no', responde: 'x' })).estado, 404)
  assert.ok((await api('enviar', { token: mar, con: 'lia', texto: 'gracias', responde: id })).id)
  assert.equal((await api('corazon', { token: noe, id, valor: true })).estado, 404, 'nadie más reacciona')
  await api('corazon', { token: mar, id, valor: true }); await api('corazon', { token: mar, id, valor: true })
  await api('corazon', { token: lia, id, valor: true })

  const c = await api('chat', { token: lia, con: 'mar' })
  assert.equal(c.mensajes[0].vista, '3.camino.123.vbl')
  assert.deepEqual(c.mensajes[1].responde, { id, texto: '', ref: 'PSA.23.1', mio: true, oracion: 0, hoy: false, avance: null, lectura: null }); assert.equal(c.mensajes[0].responde, null)
  assert.deepEqual(c.corazones.map((x) => [x.id, x.mio]).sort(), [[id, false], [id, true]])
  assert.equal((await api('chat', { token: lia, con: 'mar', desde: c.mensajes[1].id })).corazones.length, 2, 'llegan aunque no haya mensajes nuevos')
  assert.equal((await api('chat', { token: lia, con: 'noe' })).corazones.length, 0)
  await api('corazon', { token: lia, id, valor: false })
  assert.deepEqual((await api('chat', { token: mar, con: 'lia' })).corazones, [{ id, mio: true }])
  await api('bloquear', { token: lia, con: 'mar', valor: true })
  assert.equal((await api('corazon', { token: mar, id, valor: false })).estado, 403)
  await api('borrarCuenta', { token: lia, clave })
  assert.equal((await api('chats', { token: mar })).chats.length, 0)
})

test('los guardados viajan entre dispositivos y gana lo más nuevo', async () => {
  const token = await alta('olga')
  const otra = (await api('entrar', { usuario: 'olga', clave })).token
  const ajena = await alta('pepe')
  const s = async (t, cambios) => Object.fromEntries((await api('sincronizar', { token: t, cambios })).guardados.map((g) => [g.ref, [g.t, g.si]]))
  await s(token, [{ ref: 'PSA.23.1', t: 100, si: true }, { ref: 'cita:H1', t: 100, si: true }])
  assert.deepEqual(await s(otra, [{ ref: 'PSA.23.1', t: 200, si: false }]), { 'PSA.23.1': [200, false], 'cita:H1': [100, true] })
  assert.deepEqual((await s(token, [{ ref: 'PSA.23.1', t: 150, si: true }]))['PSA.23.1'], [200, false], 'un cambio viejo no pisa')
  assert.deepEqual(await s(ajena, []), {})
  assert.ok((await s(token, [{ ref: 'JHN.3.16', t: 9e15, si: true }]))['JHN.3.16'][0] < Date.now() + 120000)
  for (const cambios of [null, [{ ref: '<b>', t: 1, si: true }], [{ ref: 'PSA.1.1', t: 'x' }], [1], Array(301).fill({ ref: 'PSA.1.1', t: 1, si: true })]) {
    assert.equal((await api('sincronizar', { token, cambios })).estado, 400)
  }
  assert.equal((await api('sincronizar', { token, cambios: Array.from({ length: 300 }, (_, i) => ({ ref: `PSA.119.${i + 1}`, t: Date.now(), si: true })) })).guardados.length, 303)
})

test('los temas y el lugar de lectura siguen a la persona, y gana lo último', async () => {
  const token = await alta('sara'); const ajena = await alta('saul')
  const s = (sigue, t = token) => api('sincronizar', { token: t, cambios: [], sigue })
  const lugar = (cap, t) => ({ lugar: { v: { libro: 'ROM', cap, ver: 1 }, t } })
  assert.deepEqual((await api('sincronizar', { token, cambios: [] })).sigue, {}, 'una app vieja no manda nada')
  await s({ temas: { v: ['gozo'], t: 100 }, ...lugar(8, 100) })
  const r = (await s(lugar(3, 50))).sigue
  assert.deepEqual([r.lugar.v.cap, r.temas.v], [8, ['gozo']])
  assert.deepEqual((await s({ ...lugar(9, 200), temas: { v: [], t: 200 } })).sigue, { temas: { v: [], t: 200 }, lugar: { v: { libro: 'ROM', cap: 9, ver: 1 }, t: 200 } })
  assert.deepEqual((await s(undefined, ajena)).sigue, {})
  assert.ok((await s(lugar(10, 9e15))).sigue.lugar.t < Date.now() + 120000)
  for (const x of [{ temas: { v: ['<b>'], t: 1 } }, { temas: { v: ['gozo'] } }, { temas: 'x' }, { lugar: { v: { libro: 'ROM', cap: '1', ver: 1 }, t: 1 } }, { lugar: { v: { libro: 'x', cap: 1, ver: 1 }, t: 1 } }]) assert.equal((await s(x)).estado, 400)
})

test('los días leídos se suman entre dispositivos y son solo de cada uno', async () => {
  const token = await alta('dia1'); const ajena = await alta('dia2')
  const s = (dias, t = token) => api('sincronizar', { token: t, cambios: [], dias })
  assert.deepEqual((await s(undefined)).dias, [])
  await s(['2026-12-27', '2026-12-28'])
  assert.deepEqual((await s(['2026-12-28', '2026-12-29'])).dias.sort(), ['2026-12-27', '2026-12-28', '2026-12-29'])
  assert.deepEqual((await s([], ajena)).dias, [])
  for (const x of ['x', [1], ['2026-13-01'], ['2026-1-1'], ['1999-01-01'], ['2099-01-01'], ['<b>'], Array(1501).fill('2026-12-01')]) assert.equal((await s(x)).estado, 400)
  assert.equal((await s([])).dias.length, 3)
})

test('los capítulos leídos se suman entre dispositivos', async () => {
  const token = await alta('leia'); const ajena = await alta('levi')
  const s = (leidos, t = token) => api('sincronizar', { token: t, cambios: [], leidos })
  assert.deepEqual((await s(undefined)).leidos, [])
  await s(['JHN.3', 'PSA.150'])
  assert.deepEqual((await s(['JHN.3', 'ROM.8'])).leidos.sort(), ['JHN.3', 'PSA.150', 'ROM.8'])
  assert.deepEqual((await s([], ajena)).leidos, [])
  for (const x of ['x', [1], ['JHN'], ['JHN.0'], ['JHN.151'], ['<b>.1'], Array(1301).fill('JHN.1')]) assert.equal((await s(x)).estado, 400)
  assert.equal((await s([])).leidos.length, 3)
})

test('las notas se guardan en la cuenta solo si la persona lo pide', async () => {
  const token = await alta('nora'); const ajena = await alta('nico')
  const s = (cambios, desde = 0, t = token) => api('sincronizarNotas', { token: t, cambios, desde })
  const nota = (texto, base = 0, ref = 'PSA.23.1') => [{ ref, texto, base }]
  assert.deepEqual(await s(nota('secreta')), { estado: 200, activas: false, notas: [] })
  assert.equal((await api('sincronizar', { token, cambios: [] })).notas, false)
  await api('guardarNotas', { token, si: true })
  assert.deepEqual((await s([])).notas, [], 'lo enviado antes de pedirlo no se guardó')
  assert.equal((await api('sincronizar', { token, cambios: [] })).notas, true)
  const uno = (await s(nota('hola'))).notas[0]
  const dos = (await s(nota('hola a todos', uno.n), uno.n)).notas
  assert.deepEqual(dos.map((x) => x.texto), ['hola a todos']); assert.ok(dos[0].n > uno.n)
  assert.equal((await s(nota('desde otro lado', uno.n))).notas[0].texto, 'hola a todos\n\ndesde otro lado', 'no se pierde ninguna')
  const tres = (await s(nota('', uno.n))).notas[0]
  assert.match(tres.texto, /desde otro lado/, 'borrar algo que cambió no lo borra')
  assert.equal((await s(nota('', tres.n))).notas[0].texto, '')
  await s(nota('queda'))
  await api('guardarNotas', { token: ajena, si: true })
  assert.deepEqual((await s([], 0, ajena)).notas, [])
  for (const cambios of [null, [1], nota('x', 'a'), nota('x', 0, '<b>'), nota('x'.repeat(40001)), Array(101).fill(nota('x')[0])]) assert.equal((await s(cambios)).estado, 400)
  await api('guardarNotas', { token, si: false }); await api('guardarNotas', { token, si: true })
  assert.deepEqual((await s([])).notas, [], 'al apagarlo se borran del servidor')
})

test('perfil: foto, nombre y bio', async () => {
  const token = await alta('rita'); const sol = await alta('sol')
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  const editar = (datos) => api('editarPerfil', { token, nombre: 'Rita', bio: '', ...datos })
  const { yo } = await editar({ bio: '  Hija de Dios.\n\n\nMadre de dos 🌱 ', foto: png })
  assert.equal(yo.bio, 'Hija de Dios.\nMadre de dos 🌱'); assert.match(yo.foto, /^[0-9a-f]{32}$/)
  const ver = (id) => fetch(`http://127.0.0.1:${PUERTO}/?foto=${id}`)
  const r = await ver(yo.foto)
  assert.equal(r.headers.get('content-type'), 'image/webp')
  assert.deepEqual([...new Uint8Array(await r.arrayBuffer())].slice(0, 4), [...Buffer.from('RIFF')])

  const { persona } = await api('buscar', { token: sol, con: 'rita' })
  assert.deepEqual(persona, { usuario: 'rita', nombre: 'Rita', bio: '', foto: null, portada: null, color: null, fijados: [] }, 'foto y bio son para los amigos')
  await amistar(token, 'rita', sol, 'sol')
  assert.equal((await api('buscar', { token: sol, con: 'rita' })).persona.bio, yo.bio)
  const c = await api('chats', { token: sol })
  assert.equal(c.chats[0].foto, yo.foto); assert.equal(c.yo.usuario, 'sol')

  assert.equal((await editar({ bio: 'ñ'.repeat(140) })).yo.foto, yo.foto, 'sin tocar la foto, sigue')
  assert.equal((await editar({ bio: 'ñ'.repeat(141) })).estado, 400)
  assert.equal((await editar({ nombre: ' ' })).estado, 400)
  for (const foto of ['no es base64!', Buffer.from('<svg onload=alert(1)>').toString('base64'), Buffer.from('<?php echo 1;').toString('base64')]) assert.equal((await editar({ foto })).estado, 400)
  const otra = (await editar({ foto: png })).yo.foto
  assert.notEqual(otra, yo.foto); assert.equal((await ver(yo.foto)).status, 404, 'la anterior se borra')
  assert.equal((await editar({ foto: null })).yo.foto, null); assert.equal((await ver(otra)).status, 404)
  const conPortada = (await editar({ portada: png })).yo
  assert.match(conPortada.portada, /^[0-9a-f]{32}$/); assert.equal((await ver(conPortada.portada)).status, 200)
  assert.equal((await api('buscar', { token: sol, con: 'rita' })).persona.portada, conPortada.portada, 'la portada la ven los amigos')
  const quinta = (await editar({ foto: png })).yo
  assert.equal(quinta.portada, conPortada.portada, 'cambiar la foto no toca la portada')
  assert.equal((await editar({ portada: null })).yo.portada, null); assert.equal((await ver(conPortada.portada)).status, 404)
  const ultima = (await editar({ foto: png })).yo.foto
  await api('borrarCuenta', { token, clave })
  assert.equal((await ver(ultima)).status, 404)
})

test('un grupo se registra y entra desde la misma red', async () => {
  const desde = async (accion, datos) => (await fetch(`http://127.0.0.1:${PUERTO}/`, { method: 'POST', headers: { 'X-Real-IP': '10.9.9.9' }, body: JSON.stringify({ accion, ...datos }) })).status
  const gente = Array.from({ length: 25 }, (_, i) => `joven${i}`)
  for (const usuario of gente) assert.equal(await desde('registro', { usuario, nombre: usuario, clave, edad: true }), 200, usuario)
  assert.equal(await desde('registro', { usuario: 'joven0', nombre: 'x', clave, edad: true }), 409)
})

test('la app anterior conecta con un pasaje, y nada más hasta que lo aceptan', async () => {
  const tina = await alta('tina'); const uma = await alta('uma')
  await api('editarPerfil', { token: tina, nombre: 'Tina', bio: 'mi número es 123' })
  assert.equal((await api('enviar', { token: tina, con: 'uma', texto: 'pásame tu WhatsApp', ref: 'PSA.23.1' })).estado, 403)
  assert.equal((await api('enviar', { token: tina, con: 'uma', texto: 'hola' })).estado, 403)
  assert.ok((await api('enviar', { token: tina, con: 'uma', ref: 'PSA.23.1' })).id)
  assert.equal((await api('enviar', { token: tina, con: 'uma', ref: 'PSA.1.1' })).estado, 403, 'uno solo')
  const de = async (t) => (await api('chats', { token: t })).chats.map((c) => [c.usuario, c.estado, c.foto])
  assert.deepEqual([await de(tina), await de(uma)], [[['uma', 'enviada', null]], [['tina', 'recibida', null]]])
  assert.equal((await api('chat', { token: uma, con: 'tina' })).persona.bio, '')

  await api('ocultar', { token: uma, con: 'tina' })
  assert.deepEqual(await de(uma), [], 'rechazar la saca de la lista')
  assert.equal((await api('enviar', { token: tina, con: 'uma', ref: 'PSA.1.1' })).estado, 403, 'y no abre la puerta a insistir')
  assert.equal((await api('chat', { token: uma, con: 'tina' })).mensajes.length, 0)

  assert.equal((await api('aceptar', { token: tina, con: 'uma' })).estado, 404, 'nadie se acepta a sí mismo por el otro')
  await api('aceptar', { token: uma, con: 'tina' })
  assert.ok((await api('enviar', { token: tina, con: 'uma', texto: 'gracias por aceptar' })).id)
  assert.deepEqual((await de(uma)).map((c) => c[1]), ['amigos'])
  assert.equal((await api('chat', { token: uma, con: 'tina' })).persona.bio, 'mi número es 123')
})

const enLista = async (token) => (await api('chats', { token })).chats.map((c) => [c.usuario, c.estado, c.nuevos])

test('se invita sin pasaje, y al aceptar pueden escribirse', async () => {
  const ivan = await alta('inv.ivan'); const julia = await alta('inv.julia')
  await api('editarPerfil', { token: ivan, nombre: 'inv.ivan', bio: 'privada' })
  assert.equal((await api('buscar', { token: ivan, con: 'inv.julia' })).estado, 'nueva')
  assert.equal((await api('invitar', { token: ivan, con: 'nadie-asi' })).estado, 404)
  assert.equal((await api('invitar', { token: ivan, con: 'inv.ivan' })).estado, 404)
  assert.equal((await api('invitar', { token: ivan, con: '@inv.julia', texto: 'pásame tu número' })).estado, 'enviada')
  const [pendiente] = (await api('chats', { token: julia })).chats
  assert.deepEqual([pendiente.usuario, pendiente.estado, pendiente.texto, pendiente.ref, pendiente.nuevos, pendiente.mio, pendiente.foto], ['inv.ivan', 'recibida', '', null, 1, false, null], 'llega sin texto ni foto')
  assert.ok(pendiente.t > Date.now() / 1000 - 60)
  assert.deepEqual(await enLista(ivan), [['inv.julia', 'enviada', 0]])
  for (const datos of [{ texto: 'hola' }, { ref: 'PSA.23.1' }]) assert.equal((await api('enviar', { token: ivan, con: 'inv.julia', ...datos })).estado, 403, 'hasta entonces no le llega nada más')
  assert.equal((await api('aceptar', { token: ivan, con: 'inv.julia' })).estado, 404, 'nadie se acepta a sí mismo por el otro')

  const c = await api('chat', { token: julia, con: 'inv.ivan' })
  assert.deepEqual([c.persona.bio, c.mensajes.length], ['', 0])
  assert.deepEqual(await enLista(julia), [['inv.ivan', 'recibida', 0]], 'al abrirla deja de contar como nueva')
  assert.equal((await api('aceptar', { token: julia, con: 'inv.ivan' })).estado, 200)
  assert.deepEqual([await enLista(ivan), await enLista(julia)], [[['inv.julia', 'amigos', 0]], [['inv.ivan', 'amigos', 0]]])
  const primera = async (token) => { const [c] = (await api('chats', { token })).chats; return [c.texto, c.acepto] }
  assert.deepEqual([await primera(ivan), await primera(julia)], [['Te aceptó. Escríbele', true], ['Ya pueden escribirse', false]], 'la novedad es de quien invitó')
  await api('chat', { token: ivan, con: 'inv.julia' })
  assert.deepEqual(await primera(ivan), ['Ya pueden escribirse', false], 'hasta que abre el chat')
  assert.equal((await api('chat', { token: julia, con: 'inv.ivan' })).persona.bio, 'privada')
  assert.ok((await api('enviar', { token: ivan, con: 'inv.julia', texto: 'hola' })).id)
  assert.ok((await api('enviar', { token: julia, con: 'inv.ivan', ref: 'PSA.23.1', texto: 'Mira este' })).id, 'el pasaje sigue, como algo opcional')
  assert.equal((await api('invitar', { token: ivan, con: 'inv.julia' })).estado, 'amigos')
})

test('rechazar no se nota, no deja insistir y se puede deshacer', async () => {
  const kike = await alta('inv.kike'); const lola = await alta('inv.lola')
  await api('invitar', { token: kike, con: 'inv.lola' })
  await api('ocultar', { token: lola, con: 'inv.kike' })
  assert.deepEqual(await enLista(lola), [])
  assert.deepEqual(await enLista(kike), [['inv.lola', 'enviada', 0]], 'quien invitó la sigue viendo pendiente')
  assert.equal((await api('chat', { token: kike, con: 'inv.lola' })).estado, 'enviada')
  assert.equal((await api('invitar', { token: kike, con: 'inv.lola' })).estado, 'enviada')
  assert.equal((await api('enviar', { token: kike, con: 'inv.lola', ref: 'PSA.1.1' })).estado, 403, 'tampoco con la app anterior')
  await api('bloquear', { token: kike, con: 'inv.lola', valor: true }); await api('bloquear', { token: kike, con: 'inv.lola', valor: false })
  await api('invitar', { token: kike, con: 'inv.lola' })
  assert.deepEqual(await enLista(lola), [], 'ni bloqueando y desbloqueando')
  // Si fue sin querer, quien rechazó lo busca y lo invita: quedan como amigos.
  assert.equal((await api('buscar', { token: lola, con: 'inv.kike' })).estado, 'recibida')
  assert.equal((await api('invitar', { token: lola, con: 'inv.kike' })).estado, 'amigos')
  assert.deepEqual([await enLista(lola), await enLista(kike)], [[['inv.kike', 'amigos', 0]], [['inv.lola', 'amigos', 0]]])
})

test('una invitación respeta los bloqueos', async () => {
  const memo = await alta('inv.memo'); const nina = await alta('inv.nina'); const otto = await alta('inv.otto')
  await api('bloquear', { token: nina, con: 'inv.memo', valor: true })
  assert.equal((await api('invitar', { token: memo, con: 'inv.nina' })).estado, 403)
  assert.equal((await api('invitar', { token: nina, con: 'inv.memo' })).estado, 403)
  // Bloquear una pendiente la saca, y quien invitó no lo nota.
  await api('invitar', { token: memo, con: 'inv.otto' })
  await api('bloquear', { token: otto, con: 'inv.memo', valor: true })
  assert.deepEqual([await enLista(otto), await enLista(memo)], [[], [['inv.otto', 'enviada', 0]]])
  assert.equal((await api('invitar', { token: memo, con: 'inv.otto' })).estado, 'enviada')
  assert.equal((await api('aceptar', { token: otto, con: 'inv.memo' })).estado, 403, 'primero hay que desbloquear')
  // Amigos que nunca se escribieron: al desbloquear siguen siéndolo, bloquee quien bloquee.
  const pia = await alta('inv.pia'); const quino = await alta('inv.quino')
  await api('invitar', { token: pia, con: 'inv.quino' }); await api('aceptar', { token: quino, con: 'inv.pia' })
  for (const [token, con] of [[pia, 'inv.quino'], [quino, 'inv.pia']]) {
    await api('bloquear', { token, con, valor: true })
    assert.deepEqual(await enLista(token), [])
    await api('bloquear', { token, con, valor: false })
    assert.deepEqual(await enLista(token), [[con, 'amigos', 0]])
  }
})

test('como mucho treinta invitaciones por día, con pasaje o sin él', async () => {
  const token = await alta('insiste')
  for (let i = 0; i < 32; i++) await alta(`meta${i}`)
  for (let i = 0; i < 30; i++) assert.equal((await api(i % 2 ? 'enviar' : 'invitar', { token, con: `meta${i}`, ref: 'GEN.1.1' })).error, undefined, `la ${i}`)
  assert.match((await api('invitar', { token, con: 'meta30' })).error, /invitaciones hoy/)
  assert.equal((await api('enviar', { token, con: 'meta31', ref: 'GEN.1.1' })).estado, 429)
  assert.equal((await api('invitar', { token, con: 'meta0' })).estado, 'enviada', 'repetir una pendiente no gasta')
})

// Como si hubieran pasado esos días desde que se mandó y se rechazó.
const pasan = (dias, de) => {
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.prepare('UPDATE invitaciones SET t = t - :s, rechazada = rechazada - :s WHERE de = (SELECT id FROM usuarios WHERE usuario = :de)').run({ s: dias * 86400, de })
  bd.close()
}
const ve = async (token, con) => { const c = (await api('chats', { token })).chats.find((x) => x.usuario === con); return c ? [c.estado, c.nuevos, c.otraVez] : null }

test('después de un rechazo se puede invitar una vez más, a los 30 días', async () => {
  const abel = await alta('rec.abel'); const bruna = await alta('rec.bruna')
  await api('invitar', { token: abel, con: 'rec.bruna' }); await api('ocultar', { token: bruna, con: 'rec.abel' })
  pasan(29, 'rec.abel')
  assert.deepEqual(await ve(abel, 'rec.bruna'), ['enviada', 0, false])
  assert.equal((await api('invitar', { token: abel, con: 'rec.bruna' })).estado, 'enviada')
  assert.equal(await ve(bruna, 'rec.abel'), null, 'antes no le llega')
  pasan(1, 'rec.abel')
  assert.deepEqual(await ve(abel, 'rec.bruna'), ['enviada', 0, true])
  assert.equal((await api('buscar', { token: abel, con: 'rec.bruna' })).otraVez, true)
  assert.equal((await api('chat', { token: abel, con: 'rec.bruna' })).otraVez, true)
  assert.equal(await ve(bruna, 'rec.abel'), null, 'no vuelve sola')
  assert.equal((await api('invitar', { token: abel, con: 'rec.bruna' })).estado, 'enviada')
  assert.deepEqual(await ve(bruna, 'rec.abel'), ['recibida', 1, false])
  // El segundo rechazo es el último.
  await api('ocultar', { token: bruna, con: 'rec.abel' })
  pasan(400, 'rec.abel')
  assert.deepEqual(await ve(abel, 'rec.bruna'), ['enviada', 0, false])
  await api('invitar', { token: abel, con: 'rec.bruna' })
  await api('cancelarInvitacion', { token: abel, con: 'rec.bruna' }); await api('invitar', { token: abel, con: 'rec.bruna' })
  await api('cancelarInvitacion', { token: abel, con: 'rec.bruna' }); await api('enviar', { token: abel, con: 'rec.bruna', ref: 'PSA.1.1' })
  assert.equal(await ve(bruna, 'rec.abel'), null)
  // Pero ella puede cambiar de idea.
  assert.equal((await api('buscar', { token: bruna, con: 'rec.abel' })).estado, 'recibida')
  assert.equal((await api('aceptar', { token: bruna, con: 'rec.abel' })).estado, 200)
  assert.deepEqual((await ve(abel, 'rec.bruna')).slice(0, 1), ['amigos'])
})

test('quien invitó ve lo mismo si la rechazaron que si no contestaron', async () => {
  const caco = await alta('rec.caco')
  const otros = { 'rec.nada': await alta('rec.nada'), 'rec.no': await alta('rec.no') }
  const todo = async (accion, datos) => {
    const r = []
    for (const con of Object.keys(otros)) r.push(JSON.stringify(await api(accion, { token: caco, con, ...datos })).replaceAll(con, 'X').replaceAll(con.toUpperCase(), 'X').replace(/"(id|t)":\d+/g, '"$1":0'))
    assert.equal(r[0], r[1], accion)
    const l = (await api('chats', { token: caco })).chats.map(({ usuario, nombre, t, ...c }) => JSON.stringify(c))
    assert.equal(new Set(l).size, l.length ? 1 : 0, `la lista, después de ${accion}`)
    return JSON.parse(r[0])
  }
  await todo('invitar')
  pasan(20, 'rec.caco')
  await api('ocultar', { token: otros['rec.no'], con: 'rec.caco' })
  for (const accion of ['buscar', 'chat', 'invitar', 'cancelarInvitacion', 'buscar', 'chat', 'invitar', 'chat']) await todo(accion)
  await todo('enviar', { ref: 'PSA.1.1' })
  await todo('cancelarInvitacion'); await todo('enviar', { ref: 'PSA.1.1' }); await todo('chat')
  assert.equal(await ve(otros['rec.no'], 'rec.caco'), null, 'ni por el camino de la app anterior')
  // A los 30 días de mandarla la repite, pero del rechazo pasaron 10: se la guarda hasta que se cumplan.
  pasan(10, 'rec.caco')
  assert.equal((await todo('buscar')).otraVez, true)
  await todo('invitar'); await todo('chat')
  assert.deepEqual(await ve(otros['rec.nada'], 'rec.caco'), ['recibida', 1, false])
  assert.equal(await ve(otros['rec.no'], 'rec.caco'), null)
  pasan(20, 'rec.caco')
  assert.deepEqual(await ve(otros['rec.no'], 'rec.caco'), ['recibida', 1, false])
})

test('cancelar una invitación la saca, y no sirve para insistir', async () => {
  const dario = await alta('rec.dario'); const emma = await alta('rec.emma'); const fabi = await alta('rec.fabi')
  await api('invitar', { token: dario, con: 'rec.emma' })
  assert.equal((await api('cancelarInvitacion', { token: dario, con: 'rec.emma' })).estado, 'nueva')
  assert.deepEqual([await ve(dario, 'rec.emma'), await ve(emma, 'rec.dario')], [null, null])
  assert.equal((await api('aceptar', { token: emma, con: 'rec.dario' })).estado, 404)
  // Con el pasaje de la app anterior, también.
  await api('enviar', { token: dario, con: 'rec.fabi', ref: 'JHN.6.35' })
  assert.deepEqual(await ve(fabi, 'rec.dario'), ['recibida', 1, false])
  await api('cancelarInvitacion', { token: dario, con: 'rec.fabi' })
  assert.equal(await ve(fabi, 'rec.dario'), null)
  // Rechazada, cancelada y mandada otra vez: sigue rechazada, y la espera no empieza de nuevo.
  await api('invitar', { token: dario, con: 'rec.emma' }); await api('ocultar', { token: emma, con: 'rec.dario' })
  pasan(15, 'rec.dario')
  await api('cancelarInvitacion', { token: dario, con: 'rec.emma' }); await api('invitar', { token: dario, con: 'rec.emma' })
  assert.equal(await ve(emma, 'rec.dario'), null)
  pasan(15, 'rec.dario')
  await api('cancelarInvitacion', { token: dario, con: 'rec.emma' }); await api('invitar', { token: dario, con: 'rec.emma' })
  assert.deepEqual(await ve(emma, 'rec.dario'), ['recibida', 1, false], 'esta fue la segunda')
  assert.equal((await ve(dario, 'rec.emma'))[2], false)
  // Si ya la aceptó, no hay nada que cancelar.
  await api('aceptar', { token: emma, con: 'rec.dario' })
  assert.equal((await api('cancelarInvitacion', { token: dario, con: 'rec.emma' })).estado, 'amigos')
  assert.equal((await api('cancelarInvitacion', { token: emma, con: 'rec.dario' })).estado, 'amigos')
  // Bloquear corta también la segunda.
  await api('bloquear', { token: fabi, con: 'rec.dario', valor: true })
  assert.equal((await api('invitar', { token: dario, con: 'rec.fabi' })).estado, 403)
})

const enBase = (f) => { const bd = new DatabaseSync(join(dir, 'bd.sqlite')); try { return f(bd) } finally { bd.close() } }

test('el código que se muestra en persona conecta a varios, sin esperar', async () => {
  const ana = await alta('cod.ana'); const beto = await alta('cod.beto'); const caro = await alta('cod.caro')
  assert.equal((await api('codigo')).estado, 401)
  const { codigo, dura } = await api('codigo', { token: ana })
  assert.match(codigo, /^[\w-]{22}$/); assert.equal(dura, 300)
  enBase((bd) => assert.ok(!JSON.stringify(bd.prepare('SELECT * FROM codigos').all()).includes(codigo), 'se guarda solo el hash'))
  // Vale solo con el usuario de quien lo muestra, y no sirve como pase.
  assert.equal((await api('abrirCodigo', { con: 'cod.beto', codigo })).pase, null)
  assert.equal((await api('conectar', { token: beto, con: 'cod.ana', pase: codigo })).vencido, true)
  assert.equal(await ve(ana, 'cod.beto'), null)

  const { pase } = await api('abrirCodigo', { con: 'cod.ana', codigo })
  assert.deepEqual(await api('conectar', { token: beto, con: 'cod.ana', pase }), { estado: 'amigos', vencido: false })
  assert.deepEqual([await ve(ana, 'cod.beto'), await ve(beto, 'cod.ana')], [['amigos', 1, false], ['amigos', 0, false]], 'a quien lo mostró le figura como nuevo')
  assert.ok((await api('enviar', { token: beto, con: 'cod.ana', texto: 'hola' })).id)
  assert.equal((await api('conectar', { token: caro, con: 'cod.ana', pase })).vencido, true, 'cada pase se usa una vez')
  assert.equal(await ve(ana, 'cod.caro'), null)

  // Sin cuenta: lo abre a tiempo, tarda en crearla, y mientras tanto el código ya no sirve para otros.
  const suyo = (await api('abrirCodigo', { con: 'cod.ana', codigo })).pase
  enBase((bd) => bd.exec('UPDATE codigos SET vence = vence - 400'))
  assert.deepEqual(await api('abrirCodigo', { con: 'cod.ana', codigo }), { estado: 200, pase: null })
  const dani = await alta('cod.dani')
  assert.equal((await api('conectar', { token: dani, con: 'cod.ana', pase: suyo })).estado, 'amigos')
  // El pase también vence, y queda la invitación de siempre.
  const otro = (await api('codigo', { token: ana })).codigo
  const tarde = (await api('abrirCodigo', { con: 'cod.ana', codigo: otro })).pase
  enBase((bd) => bd.exec('UPDATE codigos SET vence = vence - 3700'))
  assert.deepEqual(await api('conectar', { token: caro, con: 'cod.ana', pase: tarde }), { estado: 'nueva', vencido: true })
  assert.equal((await api('invitar', { token: caro, con: 'cod.ana' })).estado, 'enviada')
  await api('codigo', { token: ana })
  assert.equal(enBase((bd) => bd.prepare("SELECT COUNT(*) n FROM codigos WHERE usuario = (SELECT id FROM usuarios WHERE usuario = 'cod.ana')").get().n), 1, 'los vencidos se borran')
})

test('el código: tope, bloqueos, y conecta aunque antes la hubieran rechazado', async () => {
  const eva = await alta('cod.eva'); const fito = await alta('cod.fito'); const gus = await alta('cod.gus')
  const paseDe = async (token, con) => (await api('abrirCodigo', { con, codigo: (await api('codigo', { token })).codigo })).pase
  await api('invitar', { token: fito, con: 'cod.eva' }); await api('ocultar', { token: eva, con: 'cod.fito' })
  assert.equal((await api('conectar', { token: fito, con: 'cod.eva', pase: await paseDe(eva, 'cod.eva') })).estado, 'amigos')
  assert.deepEqual(await ve(eva, 'cod.fito'), ['amigos', 1, false])
  // Al revés: quien escanea había rechazado un pasaje de la app anterior.
  await api('enviar', { token: gus, con: 'cod.eva', ref: 'JHN.6.35' }); await api('ocultar', { token: eva, con: 'cod.gus' })
  assert.equal((await api('conectar', { token: eva, con: 'cod.gus', pase: await paseDe(gus, 'cod.gus') })).estado, 'amigos')
  assert.equal((await api('chats', { token: eva })).chats.find((c) => c.usuario === 'cod.gus').oculto, false)

  const hebe = await alta('cod.hebe')
  await api('bloquear', { token: eva, con: 'cod.hebe', valor: true })
  assert.equal((await api('conectar', { token: hebe, con: 'cod.eva', pase: await paseDe(eva, 'cod.eva') })).estado, 403)
  assert.equal((await api('conectar', { token: eva, con: 'cod.hebe', pase: await paseDe(hebe, 'cod.hebe') })).estado, 403)
  assert.equal(await ve(hebe, 'cod.eva'), null)

  const { codigo } = await api('codigo', { token: gus })
  enBase((bd) => bd.exec("UPDATE codigos SET usos = 59 WHERE pase = 0 AND usuario = (SELECT id FROM usuarios WHERE usuario = 'cod.gus')"))
  assert.ok((await api('abrirCodigo', { con: 'cod.gus', codigo })).pase)
  assert.equal((await api('abrirCodigo', { con: 'cod.gus', codigo })).pase, null, 'hasta sesenta por código')
})

test('quitar a un amigo no se nota, y se puede volver atrás', async () => {
  const lara = await alta('cod.lara'); const mito = await alta('cod.mito')
  await amistar(lara, 'cod.lara', mito, 'cod.mito')
  await api('enviar', { token: mito, con: 'cod.lara', texto: 'hola' })
  assert.equal((await api('quitarAmigo', { token: lara, con: 'cod.mito' })).estado, 200)
  assert.equal(await ve(lara, 'cod.mito'), null)
  assert.deepEqual(await ve(mito, 'cod.lara'), ['enviada', 0, false], 'lo mismo que ve si lo bloquean')
  assert.equal((await api('enviar', { token: mito, con: 'cod.lara', texto: 'hola?' })).estado, 403)
  assert.equal((await api('quitarAmigo', { token: lara, con: 'cod.mito' })).estado, 404)
  pasan(30, 'cod.mito')
  assert.equal(await ve(lara, 'cod.mito'), null, 'no vuelve sola')
  await api('aceptar', { token: lara, con: 'cod.mito' })
  assert.deepEqual([(await ve(lara, 'cod.mito'))[0], (await ve(mito, 'cod.lara'))[0]], ['amigos', 'amigos'])
  assert.equal((await api('chat', { token: lara, con: 'cod.mito' })).mensajes.at(-1).texto, 'hola', 'la conversación sigue')
})

test('el pasaje de hoy llega una sola vez aunque dos vueltas se junten, y no de a uno', async () => {
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys()
  await alta('madruga')
  const CUANTOS = 120
  enBase((bd) => {
    const { id } = bd.prepare("SELECT id FROM usuarios WHERE usuario = 'madruga'").get()
    const { hash } = bd.prepare('SELECT hash FROM sesiones WHERE usuario_id = ?').get(id)
    const pone = bd.prepare("INSERT INTO avisos (destino, sesion, publica, secreto, hora, zona, version) VALUES (?, ?, ?, ?, 420, 'America/Mexico_City', ?)")
    for (let i = 0; i < CUANTOS; i++) pone.run(`http://127.0.0.1:${PUERTO + 3}/m${i}`, hash, ecdh.getPublicKey('base64url'), randomBytes(16).toString('base64url'), ['nbv', 'nvi', null][i % 3])
  })
  // Un Apple o un Google lento: cada aviso tarda 100 ms.
  const llegaron = []; let juntos = 0; let maximo = 0
  const lento = createServer((q, r) => {
    maximo = Math.max(maximo, ++juntos)
    q.resume().on('end', () => setTimeout(() => { juntos--; llegaron.push(q.url); r.writeHead(q.url === '/m7' ? 410 : 201).end() }, 100))
  })
  await new Promise((r, mal) => lento.once('error', mal).listen(PUERTO + 3, '127.0.0.1', r))
  try {
    const vuelta = () => promisify(execFile)('php', ['servidor/diario.php'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_API_PHP: `${process.cwd()}/servidor/publico/index.php`, ROLLO_AHORA: String(Date.parse('2027-05-04T13:00:00Z') / 1000) } })
    await Promise.all([vuelta(), new Promise((r) => setTimeout(r, 300)).then(vuelta)])
    assert.equal(new Set(llegaron).size, CUANTOS, 'a todos')
    assert.equal(llegaron.length, CUANTOS, 'a nadie dos veces')
    assert.ok(maximo > 10, `salen juntos: ${maximo}`)
    assert.equal(enBase((bd) => bd.prepare("SELECT COUNT(*) n FROM avisos WHERE destino LIKE '%/m7'").get().n), 0, 'el aparato que ya no existe se borra')
  } finally {
    lento.close()
    enBase((bd) => bd.exec("DELETE FROM usuarios WHERE usuario = 'madruga'"))
  }
})

test('una invitación sin responder se recuerda una vez, a los tres días', async () => {
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys()
  const secreto = randomBytes(16)
  const datos = { publica: ecdh.getPublicKey('base64url'), secreto: secreto.toString('base64url') }
  const conTelefono = async (u) => { const token = await alta(u); await api('recibirAvisos', { token, destino: `http://127.0.0.1:${PUERTO + 2}/${u}`, ...datos }); return token }
  // Los días se cuentan desde hoy a las cero, y la hora es la de Greenwich.
  const HOY = Math.floor(Date.now() / 864e5) * 86400
  const diario = async (dia, hora) => {
    avisos.length = 0
    await promisify(execFile)('php', ['servidor/diario.php'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_API_PHP: `${process.cwd()}/servidor/publico/index.php`, ROLLO_AHORA: String(HOY + dia * 86400 + hora * 3600) } })
    return Object.fromEntries(avisos.filter((a) => a.url.startsWith('/rco.')).map((a) => [a.url.slice(1), descifrar(a.cuerpo, ecdh, secreto)]).filter(([, x]) => !x.dia))
  }
  const van = async (dia, hora) => Object.keys(await diario(dia, hora)).sort()
  const de = {}
  for (const u of ['uno', 'dos', 'tres']) de[u] = await alta(`rde.${u}`)
  const invita = (u, con) => api('invitar', { token: de[u], con: `rco.${con}` })
  const a = {}
  for (const u of ['sola', 'varias', 'no', 'cancela', 'bloquea', 'acepta', 'tokio', 'vieja']) a[u] = await conTelefono(`rco.${u}`)
  await api('preferirAvisos', { token: a.tokio, detalle: false, hora: 0, zona: 'Asia/Tokyo' })
  for (const u of Object.keys(a)) await invita('uno', u)
  await invita('dos', 'varias')
  await api('ocultar', { token: a.no, con: 'rde.uno' })
  await api('cancelarInvitacion', { token: de.uno, con: 'rco.cancela' })
  await api('bloquear', { token: a.bloquea, con: 'rde.uno', valor: true })
  await api('aceptar', { token: a.acepta, con: 'rde.uno' })
  // Todas a las cero de hoy, menos la vieja.
  enBase((bd) => { bd.exec(`UPDATE invitaciones SET t = ${HOY} WHERE de IN (SELECT id FROM usuarios WHERE usuario LIKE 'rde.%'); UPDATE invitaciones SET t = ${HOY - 20 * 86400} WHERE a = (SELECT id FROM usuarios WHERE usuario = 'rco.vieja')`) })

  assert.deepEqual(await van(2, 17), [], 'antes de los tres días, nada')
  assert.deepEqual(await van(3, 6), ['rco.tokio'], 'en Tokio son las tres de la tarde; donde no se sabe, es de noche')
  const r = await diario(3, 17)
  assert.deepEqual(Object.keys(r).sort(), ['rco.sola', 'rco.varias'], 'ni rechazadas, canceladas, bloqueadas, aceptadas o muy viejas')
  assert.deepEqual(r['rco.sola'], { lista: true, titulo: 'Tienes una invitación sin responder', texto: 'Alguien quiere conectar contigo. Mira quién es', nuevos: 1 })
  assert.equal(r['rco.varias'].titulo, 'Tienes 2 invitaciones sin responder')
  assert.deepEqual([await van(3, 18), await van(4, 17), await van(9, 17)], [[], [], []], 'una sola vez')

  // Al publicar, las que ya estaban no salen todas juntas.
  await invita('tres', 'sola')
  enBase((bd) => bd.exec(`UPDATE invitaciones SET t = ${HOY} WHERE de = (SELECT id FROM usuarios WHERE usuario = 'rde.tres'); ALTER TABLE invitaciones DROP COLUMN recordada; PRAGMA user_version = 0`))
  assert.deepEqual(await van(3, 17), [])
})

test('quien invita puede decir quién es, y se ve solo mientras está pendiente', async () => {
  const ana = await alta('nota.ana'); const beto = await alta('nota.beto'); const caro = await alta('nota.caro')
  const nota = async (token, con) => [(await api('chats', { token })).chats.find((c) => c.usuario === con)?.nota ?? null, (await api('chat', { token, con })).nota, (await api('buscar', { token, con })).nota]
  const invita = (token, con, n) => api('invitar', { token, con, nota: n })
  for (const mala of ['mira www.algo', 'https://x.y', 'entra a t.me/algo', 'algo.com', 'soy @ana en insta', 'mi número 11 5555-1234', 'sos una mierda', 'a'.repeat(81)]) {
    assert.equal((await invita(ana, 'nota.beto', mala)).estado, 400, mala)
  }
  for (const corta of ['', '  ', '...', 'yo', '👋👋👋']) assert.equal((await invita(ana, 'nota.beto', corta)).estado, 400, corta)
  assert.equal(await ve(beto, 'nota.ana'), null, 'si la nota no sirve, no sale nada')
  assert.equal((await invita(ana, 'nota.beto', '  Soy Ana,\n del campamento 2025.Hola ')).estado, 'enviada')
  const dice = 'Soy Ana, del campamento 2025.Hola'
  assert.deepEqual(await nota(beto, 'nota.ana'), [dice, dice, dice])
  assert.deepEqual(await nota(ana, 'nota.beto'), [null, null, null])
  // Al cancelar se va, y al invitar de nuevo vale la nueva.
  await api('cancelarInvitacion', { token: ana, con: 'nota.beto' })
  assert.deepEqual(await nota(beto, 'nota.ana'), [null, null, null])
  assert.equal((await invita(ana, 'nota.beto')).estado, 'enviada', 'la app de antes no la manda')
  assert.deepEqual(await nota(beto, 'nota.ana'), [null, null, null])
  await api('cancelarInvitacion', { token: ana, con: 'nota.beto' }); await invita(ana, 'nota.beto', 'Ana, tu prima')
  assert.equal((await nota(beto, 'nota.ana'))[0], 'Ana, tu prima')
  assert.equal((await invita(beto, 'nota.ana', '')).estado, 'amigos', 'para aceptar no hace falta')
  assert.deepEqual(await nota(beto, 'nota.ana'), [null, null, null])
  // Rechazada, no llega nada más hasta la segunda.
  await invita(ana, 'nota.caro', 'primera'); await api('ocultar', { token: caro, con: 'nota.ana' })
  await api('cancelarInvitacion', { token: ana, con: 'nota.caro' }); await invita(ana, 'nota.caro', 'insisto')
  assert.equal(await ve(caro, 'nota.ana'), null)
  pasan(31, 'nota.ana'); await invita(ana, 'nota.caro', 'segunda')
  assert.equal((await nota(caro, 'nota.ana'))[0], 'segunda')
  await api('denunciar', { token: caro, con: 'nota.ana', motivo: 'otro' })
  enBase((bd) => {
    const d = bd.prepare("SELECT id, copia FROM denuncias WHERE contra = 'nota.ana'").get()
    assert.equal(JSON.parse(d.copia).nota, 'segunda')
    bd.prepare('DELETE FROM denuncias WHERE id = ?').run(d.id)
  })
})

// Grupos: ana es amiga de todos; entre los demás no se conocen.
const grupoDe = async (p, otros) => {
  const t = { ana: await alta(`${p}.ana`) }
  for (const u of otros) { t[u] = await alta(`${p}.${u}`); await amistar(t.ana, `${p}.ana`, t[u], `${p}.${u}`) }
  const { id } = await api('crearGrupo', { token: t.ana, nombre: 'Los del jueves', con: otros.map((u) => `${p}.${u}`) })
  const g = (accion, u, datos) => api(accion, { token: t[u], id, ...datos })
  return {
    t, id, g,
    entra: (u) => g('responderGrupo', u, { si: true }),
    dice: (u, texto, x) => g('enviarGrupo', u, { texto, ...x }),
    lee: async (u) => (await g('chatGrupo', u)).mensajes?.map((m) => m.texto),
    lista: async (u) => (await api('chats', { token: t[u] })).grupos.find((x) => x.id === id) ?? null,
    quienes: async (u) => (await g('grupo', u)).personas?.map((x) => [x.usuario.slice(p.length + 1), x.dentro, x.estado]),
  }
}

test('grupo: antes de aceptar se ve quiénes están y nada de lo que dicen', async () => {
  const { t, id, g, entra, dice, lee, lista, quienes } = await grupoDe('ga', ['beto', 'caro'])
  assert.equal((await dice('ana', 'antes de que entren')).estado, 200)
  const inv = await lista('beto')
  assert.deepEqual([inv.estado, inv.nombre, inv.de, inv.nuevos, 'ultimo' in inv], ['invitado', 'Los del jueves', { usuario: 'ga.ana', nombre: 'GA.ANA' }, 1, false])
  assert.deepEqual([inv.otros, inv.gente], [1, [{ usuario: 'ga.ana', nombre: 'GA.ANA' }]], 'los que ya entraron')
  const r = await g('grupo', 'beto')
  assert.deepEqual(r.personas.map((p) => Object.keys(p).sort().join()), Array(3).fill('creador,dentro,estado,nombre,usuario,yo'), 'solo usuario y nombre')
  assert.deepEqual(await quienes('beto'), [['ana', true, 'amigos'], ['beto', false, null], ['caro', false, 'nueva']])
  assert.equal((await lista('beto')).nuevos, 0, 'ya la vio')
  for (const [a, d] of [['chatGrupo'], ['enviarGrupo', { texto: 'x' }], ['corazonGrupo', { mensaje: 1, valor: true }], ['silenciarGrupo', { valor: true }], ['invitarAGrupo', { con: ['ga.ana'] }]]) assert.equal((await g(a, 'beto', d)).estado, 404, a)
  // Quien no fue invitado no ve nada.
  const dani = await alta('ga.dani')
  for (const a of ['grupo', 'chatGrupo', 'responderGrupo', 'salirDeGrupo']) assert.equal((await api(a, { token: dani, id, si: true })).estado, 404, a)
  assert.equal((await api('grupo', { id })).estado, 401)
  await entra('beto')
  assert.deepEqual(await lee('beto'), [], 'lo de antes no se ve')
  const viejo = (await g('chatGrupo', 'ana')).mensajes[0].id
  await dice('ana', 'respondo a lo de antes', { responde: viejo })
  assert.equal((await g('chatGrupo', 'beto')).mensajes[0].responde, null, 'tampoco citado')
  assert.equal((await dice('beto', 'x', { responde: viejo })).estado, 404)
  assert.equal((await g('corazonGrupo', 'beto', { mensaje: viejo, valor: true })).estado, 404)
  // Desde la lista se invita a ser amigos, y compartir el grupo no da el perfil.
  assert.equal((await api('invitar', { token: t.beto, con: 'ga.caro', grupo: id })).estado, 'enviada')
  assert.deepEqual((await quienes('beto')).at(-1), ['caro', false, 'enviada'])
  assert.deepEqual((await quienes('caro')).find(([u]) => u === 'beto'), ['beto', true, 'recibida'])
  assert.equal((await api('enviar', { token: t.beto, con: 'ga.caro', texto: 'hola' })).estado, 403)
})

test('grupo: invita solo quien lo creó, solo a sus amigos y hasta treinta', async () => {
  const { t, g, entra, quienes, lista } = await grupoDe('gb', ['beto', 'caro'])
  await entra('beto')
  const dani = await alta('gb.dani'); await amistar(t.beto, 'gb.beto', dani, 'gb.dani')
  assert.equal((await g('invitarAGrupo', 'beto', { con: ['gb.dani'] })).estado, 403)
  assert.equal((await g('invitarAGrupo', 'ana', { con: ['gb.dani'] })).estado, 403, 'no es su amigo')
  for (const [a, d] of [['editarGrupo', { nombre: 'x' }], ['quitarDeGrupo', { con: 'gb.caro' }]]) assert.equal((await g(a, 'beto', d)).estado, 403, a)
  for (const [nombre, con] of [['', ['gb.beto']], ['sos una mierda', ['gb.beto']], ['a'.repeat(41), ['gb.beto']], ['x', []], ['x', 'gb.beto'], ['x', [1]], ['x', ['nadie.asi']]]) {
    assert.ok([400, 403].includes((await api('crearGrupo', { token: t.ana, nombre, con })).estado), JSON.stringify([nombre, con]))
  }
  assert.equal((await g('editarGrupo', 'ana', { nombre: ' Jueves  a la noche ' })).nombre, 'Jueves a la noche')
  // El tope cuenta también a los que no contestaron.
  enBase((bd) => {
    for (let i = 0; i < 27; i++) bd.prepare("INSERT INTO usuarios (usuario, nombre, clave, creado) VALUES (?, 'x', 'x', unixepoch())").run(`gb.r${i}`)
    bd.prepare("INSERT INTO miembros (grupo, usuario, estado, t) SELECT (SELECT MAX(id) FROM grupos), id, 'invitado', 0 FROM usuarios WHERE usuario LIKE 'gb.r%'").run()
  })
  assert.equal((await quienes('ana')).length, 30)
  const eva = await alta('gb.eva'); await amistar(t.ana, 'gb.ana', eva, 'gb.eva')
  assert.equal((await g('invitarAGrupo', 'ana', { con: ['gb.eva'] })).estado, 400)
  await g('quitarDeGrupo', 'ana', { con: 'gb.r0' })
  assert.equal((await g('invitarAGrupo', 'ana', { con: ['gb.eva'] })).estado, 200)
  // A quien sacan, deja de verlo, y se lo puede volver a invitar.
  await g('quitarDeGrupo', 'ana', { con: 'gb.beto' })
  assert.equal(await lista('beto'), null)
  assert.equal((await g('chatGrupo', 'beto')).estado, 404)
  // La invitación de quien dejó de ser amigo ya no se ve.
  assert.equal((await lista('caro')).estado, 'invitado')
  await api('quitarAmigo', { token: t.caro, con: 'gb.ana' })
  assert.equal(await lista('caro'), null)
  assert.equal((await entra('caro')).estado, 404)
})

test('grupo: rechazar no se nota, y no sirve insistir', async () => {
  const { g, entra, lista, quienes, id } = await grupoDe('gc', ['beto'])
  const insiste = async () => { await g('quitarDeGrupo', 'ana', { con: 'gc.beto' }); return g('invitarAGrupo', 'ana', { con: ['gc.beto'] }) }
  const pasaron = (dias) => enBase((bd) => bd.prepare('UPDATE miembros SET rechazada = rechazada - ? WHERE grupo = ?').run(dias * 86400, id))
  await g('responderGrupo', 'beto', { si: false })
  assert.equal(await lista('beto'), null)
  assert.deepEqual((await quienes('ana')).at(-1), ['beto', false, 'amigos'], 'sigue como invitado')
  assert.deepEqual(await insiste(), { estado: 200, no: [] }, 'la misma respuesta de siempre')
  assert.equal(await lista('beto'), null)
  pasaron(31); await insiste()
  assert.equal((await lista('beto')).estado, 'invitado', 'una vez más, a los 30 días')
  await entra('beto'); await g('salirDeGrupo', 'beto')
  assert.deepEqual((await quienes('ana')).length, 1, 'que se fue sí se ve')
  assert.deepEqual((await g('invitarAGrupo', 'ana', { con: ['gc.beto'] })).no, ['gc.beto'])
  pasaron(31); await insiste()
  await g('responderGrupo', 'beto', { si: false }); pasaron(100); await insiste()
  assert.equal(await lista('beto'), null, 'después de dos, no llega más')
})

test('grupo: quienes se bloquearon o dejaron de ser amigos no se ven, y el bloqueo no se cuenta', async () => {
  const { t, id, g, entra, dice, lee, lista, quienes } = await grupoDe('gd', ['beto', 'caro', 'dani'])
  for (const u of ['beto', 'caro', 'dani']) await entra(u)
  const l = await lista('caro'); assert.deepEqual([l.otros, l.gente.map((x) => x.usuario)], [3, ['gd.ana', 'gd.beto', 'gd.dani']])
  await dice('beto', 'de beto'); await dice('caro', 'de caro'); await dice('ana', 'de ana')
  const m = (await g('chatGrupo', 'beto')).mensajes.find((x) => x.texto === 'de beto').id
  await g('corazonGrupo', 'caro', { mensaje: m, valor: true }); await g('corazonGrupo', 'ana', { mensaje: m, valor: true })
  assert.deepEqual((await g('chatGrupo', 'beto')).corazones, [{ mio: false, id: m, n: 2 }])
  await api('bloquear', { token: t.caro, con: 'gd.beto', valor: true })
  assert.deepEqual([await lee('beto'), await lee('caro'), await lee('dani')], [['de beto', 'de ana'], ['de caro', 'de ana'], ['de beto', 'de caro', 'de ana']])
  assert.deepEqual((await g('chatGrupo', 'beto')).corazones, [{ mio: false, id: m, n: 1 }])
  await dice('caro', 'otra de caro'); assert.equal((await lista('beto')).nuevos, 0)
  // Beto ve a Caro como a cualquiera; si la invita, parece enviada y a ella no le llega.
  assert.deepEqual((await quienes('beto')).find(([u]) => u === 'caro'), ['caro', true, 'nueva'])
  assert.deepEqual((await quienes('caro')).find(([u]) => u === 'beto'), ['beto', true, 'bloqueado'])
  assert.equal((await api('invitar', { token: t.beto, con: 'gd.caro', grupo: id })).estado, 'enviada')
  assert.deepEqual((await quienes('beto')).find(([u]) => u === 'caro'), ['caro', true, 'enviada'])
  assert.equal(await ve(t.caro, 'gd.beto'), null)
  assert.equal((await api('invitar', { token: t.dani, con: 'gd.caro', grupo: 999999 })).estado, 'enviada')
  // Dejar de ser amigos hace lo mismo, hasta que lo sean otra vez.
  await api('quitarAmigo', { token: t.dani, con: 'gd.ana' })
  assert.ok(!(await lee('ana')).includes('de dani')); await dice('dani', 'de dani')
  assert.ok(!(await lee('ana')).includes('de dani')); assert.ok(!(await lee('dani')).includes('de ana')); assert.ok((await lee('beto')).includes('de dani'))
  assert.deepEqual((await quienes('dani')).find(([u]) => u === 'ana'), ['ana', true, 'separado'])
  assert.deepEqual((await quienes('ana')).find(([u]) => u === 'dani'), ['dani', true, 'enviada'])
  await api('aceptar', { token: t.dani, con: 'gd.ana' })
  assert.ok((await lee('ana')).includes('de dani'))
})

test('grupo: pasa a quien está hace más, y el último en irse lo borra', async () => {
  const { t, id, g, entra, dice, lee, lista, quienes } = await grupoDe('ge', ['beto', 'caro', 'dani'])
  await entra('caro'); await entra('beto')
  enBase((bd) => bd.prepare("UPDATE miembros SET t = t - 100 WHERE grupo = ? AND usuario = (SELECT id FROM usuarios WHERE usuario = 'ge.caro')").run(id))
  await dice('ana', 'de ana'); await dice('beto', 'de beto'); await dice('beto', '')
  assert.equal((await dice('beto', 'sos una mierda')).estado, 400)
  await g('salirDeGrupo', 'ana')
  assert.equal(await lista('ana'), null)
  assert.equal((await lista('caro')).mio, true)
  assert.equal(await lista('dani'), null, 'lo había invitado quien se fue')
  assert.deepEqual(await lee('beto'), ['de ana', 'de beto'], 'lo que escribió queda')
  const eva = await alta('ge.eva'); await amistar(t.caro, 'ge.caro', eva, 'ge.eva')
  assert.equal((await g('invitarAGrupo', 'caro', { con: ['ge.eva'] })).estado, 200, 'invita a los suyos')
  // Al borrar la cuenta se va también lo que escribió, y el grupo pasa.
  await api('borrarCuenta', { token: t.ana, clave }); assert.deepEqual(await lee('beto'), ['de beto'])
  await api('borrarCuenta', { token: t.caro, clave })
  assert.deepEqual([(await lista('beto')).mio, (await quienes('beto')).length], [true, 1])
  await g('salirDeGrupo', 'beto')
  enBase((bd) => { for (const x of ['grupos WHERE id', 'miembros WHERE grupo', 'dichos WHERE grupo']) assert.equal(bd.prepare(`SELECT COUNT(*) n FROM ${x} = ?`).get(id).n, 0, x) })
})

test('grupo: avisos a cada uno, salvo a quien lo silenció o no se ve con quien escribe', async () => {
  const { t, id, g, entra, dice, lista } = await grupoDe('gf', ['beto', 'caro', 'dani'])
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys()
  const secreto = randomBytes(16)
  for (const u of ['beto', 'caro', 'dani']) await api('recibirAvisos', { token: t[u], destino: `http://127.0.0.1:${PUERTO + 2}/gf.${u}`, publica: ecdh.getPublicKey('base64url'), secreto: secreto.toString('base64url') })
  const llegan = async (f) => {
    avisos.length = 0
    await f(); await new Promise((r) => setTimeout(r, 400))
    return Object.fromEntries(avisos.filter((a) => a.url.startsWith('/gf.')).map((a) => [a.url.slice(4), descifrar(a.cuerpo, ecdh, secreto)]))
  }
  const eva = await alta('gf.eva'); await amistar(t.ana, 'gf.ana', eva, 'gf.eva')
  await api('recibirAvisos', { token: eva, destino: `http://127.0.0.1:${PUERTO + 2}/gf.eva`, publica: ecdh.getPublicKey('base64url'), secreto: secreto.toString('base64url') })
  assert.deepEqual((await llegan(() => g('invitarAGrupo', 'ana', { con: ['gf.eva'] }))).eva, { grupo: id, titulo: 'GF.ANA', texto: 'Te invitó a un grupo. Mira quiénes están', nuevos: 1 })
  for (const u of ['beto', 'caro', 'dani']) await entra(u)
  await api('preferirAvisos', { token: t.beto, detalle: false, hora: null })
  let r = await llegan(() => dice('ana', 'hola a todos'))
  assert.deepEqual(Object.keys(r).sort(), ['beto', 'caro', 'dani'], 'ni a quien no aceptó')
  assert.deepEqual([r.beto.grupo, r.beto.titulo, r.beto.texto, 'dice' in r.beto], [id, 'Los del jueves', 'GF.ANA escribió', false])
  assert.equal(r.dani.dice, 'GF.ANA: hola a todos')
  await g('silenciarGrupo', 'beto', { valor: true }); await api('bloquear', { token: t.caro, con: 'gf.ana', valor: true })
  r = await llegan(() => dice('ana', 'otra'))
  assert.deepEqual(Object.keys(r), ['dani'])
  assert.deepEqual([(await lista('beto')).silencio, (await lista('beto')).nuevos], [true, 2])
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

test('una historia entera se manda a un amigo y a un grupo, y no sirve para guardar', async () => {
  const { t, id, g, entra } = await grupoDe('gh', ['beto'])
  await entra('beto')
  const ref = 'historia:goliat'
  assert.ok((await api('enviar', { token: t.ana, con: 'gh.beto', ref, texto: 'Para los chicos' })).id)
  assert.ok((await g('enviarGrupo', 'ana', { ref })).id)
  const ultimo = (r) => { const m = r.mensajes.at(-1); return [m.ref, m.texto, m.vista] }
  assert.deepEqual(ultimo(await api('chat', { token: t.beto, con: 'gh.ana' })), [ref, 'Para los chicos', null])
  assert.deepEqual(ultimo(await g('chatGrupo', 'beto')), [ref, '', null])
  for (const mala of ['historia:', 'historia:Goliat', 'historia:a.b', 'historia:<b>', `historia:${'a'.repeat(21)}`, 'historia:goliat\n']) {
    const r = await api('enviar', { token: t.ana, con: 'gh.beto', ref: mala })
    // El salto de línea del final se recorta como en cualquier campo.
    if (!mala.endsWith('\n')) assert.equal(r.estado, 400, mala)
  }
  assert.equal((await api('sincronizar', { token: t.ana, cambios: [{ ref, t: 100, si: true }] })).estado, 400)
  assert.equal((await api('ponerHoy', { token: t.ana, ref })).estado, 400)
})

test('una base de antes: las rechazadas esperan 30 días desde que se actualiza', async () => {
  const gala = await alta('rec.gala'); const hugo = await alta('rec.hugo'); const ines = await alta('rec.ines')
  for (const con of ['rec.hugo', 'rec.ines']) await api('enviar', { token: gala, con, ref: 'JHN.6.35' })
  await api('ocultar', { token: hugo, con: 'rec.gala' })
  // Se vuelve la base a como era, con los mensajes de hace 60 días.
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE mensajes SET t = t - 60 * 86400 WHERE de = (SELECT id FROM usuarios WHERE usuario = 'rec.gala'); DROP TABLE invitaciones; PRAGMA user_version = 0")
  bd.close()
  assert.equal((await ve(ines, 'rec.gala'))[0], 'recibida')
  assert.equal(await ve(hugo, 'rec.gala'), null)
  for (const con of ['rec.hugo', 'rec.ines']) assert.deepEqual(await ve(gala, con), ['enviada', 0, true])
  await api('invitar', { token: gala, con: 'rec.hugo' })
  pasan(29, 'rec.gala')
  assert.equal(await ve(hugo, 'rec.gala'), null)
  pasan(1, 'rec.gala')
  assert.deepEqual(await ve(hugo, 'rec.gala'), ['recibida', 1, false])
})

test('una solicitud con pasaje de la app anterior se acepta o se rechaza desde la nueva', async () => {
  const rosa = await alta('inv.rosa'); const seba = await alta('inv.seba'); const tita = await alta('inv.tita')
  for (const con of ['inv.seba', 'inv.tita']) await api('enviar', { token: rosa, con, ref: 'JHN.6.35' })
  assert.deepEqual(await enLista(seba), [['inv.rosa', 'recibida', 1]])
  assert.equal((await api('invitar', { token: rosa, con: 'inv.seba' })).estado, 'enviada', 'no se manda además una invitación')
  assert.equal((await api('invitar', { token: seba, con: 'inv.rosa' })).estado, 'amigos', 'invitar a quien ya te invitó es aceptar')
  assert.equal((await api('chat', { token: seba, con: 'inv.rosa' })).mensajes[0].ref, 'JHN.6.35')
  await api('ocultar', { token: tita, con: 'inv.rosa' })
  assert.deepEqual(await enLista(tita), [])
  // Y al revés: a quien tiene la app anterior le llega una invitación nueva y responde con un pasaje.
  await api('invitar', { token: tita, con: 'inv.seba' })
  assert.ok((await api('enviar', { token: seba, con: 'inv.tita', ref: 'PSA.23.1' })).id)
  assert.deepEqual((await enLista(tita)).map((c) => c.slice(0, 2)), [['inv.seba', 'amigos']])
})

test('bloquear corta de verdad y se puede deshacer', async () => {
  const vera = await alta('vera'); const walter = await alta('walter')
  await amistar(vera, 'vera', walter, 'walter')
  await api('editarPerfil', { token: vera, nombre: 'Vera', bio: 'privado' })
  await api('bloquear', { token: vera, con: 'walter', valor: true })
  assert.equal((await api('chats', { token: vera })).chats.length, 0)
  assert.deepEqual((await api('bloqueados', { token: vera })).personas, [{ usuario: 'walter', nombre: 'WALTER' }])
  assert.equal((await api('chat', { token: walter, con: 'vera' })).persona.bio, '')
  assert.equal((await api('buscar', { token: walter, con: 'vera' })).persona.bio, '')
  assert.equal((await api('enviar', { token: walter, con: 'vera', texto: 'eh' })).estado, 403)
  await api('bloquear', { token: vera, con: 'walter', valor: false })
  assert.ok((await api('enviar', { token: walter, con: 'vera', texto: 'perdón' })).id)
  assert.ok((await api('enviar', { token: vera, con: 'walter', texto: 'está bien' })).id)
})

test('leer juntos: de a dos, y lo que escribió el otro se ve después de leer', async () => {
  const enServidor = readFileSync(new URL('../servidor/publico/index.php', import.meta.url), 'utf8').match(/const PLANES = \[(.+?)\]/)[1]
  assert.deepEqual(Object.fromEntries([...enServidor.matchAll(/'(\w+)' => (\d+)/g)].map((m) => [m[1], +m[2]])), Object.fromEntries(Object.entries(PLANES).map(([k, p]) => [k, p.dias.length])))

  const nombres = readFileSync(new URL('../servidor/publico/index.php', import.meta.url), 'utf8').match(/const NOMBRES = \[(.+?)\]/)[1]
  assert.deepEqual(Object.fromEntries([...nombres.matchAll(/'(\w+)' => '([^']+)'/g)].map((m) => [m[1], m[2]])), Object.fromEntries(Object.entries(PLANES).map(([k, p]) => [k, p.nombre])))
  const luz = await alta('lucia'); const teo = await alta('teo'); const ajeno = await alta('ajeno')
  assert.equal((await api('leerJuntos', { token: luz, con: 'teo', plan: 'rut' })).estado, 403, 'solo entre amigos')
  await amistar(luz, 'lucia', teo, 'teo')
  assert.equal((await api('leerJuntos', { token: luz, con: 'teo', plan: 'otro' })).estado, 400)
  const { id } = await api('leerJuntos', { token: luz, con: 'teo', plan: 'rut' })
  assert.equal((await api('leerJuntos', { token: teo, con: 'lucia', plan: 'rut' })).id, id, 'no se empieza dos veces')
  assert.deepEqual((await api('chat', { token: teo, con: 'lucia' })).mensajes.at(-1).lectura, { id, plan: 'rut' })

  assert.equal((await api('avance', { token: luz, id, dia: 4, frase: '' })).estado, 400)
  await api('avance', { token: luz, id, dia: 0, frase: 'Me quedo con Noemí' })
  let l = await api('lectura', { token: teo, id })
  assert.deepEqual([l.plan, l.mias, l.suyas, l.dejo], ['rut', {}, { 0: null }, [0]], 'sabe que leyó y que hay una frase, no cuál')
  l = await api('avance', { token: teo, id, dia: 0, frase: '' })
  assert.deepEqual([l.mias, l.suyas], [{ 0: '' }, { 0: 'Me quedo con Noemí' }])
  const paso = (await api('chat', { token: teo, con: 'lucia' })).mensajes.filter((m) => m.avance)
  assert.deepEqual(paso.map((m) => [m.avance, m.mio, m.texto]), [[1, false, ''], [1, true, '']], 'el avance se ve en el chat, sin adelantar la frase')
  assert.deepEqual(paso.map((m) => m.conFrase), [true, false], 'solo promete una frase si la hay')
  const frases = async (token, con) => (await api('chat', { token, con })).frases.map((f) => f.frase)
  assert.deepEqual(await frases(teo, 'lucia'), ['Me quedo con Noemí'], 'ya lo leyó: ve la frase en el chat')
  await api('avance', { token: luz, id, dia: 1, frase: 'Todavía no la ve' })
  assert.deepEqual(await frases(teo, 'lucia'), ['Me quedo con Noemí'], 'la de un capítulo que no leyó, no')
  assert.equal((await frases(luz, 'teo')).length, 2, 'las propias, siempre')
  await api('avance', { token: luz, id, dia: 1, frase: '' })
  assert.deepEqual((await api('lectura', { token: teo, id })).dejo, [], 'leyó sin dejar nada')
  await api('enviar', { token: teo, con: 'lucia', texto: 'Qué bueno', responde: paso[0].id })
  const cita = (await api('chat', { token: luz, con: 'teo' })).mensajes.at(-1).responde
  assert.deepEqual([cita.avance, cita.lectura], [1, { id, plan: 'rut' }], 'la cita dice qué fue')
  assert.deepEqual((await api('chats', { token: teo })).lecturas, [{ id, plan: 'rut', usuario: 'lucia', nombre: 'LUCIA', mias: 1, suyas: 2, total: 4 }])
  for (const a of ['lectura', 'avance']) assert.equal((await api(a, { token: ajeno, id, dia: 0, frase: 'x' })).estado, 404, 'nadie más entra')
  await api('bloquear', { token: luz, con: 'teo', valor: true })
  assert.equal((await api('lectura', { token: teo, id })).estado, 403)
})

test('el versículo de hoy lo ven solo los amigos', async () => {
  const gil = await alta('gil'); const hue = await alta('hue'); const ivo = await alta('ivo')
  await amistar(gil, 'gil', hue, 'hue')
  await api('enviar', { token: gil, con: 'ivo', ref: 'GEN.1.1' })
  assert.equal((await api('ponerHoy', { token: gil, ref: '<b>' })).estado, 400)
  await api('ponerHoy', { token: gil, ref: 'PSA.23.1', vista: '3.mar.1.vbl' })
  await api('ponerHoy', { token: gil, ref: 'JHN.3.16', vista: '' })
  const de = async (t) => (await api('chats', { token: t })).chats[0].hoy
  assert.equal((await de(hue)).ref, 'JHN.3.16', 'las versiones anteriores ven la última')
  assert.equal(await de(ivo), null, 'quien no aceptó no lo ve')
  assert.equal((await api('chats', { token: gil })).hoy.ref, 'JHN.3.16')
  await api('ponerHoy', { token: gil, ref: '' })
  assert.equal(await de(hue), null)
})

test('pedirle oración a un amigo', async () => {
  const kim = await alta('kim'); const leo = await alta('leo')
  await amistar(kim, 'kim', leo, 'leo')
  assert.equal((await api('enviar', { token: kim, con: 'leo', oracion: true, texto: ' ' })).estado, 400)
  const { id } = await api('enviar', { token: kim, con: 'leo', oracion: true, texto: 'Mi abuela está internada' })
  assert.equal((await api('orar', { token: kim, id })).estado, 404, 'no se marca uno mismo')
  assert.ok((await api('chats', { token: leo })).chats[0].pideT > Date.now() / 1000 - 60, 'sin abrir, dice de cuándo es: va primero')
  let c = await api('chat', { token: leo, con: 'kim' })
  assert.deepEqual([c.mensajes.at(-1).oracion, c.orados], [1, []])
  await api('enviar', { token: leo, con: 'kim', texto: 'hola' })
  assert.equal((await api('chats', { token: leo })).chats[0].pide, true, 'sigue a la vista aunque se hable de otra cosa')
  assert.equal((await api('chats', { token: leo })).chats[0].pideT, null, 'pero ya abierto no va primero')
  await api('orar', { token: leo, id }); await api('orar', { token: leo, id })
  assert.equal((await api('chats', { token: leo })).chats[0].pide, false)
  c = await api('chat', { token: kim, con: 'leo', desde: id })
  assert.deepEqual(c.orados, [id], 'quien pidió se entera aunque el mensaje sea viejo')
})

test('el perfil de un amigo: sus guardados, solo para amigos y si no lo apagó', async () => {
  const ema = await alta('ema9'); const tom = await alta('tobi'); const zoe = await alta('zoe9')
  await api('sincronizar', { token: ema, cambios: [{ ref: 'PSA.23.1', t: 1000, si: true }, { ref: 'JHN.3.16', t: 2000, si: true }, { ref: 'GEN.1.1', t: 3000, si: false }] })
  assert.equal((await api('perfilDe', { token: tom, con: 'ema9' })).estado, 403, 'sin amistad no se ve')
  await amistar(ema, 'ema9', tom, 'tobi')
  const p = await api('perfilDe', { token: tom, con: 'ema9' })
  assert.deepEqual(p.guardados, ['JHN.3.16', 'PSA.23.1'], 'lo más nuevo primero, sin lo que quitó')
  assert.equal(p.persona.usuario, 'ema9')
  assert.equal('correo' in p.persona, false)
  assert.equal((await api('perfilDe', { token: zoe, con: 'ema9' })).estado, 403)
  assert.equal((await api('chats', { token: ema })).yo.abierto, true)
  assert.equal((await api('mostrarGuardados', { token: ema, si: false })).yo.abierto, false)
  assert.equal((await api('perfilDe', { token: tom, con: 'ema9' })).guardados, null, 'apagado: no se muestra')
  await api('mostrarGuardados', { token: ema, si: true })
  assert.equal((await api('bloquear', { token: ema, con: 'tobi', valor: true })).bloqueado, true)
  assert.equal((await api('perfilDe', { token: tom, con: 'ema9' })).estado, 403, 'bloqueado: no se ve')
})

test('versículos fijados: hasta tres, y solo para amigos', async () => {
  const mia = await alta('mia'); const nil = await alta('nil')
  const f = (ref) => ({ ref, vista: '1.mar.5.vbl' })
  assert.equal((await api('fijar', { token: mia, fijados: ['PSA.1.1', 'PSA.1.2', 'PSA.1.3', 'PSA.1.4'].map(f) })).estado, 400)
  assert.equal((await api('fijar', { token: mia, fijados: [{ ref: '<b>' }] })).estado, 400)
  const { yo } = await api('fijar', { token: mia, fijados: [f('PSA.23.1'), f('PSA.23.1'), { ref: 'cita:H1' }] })
  assert.deepEqual(yo.fijados, [f('PSA.23.1'), { ref: 'cita:H1', vista: null }])
  assert.deepEqual((await api('buscar', { token: nil, con: 'mia' })).persona.fijados, [])
  await amistar(mia, 'mia', nil, 'nil')
  assert.equal((await api('chat', { token: nil, con: 'mia' })).persona.fijados.length, 2)
  assert.deepEqual((await api('fijar', { token: mia, fijados: [] })).yo.fijados, [])
})

test('el pasaje de hoy con amigos: primero respondo, después veo', async () => {
  const eva = await alta('eva.eco'); const leo = await alta('leo.eco'); const ajeno = await alta('ajeno.eco')
  await amistar(eva, 'eva.eco', leo, 'leo.eco')
  const p = { dia: new Date().toISOString().slice(0, 10), ref: 'ISA.41.10' }
  assert.deepEqual(await api('ecos', { token: eva, ...p }), { estado: 200, mio: null, ecos: [] })
  for (const mal of [{ marca: '' }, { marca: 'x'.repeat(301) }, { marca: 'No temas', frase: 'puta' }, { marca: 'No temas', dia: '2020-01-01' }, { marca: 'No temas', ref: '<b>' }]) assert.equal((await api('eco', { token: eva, ...p, ...mal })).estado, 400)
  assert.deepEqual((await api('eco', { token: eva, ...p, marca: 'No temas', frase: ' Lo   necesitaba ' })).mio, { marca: 'No temas', frase: 'Lo necesitaba', gestos: [] })
  // Leo todavía no respondió: sabe que Eva sí, no qué.
  const antes = await api('ecos', { token: leo, ...p })
  assert.deepEqual(antes.ecos.map((h) => Object.keys(h).sort()), [['color', 'foto', 'nombre', 't', 'usuario']])
  assert.equal((await api('gesto', { token: leo, ...p, con: 'eva.eco', texto: '🙏' })).estado, 404)
  assert.deepEqual((await api('chats', { token: leo, ...p })).eco, { mio: false, quienes: [{ usuario: 'eva.eco', nombre: 'EVA.ECO', foto: null, color: null }] })
  assert.equal((await api('chats', { token: leo })).eco, null)
  assert.equal((await api('chats', { token: leo, ...p, dia: 'ayer' })).estado, 200)
  const { ecos: [de] } = await api('eco', { token: leo, ...p, marca: 'yo estoy contigo' })
  assert.deepEqual([de.usuario, de.marca, de.frase, de.mia], ['eva.eco', 'No temas', 'Lo necesitaba', null])
  assert.equal((await api('gesto', { token: leo, ...p, con: 'eva.eco', texto: 'hola' })).estado, 400)
  await api('gesto', { token: leo, ...p, con: 'eva.eco', texto: '🙏' })
  await api('gesto', { token: leo, ...p, con: 'eva.eco', texto: '🔥' })
  assert.deepEqual((await api('ecos', { token: eva, ...p })).mio.gestos, [{ usuario: 'leo.eco', nombre: 'LEO.ECO', gesto: '🔥' }], 'una por persona')
  await api('eco', { token: eva, ...p, marca: 'no desmayes' })
  assert.equal((await api('ecos', { token: eva, ...p })).mio.gestos.length, 1, 'cambiarla no borra las reacciones')
  assert.equal((await api('ecos', { token: leo, ...p })).ecos[0].mia, '🔥')
  assert.deepEqual((await api('eco', { token: ajeno, ...p, marca: 'No temas' })).ecos, [], 'solo entre amigos')
  assert.equal((await api('gesto', { token: ajeno, ...p, con: 'eva.eco', texto: '🙏' })).estado, 404)
  assert.deepEqual((await api('ecos', { token: leo, ...p, ref: 'JHN.3.16' })).ecos, [], 'solo del mismo pasaje')
  assert.equal((await api('quitarEco', { token: eva, ...p })).mio, null)
  assert.deepEqual((await api('ecos', { token: leo, ...p })).ecos, [])
  await api('eco', { token: eva, ...p, marca: 'No temas' })
  await api('bloquear', { token: leo, con: 'eva.eco', valor: true })
  assert.deepEqual((await api('ecos', { token: leo, ...p })).ecos, [])
  assert.deepEqual((await api('ecos', { token: eva, ...p })).ecos, [])
})

test('el pasaje de hoy avisa una sola vez, a quien respondió y seguía solo', async () => {
  const gil = await alta('gil.eco'); const isa = await alta('isa.eco'); const noe = await alta('noe.eco')
  await amistar(gil, 'gil.eco', isa, 'isa.eco'); await amistar(gil, 'gil.eco', noe, 'noe.eco')
  const p = { dia: new Date().toISOString().slice(0, 10), ref: 'ISA.41.10', marca: 'No temas' }
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys()
  const secreto = randomBytes(16)
  await api('recibirAvisos', { token: gil, destino: `http://127.0.0.1:${PUERTO + 2}/eco`, publica: ecdh.getPublicKey('base64url'), secreto: secreto.toString('base64url') })
  const suyos = () => avisos.filter((a) => a.url === '/eco').map((a) => descifrar(a.cuerpo, ecdh, secreto))
  const espera = () => new Promise((r) => setTimeout(r, 250))
  await api('eco', { token: isa, ...p }); await espera()
  assert.equal(suyos().length, 0, 'todavía no respondió: no se lo apura')
  await api('quitarEco', { token: isa, ...p }); await api('eco', { token: gil, ...p })
  await api('eco', { token: isa, ...p, frase: 'algo privado' }); await espera()
  await api('eco', { token: noe, ...p }); await espera()
  assert.equal(suyos().length, 1)
  assert.deepEqual([suyos()[0].eco, suyos()[0].titulo, suyos()[0].texto], [true, 'ISA.ECO', 'También respondió al pasaje de hoy'])
})

test('reaccionar y responder al versículo de hoy', async () => {
  const pia = await alta('pia'); const rex = await alta('rex'); const otro = await alta('otro.mas')
  await amistar(pia, 'pia', rex, 'rex')
  assert.equal((await api('responderHoy', { token: rex, con: 'pia', texto: '🙏' })).estado, 404, 'todavía no puso nada')
  await api('ponerHoy', { token: pia, ref: 'PSA.23.1', vista: '3.mar.1.vbl' })
  assert.equal((await api('responderHoy', { token: otro, con: 'pia', texto: '🙏' })).estado, 403, 'solo amigos')
  assert.equal((await api('responderHoy', { token: rex, con: 'pia', texto: ' ' })).estado, 400)
  await api('responderHoy', { token: rex, con: 'pia', texto: '🙏' })
  await api('responderHoy', { token: rex, con: 'pia', texto: 'Me hizo bien' })
  assert.equal((await api('chats', { token: rex })).chats[0].hoy.mia, '🙏', 'escribir después no borra la reacción')
  const { hoy, historias: [primera] } = await api('chats', { token: pia })
  assert.deepEqual(hoy.respuestas.map((r) => [r.usuario, r.texto]), [['rex', 'Me hizo bien'], ['rex', '🙏']])
  const m = (await api('chat', { token: pia, con: 'rex' })).mensajes.at(-1)
  assert.deepEqual([m.hoy, m.ref, m.vista, m.texto], [true, 'PSA.23.1', '3.mar.1.vbl', 'Me hizo bien'])
  assert.equal('respuestas' in ((await api('chats', { token: rex })).chats[0].hoy), false, 'los demás no ven quién respondió')
  await api('ponerHoy', { token: pia, ref: 'JHN.3.16' })
  const van = (await api('chats', { token: pia })).historias
  assert.deepEqual(van.map((h) => [h.ref, h.respuestas.length]), [['PSA.23.1', 2], ['JHN.3.16', 0]], 'cada historia con lo suyo')
  // Aunque se repita el versículo, son historias distintas.
  await api('ponerHoy', { token: pia, ref: 'JHN.3.16', frase: '  Me   sostuvo hoy ' })
  const [, b, c] = (await api('chats', { token: rex })).chats[0].historias
  assert.ok(c.t > b.t); assert.equal(c.frase, 'Me sostuvo hoy')
  await api('responderHoy', { token: rex, con: 'pia', t: b.t, texto: '🔥' })
  assert.deepEqual((await api('chats', { token: rex })).chats[0].historias.map((h) => h.mia), ['🙏', '🔥', null])
  assert.equal((await api('ponerHoy', { token: pia, ref: 'JHN.3.16', frase: 'x'.repeat(121) })).estado, 400)
  assert.equal((await api('ponerHoy', { token: pia, ref: 'JHN.3.16', frase: 'puta' })).estado, 400)
  await api('quitarHistoria', { token: rex, t: b.t })
  assert.equal((await api('chats', { token: pia })).historias.length, 3, 'solo quien la subió la quita')
  await api('quitarHistoria', { token: pia, t: b.t })
  assert.deepEqual((await api('chats', { token: pia })).historias.map((h) => h.t), [primera.t, c.t])
  assert.equal((await api('responderHoy', { token: rex, con: 'pia', t: b.t, texto: '🙏' })).estado, 404)
  for (let i = 0; i < 8; i++) assert.equal((await api('ponerHoy', { token: pia, ref: 'PSA.1.1' })).estado, 200)
  assert.match((await api('ponerHoy', { token: pia, ref: 'PSA.1.1' })).error, /Ya tienes 10/)
})

test('muchos pedidos a la vez pueden estrenar una base vieja', async () => {
  const vieja = join(dir, 'vieja.sqlite')
  execFileSync('php', ['-r', `$b = new PDO('sqlite:' . $argv[1]); $b->exec("CREATE TABLE usuarios (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, clave TEXT NOT NULL, creado INTEGER NOT NULL); CREATE TABLE mensajes (id INTEGER PRIMARY KEY AUTOINCREMENT, de INTEGER NOT NULL, para INTEGER NOT NULL, texto TEXT NOT NULL, ref TEXT, t INTEGER NOT NULL, leido INTEGER NOT NULL DEFAULT 0); INSERT INTO usuarios VALUES (1,'vieja','V','x',1),(2,'otra','O','x',1); INSERT INTO mensajes VALUES (1,1,2,'hola',NULL,1,0); CREATE TABLE hoy (usuario INTEGER PRIMARY KEY, ref TEXT NOT NULL, vista TEXT, t INTEGER NOT NULL); INSERT INTO hoy VALUES (1,'PSA.1.1',NULL,50); ALTER TABLE mensajes ADD COLUMN hoy INTEGER NOT NULL DEFAULT 0; INSERT INTO mensajes VALUES (2,2,1,'🙏','PSA.1.1',60,0,1)");`, vieja])
  const p2 = spawn('php', ['-S', `127.0.0.1:${PUERTO + 3}`, '-t', 'servidor/publico'], { env: { ...process.env, ROLLO_BD: vieja, PHP_CLI_SERVER_WORKERS: '8' }, stdio: 'ignore', detached: true })
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PUERTO + 3}/`); break } catch { await new Promise((r) => setTimeout(r, 100)) } }
    const estados = await Promise.all(Array.from({ length: 24 }, () => fetch(`http://127.0.0.1:${PUERTO + 3}/`, { method: 'POST', body: '{"accion":"chats","token":"x"}' }).then((r) => r.status)))
    assert.deepEqual(new Set(estados), new Set([401]), 'ninguno falla por la actualización')
    const salida = execFileSync('php', ['-r', "$b = new PDO('sqlite:' . $argv[1]); echo $b->query('SELECT COUNT(*) FROM aceptados')->fetchColumn(), ' ', $b->query('SELECT texto FROM mensajes')->fetchColumn(), ' ', implode(',', $b->query('SELECT h.t, m.historia FROM historias h JOIN mensajes m ON m.id = 2')->fetch(PDO::FETCH_NUM));", vieja], { encoding: 'utf8' })
    assert.equal(salida, '2 hola 50,50', 'y conserva lo que había')
  } finally { process.kill(-p2.pid) }
})

test('una cuenta nueva no hereda los límites de una borrada', async () => {
  // Cada vuelta reutiliza el mismo número interno; el tope de solicitudes nuevas es 10 por día.
  await alta('destino')
  for (let i = 0; i < 14; i++) {
    const token = await alta(`fugaz${i}`)
    assert.equal((await api('enviar', { token, con: 'destino', ref: 'GEN.1.1' })).estado, 200, `vuelta ${i}`)
    assert.equal((await api('borrarCuenta', { token, clave })).estado, 200, `vuelta ${i}`)
  }
})

test('quitar una conversación no quita al amigo, y una reacción reemplaza a la otra', async () => {
  const sam = await alta('sam'); const tom = await alta('tom')
  await amistar(sam, 'sam', tom, 'tom')
  await api('ponerHoy', { token: tom, ref: 'PSA.23.1' })
  await api('ocultar', { token: sam, con: 'tom' })
  let c = (await api('chats', { token: sam })).chats[0]
  assert.deepEqual([c.usuario, c.oculto, c.hoy.ref, c.hoy.mia], ['tom', true, 'PSA.23.1', null])
  await api('responderHoy', { token: sam, con: 'tom', texto: '🔥' }); await api('responderHoy', { token: sam, con: 'tom', texto: '🙏' })
  await api('responderHoy', { token: sam, con: 'tom', texto: 'qué bueno' })
  assert.deepEqual((await api('chats', { token: tom })).hoy.respuestas.map((r) => r.texto), ['qué bueno', '🙏'])
  c = (await api('chats', { token: tom })).chats[0]
  assert.deepEqual([c.deHoy, c.hoy, c.hablo], [true, null, true])
})

test('mensajes anteriores: de a 200, con sus corazones y sin repetir', async () => {
  const a = await alta('lola1'); const b = await alta('memo1'); const otra = await alta('nadia1')
  await amistar(a, 'lola1', b, 'memo1'); await amistar(a, 'lola1', otra, 'nadia1')
  await api('enviar', { token: otra, con: 'lola1', texto: 'de otra persona' })
  const sql = (q) => execFileSync('sqlite3', ['-cmd', '.timeout 5000', join(dir, 'bd.sqlite'), q], { encoding: 'utf8' }).trim()
  sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 450) INSERT INTO mensajes (de, para, texto, t) SELECT (SELECT id FROM usuarios WHERE usuario = 'memo1'), (SELECT id FROM usuarios WHERE usuario = 'lola1'), 'm' || i, 1700000000 + i FROM n`)
  const uno = await api('chat', { token: a, con: 'memo1' })
  assert.equal(uno.mensajes.length, 200); assert.equal(uno.hayMas, true); assert.equal(uno.mensajes.at(-1).texto, 'm450')
  const viejo = +sql("SELECT id FROM mensajes WHERE texto = 'm100'")
  assert.equal((await api('corazon', { token: a, id: viejo, valor: true })).estado, 200)
  const dos = await api('chat', { token: a, con: 'memo1', antes: uno.mensajes[0].id, primero: uno.mensajes[0].id })
  assert.equal(dos.mensajes.length, 200); assert.equal(dos.mensajes.at(-1).texto, 'm250'); assert.equal(dos.hayMas, true)
  assert.deepEqual(dos.corazones, [{ id: viejo, mio: true }])
  const tres = await api('chat', { token: a, con: 'memo1', antes: dos.mensajes[0].id, primero: dos.mensajes[0].id })
  assert.equal(tres.hayMas, false); assert.equal(tres.mensajes.length, 52) // con los dos pasajes del comienzo
  assert.ok(!tres.mensajes.some((m) => m.texto === 'de otra persona'))
  // La consulta de siempre, ya con todo a la vista, trae también el corazón viejo.
  const sigue = await api('chat', { token: a, con: 'memo1', desde: uno.mensajes.at(-1).id, primero: tres.mensajes[0].id })
  assert.deepEqual([sigue.mensajes.length, sigue.corazones], [0, [{ id: viejo, mio: true }]])
  // Lo que se quitó de la lista no vuelve por aquí.
  assert.equal((await api('ocultar', { token: a, con: 'memo1' })).estado, 200)
  assert.equal((await api('chat', { token: a, con: 'memo1', antes: uno.mensajes[0].id })).mensajes.length, 0)
})

test('una denuncia bloquea, avisa por correo y deja cerrar la cuenta', async () => {
  const php = (guion, ...args) => execFileSync('php', [`servidor/${guion}.php`, ...args], { encoding: 'utf8', env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_API_PHP: `${process.cwd()}/servidor/publico/index.php` } })
  const xime = await alta('xime'); const malo = await alta('malo')
  await amistar(malo, 'malo', xime, 'xime')
  await api('enviar', { token: malo, con: 'xime', texto: 'MENSAJE FEO' })
  assert.equal((await api('denunciar', { token: xime, con: 'malo', motivo: 'inventado' })).estado, 400)
  assert.equal((await api('denunciar', { con: 'malo', motivo: 'acoso' })).estado, 401)
  const antes = enviados.length
  brevoFalla = false
  assert.equal((await api('denunciar', { token: xime, con: 'malo', motivo: 'acoso', detalle: 'DETALLE PRIVADO' })).estado, 200)
  await new Promise((r) => setTimeout(r, 300))
  const correo = enviados[antes]
  assert.equal(correo.to[0].email, 'hola@rollobiblia.com')
  assert.ok(!/FEO|PRIVADO/.test(JSON.stringify(correo)), 'el correo no lleva lo que se escribieron')
  assert.equal((await api('chats', { token: xime })).chats.length, 0, 'queda bloqueado')

  // Si el correo falla, la denuncia entra igual y queda pendiente de avisar.
  brevoFalla = true
  assert.equal((await api('denunciar', { token: xime, con: 'malo', motivo: 'sexual' })).estado, 200)
  await new Promise((r) => setTimeout(r, 300))
  brevoFalla = false
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  assert.deepEqual(bd.prepare('SELECT avisada FROM denuncias ORDER BY id').all().map((d) => d.avisada), [1, 0])
  bd.close()

  const [, n] = php('denuncias').match(/^(\d+)  .*acoso  @xime contra @malo/m)
  assert.match(php('denuncias', 'ver', n), /DETALLE PRIVADO[^]*@malo: MENSAJE FEO/)
  assert.match(php('denuncias', 'suspender', '@malo'), /Listo/)
  assert.equal((await api('chats', { token: malo })).estado, 401)
  assert.match((await api('entrar', { usuario: 'malo', clave })).error, /suspendida/)
  php('denuncias', 'habilitar', 'malo')
  const otra = (await api('entrar', { usuario: 'malo', clave })).token
  assert.equal((await api('borrarCuenta', { token: otra, clave })).estado, 200)
  assert.match(php('denuncias', 'ver', n), /MENSAJE FEO/, 'sigue aunque borre la cuenta')
  assert.match(php('denuncias', 'resolver', n), /revisada/)

  // De un grupo: un mensaje bloquea a quien lo escribió; el grupo entero, se sale.
  const { t, g, entra, dice, lee, lista } = await grupoDe('gz', ['beto', 'caro'])
  await entra('beto'); await entra('caro')
  await dice('caro', 'algo normal'); await dice('beto', 'FEO EN EL GRUPO')
  const m = (await g('chatGrupo', 'caro')).mensajes.at(-1).id
  const denuncia = (u, x) => g('denunciarGrupo', u, { motivo: 'acoso', ...x })
  assert.equal((await denuncia('beto', { mensaje: m })).estado, 400, 'es suyo')
  assert.equal((await denuncia('ana')).estado, 400, 'lo administra')
  assert.equal((await denuncia('caro', { mensaje: 999999 })).estado, 404)
  assert.equal((await denuncia('caro', { mensaje: m })).estado, 200)
  assert.deepEqual(await lee('caro'), ['algo normal'])
  const ultima = () => php('denuncias').trim().split('\n').at(-1)
  assert.match(ultima(), /acoso  @gz\.caro contra @gz\.beto/)
  assert.match(php('denuncias', 'ver', ultima().split(' ')[0]), /grupo: Los del jueves\nMensaje denunciado: .*FEO EN EL GRUPO[^]*@gz\.caro: algo normal\n.*@gz\.beto: FEO EN EL GRUPO/)
  assert.equal((await denuncia('caro')).estado, 200)
  assert.match(ultima(), /@gz\.caro contra @gz\.ana/)
  assert.equal(await lista('caro'), null)
  php('denuncias', 'suspender', 'gz.ana')
  assert.equal((await lista('beto')).mio, true, 'el grupo de una cuenta suspendida pasa a otra')
  php('denuncias', 'habilitar', 'gz.ana'); void t
})

test('el filtro frena insultos, no la Biblia ni un pedido de ayuda', async () => {
  const revisar = (textos) => JSON.parse(execFileSync('php', ['-d', 'memory_limit=512M', '-r', "const SOLO_FUNCIONES = true; require 'servidor/publico/index.php'; echo json_encode(array_values(array_filter(json_decode(stream_get_contents(STDIN)), 'fea')));"], { input: JSON.stringify(textos), encoding: 'utf8', maxBuffer: 1e8 }))
  const biblia = ['nbv', 'rv1909'].flatMap((v) => readdirSync(`public/biblia/${v}`).flatMap((f) => JSON.parse(readFileSync(`public/biblia/${v}/${f}`, 'utf8'))).flat(3).filter((t) => typeof t === 'string'))
  assert.ok(biblia.length > 60000)
  assert.deepEqual(revisar(biblia), [])
  assert.deepEqual(revisar(Object.values(CITA).map((c) => `${c.pregunta ?? ''} ${c.texto}`)), [])
  const bien = ['La computadora disputa', 'me siento una mierda', 'ya no quiero vivir', 'lucho con la pornografía, ora por mí', 'Rahab era prostituta', 'mi mamá me va a matar', 'como la paja que se lleva el viento', 'y a o e', 'Salmo 51:10', 'reputación', 'Concha viene hoy', 'mi 1 a 1 con Dios']
  assert.deepEqual(revisar(bien), [])
  const mal = ['PUTA', 'p.u.t.a', 'puuuta', 'put4', 'puta_123', 'Pu\u200bta', 'hijo de puta', 'mándame nudes', 'mátate', 'ojalá te mueras', 'eres una perra', 'maricón']
  assert.deepEqual(revisar(mal), mal)

  const nora = await alta('filtro1'); const paz = await alta('filtro2')
  await amistar(nora, 'filtro1', paz, 'filtro2')
  assert.equal((await api('enviar', { token: nora, con: 'filtro2', texto: 'sos una mierda' })).estado, 400)
  assert.equal((await api('chat', { token: paz, con: 'filtro1' })).mensajes.length, 2, 'no se guarda')
  assert.equal((await api('editarPerfil', { token: nora, nombre: 'Nora', bio: 'puto el que lee' })).estado, 400)
  assert.equal((await api('registro', { usuario: 'puta.123', nombre: 'x', clave, edad: true })).estado, 400)
})

test('quien ya tenía cuenta acepta los términos una vez', async () => {
  const token = await alta('termino1')
  assert.equal((await api('chats', { token })).yo.terminos, true, 'al crearla ya se aceptan')
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.prepare("UPDATE usuarios SET terminos = 0 WHERE usuario = 'termino1'").run(); bd.close()
  assert.equal((await api('chats', { token })).yo.terminos, false)
  assert.equal((await api('aceptarTerminos', { token })).yo.terminos, true)
  assert.equal((await api('entrar', { usuario: 'termino1', clave })).yo.terminos, true)
})

test('el panel es solo de quien administra, y no trae correos ni mensajes', async () => {
  const jefa = await alta('jefa.panel')
  assert.equal((await api('panel', { token: jefa })).estado, 403)
  assert.equal((await api('editarPerfil', { token: jefa, nombre: 'Jefa', bio: '', admin: 1 })).yo.admin, undefined)
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE usuarios SET admin = 1 WHERE usuario = 'jefa.panel'")
  const total = bd.prepare('SELECT COUNT(*) n FROM usuarios').get().n
  bd.close()
  assert.equal((await api('chats', { token: jefa })).yo.admin, true)
  const p = await api('panel', { token: jefa, zona: 'America/Argentina/Buenos_Aires' })
  assert.equal(p.total, total)
  assert.equal(p.dias.length, 30)
  assert.equal(p.dias.reduce((n, d) => n + d.n, 0), total)
  assert.equal(p.ultimos[0].usuario, 'jefa.panel')
  assert.deepEqual(Object.keys(p.ultimos[0]).sort(), ['nombre', 't', 'usuario'])
  assert.equal((await api('panel', { token: jefa, zona: 'No/Existe' })).dias.length, 30)
})

test('la página de administración: lectores y visitas por día, y de las denuncias solo fecha y motivo', async () => {
  const token = await alta('jefa.dias'); const lee = await alta('lee.dias'); await alta('mala.dias')
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE usuarios SET admin = 1 WHERE usuario = 'jefa.dias'")
  const antes = await api('panel', { token, zona: 'UTC' })
  const hoy = antes.dias.at(-1).dia
  bd.prepare("INSERT INTO dias SELECT id, ? FROM usuarios WHERE usuario IN ('jefa.dias', 'lee.dias')").run(hoy)
  bd.exec("INSERT INTO visitas VALUES (date('now', '-3 days'), 'otra', 0, 4), (date('now', '-3 days'), 'otra', 1, 2), (date('now', '-3 days'), 'enlace', 0, 1), (date('now', '-40 days'), 'otra', 0, 9)")
  await api('denunciar', { token: lee, con: 'mala.dias', motivo: 'acoso', detalle: 'algo privado' })
  const p = await api('panel', { token, zona: 'UTC' })
  assert.equal(p.lectores.length, 30)
  assert.equal(p.lectores.at(-1).n, antes.lectores.at(-1).n + 2)
  assert.equal(p.visitasDias.length, 30)
  assert.deepEqual(p.visitasDias.at(-4), { dia: new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10), nuevas: 5, vuelven: 2 })
  assert.equal(p.pendientes.length, p.denuncias)
  assert.ok(p.pendientes.every((d) => Object.keys(d).sort().join() === 'motivo,t'))
  assert.ok(!JSON.stringify(p).includes('algo privado'))
  // Las demás pruebas cuentan sus propias visitas.
  bd.exec("DELETE FROM visitas WHERE red IN ('otra', 'enlace')"); bd.close()
})

test('las visitas se suman por red, sin cuenta y sin guardar de quién son', async () => {
  for (const v of [{ red: 'ig' }, { red: 'ig' }, { red: 'ig', vuelve: true }, { red: 'tt', vuelve: false }]) assert.equal((await api('visita', v)).estado, 200)
  for (const red of ['facebook', '', null, ['ig']]) assert.equal((await api('visita', { red })).estado, 400)
  const token = await alta('visitas.jefa')
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE usuarios SET admin = 1 WHERE usuario = 'visitas.jefa'")
  assert.deepEqual(bd.prepare('PRAGMA table_info(visitas)').all().map((c) => c.name), ['dia', 'red', 'vuelve', 'n'])
  bd.exec("INSERT INTO visitas VALUES (date('now', '-20 days'), 'tt', 0, 5), (date('now', '-60 days'), 'tt', 0, 9)")
  bd.close()
  assert.deepEqual((await api('panel', { token })).visitas, [{ red: 'tt', nuevas: 1, vuelven: 0, seis: 6 }, { red: 'ig', nuevas: 2, vuelven: 1, seis: 2 }])
  const php = readFileSync('servidor/publico/index.php', 'utf8')
  assert.deepEqual(php.match(/const REDES = \[([^\]]*)\]/)[1].match(/\w+/g), REDES, 'la app y el servidor tienen las mismas')
})

test('país, edad y género: optativos, propios, y en el panel solo totales desde cinco', async () => {
  const [x, y] = [await alta('sobre.x'), await alta('sobre.y')]
  assert.equal((await api('chats', { token: x })).yo.sobre, null)
  assert.deepEqual((await api('sobre', { token: x, pais: 'AR', edad: '18', genero: '' })).yo.sobre, { pais: 'AR', edad: '18', genero: null })
  assert.equal((await api('sobre', { token: x, pais: 'Narnia' })).estado, 400)
  await amistar(x, 'sobre.x', y, 'sobre.y')
  assert.ok(!JSON.stringify((await api('chats', { token: y })).chats).includes('sobre":'))
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE usuarios SET admin = 1 WHERE usuario = 'sobre.y'")
  bd.close()
  const pais = async () => (await api('panel', { token: y })).sobre.find((s) => s.que === 'pais')
  assert.deepEqual(await pais(), { que: 'pais', son: 1, filas: [] })
  for (const u of ['sobre.a', 'sobre.b', 'sobre.c']) await api('sobre', { token: await alta(u), pais: 'AR' })
  await api('sobre', { token: await alta('sobre.d'), pais: 'CL', genero: 'm' })
  assert.deepEqual(await pais(), { que: 'pais', son: 5, filas: [{ v: 'AR', n: 4 }, { v: 'CL', n: 1 }] })
  assert.equal((await api('sobre', { token: x, pais: '', edad: '', genero: '' })).yo.sobre, null)
  assert.equal((await pais()).son, 4)
  // Las listas de la app y del servidor son las mismas.
  const php = readFileSync('servidor/publico/index.php', 'utf8')
  for (const [k, o] of [['pais', PAISES], ['edad', EDADES], ['genero', GENEROS]]) {
    const l = php.match(new RegExp(`'${k}' => \\[([^\\]]*)\\]`))[1].match(/\w+/g)
    assert.deepEqual([...l].sort(), Object.keys(o).sort())
  }
})

test('el color de la cuenta: se elige, no se pierde y lo ven solo los amigos', async () => {
  const token = await alta('celeste'); const amiga = await alta('violeta')
  const editar = (datos) => api('editarPerfil', { token, nombre: 'Celeste', bio: '', ...datos })
  assert.equal((await editar({})).yo.color, null)
  assert.equal((await editar({ color: 6 })).yo.color, 6)
  assert.equal((await editar({ bio: 'hola' })).yo.color, 6, 'editar otra cosa no lo toca')
  for (const color of [-1, 10, '3', 1.5, [1]]) assert.equal((await editar({ color })).estado, 400)
  assert.equal((await editar({ color: 0 })).yo.color, 0)
  assert.equal((await api('buscar', { token: amiga, con: 'celeste' })).persona.color, null, 'todavía no se aceptaron')
  await amistar(token, 'celeste', amiga, 'violeta')
  await api('enviar', { token, con: 'violeta', texto: 'hola' })
  assert.equal((await api('chats', { token: amiga })).chats[0].color, 0)
  assert.equal((await api('perfilDe', { token: amiga, con: 'celeste' })).persona.color, 0)
})

test('visto, escribiendo y mensajes que no se repiten', async () => {
  const eva = await alta('eva.visto'); const gus = await alta('gus.visto')
  await amistar(eva, 'eva.visto', gus, 'gus.visto')
  const chat = (token, con) => api('chat', { token, con })
  const clave = 'aaaaaaaa-0000-4000-8000-000000000001'
  const a = await api('enviar', { token: eva, con: 'gus.visto', texto: 'hola', clave })
  const b = await api('enviar', { token: eva, con: 'gus.visto', texto: 'hola', clave })
  assert.equal(a.id, b.id)
  assert.equal((await api('enviar', { token: eva, con: 'gus.visto', texto: 'x', clave: 'corta' })).estado, 400)
  let c = await chat(eva, 'gus.visto')
  assert.deepEqual(c.mensajes.filter((m) => m.texto === 'hola').map((m) => m.clave), [clave])
  assert.ok(c.visto < a.id)
  assert.equal((await chat(gus, 'eva.visto')).mensajes.at(-1).clave, undefined, 'la clave es de quien lo mandó')
  assert.equal((await chat(eva, 'gus.visto')).visto, a.id)

  await api('escribiendo', { token: gus, con: 'eva.visto' })
  assert.equal((await chat(eva, 'gus.visto')).escribe, true)
  await api('enviar', { token: gus, con: 'eva.visto', texto: 'listo' })
  assert.equal((await chat(eva, 'gus.visto')).escribe, false, 'al llegar el mensaje ya no escribe')

  // Quien lo apaga no muestra ni ve; y lo leído mientras tanto no aparece después.
  assert.equal((await api('mostrarVisto', { token: gus, si: false })).yo.visto, false)
  const d = await api('enviar', { token: eva, con: 'gus.visto', texto: 'otra' })
  await api('escribiendo', { token: gus, con: 'eva.visto' }); await api('escribiendo', { token: eva, con: 'gus.visto' })
  const deGus = await chat(gus, 'eva.visto'); c = await chat(eva, 'gus.visto')
  assert.deepEqual([deGus.visto, deGus.escribe, c.visto, c.escribe], [0, false, 0, false])
  await api('mostrarVisto', { token: gus, si: true })
  assert.equal((await chat(eva, 'gus.visto')).visto, a.id)
  assert.ok(d.id > a.id)
  await api('bloquear', { token: gus, con: 'eva.visto', valor: true })
  await api('escribiendo', { token: gus, con: 'eva.visto' })
  c = await chat(eva, 'gus.visto')
  assert.deepEqual([c.visto, c.escribe], [0, false])
})

test('borrar los intentos viejos no recorre la tabla entera', () => {
  const b = new DatabaseSync(join(dir, 'bd.sqlite'))
  try { assert.match(b.prepare('EXPLAIN QUERY PLAN DELETE FROM intentos WHERE t < ?').all(0)[0].detail, /SEARCH .*intentos_t/) } finally { b.close() }
})
