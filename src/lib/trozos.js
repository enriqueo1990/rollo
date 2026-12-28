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
