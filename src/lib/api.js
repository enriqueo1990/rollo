// Cuenta y mensajes. El servidor es servidor/publico/index.php.
import { crearCaja, crearSalida } from './salida.js'
import { crearDisco } from './disco.js'
import { useSyncExternalStore } from 'react'
import { quitarSuscripcion } from './avisos.js'
import { fechaDe, pasajeDelDia } from './dia.js'
import { anotarColores } from './paletas.js'

export const URL_API = import.meta.env?.VITE_API ?? (import.meta.env?.DEV ? 'http://localhost:5198/' : 'https://api.rollobiblia.com/')
const CLAVE = 'rollo-cuenta'

let estado = { fallo: null, token: null, yo: null, eco: null, chats: null, grupos: null, hoy: null, historias: [], lecturas: [] }
const disco = crearDisco(CLAVE, () => ponerAlDia())
estado = { ...estado, ...disco.nuevo() }
anotarColores(estado.yo)
const oyentes = new Set()
// Las conversaciones abiertas en esta visita, para volver a ellas sin esperar. Solo en memoria, y se van con la cuenta.
export const charlas = new Map()
// Los mensajes que todavía están saliendo.
let cajon = null
try { cajon = crearCaja(localStorage) } catch { /* bloqueado: vive en memoria */ }
// Un grupo se nombra «#12», junto a los usuarios.
export const enviarA = (con, datos) => (con[0] === '#' ? pedir('enviarGrupo', { id: +con.slice(1), ...datos }) : pedir('enviar', { con, ...datos }))
export const salida = crearSalida((_, { con, ...datos }) => enviarA(con, datos), cajon)

// `fallo`: por qué no se pudieron traer las conversaciones la última vez. No se guardan en el dispositivo: sin red no hay qué mostrar.
const SIN_NADA = { fallo: null, chats: null, grupos: null, hoy: null, historias: [], lecturas: [], eco: null }
// En otra pestaña se entró, se salió o se cambió el perfil: esta sigue a la misma cuenta. Dice si cambió la sesión.
export function ponerAlDia() {
  const otro = disco.nuevo()
  if (!otro) return false
  const cambio = otro.token !== estado.token
  if (cambio) { charlas.clear(); salida.vaciar() }
  estado = { ...estado, ...(cambio && SIN_NADA), token: otro.token, yo: otro.yo }
  anotarColores(estado.yo)
  oyentes.forEach((o) => o())
  if (cambio && estado.yo) salida.cargar(estado.yo.usuario)
  if (cambio) refrescar()
  return cambio
}

function poner(cambio) {
  // Lo que llegó era para una sesión que otra pestaña ya cerró.
  if (!('token' in cambio) && ponerAlDia()) return
  if ('token' in cambio) { charlas.clear(); salida.vaciar(); cambio = { ...SIN_NADA, ...cambio } }
  estado = { ...estado, ...cambio }
  disco.escribir({ token: estado.token, yo: estado.yo })
  if ('token' in cambio && estado.yo) salida.cargar(estado.yo.usuario)
  oyentes.forEach((o) => o())
}
export const cuenta = () => estado
export const useCuenta = () => useSyncExternalStore((o) => { oyentes.add(o); return () => oyentes.delete(o) }, () => estado)

// Estos se repiten solos: cortarlos no pierde nada.
const SE_REPITE = ['chats', 'chat', 'chatGrupo', 'grupo', 'escribiendo', 'sincronizar', 'sincronizarNotas']
let enCurso = 0
export const enviando = () => enCurso > 0 || salida.pendiente()

export async function pedir(accion, datos) {
  if (SE_REPITE.includes(accion)) return hacerPedido(accion, datos)
  enCurso++
  try { return await hacerPedido(accion, datos) } finally { enCurso-- }
}

async function hacerPedido(accion, datos) {
  const { token } = estado
  let r
  try {
    // Texto plano a propósito: así el navegador no hace una consulta previa por cada pedido.
    r = await fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ accion, token, ...datos }), signal: AbortSignal.timeout(15000) })
  } catch { throw new Error('No hay conexión. Prueba en un momento') }
  const salida = await r.json().catch(() => ({ error: 'Algo falló en el servidor. Prueba en un momento' }))
  ponerAlDia() // si la sesión que venció ya se cambió en otra pestaña, la nueva no se toca
  if (r.status === 401 && token === estado.token) poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] })
  if (!r.ok) throw Object.assign(new Error(salida.error), { estado: r.status })
  // La respuesta es de una cuenta que ya no es la de aquí: no se mezcla con la nueva.
  if (token && token !== estado.token) throw new Error('Cambió la cuenta en este dispositivo. Prueba otra vez')
  anotarColores(salida)
  return salida
}

export const entrarCon = ({ token, yo }) => { poner({ token, yo, chats: null, hoy: null, historias: [], lecturas: [] }); refrescar() }
export const acceder = async (accion, datos) => entrarCon(await pedir(accion, datos))
export const urlFoto = (id) => `${URL_API}?foto=${id}`
export const editarPerfil = async (datos) => { const { yo } = await pedir('editarPerfil', datos); poner({ yo }) }
export const perfilDe = (con) => pedir('perfilDe', { con })
export const mostrarGuardados = async (si) => { const { yo } = await pedir('mostrarGuardados', { si }); poner({ yo }) }
export const mostrarVisto = async (si) => { const { yo } = await pedir('mostrarVisto', { si }); poner({ yo }) }
export const fijar = async (fijados) => { const { yo } = await pedir('fijar', { fijados }); poner({ yo }) }
export const aceptarTerminos = async () => { const { yo } = await pedir('aceptarTerminos'); poner({ yo }) }
export const contarSobre = async (datos) => { const { yo } = await pedir('sobre', datos); poner({ yo }) }
export const pedirConfirmacion = async () => { const { yo } = await pedir('pedirConfirmacion'); poner({ yo }) }
export const crearRescate = async (datos) => { const { codigo, yo } = await pedir('crearRescate', datos); poner({ yo }); return codigo }
export const cambiarCorreo = async (datos) => { const { yo } = await pedir('cambiarCorreo', datos); poner({ yo }) }
// Las fotos de los amigos no quedan en el dispositivo de quien ya no está.
const olvidarFotos = () => globalThis.caches?.delete('fotos').catch(() => {})
export const salir = async () => { olvidarFotos(); salida.olvidar(); await quitarSuscripcion(); await pedir('salir').catch(() => {}); poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] }) }
export const borrarCuenta = async (clave) => { olvidarFotos(); await pedir('borrarCuenta', { clave }); salida.olvidar(); poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] }) }

export async function refrescar() {
  const { token } = estado
  if (!token || document.hidden) return
  try {
    const dia = fechaDe()
    const { chats, grupos = null, yo, hoy, historias = [], lecturas = [], eco: de } = await pedir('chats', { dia, ref: pasajeDelDia(dia) })
    const eco = de ? { ...de, dia } : null
    // `yo` también viene: el perfil pudo cambiar en otro dispositivo.
    if (token === estado.token && JSON.stringify([chats, grupos, yo, hoy, historias, lecturas, eco]) !== JSON.stringify([estado.chats, estado.grupos, estado.yo, estado.hoy, estado.historias, estado.lecturas, estado.eco])) poner({ chats, grupos, yo, hoy, historias, lecturas, eco })
    if (token === estado.token && estado.fallo) poner({ fallo: null })
  } catch (x) {
    // Se reintenta en la próxima vuelta.
    const fallo = x.estado ? 'servidor' : 'red'
    if (token === estado.token && estado.fallo !== fallo) poner({ fallo })
  }
}
setInterval(refrescar, 45000)
document.addEventListener('visibilitychange', refrescar)
refrescar()
if (estado.yo) salida.cargar(estado.yo.usuario)
addEventListener('online', salida.insistir)
addEventListener('online', refrescar)
document.addEventListener('visibilitychange', () => { if (!document.hidden) salida.insistir() })

// Historias de amigos que todavía no vi. De cada uno se anota hasta cuál llegué.
export const sinVer = (c, vistas) => c.historias?.filter((h) => h.t > (vistas[c.usuario] ?? 0)) ?? []
export const porVer = (chats, vistas) => chats?.filter((c) => sinVer(c, vistas).length) ?? []
export const sinLeer = (chats, grupos) => [...chats ?? [], ...grupos ?? []].reduce((n, c) => n + (c.silencio ? 0 : c.nuevos), 0)
