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
