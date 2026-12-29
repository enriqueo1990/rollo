// Cuenta y mensajes. El servidor es servidor/publico/index.php.
import { crearSalida } from './salida.js'
import { useSyncExternalStore } from 'react'
import { quitarSuscripcion } from './avisos.js'
import { fechaDe, pasajeDelDia } from './dia.js'
import { anotarColores } from './paletas.js'

const URL_API = import.meta.env.VITE_API ?? (import.meta.env.DEV ? 'http://localhost:5198/' : 'https://api.rollobiblia.com/')
const CLAVE = 'rollo-cuenta'

let estado = { token: null, yo: null, eco: null, chats: null, hoy: null, historias: [], lecturas: [] }
try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CLAVE)) } } catch { /* sin sesión */ }
anotarColores(estado.yo)
const oyentes = new Set()
// Las conversaciones abiertas en esta visita, para volver a ellas sin esperar. Solo en memoria, y se van con la cuenta.
export const charlas = new Map()
// Los mensajes que todavía están saliendo.
export const salida = crearSalida((...a) => pedir(...a))

function poner(cambio) {
  if ('token' in cambio) { charlas.clear(); salida.vaciar(); cambio = { eco: null, ...cambio } }
  estado = { ...estado, ...cambio }
  try { localStorage.setItem(CLAVE, JSON.stringify({ token: estado.token, yo: estado.yo })) } catch { /* vive en memoria */ }
  oyentes.forEach((o) => o())
}
export const cuenta = () => estado
export const useCuenta = () => useSyncExternalStore((o) => { oyentes.add(o); return () => oyentes.delete(o) }, () => estado)

export async function pedir(accion, datos) {
  const { token } = estado
  let r
  try {
    // Texto plano a propósito: así el navegador no hace una consulta previa por cada pedido.
    r = await fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ accion, token, ...datos }), signal: AbortSignal.timeout(15000) })
  } catch { throw new Error('No hay conexión. Prueba en un momento') }
  const salida = await r.json().catch(() => ({ error: 'Algo falló en el servidor. Prueba en un momento' }))
  if (r.status === 401 && token === estado.token) poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] })
  if (!r.ok) throw new Error(salida.error)
  anotarColores(salida)
  return salida
}

export const acceder = async (accion, datos) => { const { token, yo } = await pedir(accion, datos); poner({ token, yo, chats: null, hoy: null, historias: [], lecturas: [] }); refrescar() }
export const urlFoto = (id) => `${URL_API}?foto=${id}`
export const editarPerfil = async (datos) => { const { yo } = await pedir('editarPerfil', datos); poner({ yo }) }
export const perfilDe = (con) => pedir('perfilDe', { con })
export const mostrarGuardados = async (si) => { const { yo } = await pedir('mostrarGuardados', { si }); poner({ yo }) }
export const fijar = async (fijados) => { const { yo } = await pedir('fijar', { fijados }); poner({ yo }) }
export const aceptarTerminos = async () => { const { yo } = await pedir('aceptarTerminos'); poner({ yo }) }
export const contarSobre = async (datos) => { const { yo } = await pedir('sobre', datos); poner({ yo }) }
export const cambiarCorreo = async (datos) => { const { yo } = await pedir('cambiarCorreo', datos); poner({ yo }) }
// Las fotos de los amigos no quedan en el dispositivo de quien ya no está.
const olvidarFotos = () => globalThis.caches?.delete('fotos').catch(() => {})
export const salir = async () => { olvidarFotos(); await quitarSuscripcion(); await pedir('salir').catch(() => {}); poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] }) }
export const borrarCuenta = async (clave) => { olvidarFotos(); await pedir('borrarCuenta', { clave }); poner({ token: null, yo: null, chats: null, hoy: null, historias: [], lecturas: [] }) }

export async function refrescar() {
  const { token } = estado
  if (!token || document.hidden) return
  try {
    const dia = fechaDe()
    const { chats, yo, hoy, historias = [], lecturas = [], eco: de } = await pedir('chats', { dia, ref: pasajeDelDia(dia) })
    const eco = de ? { ...de, dia } : null
    // `yo` también viene: el perfil pudo cambiar en otro dispositivo.
    if (token === estado.token && JSON.stringify([chats, yo, hoy, historias, lecturas, eco]) !== JSON.stringify([estado.chats, estado.yo, estado.hoy, estado.historias, estado.lecturas, estado.eco])) poner({ chats, yo, hoy, historias, lecturas, eco })
  } catch { /* se reintenta en la próxima vuelta */ }
}
setInterval(refrescar, 45000)
document.addEventListener('visibilitychange', refrescar)
refrescar()

// Historias de amigos que todavía no vi. De cada uno se anota hasta cuál llegué.
export const sinVer = (c, vistas) => c.historias?.filter((h) => h.t > (vistas[c.usuario] ?? 0)) ?? []
export const porVer = (chats, vistas) => chats?.filter((c) => sinVer(c, vistas).length) ?? []
export const sinLeer = (chats) => chats?.reduce((n, c) => n + c.nuevos, 0) ?? 0
