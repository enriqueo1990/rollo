// Qué cita acompaña a los pasajes que se vienen leyendo.
import { CITAS } from '../datos/citas.js'
import { barajar } from './azar.js'
import { fechaDe, hace } from './dia.js'
import { leer, guardar } from './guardado.js'

const DESCANSO = 21 // días antes de repetir una

// Primero una del mismo tema que el último pasaje; si no hay, de otro tema del rollo; si no, de cualquiera.
// Si todas salieron hace poco, sigue solo Biblia.
export function siguienteCita(cercanos, todos) {
  const { citasVistas } = leer()
  const libres = barajar(CITAS.filter((c) => hace(citasVistas[c.id], DESCANSO)))
  const cita = libres.find((c) => cercanos.includes(c.tema)) ?? libres.find((c) => todos.includes(c.tema)) ?? libres[0]
  if (cita) guardar((e) => ({ citasVistas: { ...e.citasVistas, [cita.id]: fechaDe() } }))
  return cita
}
