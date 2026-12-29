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
// Autores: la oración que empieza con esas palabras. "b": la segunda del mismo día. Los ids no se cambian: hay guardadas.
const SELECCION = {
  evangelio: ['S69', 'S32', 'H29', 'm366 El Salvador que sangra',
    'H34', 'H39', 'S24', 'H61', 'S28', 'v310 ¡Piensa en el amor', 'm4 Permanece muy cerca', 'm110 Ya no se necesita sangre'],
  ansiedad: ['H1+', 'v68 La manera de andar', 'm26 Si un padre terrenal', 'v316 Una sabiduría que no',
    'v240 Descansar en el cuidado', 'v120b Creyente, ten por seguro', 'H121', 'H47', 'S11', 'm325 Con la ayuda del bondadoso', 'm168 Es contrario a toda'],
  esperanza: ['S82', 'H42', 'v300 Buscamos una ciudad', 'c16 Si el cielo es nuestra',
    'H57', 'H58', 'S36', 'S37', 'r42 Cuando lleguemos al cielo', 'm271 Hay franjas de la luz', 'v274 Es mejor ser el más', 'm111 Oh hijo de Dios, la muerte', 'm236 En el cielo no hay'],
  gracia: ['H63', 'v25 La gracia es la madre', 'm348 Un hombre puede tener', 'v252 Ningún pecado, ninguna',
    'H65', 'm45 Amado lector cristiano', 'm64 La gracia de Dios se', 'v166 ¡Admira la gracia', 'v169 Nosotros necesitamos nuevas'],
  perdon: ['H56', 'm35 El que te ha amado', 'v235 Mi Señor está más', 'r8 Por terrible y tremenda',
    'r18 Cristo es la fuente', 'r50 Ven al Señor Jesús', 'm263b No importa cuánto', 'v124 La gracia perdonadora', 'v223 Los pecados más carmesíes', 'v49 Ofendemos cada día', 'v41 Si se nos han', 'm34 Considera cuánto debes', 'S70'],
  identidad: ['S33', 'H33', 'H32', 'v120 Los intereses más humildes',
    'H59', 'S10', 'H53', 'S35', 'm346 ¡Que nuestro Dios haga', 'v212 No recibas más', 'm2 Si eres hijo de'],
  oracion: ['H116', 'H129', 'm285 La oración es en sí', 'v14 Para los siervos',
    'v15 La oración no debe', 'v308 La oración es el', 'm169 La respuesta a la', 'm82 Creyente, dedícate', 'H118', 'v40 Lo que se nos', 'v89 La oración a veces', 'm292 Prevalecer ante Dios'],
  palabra: ['S2', 'S3', 'S73', 'm263 La Escritura es un tesoro',
    'S72', 'm51 Una palabra de Dios', 'v161 Dichoso el que', 'v161b No hay mercancía', 'v162 Las Escrituras son', 'm208 Estudia bien las', 'r6 El único terreno'],
  tentacion: ['S14', 'H89', 'v228 Un corazón tierno', 'm330 El mundo, con sus',
    'S34', 'v51 Un carácter santo', 'm151 Las zorras pequeñas', 'v277 Ustedes, los tentados', 'v301 Aun ahora', 'r7 Velemos, entonces', 'H113', 'H114'],
  sufrimiento: ['H28', 'm49 Las aflicciones son', 'v21 El camino del dolor', 'v358 La noche de la aflicción',
    'r37 La presencia y la', 'm124 Espera, pues, aflicción, pero', 'm244 En temporadas de prueba', 'v127 Es para honra', 'r32 Unas pocas luchas', 'm183 Job dijo que', 'H44'],
  gozo: ['S1', 'H90', 'v9 El servicio unido', 'm276 Nuestra esperanza en Cristo',
    'm32 Cuando el Señor perdonó', 'm266 Alégrate de corazón', 'v30 Llega al fondo', 'm152 Es un gran gozo', 'm274 La alabanza es', 'v26 El asombro santo', 'r21 Tener comunión con', 'v108 Dichoso el que'],
  sabiduria: ['S4', 'v126 La verdadera manera', 'm245 Tener conciencia de', 'm286 Hay momentos en que la soledad',
    'v96 La humildad nos dispone', 'v215 Los espíritus altivos', 'm82b La humildad nos da', 'v3 El Señor mira al', 'S41', 'H95', 'v38 Dios dispone con'],
  familia: ['H104', 'v193 La religión en la familia', 'm306 ¡Cómo saltaría de gozo', 'm26b Lo que la amistad',
    'v80 Un esposo debe', 'S53', 'H108', 'm261 Los hijos son un'],
  iglesia: ['H55', 'v47 La iglesia nunca', 'v200 Nuestro Señor Jesús nos', 'm241 Oremos por nosotros',
    'H54', 'H50', 'S79', 'm65 Busca la compañía', 'm241b Nuestras iglesias son'],
}

const textos = Object.fromEntries(Object.entries(OBRAS).map(([k, o]) => [k, obra(o.slug)]))
const primeraOracion = (t) => t.match(/^.*?[.!?](?=\s|$)/)[0]

const citas = Object.entries(SELECCION).flatMap(([tema, lista]) => lista.map((entrada) => {
  const [, k, n, otra, mas, inicio] = entrada.match(/^(\w)(\d+)(b?)(\+?) ?(.*)$/)
  const q = textos[k][n - 1]
  if (!q || q.number !== +n) throw new Error(`${entrada}: la numeración no coincide`)
  const entero = q.answer.replace(/\s+/g, ' ').trim()
  const desde = inicio ? entero.indexOf(inicio) : 0
  if (desde < 0) throw new Error(`${entrada}: no está en el texto`)
  const texto = inicio || mas ? primeraOracion(entero.slice(desde)) : entero
  return {
    id: `cita:${k}${n}${otra}`, tema, autor: OBRAS[k].autor,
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
