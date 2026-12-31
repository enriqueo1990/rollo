// Arma diseno/rulo-stickers-nuevos.html con pagina.html, los stickers de hoy y los nuevos.   node diseno/stickers/pagina.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { DIBUJO } from '../../src/lib/rulo-vivo.js'
import { STICKERS } from './dibujos.mjs'
const leer = (x) => readFileSync(new URL(x, import.meta.url), 'utf8')
const junta = (l) => Object.fromEntries(l.map((s) => [s.clave, { nombre: s.nombre, svg: leer(`../../public/stickers/${s.clave}.svg`).replace('<svg ', `<svg class="sticker" data-gesto="${s.clave}" `) }]))
// Los de antes, como estaban en la app hasta este cambio.
const de = (que) => import(`data:text/javascript,${encodeURIComponent(execFileSync('git', ['show', que], { encoding: 'utf8' }))}`)
const { RULOS } = await de('4b715c0:src/lib/rulo-pegatinas.js'), { DIBUJO: ORIGINAL } = await de('5a10af6:src/lib/rulo-vivo.js')
const par = { css: leer('../../src/rulo-vivo.css') + leer('../../src/estilos/sticker.css'), app: ORIGINAL, nueva: DIBUJO }
writeFileSync(new URL('../rulo-stickers-nuevos.html', import.meta.url), leer('pagina.html').replace('/*FINOS*/', () => JSON.stringify(junta(STICKERS))).replace('/*PAR*/', () => JSON.stringify(par)).replace('/*ANTES*/', () => JSON.stringify(RULOS.map((r) => r[1]))))
