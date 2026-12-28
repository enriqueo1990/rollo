import { useState } from 'react'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { REACCIONES, primerNombre } from './datos/reacciones.js'

// En el rollo, sobre el versículo que le quedó a un amigo.
export function Reaccionar({ amigo, responder }) {
  const { chats } = useCuenta()
  const [mia, setMia] = useState(chats?.find((c) => c.usuario === amigo.usuario)?.hoy?.mia ?? null)
  const [error, setError] = useState(false)
  const mandar = async (r) => {
    const antes = mia
    setMia(r)
    setError(false)
    navigator.vibrate?.(8)
    try { await pedir('responderHoy', { con: amigo.usuario, texto: r }); refrescar() } catch { setMia(antes); setError(true) }
  }
  return (
    <div className="reaccionar" role="group" aria-label={`Reaccionar al versículo de ${amigo.nombre}`}>
      {REACCIONES.map((r) => <button key={r} aria-pressed={mia === r} aria-label={`Reaccionar con ${r}`} onClick={() => mandar(r)}><span key={mia === r}>{r}</span></button>)}
      <button className="palabras" onClick={responder}>{error ? 'No se pudo. Abrir' : `Decirle algo a ${primerNombre(amigo.nombre)}`}</button>
    </div>
  )
}
