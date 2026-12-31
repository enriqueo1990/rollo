import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { CAMINO, invitacionDe, juegoDe } from '../src/datos/juegos.js'
import { PUERTO, dir, enviados, brevo, api, clave, amistar, alta, avisos, descifrar, enBase } from './servidor.mjs'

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
  brevo.falla = true
  assert.equal((await api('recuperar', { usuario: 'gabi' })).estado, 502)
})

test('los correos usan los colores de la app y llevan el mismo enlace en el botón, escrito y en texto plano', async () => {
  brevo.falla = false; enviados.length = 0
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
  brevo.falla = false; enviados.length = 0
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
  brevo.falla = false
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
