// Se carga dentro del service worker. Arma cada aviso con el versículo y lo abre donde corresponde.
const abiertas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })
const aTiempo = (p, ms) => Promise.race([p, new Promise((_, mal) => setTimeout(mal, ms))])
const json = async (ruta) => {
  const r = (await caches.match(ruta, { ignoreSearch: true })) ?? (await fetch(ruta))
  if (!r.ok) throw new Error(ruta)
  return r.json()
}
const corto = (t, n) => (t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[\s,;:.]+$/, '')}…`)

// Nombre y texto de un pasaje, y su imagen si tiene página propia.
const SIN_TEXTO = ['nvi', 'ntv', 'nbla'] // tienen derechos: en un aviso va solo la cita
async function pasaje(ref, version) {
  const v = version === 'rv1909' ? version : 'nbv'
  const { libros, citas, paginas, historias } = await json('avisos.json')
  const historia = ref.match(/^historia:(.+)$/)?.[1]
  if (historia) return historias[historia] ? { nombre: `la historia «${historias[historia]}»`, image: `historias/${historia}.webp` } : { nombre: 'una historia' }
  const base = `p/${ref.replace(':', '-')}/`
  if (citas[ref]) return { nombre: citas[ref][0], texto: citas[ref][1], image: `${base}imagen.jpg` }
  const [libro, cap, versos] = ref.split('.')
  if (SIN_TEXTO.includes(version)) return { nombre: `${libros[libro]} ${cap}:${versos}` }
  const [desde, hasta = desde] = versos.split('-')
  const versiculos = (await json(`biblia/${v}/${libro}.json`))[cap - 1]
  let i = desde - 1
  while (versiculos[i] === 0) i-- // unido al anterior
  const texto = versiculos.slice(i, +hasta).filter(Boolean).join(' ')
  return { nombre: `${libros[libro]} ${cap}:${versos}`, texto, image: paginas.includes(ref) ? `${base}${v === 'rv1909' ? '' : `${v}/`}imagen.jpg` : undefined }
}

function delDia(dias) {
  const d = new Date()
  return dias[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % dias.length]
}

async function armar(a) {
  let { titulo = 'Rollo Biblia', texto = 'Tienes un mensaje nuevo' } = a
  let image
  try {
    const ref = a.dia ? delDia((await json('avisos.json')).dias) : a.ref
    if (ref) {
      const p = await aTiempo(pasaje(ref, a.version), 4000)
      image = p.image
      if (a.dia) { titulo = `Pasaje de hoy: ${p.nombre}`; texto = p.texto ? corto(p.texto, 220) : 'Ábrelo en Rollo Biblia' } else {
        texto = [`${texto} ${p.nombre}`, a.dice && corto(a.dice, 160), p.texto && `«${corto(p.texto, 150)}»`].filter(Boolean).join('\n')
      }
    } else if (a.dice) texto = a.solo ? corto(a.dice, 220) : `${texto}: ${corto(a.dice, 180)}`
  } catch { if (a.dia) { titulo = 'Pasaje de hoy'; texto = 'Ya está el de hoy' } }
  const tag = a.dia ? 'dia' : a.eco ? 'eco' : a.hoy ? `hoy-${a.hoy}` : a.grupo ? `grupo-${a.grupo}` : a.con ? `chat-${a.con}` : a.lista ? 'invitaciones' : 'rollo'
  return [titulo, { body: texto, image, icon: 'icono-192.png', lang: 'es', tag, renotify: true, data: { con: a.con, hoy: a.hoy, dia: a.dia, mia: a.mia, eco: a.eco, lista: a.lista, grupo: a.grupo } }]
}

const esSafari = () => !/Chrome|Firefox/.test(self.navigator.userAgent)
let serie = 0

// Lo que la misma persona escribió y sigue sin abrirse va en un solo aviso, con lo último al final.
async function juntar([titulo, o]) {
  if (!/^(chat|grupo)-/.test(o.tag)) return [titulo, o]
  // El iPhone puede dejar a la vista el aviso anterior aunque lleven la misma etiqueta (WebKit 258922): juntos se
  // repetirían. Cada mensaje va en el suyo, con etiqueta propia. src/lib/avisos.js los cierra por lo que va antes de «~».
  if (esSafari()) return [titulo, { ...o, tag: `${o.tag}~${Date.now()}-${++serie}` }]
  const linea = corto(o.body.replace(/\s*\n\s*/g, ' '), 120)
  const [antes] = await self.registration.getNotifications({ tag: o.tag }).catch(() => [])
  const { lineas = [], cuantos = 0 } = antes?.data ?? {}
  const todas = [...lineas, linea].slice(-5)
  const n = cuantos + 1
  // Sin permiso para mostrar lo escrito, todas dicen lo mismo: alcanza con una.
  const distintas = todas.filter((l, i) => l !== todas[i - 1])
  return [n > 1 ? `${titulo} (${n})` : titulo, { ...o, body: n > 1 ? distintas.join('\n') : o.body, data: { ...o.data, lineas: todas, cuantos: n } }]
}
// De a uno: dos avisos a la vez leerían el mismo anterior y uno se perdería.
let turno = Promise.resolve()
const mostrar = (a) => (turno = turno.catch(() => {}).then(async () => self.registration.showNotification(...await juntar(await armar(a)))))

self.addEventListener('push', (e) => e.waitUntil((async () => {
  let a = {}
  try { a = e.data.json() } catch { /* aviso sin datos */ }
  const ventanas = await abiertas()
  ventanas.forEach((v) => v.postMessage({ refrescar: true }))
  if (a.nuevos) self.navigator.setAppBadge?.(a.nuevos)?.catch(() => {})
  // Con Rollo a la vista basta el número en Mensajes. Safari exige mostrar siempre algo.
  if (!esSafari() && ventanas.some((v) => v.visibilityState === 'visible')) return
  await mostrar(a)
})()))

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { con, hoy, dia, mia, eco, lista, grupo } = e.notification.data ?? {}
  e.waitUntil((async () => {
    const [v] = await abiertas()
    if (!v) return self.clients.openWindow(dia ? './#dia' : eco ? './#eco' : mia ? `./#mia=${mia}` : hoy ? `./#hoy=${hoy}` : grupo ? `./#grupo=${grupo}` : con ? `./#con=${con}` : lista ? './#mensajes' : './')
    await v.focus()
    v.postMessage({ con, hoy, dia, mia, eco, lista, grupo })
  })())
})

// Las versiones anteriores a src/lib/actualizar.js no saben recargarse solas: la primera vez se hace desde aquí.
// La marca queda en el teléfono, y desde entonces cada página elige su momento.
const SOLA = 'rollo-se-actualiza'
let reemplaza = false
self.addEventListener('install', () => { reemplaza = !!self.registration.active })
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  if (await caches.has(SOLA)) return
  await caches.open(SOLA)
  if (!reemplaza) return
  await self.clients.claim()
  const base = new URL(self.registration.scope).pathname
  for (const v of await self.clients.matchAll({ type: 'window' })) {
    const u = new URL(v.url)
    if (u.pathname !== base && u.pathname !== `${base}index.html`) continue
    // Sin esperarla: la página nueva no carga hasta que esto termine. «?nueva» obliga a recargar aunque haya un #.
    v.navigate(`${base}?nueva${u.hash}`).catch(() => {})
  }
})()))
