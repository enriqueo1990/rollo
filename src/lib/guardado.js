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
  guardar(({ corazones }) => {
    const { [ref]: tenia, ...resto } = corazones
    return { corazones: tenia && !forzar ? resto : { ...corazones, [ref]: tenia ?? Date.now() } }
  })
}
