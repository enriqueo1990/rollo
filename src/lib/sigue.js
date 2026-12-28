// Los temas que sigue y por dónde va leyendo, para llevarlos de un dispositivo a otro.
import { refValida } from './ref.js'
import { TEMA } from '../datos/temas.js'

// Lo de antes de que esto existiera viaja con la fecha más vieja.
export const loMio = ({ temas, temasT, lugar, lugarT, leyo }) => ({
  ...((temasT || temas.length) && { temas: { v: temas, t: temasT || 1 } }),
  ...(leyo && { lugar: { v: lugar, t: lugarT || 1 } }), // solo asomarse no cuenta
})
export function mezclarSigue({ temasT, lugarT }, { temas, lugar } = {}) {
  const l = lugar?.v
  return {
    ...(temas?.t > temasT && { temas: temas.v.filter((id) => Object.hasOwn(TEMA, id)), temasT: temas.t }),
    ...(lugar?.t > lugarT && refValida(`${l.libro}.${l.cap}.${l.ver}`) && { lugar: l, lugarT: lugar.t, leyo: true, asoma: null }),
  }
}

export const porSubir = ({ capitulos, capPend }) => Object.keys(capPend ?? capitulos)
// Se suman; lo que se leyó mientras viajaba el pedido sigue pendiente.
export function mezclarLeidos({ capitulos, capPend }, enviados, todos) {
  if (!todos) return {}
  const c = { ...capitulos }
  for (const x of todos) if (refValida(`${x}.1`)) c[x] = true
  const ya = new Set(enviados)
  return { capitulos: c, capPend: Object.fromEntries(porSubir({ capitulos, capPend }).filter((x) => !ya.has(x)).map((x) => [x, true])) }
}
