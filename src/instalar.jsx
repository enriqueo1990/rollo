import { useState } from 'react'
import { Hoja } from './hojas.jsx'
import { useCuenta } from './lib/api.js'
import { leer, guardar } from './lib/guardado.js'

// Android y computadora avisan cuándo se puede instalar; iPhone no, y hay que explicarlo.
let permiso = null
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); permiso = e })
addEventListener('appinstalled', () => { permiso = null })

const instalada = () => !!navigator.standalone || matchMedia('(display-mode: standalone)').matches
const esIphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const sePuedeInstalar = () => !instalada() && (permiso ? 'boton' : esIphone() ? 'iphone' : null)

// Se ofrece después de algo bueno (guardar, recibir un pasaje), y como mucho una vez por mes.
const MES = 30 * 864e5
export function convieneOfrecer() {
  if (!sePuedeInstalar() || Date.now() - (leer().instalar ?? 0) < MES) return false
  guardar({ instalar: Date.now() })
  return true
}

export function HojaInstalar({ cerrar }) {
  const { yo } = useCuenta()
  const [como] = useState(sePuedeInstalar)
  const instalar = async () => {
    const p = permiso
    permiso = null
    cerrar()
    await p?.prompt()
  }
  return (
    <Hoja titulo="Ten Rollo a mano" cerrar={cerrar}>
      <p>Ponla en tu pantalla de inicio, donde estaban las otras. Se abre como una app y funciona sin conexión{como === 'iphone' && ', y es la única forma de que tu iPhone te avise cuando te escriben'}.</p>
      {como === 'boton' && <button className="boton" onClick={instalar}>Instalar</button>}
      {como === 'iphone' && (
        <ol className="pasos">
          <li>Abre rollobiblia.com en Safari.</li>
          <li>Toca Compartir, el cuadrado con la flecha hacia arriba.</li>
          <li>Elige «Agregar a inicio».</li>
        </ol>
      )}
      {como === 'iphone' && <p className="menor">{yo ? 'Al abrirla desde el ícono tendrás que entrar otra vez con tu cuenta.' : 'La app del ícono empieza vacía: crea tu cuenta para llevar tus guardados.'} Las notas que escribiste aquí se quedan en Safari.</p>}
      <button className="enlace" onClick={cerrar}>Ahora no</button>
    </Hoja>
  )
}
