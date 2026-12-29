// Lo que Para ti trae además de los temas: historias, oraciones, repasos, fechas y pasajes sueltos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { HISTORIAS, otraHistoria } from '../src/datos/historias.js'
import { historiasDe } from '../src/lib/buscar.js'
import { ORACIONES } from '../src/datos/oraciones.js'
import { TEMPORADAS, pascua, temporadaDe } from '../src/datos/fechas.js'
import { NOMBRES_MOTIVO } from '../src/lib/arte.js'
import { TEMAS } from '../src/datos/temas.js'

const leerArchivo = (r) => readFileSync(new URL(`../public/${r}`, import.meta.url), 'utf8')
globalThis.fetch = async (u) => { try { return new Response(leerArchivo(String(u).replace(/^.*?(?=biblia\/)/, ''))) } catch { return new Response('', { status: 404 }) } }
globalThis.location ??= { origin: 'http://localhost', href: 'http://localhost/' }
const { crearFuente, SUELTOS } = await import('../src/lib/fuentes.js')
const { guardar, leer } = await import('../src/lib/guardado.js')
const { conAparte, siguienteAparte } = await import('../src/lib/aparte.js')
const { cargarVersos, textoDe, unir } = await import('../src/lib/biblia.js')
const { leerRef, refValida } = await import('../src/lib/ref.js')

const LOCALES = ['nbv', 'rv1909', 'vbl']
const limpiar = () => guardar({ aparte: {}, vistos: {}, corazones: {}, diaVisto: null, citasVistas: {} })
// Fija el día para lo que depende de la fecha.
async function el(dia, hacer) {
  const Real = Date
  globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [`${dia}T12:00:00`])) } static now() { return new Real(`${dia}T12:00:00`).getTime() } }
  try { return await hacer() } finally { globalThis.Date = Real }
}

test('todo lo elegido a mano existe en cada versión', async () => {
  const refs = [...HISTORIAS.flatMap((h) => h.partes), ...ORACIONES.map(([r]) => r), ...Object.values(TEMPORADAS).flatMap((t) => t.refs), ...SUELTOS]
  for (const r of refs) {
    assert.ok(refValida(r), r)
    for (const v of LOCALES) assert.ok((await textoDe(v, r)).length > 10, `${v} ${r}`)
  }
  assert.equal(new Set(ORACIONES.map(([r]) => r)).size, ORACIONES.length)
  assert.equal(new Set(HISTORIAS.map((h) => h.id)).size, HISTORIAS.length)
})

test('una historia avanza sin repetir texto ni desbordar la tarjeta', async () => {
  for (const h of HISTORIAS) {
    assert.ok(NOMBRES_MOTIVO.includes(h.motivo), h.id)
    for (const v of LOCALES) {
      let antes = [0, 0]
      for (const r of h.partes) {
        const { libro, cap, desde, hasta } = leerRef(r)
        const [a, b] = unir(await cargarVersos(v, libro, cap), desde, hasta)
        assert.ok(cap > antes[0] || a > antes[1], `${v} ${r} repite lo de la tarjeta anterior`)
        antes = [cap, b]
        assert.ok((await textoDe(v, r)).length <= 460, `${v} ${r} es larga: ${(await textoDe(v, r)).length}`)
      }
    }
  }
})

test('los sueltos no repiten pasajes de los temas', () => {
  const de = TEMAS.flatMap((t) => t.refs)
  assert.ok(SUELTOS.length > 20)
  assert.deepEqual(SUELTOS.filter((r) => de.includes(r)), [])
  assert.ok(!(SUELTOS.includes('PSA.23.1') && SUELTOS.includes('PSA.23.1-3')))
})

test('cada temporada cae en sus días', () => {
  const f = (d) => `${d.getMonth() + 1}-${d.getDate()}`
  assert.deepEqual([2024, 2025, 2026, 2027, 2028].map((a) => f(pascua(a))), ['3-31', '4-20', '4-5', '3-28', '4-16'])
  for (const [d, t] of [['2026-12-14', null], ['2026-12-25', 'navidad'], ['2026-12-29', 'nuevo'], ['2027-01-06', 'nuevo'], ['2027-01-07', null],
    ['2027-03-20', null], ['2027-03-21', 'santa'], ['2027-03-27', 'santa'], ['2027-03-28', 'resucito'], ['2027-04-05', null]]) assert.equal(temporadaDe(new Date(`${d}T12:00:00`)), t, d)
})

test('Para ti trae una cosa aparte por tanda, y ninguna dos veces el mismo día', async () => {
  limpiar()
  await el('2027-06-10', async () => {
    guardar({ corazones: { 'JHN.3.16': Date.now() - 5 * 864e5 } })
    const f = crearFuente({ tipo: 'parati' }, { version: 'nbv', seguidos: [], citas: false })
    const tandas = [(await f.inicio()).unidades, await f.despues(), await f.despues(), await f.despues()]
    const salio = tandas.map((us) => us.filter((u) => u.aparte).map((u) => u.aparte[0]))
    assert.ok(salio.slice(0, 3).every((s) => s.length === 1), JSON.stringify(salio))
    assert.deepEqual(salio.flat().sort(), ['historia', 'memoria', 'oracion'])
    const con = tandas.find((us) => us.some((u) => u.tipo === 'historia'))
    const i = con.findIndex((u) => u.tipo === 'historia')
    assert.ok(con[i + con[i].de].historia, 'las partes van seguidas')
    assert.ok(con[i + con[i].de + 1], 'detrás hay a dónde saltar')
    guardar((e) => ({ aparte: tandas.flat().filter((u) => u.aparte).reduce((a, u) => conAparte(a, u.aparte), e.aparte) }))
    assert.deepEqual(await siguienteAparte('nbv', new Set()), [], 'ya salieron todas hoy')
  })
})

test('en una temporada va un pasaje de la fecha, y en Navidad su historia primero', async () => {
  limpiar()
  await el('2026-12-20', async () => {
    const us = (await crearFuente({ tipo: 'parati' }, { version: 'nbv', seguidos: ['gracia'], citas: false }).inicio()).unidades
    assert.deepEqual(us.filter((u) => u.fecha).map((u) => [u.fecha, TEMPORADAS.navidad.refs.includes(u.ref)]), [['Para Navidad', true]])
    assert.equal((await siguienteAparte('nbv', new Set(['oracion', 'memoria'])))[0].titulo, 'La noche en Belén')
  })
  await el('2027-06-10', async () => assert.ok(!(await crearFuente({ tipo: 'parati' }, { version: 'nbv', seguidos: [], citas: false }).inicio()).unidades.some((u) => u.fecha)))
})

test('un tema y la primera visita no traen nada aparte', async () => {
  limpiar()
  for (const [origen, primeraVez] of [[{ tipo: 'tema', id: 'gracia' }, false], [{ tipo: 'parati' }, true]]) {
    const f = crearFuente(origen, { version: 'nbv', seguidos: [], citas: false, primeraVez })
    assert.ok(![...(await f.inicio()).unidades, ...await f.despues()].some((u) => u.aparte || u.fecha))
  }
  assert.deepEqual(leer().aparte, {})
})

test('una historia abierta desde Explorar va de la portada al final y no sigue con otra cosa', async () => {
  for (const h of HISTORIAS) {
    const f = crearFuente({ tipo: 'historia', id: h.id }, { version: 'nbv' })
    const { unidades, en } = await f.inicio()
    assert.deepEqual([en, unidades[0].tipo, unidades[0].sola, unidades.at(-1).tipo], [0, 'historia', true, 'finHistoria'])
    assert.deepEqual(unidades.slice(1, -1).map((u) => u.ref), h.partes)
    assert.deepEqual(unidades.filter((u) => u.termina).map((u) => [u.ref, u.termina]), [[h.partes.at(-1), h.id]])
    assert.deepEqual([await f.despues(), await f.antes()], [[], []])
  }
  const { unidades, en } = await crearFuente({ tipo: 'historia', id: 'zaqueo', ref: 'LUK.19.7' }, { version: 'nbv' }).inicio()
  assert.equal(unidades[en].ref, 'LUK.19.7', 'al cambiar de versión sigue donde estaba')
  const fin = await crearFuente({ tipo: 'historia', id: 'zaqueo', ref: 'finHistoria' }, { version: 'nbv' }).inicio()
  assert.equal(fin.unidades[fin.en].tipo, 'finHistoria', 'si se recarga al final, sigue en el final')
})

test('«Otra historia» ofrece una que falta, y se buscan por su nombre', () => {
  assert.equal(otraHistoria('prodigo', {}), 'goliat')
  assert.equal(otraHistoria('prodigo', { goliat: 'x', tormenta: 'x' }), 'zaqueo')
  assert.equal(otraHistoria('belen', Object.fromEntries(HISTORIAS.map((h) => [h.id, 'x']))), 'prodigo')
  const ids = (t) => historiasDe(t).map((h) => h.id)
  assert.deepEqual([ids('Goliat'), ids('daniel'), ids('jose'), ids('hijo que volvió'), ids('que'), ids('el')], [['goliat'], ['leones'], ['jose'], ['prodigo'], [], []])
})
