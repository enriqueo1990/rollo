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
const { lugarDe } = await import('../src/lib/ref.js')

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

test('tocar «Leer» desde cualquier tarjeta no falla: solo un versículo es un lugar de lectura', async () => {
  const todas = async (f) => [...(await f.inicio()).unidades, ...await f.despues(), ...await f.despues()]
  guardar({ vistos: {}, leyo: false, asoma: null, animoVisto: null })
  const us = await todas(crearFuente({ tipo: 'parati' }, { version: 'vbl', seguidos: [], citas: true, primeraVez: true }))
  guardar({ vistos: Object.fromEntries(TEMAS.flatMap((t) => t.refs).slice(0, 30).map((r) => [r, '2020-01-01'])) })
  us.push(...await todas(crearFuente({ tipo: 'parati' }, { version: 'vbl', seguidos: [], citas: true })))
  us.push(...(await crearFuente({ tipo: 'leer', libro: 'PSA', cap: 23, ver: 1 }, { version: 'vbl' }).inicio()).unidades)
  us.push({ tipo: 'version', muestras: [] }) // compara versiones que se piden al servidor: acá no llega sola
  us.push({ tipo: 'memoria', refe: 'JHN.3.16' }) // sale solo a quien guardó algo
  assert.deepEqual([...new Set(us.map((u) => u.tipo))].sort(), ['animo', 'cita', 'fin', 'historia', 'memoria', 'pausa', 'version', 'verso'])
  for (const u of us) assert.equal(!!lugarDe(u), u.tipo === 'verso', u.tipo)
  assert.deepEqual(lugarDe({ tipo: 'verso', ref: 'GEN.1.11-12' }), { libro: 'GEN', cap: 1, ver: 11 })
})

test('con una versión del servidor, la primera tarjeta no espera a las demás', async () => {
  const { pasajeDelDia, fechaDe } = await import('../src/lib/dia.js')
  const { leer } = await import('../src/lib/guardado.js')
  const antes = globalThis.fetch
  let soltar
  const lento = new Promise((r) => { soltar = r })
  let pedidos = 0
  globalThis.fetch = async (u) => {
    if (!String(u).includes('biblia.php')) return antes(u)
    if (pedidos++) await lento
    return new Response(JSON.stringify({ versos: Array.from({ length: 180 }, (_, i) => `Verso ${i + 1}.`) }))
  }
  try {
    guardar({ vistos: {}, leyo: false, asoma: null, diaVisto: null, preparada: null })
    const f = crearFuente({ tipo: 'parati' }, { version: 'nbla', seguidos: [], citas: false })
    const { unidades } = await f.inicio()
    assert.deepEqual(unidades.map((u) => [u.ref, u.deHoy]), [[pasajeDelDia(), true]])
    soltar()
    const resto = await f.despues()
    assert.ok(resto.filter((u) => u.tipo === 'verso').length >= 9)
    assert.ok(!resto.some((u) => u.ref === pasajeDelDia()), 'la primera no se repite')
    // Y deja lista la de la próxima vez.
    await new Promise((r) => setTimeout(r, 20))
    const { preparada } = leer()
    assert.equal(preparada.version, 'nbla')
    guardar({ diaVisto: fechaDe() })
    const otra = await crearFuente({ tipo: 'parati' }, { version: 'nbla', seguidos: [], citas: false }).inicio()
    assert.deepEqual(otra.unidades.map((u) => u.ref), [preparada.ref])
  } finally { soltar(); globalThis.fetch = antes }
})
