// Qué paleta y qué paisaje lleva cada tarjeta.
import { hash } from './azar.js'
import { NOMBRES_MOTIVO, motivoDe } from './arte.js'
import { marcar } from './capas.js'
import { PALETAS, colorElegido } from './paletas.js'
import { escenaDe } from '../datos/escenas.js'
import { aTexto, deTexto, frasesATexto, frasesDe } from './adornos.js'

// Las citas van sobre papel blanco: de un vistazo se nota que no son Escritura.
const EN_BLANCO = [0, 1, 4, 7, 8].map((i) => ({ ...PALETAS[i], campo: '#ffffff', tinta: PALETAS[i].hondo }))

// La paleta de una persona es la misma en su inicial, su perfil y su chat: la que eligió o, si no, la que le toca por su usuario.
export const colorDe = (usuario, color) => color ?? colorElegido(usuario) ?? hash(usuario ?? '') % PALETAS.length
export const paletaDe = (usuario, color) => PALETAS[colorDe(usuario, color)]

// Sus burbujas llevan letra blanca: el color de su círculo o, si es claro, el oscuro de la misma paleta.
const brillo = (c) => [1, 3, 5].reduce((s, i, n) => s + parseInt(c.slice(i, i + 2), 16) * [.3, .59, .11][n], 0)
export const burbujaDe = (usuario, color) => { const p = paletaDe(usuario, color); return brillo(p.campo) < 110 ? p.campo : p.hondo }

// El paisaje que pide el pasaje: el del mapa o, si no está, el de sus palabras. Puede no haber ninguno.
export const motivoPara = (ref, texto) => (ref && escenaDe(ref)) ?? (texto ? motivoDe(texto) : undefined)

const modulo = (n, m) => ((n % m) + m) % m

// El festejo de la racha tiene su propio fondo, siempre el mismo: de noche, con la luz de la lámpara.
const RACHA = { campo: '#0c2238', tinta: '#fff6e3', a: '#ffc64a', b: '#ff7a59', c: '#8fdde0', hondo: '#071523' }

export function aspecto(u, s) {
  const n = u.base + s
  const motivo = ((s === 0 || u.historia) && u.motivo) || NOMBRES_MOTIVO[modulo(n * 5, NOMBRES_MOTIVO.length)]
  return {
    motivo,
    paleta: u.tipo === 'fin' ? RACHA : u.tipo === 'cita' ? EN_BLANCO[modulo(n * 3, EN_BLANCO.length)] : PALETAS[u.color ?? modulo(n * 3, PALETAS.length)],
    // El mismo pasaje se ve distinto cada vez que pasa; la receta guarda cuál le tocó.
    semilla: marcar(u.semilla + n * 7919),
  }
}

// Fuera del rollo no hay posición: el aspecto sale de la propia referencia.
export function aspectoDe(ref, texto) {
  const h = hash(ref)
  const paletas = ref.startsWith('cita:') ? EN_BLANCO : PALETAS
  const motivo = motivoPara(ref, texto) ?? NOMBRES_MOTIVO[h % NOMBRES_MOTIVO.length]
  return { paleta: paletas[h % paletas.length], motivo, semilla: marcar(h) }
}

// La receta de una tarjeta, para mandarla en un mensaje: el otro teléfono la dibuja igual.
export const paletasDe = (ref) => (ref.startsWith('cita:') ? EN_BLANCO : PALETAS)
export const aReceta = (ref, { paleta, motivo, semilla, adornos, frases }, version) =>
  `${Math.max(0, paletasDe(ref).indexOf(paleta))}.${motivo}.${semilla}.${version}${adornos?.length ? `.${aTexto(adornos)}${frasesATexto(frases)}` : ''}`

export function deReceta(ref, receta, texto) {
  const [p, motivo, semilla, version, pegado, ...propias] = receta?.split('.') ?? []
  const paleta = paletasDe(ref)[p]
  if (!paleta || !NOMBRES_MOTIVO.includes(motivo)) return aspectoDe(ref, texto)
  const frases = frasesDe(propias)
  const adornos = deTexto(pegado, frases)
  return { paleta, motivo, semilla: Number(semilla), version, ...(adornos.length && { adornos }), ...(frases.length && { frases }) }
}
