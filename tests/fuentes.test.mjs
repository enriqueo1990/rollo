import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLANES } from '../src/datos/planes.js'
import { TEMAS, PRIMERO, COMIENZO } from '../src/datos/temas.js'

const leerArchivo = (r) => readFileSync(new URL(`../public/${r}`, import.meta.url), 'utf8')
globalThis.fetch = async (u) => new Response(leerArchivo(String(u).replace(/^.*?(?=biblia\/)/, '')))
globalThis.location ??= { origin: 'http://localhost', href: 'http://localhost/' }
const { crearFuente } = await import('../src/lib/fuentes.js')
const { guardar } = await import('../src/lib/guardado.js')

test('una lectura sigue con su próximo capítulo, no con el de al lado', async () => {
  const { dias } = PLANES.calma
  const f = crearFuente({ tipo: 'leer', libro: 'PSA', cap: 23, ver: 1, dias }, { version: 'vbl' })
  const fin = (us) => { const { cap, dia } = us.at(-1); return [cap, dia] }
  assert.deepEqual(fin((await f.inicio()).unidades), [23, 0])
  assert.deepEqual(await f.antes(), [])
  assert.deepEqual(fin(await f.despues()), [27, 1])
  assert.deepEqual(fin(await f.despues()), [121, 2])
  assert.deepEqual(await f.despues(), [], 'y ahí termina')
  const libre = crearFuente({ tipo: 'leer', libro: 'PSA', cap: 23, ver: 1 }, { version: 'vbl' })
  await libre.inicio()
  assert.deepEqual(fin(await libre.despues()), [24, undefined])
})

test('«Sigues leyendo» solo le aparece a quien leyó, y no mueve su lugar', async () => {
  const siguen = async () => (await crearFuente({ tipo: 'parati' }, { version: 'vbl', seguidos: [], citas: false }).inicio()).unidades.filter((u) => u.sigue).map((u) => u.ref)
  assert.deepEqual(await siguen(), [])
  guardar({ lugar: { libro: 'JHN', cap: 3, ver: 1 }, leyo: true })
  assert.equal((await siguen())[0], 'JHN.3.1')
  guardar({ asoma: { libro: 'JHN', cap: 3, ver: 5 } })
  assert.equal((await siguen())[0], 'JHN.3.6')
})

test('el texto no trae marcas ni restos de la importación', () => {
  for (const v of ['nbv', 'vbl', 'rv1909']) for (const l of ['GEN', 'PSA', 'JHN', 'GAL', 'REV']) {
    for (const t of JSON.parse(leerArchivo(`biblia/${v}/${l}.json`)).flat().filter(Boolean)) assert.doesNotMatch(t, /[\\|<>*]|&\w+;| {2}|^\s|\s$/)
  }
  assert.ok(!TEMAS.find((t) => t.id === 'ansiedad').refs.includes('ISA.35.4'))
})

test('la primera visita empieza con pasajes fáciles y sin citas', async () => {
  guardar({ vistos: {}, leyo: false, asoma: null })
  const abrir = async (primeraVez) => (await crearFuente({ tipo: 'parati' }, { version: 'rv1909', seguidos: [], citas: true, primeraVez }).inicio()).unidades
  const us = await abrir(true)
  assert.ok(!us.some((u) => u.tipo === 'cita'))
  const versos = us.filter((u) => u.tipo === 'verso').map((u) => u.ref)
  assert.deepEqual(versos.filter((r) => r !== PRIMERO && !COMIENZO.includes(r)), [])
  assert.equal(new Set(versos).size, versos.length, 'sin repetir')
  guardar({ vistos: Object.fromEntries(TEMAS.flatMap((t) => t.refs).slice(0, 30).map((r) => [r, '2020-01-01'])) })
  assert.ok((await abrir(false)).some((u) => u.tipo === 'cita'), 'después sí aparecen')
})

test('leer desde un versículo unido abre la tarjeta que lo contiene', async () => {
  const { unidades, en } = await crearFuente({ tipo: 'leer', libro: 'GEN', cap: 1, ver: 12 }, { version: 'nbv' }).inicio()
  assert.equal(unidades[en].ref, 'GEN.1.11-12')
  assert.equal(unidades[en + 1].ref, 'GEN.1.13')
})

test('Amigos: lo que llega del muro, con quién fue, y una tarjeta final', async () => {
  const persona = { usuario: 'beto', nombre: 'Beto', foto: null }
  const muro = async () => ({ muro: [
    { tipo: 'historia', ...persona, ref: 'PSA.23.1', vista: null, t: 300, frase: 'Hoy', mia: null },
    { tipo: 'guardado', ...persona, ref: 'cita:H1', t: 200 },
    { tipo: 'guardado', ...persona, ref: 'XXX.1.1', t: 100 },
  ] })
  const { unidades, en } = await crearFuente({ tipo: 'amigos' }, { version: 'nbv', muro }).inicio()
  assert.equal(en, 0)
  assert.deepEqual(unidades.map((u) => u.tipo), ['verso', 'cita', 'amigos'], 'lo que no existe se saltea')
  assert.ok(unidades[0].texto)
  assert.deepEqual(unidades[0].amigo, { ...persona, t: 300, frase: 'Hoy' })
  assert.deepEqual(unidades[1].guardo, { ...persona, t: 200 })
  assert.equal(unidades[1].ref, 'cita:H1')
  assert.equal(unidades[2].fin, true)
  const vacia = crearFuente({ tipo: 'amigos' }, { version: 'nbv', muro: async () => ({ muro: [] }) })
  assert.deepEqual((await vacia.inicio()).unidades, [{ tipo: 'amigos', fin: false }])
  assert.deepEqual(await vacia.despues(), [])
  assert.deepEqual((await crearFuente({ tipo: 'amigos' }, { version: 'nbv', muro: null }).inicio()).unidades, [{ tipo: 'amigos', fin: false }], 'sin cuenta no se pide nada')
  await assert.rejects(crearFuente({ tipo: 'amigos' }, { version: 'nbv', muro: async () => { throw new Error('No hay conexión') } }).inicio())
})
