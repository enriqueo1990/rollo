// Lo que la app de iPhone (ios/) y la web se dicen: si uno de los dos suma algo, el otro tiene que saberlo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8')
const nombres = (t) => t.match(/\w+/g).sort()

test('un aviso tocado abre lo mismo en la app de iPhone que en la web', () => {
  const web = nombres(leer('public/avisos.js').match(/v\.postMessage\(\{ (con[^}]*) \}\)/)[1])
  assert.deepEqual(nombres(leer('ios/Rollo/Avisos.swift').match(/filter \{ \[([^\]]*)\]\.contains/)[1]), web)
  assert.deepEqual(nombres(leer('src/App.jsx').match(/const oir = \(\{ ([^}]*) \}\)/)[1].replace(/: quien/, '')), web)
})

test('la app de iPhone arma los avisos con los mismos datos que la web', () => {
  const [web, app] = [leer('public/avisos.js'), leer('ios/Completar/Completar.swift')]
  const datos = nombres(web.match(/const \{ ([^}]*) \} = await json\('avisos\.json'\)/)[1])
  assert.ok(datos.includes('historias'))
  for (const d of datos) assert.ok(app.includes(`j["${d}"]`), `Completar.swift no lee «${d}»`)
  // Lo que no es un pasaje, como una historia entera, se reconoce por cómo empieza.
  for (const [, tipo] of web.matchAll(/ref\.match\(\/\^(\w+:)/g)) assert.ok(app.includes(`hasPrefix("${tipo}")`), `Completar.swift no conoce «${tipo}»`)
})
