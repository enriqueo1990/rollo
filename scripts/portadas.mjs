// Las portadas de las historias en Explorar: un momento de cada escena, ya quieto, como imagen.
// Correrlo si cambia una escena o su lugar en PORTADAS: `node scripts/portadas.mjs`. Una prueba avisa si quedaron viejas.
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { ESCENAS } from '../src/escenas/lista.js'
import { PORTADAS, portadaDe, firmaDe } from '../src/escenas/portadas.js'

const PUBLICO = new URL('../public/historias/', import.meta.url), ALTO = 540
await mkdir(PUBLICO, { recursive: true })
const firmas = {}
for (const id of Object.keys(ESCENAS)) {
  const svg = portadaDe(await ESCENAS[id].bajar(), PORTADAS[id], ALTO)
  const { size } = await sharp(Buffer.from(svg)).webp({ quality: 82, effort: 6 }).toFile(new URL(`${id}.webp`, PUBLICO).pathname)
  firmas[id] = firmaDe(svg)
  console.log(id, (size / 1024).toFixed(1), 'kB')
}
await writeFile(new URL('../tests/portadas.json', import.meta.url), JSON.stringify(firmas, null, 1) + '\n')
