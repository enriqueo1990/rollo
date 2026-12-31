// Los stickers que más usa cada persona salen primero. Cada uso suma uno y a los 14 días vale la mitad:
// el que dejó de usar baja solo.
import { guardar, leer } from './guardado.js'

const MITAD = 14 * 864e5
const peso = (u, t) => (u ? u.n * 0.5 ** (Math.max(0, t - u.t) / MITAD) : 0)
export const conUso = (usados, clave, t = Date.now()) => ({ ...usados, [clave]: { n: peso(usados[clave], t) + 1, t } })
// Los que nunca usó quedan en el orden de la lista.
export const porUso = (lista, claveDe, usados, t = Date.now()) =>
  lista.map((x, i) => ({ x, i, p: peso(usados[claveDe(x)], t) })).sort((a, b) => b.p - a.p || a.i - b.i).map(({ x }) => x)

export const usarSticker = (clave) => guardar(({ stickers }) => ({ stickers: conUso(stickers, clave) }))
export const misStickers = (lista, claveDe) => porUso(lista, claveDe, leer().stickers)
