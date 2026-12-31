import { LIBRO } from '../datos/libros.js'
import { CITA } from '../datos/citas.js'
import { historiaDe } from '../datos/historias.js'

export function leerRef(ref) {
  const [libro, cap, vs] = ref.split('.')
  const [desde, hasta = desde] = vs.split('-').map(Number)
  return { libro, cap: Number(cap), desde, hasta }
}

// Dónde quedó leyendo. Las citas, las pausas y las preguntas no son un lugar de la Biblia.
export function lugarDe({ tipo, ref }) {
  if (tipo !== 'verso') return null
  const { libro, cap, desde } = leerRef(ref)
  return { libro, cap, ver: desde }
}

export function nombreRef(ref) {
  const { libro, cap, desde, hasta } = leerRef(ref)
  return `${LIBRO[libro].nombre} ${cap}:${desde}${hasta > desde ? `-${hasta}` : ''}`
}

// Lo que llega de afuera (un enlace, un mensaje) puede venir dañado.
export function refValida(ref) {
  if (typeof ref !== 'string') return false
  if (Object.hasOwn(CITA, ref)) return true
  const m = ref.match(/^([A-Z0-9]{3})\.(\d{1,3})\.(\d{1,3})(?:-(\d{1,3}))?$/)
  if (!m || !Object.hasOwn(LIBRO, m[1])) return false
  const [cap, desde, hasta] = [+m[2], +m[3], +(m[4] ?? m[3])]
  return cap >= 1 && cap <= LIBRO[m[1]].capitulos && desde >= 1 && hasta >= desde && hasta - desde <= 5
}

export const tituloDe = (ref) => CITA[ref]?.autor ?? historiaDe(ref)?.titulo ?? nombreRef(ref)
