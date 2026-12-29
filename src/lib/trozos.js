// Divide un versículo en frases cortas, una por deslizamiento. Corta en la puntuación
// siempre que puede y nunca deja una frase colgada de "de", "que", "y"…
const MAX = 8
const MIN = 3
const COLGANTES = new Set(`a al ante bajo con contra de del desde el en entre hacia hasta la las le les lo los me mi mis
  más mas ni no nos o oh para pero por porque que se si sin sobre su sus te tan todo todos toda todas tu tus un una
  y e u es ha he han como cuando`.split(/\s+/))

const suelta = (w) => COLGANTES.has(w.toLowerCase().replace(/[^\p{L}]/gu, '')) && !/[.,;:!?]$/.test(w)

function partir(palabras) {
  if (palabras.length <= MAX) return [palabras]
  const objetivo = Math.ceil(palabras.length / Math.ceil(palabras.length / MAX))
  let corte = objetivo
  while (corte > MIN && suelta(palabras[corte - 1])) corte--
  if (suelta(palabras[corte - 1])) corte = objetivo
  return [palabras.slice(0, corte), ...partir(palabras.slice(corte))]
}

export function trozos(texto) {
  const palabras = texto.split(/\s+/).filter(Boolean)
  const clausulas = [[]]
  for (const w of palabras) {
    clausulas.at(-1).push(w)
    if (/[.,;:!?…][”’»)]*$/.test(w)) clausulas.push([])
  }
  const partes = clausulas.filter((c) => c.length).flatMap(partir)
  // Une las frases demasiado cortas con la vecina.
  const salida = []
  for (const p of partes) {
    const previa = salida.at(-1)
    if (previa && (p.length < MIN || previa.length < MIN) && previa.length + p.length <= MAX + MIN) previa.push(...p)
    else salida.push([...p])
  }
  return salida
}

// Divide un pasaje en ideas completas, para elegir una. Corta donde el texto hace una pausa de verdad;
// si una idea es larguísima, en la coma más cercana al medio que deje las dos partes con peso.
const LARGA = 20
const PESO = 6
function aliviar(p) {
  if (p.length <= LARGA) return [p]
  const comas = p.flatMap((w, i) => (/,[”’»)]*$/.test(w) && i + 1 >= PESO && p.length - i - 1 >= PESO ? [i + 1] : []))
  if (!comas.length) return [p]
  const corte = comas.reduce((a, b) => (Math.abs(b - p.length / 2) < Math.abs(a - p.length / 2) ? b : a))
  return [...aliviar(p.slice(0, corte)), ...aliviar(p.slice(corte))]
}
export function ideas(texto) {
  const partes = [[]]
  for (const w of texto.split(/\s+/).filter(Boolean)) {
    partes.at(-1).push(w)
    if (/[.;:!?…][”’»)]*$/.test(w)) partes.push([])
  }
  const salida = []
  let corta = [] // «Hermanos:» va con lo que sigue
  for (const p of partes.filter((x) => x.length)) {
    const q = [...corta, ...p]
    corta = []
    if (q.length < 4) corta = q
    else salida.push(q)
  }
  if (corta.length) { if (salida.length) salida.at(-1).push(...corta); else salida.push(corta) }
  return salida.flatMap(aliviar).map((p) => p.join(' '))
}
// Con una sola idea no hay qué elegir: se pregunta otra cosa.
export const preguntaHoy = (texto) => (ideas(texto).length > 1 ? '¿Qué parte te habló más?' : '¿Qué te dice hoy?')
