// …/#p=JHN.3.16&v=vbl abre ese pasaje. La versión es la que veía quien lo envió.
import { refValida } from './ref.js'

export const enlaceA = (ref, version, base = `${location.origin}${location.pathname}`) => `${base}#p=${ref}&v=${version}`

export function leerEnlace(hash) {
  const m = hash.match(/^#p=([^&]+)(?:&v=([a-z0-9]{2,10}))?$/)
  return m && refValida(m[1]) ? { ref: m[1], version: m[2] } : null
}
