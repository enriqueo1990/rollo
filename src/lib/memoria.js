// Aprender un pasaje: en cada paso se esconden más palabras, siempre las mismas para el mismo pasaje.
import { azar, barajar, hash } from './azar.js'

export const PASOS = 4
const esPalabra = (w) => /[\p{L}\p{N}]/u.test(w)

// Las palabras del texto, cada una con el paso en que se esconde. Los signos sueltos no se esconden.
export function repartir(texto, ref) {
  const palabras = texto.split(/\s+/).filter(Boolean)
  const orden = barajar(palabras.flatMap((w, i) => (esPalabra(w) ? [i] : [])), azar(hash(ref)))
  const paso = new Map(orden.map((i, n) => [i, Math.floor((n * PASOS) / orden.length) + 1]))
  return palabras.map((w, i) => {
    const [, antes, medio, despues] = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u)
    return { antes, medio, despues, paso: paso.get(i) ?? Infinity }
  })
}
