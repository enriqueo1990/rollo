// Qué paleta y qué paisaje lleva cada tarjeta.
import { hash } from './azar.js'
import { NOMBRES_MOTIVO, motivoDe } from './arte.js'
import { PALETAS } from './paletas.js'

const modulo = (n, m) => ((n % m) + m) % m

export function aspecto(u, s) {
  const n = u.base + s
  return {
    paleta: PALETAS[modulo(n * 3, PALETAS.length)],
    motivo: (s === 0 && u.motivo) || NOMBRES_MOTIVO[modulo(n * 5, NOMBRES_MOTIVO.length)],
    semilla: u.semilla + s * 7919,
  }
}

// Fuera del rollo no hay posición: el aspecto sale de la propia referencia.
export function aspectoDe(ref, texto) {
  const h = hash(ref)
  return { paleta: PALETAS[h % PALETAS.length], motivo: motivoDe(texto) ?? NOMBRES_MOTIVO[h % NOMBRES_MOTIVO.length], semilla: h }
}
