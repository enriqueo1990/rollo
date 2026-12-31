// Compartir una historia entera: el enlace, lo que llega dañado y cómo lo cuenta un aviso.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { existsSync, readFileSync } from 'node:fs'
import { HISTORIAS, historiaDe, refHistoria } from '../src/datos/historias.js'
import { enlaceA, leerEnlace } from '../src/lib/enlace.js'
import { refValida, tituloDe } from '../src/lib/ref.js'

const B = 'https://x'
test('el enlace de una historia dice cuál es, quién la comparte y en qué versión', () => {
  assert.equal(enlaceA('historia:goliat', 'nbv', undefined, B), `${B}/p/historia-goliat/`)
  assert.equal(enlaceA('historia:goliat', 'nbv', 'ana', B), `${B}/p/historia-goliat/?de=ana`)
  assert.equal(enlaceA('historia:goliat', 'rv1909', 'ana', B), `${B}/p/historia-goliat/?v=rv1909&de=ana`)
  assert.equal(enlaceA('historia:goliat', 'ntv', undefined, B), `${B}/p/historia-goliat/?v=ntv`)
  assert.equal(enlaceA('historia:goliat', 'nbv', 'ana', B, false), `${B}/#p=historia:goliat&v=nbv&de=ana`)
})
test('al abrirlo se llega a la historia, y a ninguna que no exista', () => {
  assert.deepEqual(leerEnlace('#p=historia:goliat&v=ntv&de=ana'), { historia: 'goliat', version: 'ntv', de: 'ana' })
  for (const r of ['historia:', 'historia:nada', 'historia:toString', 'historia:__proto__', 'historia:goliat.1.1', 'goliat']) {
    assert.equal(historiaDe(r), null, r)
    assert.equal(leerEnlace(`#p=${r}`), null, r)
  }
  for (const r of [null, undefined, 3, {}]) assert.equal(historiaDe(r), null)
})
test('una historia no se confunde con un pasaje: no se guarda ni se anota', () => {
  for (const { id, titulo } of HISTORIAS) {
    assert.equal(refValida(refHistoria(id)), false)
    assert.equal(tituloDe(refHistoria(id)), titulo)
    assert.ok(refHistoria(id).length <= 30 && /^historia:[a-z]{2,20}$/.test(refHistoria(id)), 'lo que acepta el servidor')
    assert.ok(existsSync(new URL(`../public/historias/${id}.webp`, import.meta.url)))
  }
})
test('el aviso dice qué historia llegó', async () => {
  const oyentes = {}, vista = []
  const self = {
    addEventListener: (t, f) => { oyentes[t] = f }, navigator: { userAgent: 'Chrome' }, clients: { matchAll: async () => [] },
    registration: { getNotifications: async () => [], showNotification: async (t, o) => { vista.push([t, o.body, o.image]) } },
  }
  const datos = { libros: {}, citas: {}, paginas: [], dias: [], historias: Object.fromEntries(HISTORIAS.map((h) => [h.id, h.titulo])) }
  vm.runInNewContext(readFileSync(new URL('../public/avisos.js', import.meta.url), 'utf8'), { self, setTimeout, caches: { match: async () => ({ ok: true, json: async () => datos }) } })
  const llega = (a) => { let p; oyentes.push({ data: { json: () => a }, waitUntil: (x) => { p = x } }); return p }
  await llega({ con: 'ana', titulo: 'Ana', texto: 'Te envió', ref: 'historia:goliat', dice: 'Para los chicos' })
  await llega({ con: 'beto', titulo: 'Beto', texto: 'Te envió', ref: 'historia:nueva' })
  assert.deepEqual(vista, [['Ana', 'Te envió la historia «David y Goliat»\nPara los chicos', 'historias/goliat.webp'], ['Beto', 'Te envió una historia', undefined]])
})
test('el enlace de una historia no lo abre una versión guardada que no la conoce', () => {
  const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  const paginas = lee('scripts/paginas.mjs')
  assert.match(paginas, /copyFileSync\(new URL\('index\.html', dist\), new URL\('abrir\.html', dist\)\)/)
  assert.match(paginas, /ref, version: 'nbv'[^\n]*abre: '\/abrir\.html'/)
  // Lo guardado no responde por las páginas .html, y la app vuelve a su dirección de siempre.
  assert.match(lee('vite.config.js'), /navigateFallbackDenylist: \[[^\]]*\\\.html\$/)
  assert.ok(lee('src/App.jsx').indexOf("endsWith('/abrir.html')") < lee('src/App.jsx').indexOf('contarVisita(URL_API'))
})
