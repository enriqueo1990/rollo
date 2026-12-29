// La versión nueva se pone sola, sin cerrar la app. El service worker la baja y toma el control; aquí se busca seguido
// y se recarga en un momento en que no se nota: al dejar la app, al volver a ella, o al abrirla antes del primer toque.
const VUELVE = 'rollo-vuelve'
const CADA = 30 * 60e3
const ESCRITO = 'textarea, input:is([type=text], [type=email], [type=password], :not([type]))'

let espera = false // hay una versión nueva puesta y esta página es la anterior
let tocada = false // ya se usó desde que está a la vista
let ultima = 0
let lugar = () => null
let enviando = () => false

// Una hoja abierta (el juego, el editor, una historia), algo escrito o un envío a medias se perderían.
const ocupada = () => enviando() || !!document.querySelector('dialog[open]')
  || [...document.querySelectorAll(ESCRITO)].some((c) => c.value.trim())

function recargar() {
  if (!espera || ocupada()) return
  espera = false
  try { sessionStorage.setItem(VUELVE, JSON.stringify(lugar())) } catch { /* sin espacio: abre en Inicio */ }
  location.reload()
}

async function buscar() {
  if (document.hidden || Date.now() - ultima < 60e3) return
  ultima = Date.now()
  try { await (await navigator.serviceWorker.getRegistration())?.update() } catch { /* sin conexión: otra vez será */ }
}

export function iniciarActualizacion() {
  // La marca que deja public/avisos.js al recargar una versión que todavía no sabía hacerlo sola.
  if (location.search === '?nueva') history.replaceState(null, '', location.pathname + location.hash)
  if (!('serviceWorker' in navigator)) return
  let habia = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habia) { habia = true; return } // la primera instalación: esta página ya es la nueva
    espera = true
    // Si llega con la app guardada, se recarga al volver: así no cuenta como leído lo que nadie vio.
    if (!document.hidden && !tocada) recargar()
  })
  for (const tipo of ['pointerdown', 'keydown']) addEventListener(tipo, () => { tocada = true }, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { tocada = false; recargar(); buscar() })
  addEventListener('online', buscar)
  setInterval(buscar, CADA)
}

// La app dice dónde está la persona y si hay algo saliendo, para volver al mismo lugar y no cortar un envío.
export const antesDeRecargar = (o) => { ({ lugar, enviando } = o) }

export function dondeEstaba() {
  try {
    const v = JSON.parse(sessionStorage.getItem(VUELVE))
    sessionStorage.removeItem(VUELVE)
    return v
  } catch { return null }
}
