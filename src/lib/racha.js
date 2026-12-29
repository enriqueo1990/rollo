// La racha: días seguidos en que se terminó al menos un capítulo. Se perdona un día por semana,
// y el de hoy no cuenta como falta hasta que termina.
import { fechaDe } from './dia.js'

export const METAS = [3, 7, 14, 30, 50, 100, 200, 365]
const atras = (fecha, i) => { const [a, m, d] = fecha.split('-').map(Number); return fechaDe(new Date(a, m - 1, d - i)) }

export const conDia = ({ dias, diasPend }, hoy = fechaDe()) => (dias[hoy] ? {} : { dias: { ...dias, [hoy]: true }, diasPend: diasPend && { ...diasPend, [hoy]: true } })

export function racha(dias, hoy = fechaDe()) {
  let n = 0, gracia = null
  for (let i = dias[hoy] ? 0 : 1; ; i++) {
    if (dias[atras(hoy, i)]) n++
    else if ((gracia === null || i - gracia >= 7) && dias[atras(hoy, i + 1)]) gracia = i
    else break
  }
  return { n, hoy: !!dias[hoy] }
}

export function mejor(dias) {
  let m = 0
  for (const d of Object.keys(dias)) if (!dias[atras(d, -1)]) m = Math.max(m, racha(dias, d).n) // solo donde termina una seguidilla
  return m
}

const LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
export const semana = (dias, hoy = fechaDe()) => Array.from({ length: 7 }, (_, k) => {
  const f = atras(hoy, 6 - k), [a, m, d] = f.split('-').map(Number)
  return { f, letra: LETRAS[new Date(a, m - 1, d).getDay()], leyo: !!dias[f], hoy: f === hoy }
})

// Para llevarlos a la cuenta: igual que los capítulos, solo se suman.
export const diasPorSubir = ({ dias, diasPend }) => Object.keys(diasPend ?? dias)
export function mezclarDias({ dias, diasPend }, enviados, todos) {
  if (!todos) return {}
  const c = { ...dias }
  for (const x of todos) if (/^\d{4}-\d\d-\d\d$/.test(x)) c[x] = true
  const ya = new Set(enviados)
  return { dias: c, diasPend: Object.fromEntries(diasPorSubir({ dias, diasPend }).filter((x) => !ya.has(x)).map((x) => [x, true])) }
}
