import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { sinMarcas, cargarCapitulo, esRemota, LOCALES, rotuloDe } from '../src/lib/biblia.js'
import { enlaceA } from '../src/lib/enlace.js'

const carpeta = mkdtempSync(join(tmpdir(), 'rollo-biblia-'))
const base = join(carpeta, 'b.sqlite')
const tx = (text) => ({ type: 'text', text })
const verso = (number) => ({ name: 'verse', type: 'tag', attrs: { number, style: 'v' }, items: [tx(number)] })
const para = (style, ...items) => ({ name: 'para', type: 'tag', attrs: { style }, items })
const nota = (style, ...items) => ({ name: 'note', type: 'tag', attrs: { style }, items })
const letra = (style, t) => ({ name: 'char', type: 'tag', attrs: { style }, items: [tx(t)] })
// Texto inventado: el de las editoriales no va en el repositorio.
const contenido = [
  para('s1', tx('Un título de sección')), para('r', tx('(Mt 1:1)')), para('d', tx('Canto de '), letra('nd', 'prueba'), tx('.')),
  para('q1', verso('1'), tx('¶Primera línea,')), para('q2', tx('segunda línea.')),
  para('p', verso('2-3'), tx('Dos '), letra('nd', 'unidos'), nota('f', letra('fr', '1:2 '), letra('ft', 'O: juntos.')), tx(' aquí.'), nota('x', letra('xt', 'Gn 1:1')), verso('4'), tx('Cuarto.')),
  para('s1', tx('Otro título')), para('b'), para('p', verso('6'), tx('Sexto.')),
]
let falso, php, url, pedidos = [], estado = 200, demora = 0, enCurso = 0, maximo = 0
before(async () => {
  falso = createServer(async (q, r) => {
    pedidos.push({ url: q.url, clave: q.headers['api-key'] })
    maximo = Math.max(maximo, ++enCurso)
    if (demora) await new Promise((l) => setTimeout(l, demora))
    enCurso--
    r.writeHead(estado, { 'Content-Type': 'application/json' })
    r.end(JSON.stringify(estado === 200 ? { data: { content: contenido }, meta: { fumsToken: 'ficha' } } : { error: 'x' }))
  })
  await new Promise((l) => falso.listen(0, '127.0.0.1', l))
  const libre = createServer(); await new Promise((l) => libre.listen(0, '127.0.0.1', l))
  const { port } = libre.address(); await new Promise((l) => libre.close(l))
  url = `http://127.0.0.1:${port}/biblia.php`
  php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', 'servidor/publico'], { stdio: 'ignore', env: { ...process.env, ROLLO_BIBLIAS: base, ROLLO_APIBIBLE: 'secreta', ROLLO_APIBIBLE_URL: `http://127.0.0.1:${falso.address().port}`, ROLLO_ORIGENES: 'https://rollobiblia.com' } })
  for (let i = 0; i < 60; i++) { try { await fetch(`${url}?v=no`); return } catch { await new Promise((l) => setTimeout(l, 50)) } }
  throw new Error('PHP no arrancó')
})
after(() => { php.kill(); falso.close(); rmSync(carpeta, { recursive: true }) })
const pedir = (v, c) => fetch(`${url}?v=${v}&c=${c}`, { headers: { Origin: 'https://rollobiblia.com' } })
const sql = (s, ...v) => { const b = new DatabaseSync(base); try { return b.prepare(s).run(...v) } finally { b.close() } }

test('un capítulo sale limpio: versículos unidos, notas y títulos aparte', async () => {
  const r = await pedir('ntv', 'PSA.3')
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://rollobiblia.com')
  assert.deepEqual(await r.json(), { versos: ['Primera línea, segunda línea.', 'Dos unidos aquí.', 0, 'Cuarto.', '', 'Sexto.'], notas: { 2: ['O: juntos.'] }, titulo: 'Canto de prueba.', fums: 'ficha' })
  assert.equal(pedidos[0].clave, 'secreta')
  assert.match(pedidos[0].url, /\/chapters\/PSA\.3\?content-type=json&/)
})
test('la marca de párrafo se saca también de lo ya guardado en el teléfono', () => {
  assert.deepEqual(sinMarcas({ versos: ['¶Uno.', 0, 'Dos. ¶Tres.', ''], fums: 'f' }), { versos: ['Uno.', 0, 'Dos. Tres.', ''], fums: 'f' })
})
test('no se pide dos veces, se renueva a los 20 días y vence antes del mes', async () => {
  const antes = pedidos.length
  await pedir('ntv', 'PSA.3')
  assert.equal(pedidos.length, antes)
  const hace = (d) => sql('UPDATE capitulos SET t = ?', Math.floor(Date.now() / 1000) - d * 86400)
  hace(21)
  await (await pedir('ntv', 'PSA.3')).text()
  assert.equal(pedidos.length, antes + 1)
  estado = 500
  hace(21)
  assert.equal((await pedir('ntv', 'PSA.3')).status, 200, 'si API.Bible se cae, sirve lo guardado')
  hace(23)
  assert.equal((await pedir('ntv', 'PSA.3')).status, 503)
  estado = 200
  sql('DELETE FROM fallos')
})
test('un pedido que falla no gasta la cuota del mes', async () => {
  const cuantos = () => { const b = new DatabaseSync(base); try { return b.prepare('SELECT COUNT(*) n FROM pedidos').get().n } finally { b.close() } }
  const antes = cuantos()
  estado = 500
  for (let i = 0; i < 3; i++) assert.equal((await pedir('nvi', 'JHN.4')).status, 503)
  assert.equal(cuantos(), antes)
  estado = 200
  sql('DELETE FROM fallos')
  assert.equal((await pedir('nvi', 'JHN.4')).status, 200)
  assert.equal(cuantos(), antes + 1)
})
test('si API.Bible se cae, se la deja descansar un minuto y lo guardado se sigue leyendo', async () => {
  assert.equal((await pedir('nvi', 'JHN.4')).status, 200)
  const antes = pedidos.length
  estado = 500
  for (let i = 0; i < 6; i++) assert.equal((await pedir('nvi', 'JHN.5')).status, 503)
  assert.equal(pedidos.length, antes + 3)
  estado = 200
  assert.equal((await pedir('nvi', 'JHN.5')).status, 503)
  assert.equal((await pedir('nvi', 'JHN.4')).status, 200)
  sql('UPDATE fallos SET t = t - 61')
  assert.equal((await pedir('nvi', 'JHN.5')).status, 200)
  assert.equal(pedidos.length, antes + 4)
})
test('con API.Bible lenta quedan procesos libres para lo demás', async () => {
  // Cada uno en su proceso, como en el servidor: el de pruebas de PHP reparte mal los pedidos simultáneos.
  const suelto = (cap) => new Promise((l) => execFile('php', ['-r', `const SOLO_FUNCIONES = true; require 'servidor/publico/biblia.php'; try { capitulo('nvi', '${cap}'); echo 'si'; } catch (Falta) { echo 'no'; }`],
    { env: { ...process.env, ROLLO_BIBLIAS: base, ROLLO_APIBIBLE: 'secreta', ROLLO_APIBIBLE_URL: `http://127.0.0.1:${falso.address().port}` } }, (_, salida) => l(salida)))
  maximo = 0; demora = 4000
  const lentos = Array.from({ length: 16 }, (_, i) => suelto(`PSA.${i + 20}`))
  await new Promise((l) => setTimeout(l, 1500))
  const t = performance.now()
  assert.equal(await suelto('JHN.4'), 'si')
  assert.ok(performance.now() - t < 1000, 'lo guardado no espera')
  const fueron = await Promise.all(lentos)
  demora = 0
  assert.equal(maximo, 8)
  assert.deepEqual(['si', 'no'].map((e) => fueron.filter((x) => x === e).length), [8, 8])
})
test('al llegar al tope del mes deja de pedir', async () => {
  const antes = pedidos.length
  sql('INSERT INTO pedidos WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 4800) SELECT ? FROM n', Math.floor(Date.now() / 1000))
  assert.equal((await pedir('nvi', 'JHN.3')).status, 503)
  assert.equal(pedidos.length, antes)
  sql('DELETE FROM pedidos')
})
test('solo capítulos que existen, y con un límite por persona', async () => {
  for (const [v, c] of [['nbv', 'JHN.3'], ['ntv', 'JHN.22'], ['ntv', 'XXX.1'], ['ntv', '../x'], ['ntv', 'JHN.0']]) assert.equal((await pedir(v, c)).status, 404, `${v} ${c}`)
  assert.equal((await pedir('ntv', 'PSA.3')).status, 200)
  sql("UPDATE lectores SET n = 300 WHERE quien LIKE '% nuevos'")
  assert.equal((await pedir('ntv', 'PSA.4')).status, 429, 'los que hay que ir a buscar tienen su propio tope')
  assert.equal((await pedir('ntv', 'PSA.3')).status, 200, 'los ya guardados se siguen leyendo')
  sql('UPDATE lectores SET n = 3000')
  assert.equal((await pedir('ntv', 'PSA.3')).status, 429)
})
test('las versiones con derechos no entran en los archivos y se nombran con su dueño', async () => {
  assert.deepEqual(LOCALES, ['nbv', 'rv1909'])
  for (const v of ['nvi', 'ntv', 'nbla']) { assert.ok(esRemota(v)); assert.match(rotuloDe(v), /©/) }
  assert.equal(enlaceA('PSA.23.1', 'ntv', 'ana', 'https://x'), 'https://x/p/PSA.23.1/nbv/?v=ntv&de=ana')
  assert.equal(enlaceA('GEN.5.1', 'ntv', undefined, 'https://x'), 'https://x/#p=GEN.5.1&v=ntv')
  assert.equal(typeof cargarCapitulo, 'function')
})
