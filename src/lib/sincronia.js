// Lleva los guardados a la cuenta y los trae a cada dispositivo. Gana siempre el cambio más nuevo.
// Las notas viajan solo si la persona lo pidió; si no, se quedan en el dispositivo.
import { guardar, leer, cambiarDueño, activarNotas } from './guardado.js'
import { cuenta, pedir, salir, borrarCuenta, ponerAlDia } from './api.js'
import { refValida } from './ref.js'
import { loMio, mezclarSigue, porSubir, mezclarLeidos } from './sigue.js'
import { diasPorSubir, mezclarDias } from './racha.js'
import { mezclarNotas, tandaNotas } from './notas.js'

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

async function vueltaNotas(token) {
  for (let primera = true; primera || Object.keys(leer().notasPend).length; primera = false) {
    const cambios = tandaNotas(leer())
    const { activas, notas } = await pedir('sincronizarNotas', { cambios, desde: leer().notasHasta })
    if (cuenta().token !== token) return
    if (!activas) { guardar((e) => activarNotas(e, false)); return }
    guardar((e) => mezclarNotas(e, cambios, notas))
    if (!primera && cambios.every(({ ref }) => leer().notasPend[ref])) return
  }
}

const faltaSubir = () => Object.keys(leer().pendientes).length + Object.keys(leer().notasPend).length + porSubir(leer()).length + diasPorSubir(leer()).length > 0

export async function llevarNotas(si) {
  if (!si) await sincronizar() // antes de borrarlas de la cuenta, que este dispositivo las tenga todas
  const { notas } = await pedir('guardarNotas', { si })
  guardar((e) => activarNotas(e, notas))
  if (notas) await sincronizar()
}

async function vuelta() {
  ponerAlDia()
  const { yo, token } = cuenta()
  if (!yo) return
  if (leer().dueño !== yo.usuario) guardar((e) => (e.dueño === yo.usuario ? {} : cambiarDueño(e, yo.usuario))) // otra pestaña pudo hacerlo recién
  for (let primera = true; primera || Object.keys(leer().pendientes).length; primera = false) {
    const { corazones, quitados, pendientes } = leer()
    const cambios = Object.keys(pendientes).slice(0, TANDA)
      .map((ref) => ({ ref, t: corazones[ref] ?? quitados[ref] ?? Date.now(), si: ref in corazones }))
    const nuevos = porSubir(leer()), misDias = diasPorSubir(leer())
    const { guardados, notas, sigue, leidos, dias } = await pedir('sincronizar', { cambios, sigue: loMio(leer()), leidos: nuevos, dias: misDias })
    if (cuenta().token !== token) return // cambió la cuenta mientras tanto
    guardar((e) => ({ ...mezclar(e, cambios, guardados), ...mezclarSigue(e, sigue), ...mezclarLeidos(e, nuevos, leidos), ...mezclarDias(e, misDias, dias) }))
    if (notas !== undefined && notas !== leer().notasCuenta) guardar((e) => activarNotas(e, notas)) // se cambió en otro dispositivo
    if (primera === false && cambios.every(({ ref }) => leer().pendientes[ref])) break // no avanza: otra vez será
  }
  if (leer().notasCuenta) await vueltaNotas(token)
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
  if (!navigator.onLine || !cuenta().yo || !faltaSubir()) return
  clearTimeout(espera)
  espera = setTimeout(enSilencio, 10000)
})
export function pronto() { clearTimeout(espera); espera = setTimeout(enSilencio, 1200) }

// Leyendo, el lugar cambia a cada rato: se manda al hacer una pausa o al dejar la app.
let paso
export function prontoLugar() { clearTimeout(paso); paso = setTimeout(() => { paso = null; enSilencio() }, 8000) }

export function iniciarSincronia() {
  const alVolver = () => {
    if (document.hidden && !paso) return
    clearTimeout(paso)
    paso = null
    enSilencio()
  }
  document.addEventListener('visibilitychange', alVolver)
  addEventListener('online', enSilencio)
  enSilencio()
}

// Al salir, lo guardado queda en la cuenta, las notas se apartan y nada de eso se ve aquí.
// Si lo guardado no se pudo subir, no se sale.
export async function cerrarSesion() {
  clearTimeout(espera)
  await sincronizar()
  if (faltaSubir()) await sincronizar()
  await salir()
  guardar((e) => (e.dueño ? cambiarDueño(e, null) : {}))
}

// Al borrar la cuenta, lo guardado sigue en este dispositivo.
export async function eliminarCuenta(clave) {
  await borrarCuenta(clave)
  guardar((e) => ({ capPend: null, quitados: {}, pendientes: {}, dueño: null, ...activarNotas(e, false) }))
}
