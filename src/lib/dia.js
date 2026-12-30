// El pasaje del día y el orden de Para ti.
import { TEMA } from '../datos/temas.js'
import { azar, barajar } from './azar.js'

const dos = (n) => String(n).padStart(2, '0')
export const fechaDe = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

// El mismo para todos sin preguntarle a nadie: sale de la fecha. Se usan los temas que le hablan a
// cualquiera; familia, iglesia y tentación quedan para quien los busca.
export const DEL_DIA = barajar([...new Set(['evangelio', 'ansiedad', 'esperanza', 'gracia', 'perdon', 'identidad', 'oracion', 'palabra', 'sufrimiento', 'gozo', 'sabiduria']
  .flatMap((id) => TEMA[id].refs))], azar(1909))

export function pasajeDelDia(fecha = fechaDe()) {
  const [a, m, d] = fecha.split('-').map(Number)
  return DEL_DIA[Math.floor(Date.UTC(a, m - 1, d) / 864e5) % DEL_DIA.length]
}

// Primero lo que nunca salió; después, lo que salió hace más tiempo.
export function ordenar(refs, vistos, r = Math.random) {
  const vuelta = refs.filter((x) => vistos[x]).sort((a, b) => (vistos[a] < vistos[b] ? -1 : vistos[a] > vistos[b] ? 1 : 0))
  return [...barajar(refs.filter((x) => !vistos[x]), r), ...vuelta]
}

// ¿Pasaron al menos `dias` desde esa fecha?
export const hace = (fecha, dias, hoy = new Date()) => !fecha || fecha <= fechaDe(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias))

const TOPE = 800
export function conVisto(vistos, ref, fecha = fechaDe()) {
  const { [ref]: _, ...resto } = vistos
  const claves = Object.keys(resto)
  if (claves.length >= TOPE) delete resto[claves[0]]
  return { ...resto, [ref]: fecha }
}

// Respuestas al pasaje de hoy que no vi. Solo cuentan si ya respondí: a quien no, no se lo apura con un número.
export const ecosNuevos = (eco, yo, visto) => (eco?.mio && eco.dia === fechaDe() ? Math.max(0, eco.quienes.length - (visto?.clave === `${yo?.usuario}|${eco.dia}` ? visto.n : 0)) : 0)
const TRES_DIAS = 3 * 86400
// Un pedido de oración sin abrir va primero unos días (`pideT` es de cuándo es). Después vuelve a su lugar, con su 🙏 a la vista.
export const urge = (c, ahora = Date.now() / 1000) => !!c.pide && (c.pideT ?? 0) > ahora - TRES_DIAS
