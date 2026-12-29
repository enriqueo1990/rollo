import { useState } from 'react'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { REACCIONES, primerNombre } from './datos/reacciones.js'

// En el rollo, sobre la historia de un amigo.
export function Reaccionar({ amigo, responder }) {
  const { chats } = useCuenta()
  const [mia, setMia] = useState(chats?.find((c) => c.usuario === amigo.usuario)?.historias?.find((h) => h.t === amigo.t)?.mia ?? null)
  const [error, setError] = useState(false)
  const [llego, setLlego] = useState(!!mia)
  const nombre = primerNombre(amigo.nombre)
  const mandar = async (r) => {
    const antes = mia
    setMia(r)
    setError(false)
    navigator.vibrate?.(8)
    try { await pedir('responderHoy', { con: amigo.usuario, t: amigo.t, texto: r }); setLlego(true); refrescar() } catch { setMia(antes); setError(true) }
  }
  return (
    <div className="reaccionar" role="group" aria-label={`Reaccionar a la historia de ${amigo.nombre}`}>
      {REACCIONES.map((r) => <button key={r} aria-pressed={mia === r} aria-label={`Reaccionar con ${r}`} onClick={() => mandar(r)}><span key={mia === r}>{r}</span></button>)}
      <button className="palabras" onClick={responder}><span aria-live="polite">{error ? 'No se pudo. Abrir' : llego ? `Le llegó a ${nombre}. Escribirle` : `Decirle algo a ${nombre}`}</span></button>
    </div>
  )
}
