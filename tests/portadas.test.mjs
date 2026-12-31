// Las portadas de Explorar son imágenes ya hechas: si cambia una escena, hay que volver a sacarlas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { HISTORIAS } from '../src/datos/historias.js'
import { ESCENAS, traerEscena } from '../src/escenas/lista.js'
import { PORTADAS, PROPORCION, firmaDe, portadaDe } from '../src/escenas/portadas.js'

const firmas = JSON.parse(readFileSync(new URL('./portadas.json', import.meta.url)))

test('todas las historias tienen su escena y su portada', () => {
  const ids = HISTORIAS.map((h) => h.id).sort()
  assert.deepEqual(Object.keys(ESCENAS).sort(), ids)
  assert.deepEqual(Object.keys(PORTADAS).sort(), ids)
})

for (const { id, titulo } of HISTORIAS) test(`${titulo}: la portada es la de su escena de hoy`, async () => {
  assert.equal(firmaDe(portadaDe(await traerEscena(id), PORTADAS[id], 540)), firmas[id], 'correr: node scripts/portadas.mjs')
  const { format, width, height } = await sharp(readFileSync(new URL(`../public/historias/${id}.webp`, import.meta.url))).metadata()
  assert.deepEqual([format, width, height], ['webp', Math.round(540 * PROPORCION), 540])
})
