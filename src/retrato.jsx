import { urlFoto } from './lib/api.js'
import { paletaDe } from './lib/aspecto.js'
import { Perfil } from './iconos.jsx'

// La foto, o la inicial sobre un color que siempre es el mismo para esa persona.
export function Retrato({ persona, medida = 48 }) {
  const p = paletaDe(persona?.usuario)
  return (
    <span className="retrato" aria-hidden="true" style={{ '--medida': `${medida}px`, background: p.campo, color: p.tinta }}>
      {persona?.foto ? <img src={urlFoto(persona.foto)} alt="" crossOrigin="anonymous" /> : persona?.nombre ? [...persona.nombre][0].toUpperCase() : <Perfil lleno />}
    </span>
  )
}
