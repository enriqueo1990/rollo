// Qué paleta y qué paisaje lleva cada tarjeta.
import { hash } from './azar.js'
import { NOMBRES_MOTIVO, motivoDe } from './arte.js'
import { PALETAS } from './paletas.js'
import { escenaDe } from '../datos/escenas.js'

// Las citas van sobre papel blanco: de un vistazo se nota que no son Escritura.
const EN_BLANCO = [0, 1, 4, 7, 8].map((i) => ({ ...PALETAS[i], campo: '#ffffff', tinta: PALETAS[i].hondo }))

// La paleta de una persona es siempre la misma: su inicial, su perfil, su chat.
export const paletaDe = (usuario) => PALETAS[hash(usuario ?? '') % PALETAS.length]

// El paisaje que pide el pasaje: el del mapa o, si no está, el de sus palabras. Puede no haber ninguno.
export const motivoPara = (ref, texto) => (ref && escenaDe(ref)) ?? (texto ? motivoDe(texto) : undefined)

const modulo = (n, m) => ((n % m) + m) % m

export function aspecto(u, s) {
  const n = u.base + s
  return {
    paleta: u.tipo === 'cita' ? EN_BLANCO[modulo(n * 3, EN_BLANCO.length)] : PALETAS[modulo(n * 3, PALETAS.length)],
    motivo: (s === 0 && u.motivo) || NOMBRES_MOTIVO[modulo(n * 5, NOMBRES_MOTIVO.length)],
    semilla: u.semilla + s * 7919,
  }
}

// Fuera del rollo no hay posición: el aspecto sale de la propia referencia.
export function aspectoDe(ref, texto) {
  const h = hash(ref)
  const paletas = ref.startsWith('cita:') ? EN_BLANCO : PALETAS
  return { paleta: paletas[h % paletas.length], motivo: motivoPara(ref, texto) ?? NOMBRES_MOTIVO[h % NOMBRES_MOTIVO.length], semilla: h }
}

// La receta de una tarjeta, para mandarla en un mensaje: el otro teléfono la dibuja igual.
const paletasDe = (ref) => (ref.startsWith('cita:') ? EN_BLANCO : PALETAS)
export const aReceta = (ref, { paleta, motivo, semilla }, version) =>
  `${Math.max(0, paletasDe(ref).indexOf(paleta))}.${motivo}.${semilla}.${version}`

export function deReceta(ref, receta, texto) {
  const [p, motivo, semilla, version] = receta?.split('.') ?? []
  const paleta = paletasDe(ref)[p]
  if (!paleta || !NOMBRES_MOTIVO.includes(motivo)) return aspectoDe(ref, texto)
  return { paleta, motivo, semilla: Number(semilla), version }
}
