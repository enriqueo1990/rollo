import { useState } from 'react'
import { Hoja, despedir } from './hojas.jsx'
import { useCuenta, contarSobre } from './lib/api.js'
import { EDADES, GENEROS, PAISES } from './datos/sobre.js'

const CAMPOS = [['pais', 'País', PAISES], ['edad', 'Edad', EDADES], ['genero', 'Género', GENEROS]]

// Tres preguntas que nadie tiene que contestar. Dejar una sin elegir la borra del servidor.
export function FormSobre({ listo, children }) {
  const { yo } = useCuenta()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true)
    setError(null)
    try { await contarSobre(Object.fromEntries(new FormData(e.target))); listo() } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <form className="formulario" onSubmit={enviar}>
      <p>Nos ayuda a saber a quiénes les sirve la app. Contesta solo lo que quieras.</p>
      {CAMPOS.map(([id, nombre, opciones]) => (
        <label key={id}>{nombre}
          <select name={id} defaultValue={yo.sobre?.[id] ?? ''}>
            <option value="">Prefiero no decirlo</option>
            {Object.entries(opciones).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </label>
      ))}
      <p className="menor">No aparece en tu perfil ni lo ven tus amigos. En el panel de la app solo salen totales. Puedes cambiarlo o quitarlo en «Cuenta y avisos».</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={ocupado}>Guardar</button>{children}
    </form>
  )
}

export function HojaSobre({ cerrar, avisar }) {
  return <Hoja titulo="Un poco sobre ti" cerrar={cerrar}><FormSobre listo={() => { avisar('Gracias. Quedó guardado'); despedir(cerrar) }} /></Hoja>
}
