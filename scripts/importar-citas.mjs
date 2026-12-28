// Extrae las citas cortas de las obras traducidas en Lee Tu Biblia, sin tocar el texto.
// Uso: npm run citas -- ../leetubiblia
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TEMAS } from '../src/datos/temas.js'

const origen = process.argv[2] ?? '../leetubiblia'
const obra = (slug) => JSON.parse(readFileSync(join(origen, 'src/data/materials', `${slug}.json`))).entries.flatMap((b) => b.questions)
const dia = (n) => new Date(Date.UTC(2024, 0, n)).toLocaleDateString('es', { day: 'numeric', month: 'long', timeZone: 'UTC' })

const OBRAS = {
  H: { slug: 'heidelberg', autor: 'Catecismo de Heidelberg', detalle: (q) => `Pregunta ${q.number}, año 1563` },
  S: { slug: 'spurgeon', autor: 'Catecismo de Spurgeon', detalle: (q) => `Pregunta ${q.number}, año 1855` },
  m: { slug: 'spurgeon-matutinas', autor: 'Charles Spurgeon', detalle: () => 'Predicador inglés, siglo XIX', fuente: (q) => `Lectura matutina, ${dia(q.number)}` },
  v: { slug: 'spurgeon-vespertinas', autor: 'Charles Spurgeon', detalle: () => 'Predicador inglés, siglo XIX', fuente: (q) => `Lectura vespertina, ${dia(q.number)}` },
  r: { slug: 'ryle-santidad', autor: 'J. C. Ryle', detalle: (q) => `Santidad, ${q.section.split(',')[0].toLowerCase()}` },
  c: { slug: 'calvino-vida-cristiana', autor: 'Juan Calvino', detalle: (q) => `La vida cristiana, ${q.section.split(',')[0].toLowerCase()}` },
}

// Catecismos: la pregunta entera ("+" = solo la primera oración de la respuesta).
// Autores: la oración que empieza con esas palabras.
const SELECCION = {
  evangelio: ['S69', 'S32', 'H29', 'm366 El Salvador que sangra'],
  ansiedad: ['H1+', 'v68 La manera de andar', 'm26 Si un padre terrenal', 'v316 Una sabiduría que no'],
  esperanza: ['S82', 'H42', 'v300 Buscamos una ciudad', 'c16 Si el cielo es nuestra'],
  gracia: ['H63', 'v25 La gracia es la madre', 'm348 Un hombre puede tener', 'v252 Ningún pecado, ninguna'],
  perdon: ['H56', 'm35 El que te ha amado', 'v235 Mi Señor está más', 'r8 Por terrible y tremenda'],
  identidad: ['S33', 'H33', 'H32', 'v120 Los intereses más humildes'],
  oracion: ['H116', 'H129', 'm285 La oración es en sí', 'v14 Para los siervos'],
  palabra: ['S2', 'S3', 'S73', 'm263 La Escritura es un tesoro'],
  tentacion: ['S14', 'H89', 'v228 Un corazón tierno', 'm330 El mundo, con sus'],
  sufrimiento: ['H28', 'm49 Las aflicciones son', 'v21 El camino del dolor', 'v358 La noche de la aflicción'],
  gozo: ['S1', 'H90', 'v9 El servicio unido', 'm276 Nuestra esperanza en Cristo'],
  sabiduria: ['S4', 'v126 La verdadera manera', 'm245 Tener conciencia de', 'm286 Hay momentos en que la soledad'],
  familia: ['H104', 'v193 La religión en la familia', 'm306 ¡Cómo saltaría de gozo', 'm26 Lo que la amistad'],
  iglesia: ['H55', 'v47 La iglesia nunca', 'v200 Nuestro Señor Jesús nos', 'm241 Oremos por nosotros'],
}

const textos = Object.fromEntries(Object.entries(OBRAS).map(([k, o]) => [k, obra(o.slug)]))
const primeraOracion = (t) => t.match(/^.*?[.!?](?=\s|$)/)[0]

const citas = Object.entries(SELECCION).flatMap(([tema, lista]) => lista.map((entrada) => {
  const [, k, n, mas, inicio] = entrada.match(/^(\w)(\d+)(\+?) ?(.*)$/)
  const q = textos[k][n - 1]
  if (!q || q.number !== +n) throw new Error(`${entrada}: la numeración no coincide`)
  const entero = q.answer.replace(/\s+/g, ' ').trim()
  const desde = inicio ? entero.indexOf(inicio) : 0
  if (desde < 0) throw new Error(`${entrada}: no está en el texto`)
  const texto = inicio || mas ? primeraOracion(entero.slice(desde)) : entero
  return {
    id: `cita:${k}${n}${inicio.startsWith('Lo que') ? 'b' : ''}`, tema, autor: OBRAS[k].autor,
    detalle: OBRAS[k].detalle(q) + (mas ? ', fragmento' : ''),
    ...(OBRAS[k].fuente && { fuente: OBRAS[k].fuente(q) }),
    ...(inicio ? {} : { pregunta: q.question }), texto,
  }
}))

writeFileSync(new URL('../src/datos/citas.js', import.meta.url),
  `// Generado por scripts/importar-citas.mjs. No editar a mano.\nexport const CITAS = [\n${citas.map((c) => `  ${JSON.stringify(c)},\n`).join('')}]\n\nexport const CITA = Object.fromEntries(CITAS.map((c) => [c.id, c]))\nexport const esCita = (ref) => !!ref?.startsWith('cita:')\n`)
// La misma lista, para leerla y revisarla con calma.
const NOMBRE = Object.fromEntries(TEMAS.map((t) => [t.id, t.nombre]))
writeFileSync(new URL('../CITAS.md', import.meta.url), `# Citas breves de Para ti\n\nGenerado por \`npm run citas\`.\n${Object.keys(SELECCION).map((t) =>
  `\n## ${NOMBRE[t]}\n\n${citas.filter((c) => c.tema === t).map((c) => `- ${c.pregunta ? `**${c.pregunta}** ` : ''}${c.texto}  \n  *${c.autor}. ${c.fuente ?? c.detalle}*\n`).join('')}`).join('')}`)
console.log(`${citas.length} citas`)
