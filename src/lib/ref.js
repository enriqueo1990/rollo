import { LIBRO } from '../datos/libros.js'
import { CITA } from '../datos/citas.js'

export function leerRef(ref) {
  const [libro, cap, vs] = ref.split('.')
  const [desde, hasta = desde] = vs.split('-').map(Number)
  return { libro, cap: Number(cap), desde, hasta }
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

export const tituloDe = (ref) => CITA[ref]?.autor ?? nombreRef(ref)
