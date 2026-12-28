// Avisos al teléfono. El service worker (public/avisos.js) los muestra.
import { pedir } from './api.js'

const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const esApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const suscripcion = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()

let llave // se pide antes del toque: iOS solo deja pedir permiso justo al tocar
const pedirLlave = () => { llave ??= pedir('llaveAvisos').then((r) => r.llave); llave.catch(() => { llave = undefined }); return llave }

const registrar = (s) => {
  const { endpoint, keys } = s.toJSON()
  return pedir('recibirAvisos', { destino: endpoint, publica: keys.p256dh, secreto: keys.auth })
}

export async function estadoAvisos() {
  if (!puede()) return esApple() && !navigator.standalone ? 'instalar' : 'no'
  if (Notification.permission === 'denied') return 'bloqueados'
  const s = Notification.permission === 'granted' && await suscripcion()
  if (!s) { pedirLlave().catch(() => {}); return 'apagados' }
  // Con otra llave no llegaría nada: hay que activarlos de nuevo.
  const suya = s.options.applicationServerKey
  if (suya && btoa(String.fromCharCode(...new Uint8Array(suya))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== await pedirLlave()) {
    await s.unsubscribe()
    return 'apagados'
  }
  await registrar(s) // por si el servidor la perdió
  return 'activos'
}

export async function activarAvisos() {
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return permiso === 'denied' ? 'bloqueados' : 'apagados'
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
  await registrar(s)
  return 'activos'
}

export async function quitarSuscripcion() {
  if (puede()) await suscripcion().then((s) => s?.unsubscribe()).catch(() => {})
}
export async function desactivarAvisos() {
  await quitarSuscripcion()
  await pedir('quitarAvisos')
  return estadoAvisos()
}

// Al leer una conversación, su aviso ya no hace falta.
export async function limpiarAviso(con) {
  try {
    const r = await navigator.serviceWorker?.getRegistration()
    for (const n of (await r?.getNotifications({ tag: `chat-${con}` })) ?? []) n.close()
  } catch { /* sin avisos */ }
}
