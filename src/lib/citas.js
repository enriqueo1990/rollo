// Qué cita acompaña a los pasajes que se vienen leyendo.
import { CITAS } from '../datos/citas.js'
import { barajar } from './azar.js'

const vistas = new Set()

// Primero una del mismo tema que el último pasaje; si ya salieron todas, de otro tema del rollo.
// Cuando se acaban, sigue solo Biblia: ninguna se repite en la misma visita.
export function siguienteCita(cercanos, todos) {
  const libre = (ids) => barajar(CITAS.filter((c) => ids.includes(c.tema) && !vistas.has(c.id)))[0]
  const cita = libre(cercanos) ?? libre(todos)
  if (cita) vistas.add(cita.id)
  return cita
}
