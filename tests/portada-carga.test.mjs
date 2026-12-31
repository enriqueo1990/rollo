import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ponerPortada, portadaCarga } from '../scripts/portada-carga.mjs'

const pagina = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace('</head>', '<link rel="stylesheet" crossorigin href="./assets/index.css">\n</head>')

test('la portada de carga va dentro de #raiz y no espera a los estilos', async () => {
  const html = ponerPortada(pagina, await portadaCarga())
  assert.match(html, /<div id="raiz"><div id="carga"/)
  assert.equal(html.match(/rel="stylesheet"/g).length, 1)
  assert.ok(html.indexOf('rel="stylesheet"') > html.indexOf('id="carga"'), 'los estilos en <head> dejarían la pantalla vacía hasta bajar')
  assert.ok(html.indexOf('#carga{') < html.indexOf('</head>'))
})

test('la portada es liviana y no pide nada a la red', async () => {
  const { html, estilo } = await portadaCarga()
  assert.ok((html + estilo).length < 8000, `${(html + estilo).length} letras`)
  assert.doesNotMatch(html + estilo, /href|src=|url\(/)
})
