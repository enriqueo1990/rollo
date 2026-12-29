// Va con el arranque: el navegador ofrece instalar una sola vez, y pronto.
import { leer, guardar } from './guardado.js'

// Android y computadora avisan cuándo se puede instalar; iPhone no, y hay que explicarlo.
let permiso = null
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); permiso = e })
addEventListener('appinstalled', () => { permiso = null })

// La app de iPhone (ios/) abre este mismo sitio y se presenta con ese nombre.
export const enLaApp = () => /RolloApp\//.test(navigator.userAgent)

const instalada = () => enLaApp() || !!navigator.standalone || matchMedia('(display-mode: standalone)').matches
const esIphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const sePuedeInstalar = () => !instalada() && (permiso ? 'boton' : esIphone() ? 'iphone' : null)

export async function abrirInstalador() {
  const p = permiso
  permiso = null
  await p?.prompt()
}

// Se ofrece después de algo bueno (guardar, recibir un pasaje), y como mucho una vez por mes.
const MES = 30 * 864e5
export function convieneOfrecer() {
  if (!sePuedeInstalar() || Date.now() - (leer().instalar ?? 0) < MES) return false
  guardar({ instalar: Date.now() })
  return true
}
