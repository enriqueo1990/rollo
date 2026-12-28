import { LIBRO } from '../datos/libros.js'

export function leerRef(ref) {
  const [libro, cap, vs] = ref.split('.')
  const [desde, hasta = desde] = vs.split('-').map(Number)
  return { libro, cap: Number(cap), desde, hasta }
}

export function nombreRef(ref) {
  const { libro, cap, desde, hasta } = leerRef(ref)
  return `${LIBRO[libro].nombre} ${cap}:${desde}${hasta > desde ? `-${hasta}` : ''}`
}
