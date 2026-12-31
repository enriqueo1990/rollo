import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createECDH, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { PUERTO, dir, api, amistar, alta, avisos, descifrar, enLista, pasan, ve, enBase } from './servidor.mjs'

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
