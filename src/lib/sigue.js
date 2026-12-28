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
