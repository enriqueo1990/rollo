import { useSyncExternalStore } from 'react'

const CLAVE = 'rollo'
const INICIAL = {
  version: 'rv1909',
  modo: 'revelar', // o 'completo'
  letra: 1,
  citas: true, // una cita breve cada cinco pasajes de Para ti
  temas: [],
  corazones: {}, // ref (o id de cita) → fecha
  notas: {}, // ref → texto
  quitados: {}, // ref → fecha en que se quitó; hace falta para avisar a los otros dispositivos
  pendientes: {}, // ref → true: falta subirlo a la cuenta
  dueño: null, // la cuenta a la que pertenece lo guardado
  capitulos: {}, // "JHN.3" → true
  lugar: { libro: 'JHN', cap: 1, ver: 1 },
  aprendio: false,
  gestos: false, // ya respondió deslizando o puso un corazón
}

let estado = INICIAL
try {
  estado = { ...INICIAL, ...JSON.parse(localStorage.getItem(CLAVE)) }
} catch { /* almacenamiento bloqueado o dañado: se empieza de cero */ }

const oyentes = new Set()

export function guardar(cambio) {
  estado = { ...estado, ...(typeof cambio === 'function' ? cambio(estado) : cambio) }
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)) } catch { /* sin espacio: vive en memoria */ }
  oyentes.forEach((o) => o())
}

export const leer = () => estado
export const useGuardado = () =>
  useSyncExternalStore((o) => { oyentes.add(o); return () => oyentes.delete(o) }, leer)

export function alternarCorazon(ref, forzar) {
  guardar(({ corazones, quitados, pendientes }) => {
    const { [ref]: tenia, ...resto } = corazones
    if (tenia && forzar) return {}
    // Siempre más nuevo que lo anterior, aunque el reloj del dispositivo atrase.
    const t = Math.max(Date.now(), (tenia ?? quitados[ref] ?? 0) + 1)
    const { [ref]: _, ...otros } = quitados
    return {
      corazones: tenia ? resto : { ...corazones, [ref]: t },
      quitados: tenia ? { ...quitados, [ref]: t } : otros,
      pendientes: { ...pendientes, [ref]: true },
    }
  })
}
