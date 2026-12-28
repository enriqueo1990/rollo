// Lleva los guardados a la cuenta y los trae a cada dispositivo. Gana siempre el cambio más nuevo.
// Las notas no viajan: se quedan en el dispositivo.
import { guardar, leer } from './guardado.js'
import { cuenta, pedir, salir, borrarCuenta } from './api.js'
import { refValida } from './ref.js'

const TANDA = 300
let corriendo = null
let otraVez = false
let espera

// Antes de la primera vuelta con una cuenta: ¿de quién es lo guardado aquí?
function adoptar(usuario) {
  const { dueño, corazones } = leer()
  if (dueño === usuario) return
  // Sin dueño, se guardó antes de tener cuenta: entra en ella. De otra persona, no se mezcla.
  const mios = dueño ? {} : corazones
  guardar({ dueño: usuario, corazones: mios, quitados: {}, pendientes: Object.fromEntries(Object.keys(mios).map((r) => [r, true])) })
}

// Devuelve el estado con lo del servidor aplicado encima, salvo donde lo de aquí es más nuevo.
export function mezclar({ corazones, quitados, pendientes }, enviados, filas) {
  const c = { ...corazones }
  const q = { ...quitados }
  const p = { ...pendientes }
  // Lo que cambió mientras viajaba el pedido sigue pendiente.
  for (const { ref, t } of enviados) if (Math.max(c[ref] ?? 0, q[ref] ?? 0) === t) delete p[ref]
  for (const { ref, t, si } of filas) {
    if (!refValida(ref) || p[ref] || t <= Math.max(c[ref] ?? 0, q[ref] ?? 0)) continue
    if (si) { c[ref] = t; delete q[ref] } else { q[ref] = t; delete c[ref] }
  }
  return { corazones: c, quitados: q, pendientes: p }
}

async function vuelta() {
  const { yo, token } = cuenta()
  if (!yo) return
  adoptar(yo.usuario)
  for (let primera = true; primera || Object.keys(leer().pendientes).length; primera = false) {
    const { corazones, quitados, pendientes } = leer()
    const cambios = Object.keys(pendientes).slice(0, TANDA)
      .map((ref) => ({ ref, t: corazones[ref] ?? quitados[ref] ?? Date.now(), si: ref in corazones }))
    const { guardados } = await pedir('sincronizar', { cambios })
    if (cuenta().token !== token) return // cambió la cuenta mientras tanto
    guardar((e) => mezclar(e, cambios, guardados))
    if (primera === false && cambios.every(({ ref }) => leer().pendientes[ref])) return // no avanza: otra vez será
  }
}

export function sincronizar() {
  if (corriendo) { otraVez = true; return corriendo }
  corriendo = vuelta().finally(() => {
    corriendo = null
    if (otraVez) { otraVez = false; pronto() }
  })
  return corriendo
}
const enSilencio = () => sincronizar().catch(() => {}) // sin conexión: queda pendiente
export function pronto() { clearTimeout(espera); espera = setTimeout(enSilencio, 1200) }

export function iniciarSincronia() {
  const alVolver = () => { if (!document.hidden) enSilencio() }
  document.addEventListener('visibilitychange', alVolver)
  addEventListener('online', enSilencio)
  enSilencio()
}

// Al salir, lo guardado queda en la cuenta y deja de verse aquí. Si no se pudo subir, no se sale.
export async function cerrarSesion() {
  clearTimeout(espera)
  await sincronizar()
  if (Object.keys(leer().pendientes).length) await sincronizar()
  await salir()
  guardar({ corazones: {}, quitados: {}, pendientes: {}, dueño: null })
}

// Al borrar la cuenta, lo guardado sigue en este dispositivo.
export async function eliminarCuenta(clave) {
  await borrarCuenta(clave)
  guardar({ quitados: {}, pendientes: {}, dueño: null })
}
