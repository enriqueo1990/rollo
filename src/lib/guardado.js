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
  notasDe: {}, // "@usuario" → notas de quien salió de su cuenta; vuelven cuando entra
  capitulos: {}, // "JHN.3" → true
  lugar: { libro: 'JHN', cap: 1, ver: 1 },
  aprendio: false,
  historias: {}, // usuario → t del último versículo de hoy que se le vio
  vistos: {}, // ref → último día que salió en Para ti
  diaVisto: null, // último pasaje del día que se mostró
  juntos: null, // { id, libro, cap, nombre }: capítulo de una lectura de a dos que se está leyendo
  lado: false, // ya sabe que deslizar de lado pasa al siguiente pasaje
  instalar: 0, // última vez que se ofreció instalarla
  invita: null, // { de, ref? }: llegó por el enlace de alguien y todavía no conectaron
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

// Cambia de quién es lo que se ve en este dispositivo (null: nadie). Lo escrito sin cuenta
// pasa a la primera que entra; lo de otra persona se aparta y nunca se mezcla.
export function cambiarDueño({ dueño, corazones, notas, notasDe }, nuevo) {
  const apartadas = { ...notasDe }
  if (dueño) apartadas[`@${dueño}`] = notas
  let mias = dueño ? {} : notas
  if (nuevo) {
    const { [`@${nuevo}`]: suyas = {} } = apartadas
    delete apartadas[`@${nuevo}`]
    mias = { ...mias }
    for (const [ref, nota] of Object.entries(suyas)) mias[ref] = mias[ref] && mias[ref] !== nota ? `${nota}\n\n${mias[ref]}` : nota
  }
  const guardados = dueño ? {} : corazones
  return {
    dueño: nuevo, notas: mias, notasDe: apartadas, corazones: guardados, quitados: {},
    pendientes: Object.fromEntries(Object.keys(guardados).map((r) => [r, true])),
  }
}
