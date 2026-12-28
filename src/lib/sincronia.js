// Lleva los guardados a la cuenta y los trae a cada dispositivo. Gana siempre el cambio más nuevo.
// Las notas no viajan: se quedan en el dispositivo.
import { guardar, leer, cambiarDueño } from './guardado.js'
import { cuenta, pedir, salir, borrarCuenta } from './api.js'
import { refValida } from './ref.js'

const TANDA = 300
let corriendo = null
let otraVez = false
let espera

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
  if (leer().dueño !== yo.usuario) guardar((e) => cambiarDueño(e, yo.usuario))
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
// Sin conexión queda pendiente. Si dice que hay y falló igual, la red recién vuelve: se prueba otra vez.
const enSilencio = () => sincronizar().catch(() => {
  if (!navigator.onLine || !cuenta().yo || !Object.keys(leer().pendientes).length) return
  clearTimeout(espera)
  espera = setTimeout(enSilencio, 10000)
})
export function pronto() { clearTimeout(espera); espera = setTimeout(enSilencio, 1200) }

export function iniciarSincronia() {
  const alVolver = () => { if (!document.hidden) enSilencio() }
  document.addEventListener('visibilitychange', alVolver)
  addEventListener('online', enSilencio)
  enSilencio()
}

// Al salir, lo guardado queda en la cuenta, las notas se apartan y nada de eso se ve aquí.
// Si lo guardado no se pudo subir, no se sale.
export async function cerrarSesion() {
  clearTimeout(espera)
  await sincronizar()
  if (Object.keys(leer().pendientes).length) await sincronizar()
  await salir()
  guardar((e) => cambiarDueño(e, null))
}

// Al borrar la cuenta, lo guardado sigue en este dispositivo.
export async function eliminarCuenta(clave) {
  await borrarCuenta(clave)
  guardar({ quitados: {}, pendientes: {}, dueño: null })
}
