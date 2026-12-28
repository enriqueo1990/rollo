import { useState } from 'react'
import { Hoja } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { Captura } from './captura.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'

// El versículo que le quedó a cada amigo, arriba de los mensajes. Dura un día.
export function FilaHoy({ abrirHoja }) {
  const { yo, chats, hoy } = useCuenta()
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  if (!amigos.length) return null
  return (
    <ul className="caras fila-hoy" aria-label="Versículos de hoy">
      <li><button onClick={() => abrirHoja({ tipo: 'hoy' })} data-hoy={!!hoy || undefined}><Retrato persona={yo} medida={62} /><span>{hoy ? 'El mío' : 'Mi versículo'}</span></button></li>
      {amigos.filter((c) => c.hoy).map((c) => (
        <li key={c.usuario}><button data-hoy onClick={() => abrirHoja({ tipo: 'hoy', usuario: c.usuario })}><Retrato persona={c} medida={62} /><span>{c.nombre}</span></button></li>
      ))}
    </ul>
  )
}

export function HojaHoy({ usuario, cerrar, avisar, abrirPasaje, abrirChat, irAPasajes }) {
  const { chats, hoy: mio } = useCuenta()
  const [ocupado, setOcupado] = useState(false)
  const persona = usuario && chats?.find((c) => c.usuario === usuario)
  const hoy = usuario ? persona?.hoy : mio
  const quitar = async () => {
    setOcupado(true)
    try { await pedir('ponerHoy', { ref: '' }); await refrescar(); cerrar() } catch (x) { avisar(x.message); setOcupado(false) }
  }
  return (
    <Hoja titulo={persona ? `El versículo de ${persona.nombre}` : 'El versículo que me quedó hoy'} cerrar={cerrar}>
      {hoy ? (
        <>
          <div className="vista-hoy"><Captura refe={hoy.ref} receta={hoy.vista} abrir={(ref) => abrirPasaje(ref, persona?.nombre)} /></div>
          {persona ? <button className="boton" onClick={() => abrirChat(usuario)}>Escribirle a {persona.nombre}</button> : (
            <>
              <p className="menor">Lo ven tus amigos hasta las {new Date(hoy.t * 1000).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' })} de mañana. No se guarda después.</p>
              <button className="boton claro" disabled={ocupado} onClick={quitar}>Quitarlo</button>
            </>
          )}
        </>
      ) : persona ? <p>Ya pasó un día y no se ve más.</p> : (
        <>
          <p>Comparte con tus amigos un solo versículo por día, el que más te habló. Búscalo, toca Compartir y elige «Es mi versículo de hoy».</p>
          <button className="boton" onClick={irAPasajes}>Buscar un pasaje</button>
        </>
      )}
    </Hoja>
  )
}
