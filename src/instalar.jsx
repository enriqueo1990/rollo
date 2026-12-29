import { useState } from 'react'
import { Hoja } from './hojas.jsx'
import { Rulo } from './rulo.jsx'
import { useCuenta } from './lib/api.js'
import { useGuardado } from './lib/guardado.js'
import { sePuedeInstalar, abrirInstalador } from './lib/instalacion.js'

export function HojaInstalar({ cerrar }) {
  const { yo } = useCuenta()
  const { notasCuenta } = useGuardado()
  const [como] = useState(sePuedeInstalar)
  const instalar = () => { cerrar(); abrirInstalador() }
  return (
    <Hoja titulo="Hazle un lugar a Rulo" cerrar={cerrar}>
      <Rulo medida={104} />
      <p>Rulo es la oveja de Rollo Biblia. Ponla en tu pantalla de inicio, donde estaban las otras apps. Se abre como una app y funciona sin conexión{como === 'iphone' && ', y es la única forma de que tu iPhone te avise cuando te escriben'}.</p>
      {como === 'boton' && <button className="boton" onClick={instalar}>Instalar</button>}
      {como === 'iphone' && (
        <ol className="pasos">
          <li>Abre rollobiblia.com en Safari.</li>
          <li>Toca Compartir, el cuadrado con la flecha hacia arriba.</li>
          <li>Elige «Agregar a inicio».</li>
        </ol>
      )}
      {como === 'iphone' && <p className="menor">{yo ? 'Al abrirla desde el ícono tendrás que entrar otra vez con tu cuenta.' : 'La app del ícono empieza vacía: crea tu cuenta para llevar tus guardados.'} {!notasCuenta && 'Las notas que escribiste aquí se quedan en Safari.'}</p>}
      <button className="enlace" onClick={cerrar}>Ahora no</button>
    </Hoja>
  )
}
