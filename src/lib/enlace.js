// Los enlaces que se comparten.
//   /p/PSA.23.1/vbl/?de=ana   pasajes de los temas, muy conocidos y citas: tienen página propia con vista previa (scripts/paginas.mjs)
//   /#p=GEN.5.1&v=vbl&de=ana  cualquier otro versículo
//   /#de=ana                  invitación
// "de" solo dice quién lo comparte: no da ningún permiso, y cualquiera podría escribirlo a mano.
import { refValida } from './ref.js'
import { TEMAS, PRIMERO } from '../datos/temas.js'
import { CITA } from '../datos/citas.js'
import { CONOCIDOS } from '../datos/conocidos.js'

export const CON_PAGINA = new Set([PRIMERO, ...TEMAS.flatMap((t) => t.refs), ...CONOCIDOS])
const USUARIO = /^[a-z0-9._]{3,20}$/

export function rutaDe(ref, version) {
  if (Object.hasOwn(CITA, ref)) return `p/${ref.replace(':', '-')}/`
  return CON_PAGINA.has(ref) ? `p/${ref}/${version === 'rv1909' ? '' : `${version}/`}` : null
}

export function enlaceA(ref, version, de, base = location.origin, paginas = !import.meta.env?.DEV) {
  const ruta = paginas && rutaDe(ref, version)
  if (ruta) return `${base}/${ruta}${de ? `?de=${de}` : ''}`
  return `${base}/#p=${ref}&v=${version}${de ? `&de=${de}` : ''}`
}

export const invitacionDe = (usuario, base = location.origin) => `${base}/#de=${usuario}`

export function leerEnlace(hash) {
  const d = new URLSearchParams(hash.slice(1))
  const [ref, version, de] = [d.get('p'), d.get('v'), d.get('de')]
  const quien = USUARIO.test(de ?? '') ? de : undefined
  if (ref === null) return quien ? { de: quien } : null
  if (!refValida(ref)) return null
  return { ref, version: /^[a-z0-9]{2,10}$/.test(version ?? '') ? version : undefined, de: quien }
}
