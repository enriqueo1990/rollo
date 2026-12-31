import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { CITA } from '../src/datos/citas.js'
import { EDADES, GENEROS, PAISES } from '../src/datos/sobre.js'
import { REDES } from '../src/lib/visita.js'
import { PUERTO, dir, enviados, brevo, api, clave, amistar, alta, grupoDe } from './servidor.mjs'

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
  brevo.falla = false
  assert.equal((await api('denunciar', { token: xime, con: 'malo', motivo: 'acoso', detalle: 'DETALLE PRIVADO' })).estado, 200)
  await new Promise((r) => setTimeout(r, 300))
  const correo = enviados[antes]
  assert.equal(correo.to[0].email, 'hola@rollobiblia.com')
  assert.ok(!/FEO|PRIVADO/.test(JSON.stringify(correo)), 'el correo no lleva lo que se escribieron')
  assert.equal((await api('chats', { token: xime })).chats.length, 0, 'queda bloqueado')

  // Si el correo falla, la denuncia entra igual y queda pendiente de avisar.
  brevo.falla = true
  assert.equal((await api('denunciar', { token: xime, con: 'malo', motivo: 'sexual' })).estado, 200)
  await new Promise((r) => setTimeout(r, 300))
  brevo.falla = false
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
  for (const red of ['cualquiera', '', null, ['ig']]) assert.equal((await api('visita', { red })).estado, 400)
  assert.equal((await api('visita', { red: 'fb' })).estado, 200)
  const token = await alta('visitas.jefa')
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.exec("UPDATE usuarios SET admin = 1 WHERE usuario = 'visitas.jefa'")
  assert.deepEqual(bd.prepare('PRAGMA table_info(visitas)').all().map((c) => c.name), ['dia', 'red', 'vuelve', 'n'])
  bd.exec("INSERT INTO visitas VALUES (date('now', '-20 days'), 'tt', 0, 5), (date('now', '-60 days'), 'tt', 0, 9)")
  bd.close()
  assert.deepEqual((await api('panel', { token })).visitas, [{ red: 'tt', nuevas: 1, vuelven: 0, seis: 6 }, { red: 'ig', nuevas: 2, vuelven: 1, seis: 2 }, { red: 'fb', nuevas: 1, vuelven: 0, seis: 1 }])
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
