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

// «hace 5 min», «hace 3 h», «ayer», «hace 4 días». `t` en segundos.
export function haceCuanto(t, ahora = Date.now()) {
  const min = Math.max(1, Math.round((ahora / 1000 - t) / 60))
  if (min < 60) return `hace ${min} min`
  if (min < 24 * 60) return `hace ${Math.round(min / 60)} h`
  const dias = Math.round(min / 1440)
  return dias < 2 ? 'ayer' : `hace ${dias} días`
}

const TOPE = 800
export function conVisto(vistos, ref, fecha = fechaDe()) {
  const { [ref]: _, ...resto } = vistos
  const claves = Object.keys(resto)
  if (claves.length >= TOPE) delete resto[claves[0]]
  return { ...resto, [ref]: fecha }
}
