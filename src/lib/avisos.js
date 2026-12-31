// Avisos al teléfono. El service worker (public/avisos.js) los muestra.
import { pedir } from './api.js'
import { leer, guardar } from './guardado.js'
import { conviene, ofrecido } from './ofrecer.js'
import { enLaApp } from './instalacion.js'

const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const esApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const suscripcion = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()

// La app de iPhone (ios/Rollo/Avisos.swift) pide el permiso y recibe los avisos ella misma.
const app = (accion, datos) => window.webkit.messageHandlers.rollo.postMessage({ accion, ...datos })
const conApp = () => enLaApp() && !!window.webkit?.messageHandlers?.rollo
const segunApp = async ({ permiso, destino }) => {
  if (permiso !== 'activos') return { estado: permiso }
  const { detalle, hora } = await pedir('recibirAvisos', { destino, version: leer().version })
  return { estado: 'activos', detalle: !!detalle, hora }
}

let llave // se pide antes del toque: iOS solo deja pedir permiso justo al tocar
const pedirLlave = () => { llave ??= pedir('llaveAvisos').then((r) => r.llave); llave.catch(() => { llave = undefined }); return llave }

// Devuelve cómo los quiere este dispositivo: si muestran el mensaje, y a qué hora el pasaje de hoy.
const registrar = async (s) => {
  const { endpoint, keys } = s.toJSON()
  const { detalle, hora } = await pedir('recibirAvisos', { destino: endpoint, publica: keys.p256dh, secreto: keys.auth, version: leer().version })
  return { estado: 'activos', detalle: !!detalle, hora }
}
export const preferirAvisos = async ({ detalle, hora }) => {
  await pedir('preferirAvisos', { detalle, hora, zona: Intl.DateTimeFormat().resolvedOptions().timeZone })
  return { estado: 'activos', detalle, hora }
}

export async function estadoAvisos() {
  if (enLaApp()) return conApp() && (await pedir('llaveAvisos')).apple ? segunApp(await app('estado')) : { estado: 'no' }
  if (!puede()) return esApple() && !navigator.standalone ? { estado: 'instalar' } : { estado: 'no' }
  if (Notification.permission === 'denied') return { estado: 'bloqueados' }
  const s = Notification.permission === 'granted' && await suscripcion()
  if (!s) { pedirLlave().catch(() => {}); return { estado: 'apagados' } }
  // Con otra llave no llegaría nada: hay que activarlos de nuevo.
  const suya = s.options.applicationServerKey
  if (suya && btoa(String.fromCharCode(...new Uint8Array(suya))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== await pedirLlave()) {
    await s.unsubscribe()
    return { estado: 'apagados' }
  }
  return registrar(s) // por si el servidor la perdió
}

// Una sola vez por visita, aunque se recargue la página.
const VISITA = 'rollo-avisos'
const yaEnEstaVisita = (usuario) => { try { return sessionStorage.getItem(VISITA) === usuario } catch { return false } }

// Si es buen momento para ofrecerlos, lo anota y devuelve en qué estado están; si no, null.
export async function ofrecerAvisos(usuario, momentos) {
  // Quien había dicho «Ahora no» sin fecha: las dos semanas cuentan desde hoy.
  if (leer().avisosNo) guardar(({ avisosOfrecidos: o }) => ({ avisosNo: false, avisosOfrecidos: { ...o, [usuario]: { n: 1, t: Date.now(), no: Date.now() } } }))
  const cual = () => !yaEnEstaVisita(usuario) && momentos.find((m) => conviene(leer().avisosOfrecidos[usuario], m, Date.now()))
  if (!cual()) return null
  const { estado } = await estadoAvisos()
  const momento = cual()
  if (!momento || !['apagados', 'instalar', 'bloqueados'].includes(estado)) return null
  try { sessionStorage.setItem(VISITA, usuario) } catch { /* sin permiso para guardar */ }
  guardar(({ avisosOfrecidos: o }) => ({ avisosOfrecidos: { ...o, [usuario]: ofrecido(o[usuario], momento, Date.now()) }, ...(estado === 'instalar' && { instalar: Date.now() }) }))
  return { estado, momento }
}
export const ahoraNo = (usuario) => guardar(({ avisosOfrecidos: o }) => ({ avisosOfrecidos: { ...o, [usuario]: { ...o[usuario], no: Date.now() } } }))

export async function activarAvisos() {
  if (conApp()) return segunApp(await app('activar'))
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return { estado: permiso === 'denied' ? 'bloqueados' : 'apagados' }
  const applicationServerKey = await pedirLlave()
  const { pushManager } = await navigator.serviceWorker.ready
  let s
  try {
    await (await pushManager.getSubscription())?.unsubscribe()
    // Sin conexión con el servicio de avisos, el navegador puede quedarse esperando para siempre.
    s = await Promise.race([
      pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }),
      new Promise((_, mal) => setTimeout(mal, 20000)),
    ])
  } catch { throw new Error('No se pudieron activar los avisos. Prueba en un momento') }
  return registrar(s)
}

export async function quitarSuscripcion() {
  if (conApp()) await app('apagar').catch(() => {})
  if (puede()) await suscripcion().then((s) => s?.unsubscribe()).catch(() => {})
}
export async function desactivarAvisos() {
  await quitarSuscripcion()
  await pedir('quitarAvisos')
  return estadoAvisos()
}

// Al leer una conversación, sus avisos ya no hacen falta. En iPhone hay uno por mensaje: «chat-ana~1», «chat-ana~2».
export async function limpiarAviso(con) {
  const suya = con[0] === '#' ? `grupo-${con.slice(1)}` : `chat-${con}`
  if (conApp()) app('limpiar', { hilo: suya }).catch(() => {})
  try {
    const r = await navigator.serviceWorker?.getRegistration()
    for (const n of (await r?.getNotifications()) ?? []) if (n.tag?.split('~')[0] === suya) n.close()
  } catch { /* sin avisos */ }
}

// El número sobre el ícono.
export function ponerNumero(n) {
  if (conApp()) app('numero', { n }).catch(() => {})
  else (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {})
}

// Avisa cuando llega uno con Rollo abierta ({ refrescar }) o cuando se toca ({ con, hoy, dia, mia, eco, lista, grupo }).
export function oirAvisos(alLlegar) {
  const web = (e) => alLlegar(e.data ?? {})
  const nativo = (e) => alLlegar(e.detail)
  navigator.serviceWorker?.addEventListener('message', web)
  addEventListener('rollo-aviso', nativo)
  return () => {
    navigator.serviceWorker?.removeEventListener('message', web)
    removeEventListener('rollo-aviso', nativo)
  }
}
// El que se tocó para abrir la app: ella lo guarda hasta que Rollo termina de cargar.
export const avisoTocado = async () => (conApp() ? app('tocado').catch(() => null) : null)
