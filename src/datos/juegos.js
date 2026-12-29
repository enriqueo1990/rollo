import { NIVELES, marcaDe } from './niveles.js'

// Invitar a jugar viaja como un mensaje común con un código, igual que los stickers: una app vieja muestra el código y no se rompe.
// Puede llevar el último camino que terminó quien invita: «:juego-camino-3:». Solo se cuenta: cada uno sigue por donde iba.
// El servidor reconoce los mismos códigos para decirlo bien en el aviso.
export const CAMINO = ':juego-camino:'
const CODIGO = /^:juego-camino(?:-([1-9]\d?))?:$/

// El nombre del juego al que invita un mensaje, o null.
export const juegoDe = (texto) => (CODIGO.test(texto ?? '') ? 'Camino a casa' : null)

// La invitación de esta persona, con lo que lleva jugado.
export const invitacionDe = (juego) => {
  const n = NIVELES.findLastIndex((x) => marcaDe(juego, x.id).llego > 0) + 1
  return n ? `:juego-camino-${n}:` : CAMINO
}

// Cómo lo cuenta el mensaje, dicho por quien invita. Sin avance, o con uno que esta versión no conoce, null.
export function avanceDe(texto) {
  const n = Number(CODIGO.exec(texto ?? '')?.[1] ?? 0)
  if (!NIVELES[n - 1]) return null
  return n === NIVELES.length ? 'Ya crucé los diez caminos. ¿Me alcanzas?' : `Llegué al final del camino ${n}, «${NIVELES[n - 1].nombre}». ¿Me alcanzas?`
}
