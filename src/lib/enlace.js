// Los enlaces que se comparten.
//   /p/PSA.23.1/nbv/?de=ana   pasajes de los temas, muy conocidos y citas: tienen página propia con vista previa (scripts/paginas.mjs)
//   /#p=GEN.5.1&v=nbv&de=ana  cualquier otro versículo
//   /#de=ana                  invitación; sin cuenta es la portada
//   /#de=ana&k=…              el QR que ana muestra en persona: conecta sin esperar, y dura minutos
// "de" solo dice quién lo comparte: no da ningún permiso, y cualquiera podría escribirlo a mano. "k" sí: por eso va solo en el QR.
import { refValida } from './ref.js'
import { esRemota } from './biblia.js'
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
  // Las versiones con derechos no tienen página propia: la vista previa muestra la inicial y el enlace abre en la que se envió.
  const ruta = paginas && rutaDe(ref, esRemota(version) ? 'nbv' : version)
  const datos = [ruta && esRemota(version) && !Object.hasOwn(CITA, ref) && `v=${version}`, de && `de=${de}`].filter(Boolean)
  if (ruta) return `${base}/${ruta}${datos.length ? `?${datos.join('&')}` : ''}`
  return `${base}/#p=${ref}&v=${version}${de ? `&de=${de}` : ''}`
}

export const invitacionDe = (usuario, base = location.origin) => `${base}/${usuario ? `#de=${usuario}` : ''}`

export const codigoDe = (usuario, codigo, base = location.origin) => `${invitacionDe(usuario, base)}&k=${codigo}`

export function leerEnlace(hash) {
  const d = new URLSearchParams(hash.slice(1))
  const [ref, version, de] = [d.get('p'), d.get('v'), d.get('de')]
  const quien = USUARIO.test(de ?? '') ? de : undefined
  const k = d.get('k')
  if (ref === null) return quien ? { de: quien, ...(/^[\w-]{22}$/.test(k ?? '') && { codigo: k }) } : null
  if (!refValida(ref)) return null
  return { ref, version: /^[a-z0-9]{2,10}$/.test(version ?? '') ? version : undefined, de: quien }
}
