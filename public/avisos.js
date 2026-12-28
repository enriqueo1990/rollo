// Se carga dentro del service worker. Muestra los avisos y abre la conversación al tocarlos.
const abiertas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

self.addEventListener('push', (e) => e.waitUntil((async () => {
  let a = {}
  try { a = e.data.json() } catch { /* aviso sin datos */ }
  const ventanas = await abiertas()
  ventanas.forEach((v) => v.postMessage({ refrescar: true }))
  if (a.nuevos) self.navigator.setAppBadge?.(a.nuevos)?.catch(() => {})
  // Con Rollo a la vista basta el número en Mensajes. Safari exige mostrar siempre algo.
  const safari = !/Chrome|Firefox/.test(self.navigator.userAgent)
  if (!safari && ventanas.some((v) => v.visibilityState === 'visible')) return
  await self.registration.showNotification(a.titulo || 'Rollo', {
    body: a.texto || 'Tienes un mensaje nuevo', icon: 'icono-192.png', lang: 'es',
    ...(a.con && { tag: `chat-${a.con}`, renotify: true }), data: { con: a.con },
  })
})()))

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { con } = e.notification.data ?? {}
  e.waitUntil((async () => {
    const [v] = await abiertas()
    if (!v) return self.clients.openWindow(con ? `./#con=${con}` : './')
    await v.focus()
    v.postMessage({ con })
  })())
})
