import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Hoja } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { Captura, adelantar } from './captura.jsx'
import { Brillo, Cerrar, Compartir } from './iconos.jsx'
import { useCuenta, pedir, refrescar, porVer } from './lib/api.js'
import { REACCIONES, esReaccion, primerNombre } from './datos/reacciones.js'
import { aReceta, aspectoDe, deReceta } from './lib/aspecto.js'
import { pasajeDelDia } from './lib/dia.js'
import { refValida, tituloDe } from './lib/ref.js'
import { useGuardado, guardar, guardarTarjeta, leer } from './lib/guardado.js'

// En Inicio, arriba: los amigos con algo nuevo.
export function Caritas({ personas, abrir }) {
  return (
    <button className="caritas" onClick={abrir} aria-label={`Ver la historia de ${personas.map((c) => primerNombre(c.nombre)).join(', ')}`}>
      {personas.slice(0, 2).map((c) => <Retrato key={c.usuario} persona={c} medida={34} />)}
    </button>
  )
}

// Por hora de la historia: responder o escribir no las cambia de lugar.
const conHoy = (chats) => (chats?.filter((c) => c.estado === 'amigos' && c.hoy) ?? []).sort((a, b) => b.hoy.t - a.hoy.t)

// La historia de cada amigo, un versículo, arriba de los mensajes. Dura un día.
export function FilaHoy({ abrirHoja }) {
  const { yo, chats, hoy } = useCuenta()
  const { historias, respuestasVistas, version } = useGuardado()
  const sinVer = hoy?.respuestas.filter((r) => r.id > respuestasVistas).length
  const nuevas = porVer(chats, historias)
  const sigue = nuevas[0]?.hoy
  useEffect(() => { if (sigue) adelantar(sigue.ref, sigue.vista, version, 'historia') }, [sigue?.ref, sigue?.vista, version])
  if (!chats?.some((c) => c.estado === 'amigos')) return null
  return (
    <ul className="caras fila-hoy" aria-label="Historias">
      <li>
        <button onClick={() => abrirHoja({ tipo: 'hoy' })} data-hoy={hoy ? 'visto' : undefined}>
          <Retrato persona={yo} medida={62} /><span>Tu historia</span>
          {!hoy && <b aria-hidden="true">+</b>}
          {sinVer > 0 && <i aria-label={`${sinVer} respuestas nuevas`}>{sinVer}</i>}
        </button>
      </li>
      {conHoy(chats).map((c) => (
        <li key={c.usuario}><button data-hoy={nuevas.includes(c) ? 'nuevo' : 'visto'} aria-label={`${primerNombre(c.nombre)}${nuevas.includes(c) ? ', nuevo' : ''}`} onClick={() => abrirHoja({ tipo: 'hoy', usuario: c.usuario })}><Retrato persona={c} medida={62} /><span>{primerNombre(c.nombre)}</span></button></li>
      ))}
      <li><button onClick={() => abrirHoja({ tipo: 'enlace' })}><span className="retrato mas" style={{ '--medida': '62px' }} aria-hidden="true">+</span><span>Invitar</span></button></li>
    </ul>
  )
}

const hace = (t) => {
  const min = Math.max(1, Math.round((Date.now() / 1000 - t) / 60))
  return min < 60 ? `Hace ${min} min` : `Hace ${Math.round(min / 60)} h`
}

// Como en las historias que ya conocen: de lado pasa de una a otra (a la izquierda la siguiente), hacia abajo
// la cierra, y mantenerla apretada la deja quieta: al soltar no pasa.
const APRETADO = 350
function useDeslizar(el, hay, pasar) {
  const g = useRef({})
  const mover = (desde, hasta, listo, eje = 'X') => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = el.current.animate([{ transform: `translate${eje}(${desde}px)` }, { transform: `translate${eje}(${hasta}px)` }], { duration: quieto ? 0 : 180, easing: 'cubic-bezier(.2, .85, .25, 1)', fill: 'forwards' })
    a.onfinish = () => { if (!el.current) return; el.current.style.transform = ''; listo?.(); a.cancel() }
  }
  const soltar = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    s.id = null
    if (!s.corre) return
    if (s.baja) {
      const cierra = e.type === 'pointerup' && (s.avance > 120 || (s.avance > 40 && s.avance / (e.timeStamp - s.t) > .5))
      return cierra ? mover(s.avance, el.current.clientHeight, () => el.current.close(), 'Y') : mover(s.avance, 0, null, 'Y')
    }
    const ancho = el.current.clientWidth, n = s.dx < 0 ? 1 : -1
    const rapido = Math.abs(s.dx) > 30 && Math.abs(s.dx) / (e.timeStamp - s.t) > .4
    if (e.type !== 'pointerup' || !hay(n) || (Math.abs(s.dx) < ancho * .25 && !rapido)) return mover(s.avance, 0)
    s.pasando = true
    mover(s.avance, -n * ancho, () => {
      flushSync(() => pasar(n))
      s.pasando = false
      if (el.current) mover(n * ancho, 0)
    })
  }
  return {
    onPointerDown: (e) => {
      const s = g.current
      s.corre = s.baja = false
      s.t = e.timeStamp
      if (s.pasando || !e.isPrimary || e.button || e.target.closest('input, .respuestas')) return
      Object.assign(s, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, avance: 0 })
    },
    onPointerMove: (e) => {
      const s = g.current
      if (s.id !== e.pointerId) return
      const dx = e.clientX - s.x, dy = e.clientY - s.y
      if (!s.corre) {
        if (dy < -12 && -dy > Math.abs(dx)) { s.id = null; return }
        s.baja = dy > 12 && dy > Math.abs(dx)
        if (!s.baja && (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3)) return
        s.corre = true
        el.current.setPointerCapture(e.pointerId)
      }
      if (s.baja) { s.avance = Math.max(0, dy); el.current.style.transform = `translateY(${s.avance}px)`; return }
      s.dx = dx
      s.avance = hay(dx < 0 ? 1 : -1) ? dx : dx / 4 // en la primera, resiste
      el.current.style.transform = `translateX(${s.avance}px)`
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
    // Después de deslizar, o de mantener apretada la tarjeta, no cuenta como toque.
    onClickCapture: (e) => { if (e.detail && (g.current.corre || (e.target.closest('.escenario') && e.timeStamp - g.current.t > APRETADO))) { g.current.corre = false; e.stopPropagation(); e.preventDefault() } },
    onContextMenu: (e) => { if (e.target.closest('.escenario')) e.preventDefault() },
    onDragStart: (e) => e.preventDefault(),
  }
}

function Historia({ persona, titulo = `Historia de ${persona.nombre}`, subtitulo, hoy, cerrar, hay, tocar, verPersona, children }) {
  const el = useRef(null)
  useEffect(() => { el.current.showModal() }, [])
  const gestos = useDeslizar(el, hay, tocar)
  const p = deReceta(hoy.ref, hoy.vista, '').paleta
  return (
    <dialog ref={el} className="historia" style={{ '--hondo': p.hondo, '--campo': p.campo, '--tinta': p.tinta }} aria-label={titulo} onClose={cerrar} {...gestos}>
      <header>
        <button className="quien" onClick={verPersona} aria-label={`Ver el perfil de ${persona.nombre}`}><Retrato persona={persona} medida={40} /><span><strong>{persona.nombre}</strong><small>{subtitulo}</small></span></button>
        <button className="icono" aria-label="Cerrar" onClick={() => el.current.close()}><Cerrar /></button>
      </header>
      <div className="escenario" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); tocar(e.clientX - r.left < r.width / 3 ? -1 : 1) }}>
        <Captura key={`${hoy.ref}${hoy.t}`} refe={hoy.ref} receta={hoy.vista} formato="historia" />
      </div>
      <footer>{children}</footer>
    </dialog>
  )
}

// Una tarjeta en grande, tal como la armó quien la envió.
const nada = () => {}
export function HojaVer({ persona, subtitulo, refe, vista, cerrar, leer, compartir, avisar, verPersona }) {
  const { vistas, corazones, version } = useGuardado()
  const receta = vista ?? aReceta(refe, aspectoDe(refe, ''), version)
  const guardada = !!corazones[refe] && vistas[refe] === receta
  return (
    <Historia persona={persona} titulo={`Tarjeta: ${tituloDe(refe)}`} subtitulo={subtitulo} hoy={{ ref: refe, vista, t: 0 }} cerrar={cerrar} hay={() => false} tocar={nada} verPersona={verPersona}>
      <div className="ver">
        <button className="boton" onClick={leer}>Leer deslizando</button>
        <button className="boton" disabled={guardada} onClick={() => { guardarTarjeta(refe, receta); avisar('Guardada en Mi perfil') }}>{guardada ? 'Guardada' : 'Guardar'}</button>
        <button className="boton" onClick={() => compartir(refe, vista)}>Compartir</button>
      </div>
    </Historia>
  )
}

// Elegir el de hoy o algo que ya guardó, ver cómo queda y recién ahí publicarlo.
function Publicar({ cerrar, avisar, personalizar }) {
  const { corazones, vistas } = useGuardado()
  const [ocupado, setOcupado] = useState(false)
  const [ref, setRef] = useState(null)
  const guardados = Object.keys(corazones).filter(refValida).sort((a, b) => corazones[b] - corazones[a])
  const refs = [...new Set([pasajeDelDia(), ...guardados])].slice(0, 9)
  const publicar = async () => {
    setOcupado(true)
    try {
      await pedir('ponerHoy', { ref, vista: vistas[ref] ?? aReceta(ref, aspectoDe(ref, ''), leer().version) })
      refrescar()
      avisar('Está en tu historia')
      cerrar()
    } catch (x) { avisar(x.message); setOcupado(false) }
  }
  if (ref) {
    return (
      <Hoja key="previa" titulo="Así se verá" cerrar={cerrar}>
        <div className="previa"><Captura refe={ref} receta={vistas[ref]} formato="historia" /></div>
        <div className="botones"><button className="boton" disabled={ocupado} onClick={publicar}>Agregar a mi historia</button><button className="boton claro" disabled={ocupado} onClick={() => setRef(null)}>Elegir otro</button><button className="boton claro ancho" disabled={ocupado} onClick={() => personalizar(ref, vistas[ref])}><Brillo />Personalizar con stickers</button></div>
      </Hoja>
    )
  }
  return (
    <Hoja key="elegir" titulo="Agregar a tu historia" cerrar={cerrar}>
      <p>Elige un versículo. Tus amigos lo ven durante un día.</p>
      <ul className="publicar">
        {refs.map((r, i) => <li key={r}><Captura refe={r} receta={vistas[r]} abrir={() => setRef(r)} /><span>{i ? tituloDe(r) : 'Pasaje de hoy'}</span></li>)}
      </ul>
      <p className="menor">También puedes elegir otro mientras deslizas: toca Compartir y «Agregar a mi historia».</p>
    </Hoja>
  )
}

export function HojaHoy({ usuario, personalizar, cerrar, avisar, abrirPasaje, verPersona }) {
  const { yo, chats, hoy: mio } = useCuenta()
  // El orden se fija al abrir, para que pasar lleve siempre al siguiente. La propia ('') va primero.
  const [orden] = useState(() => [...(mio ? [''] : []), ...conHoy(chats).map((c) => c.usuario)])
  const [quien, setQuien] = useState(usuario ?? '')
  const persona = quien && chats?.find((c) => c.usuario === quien)
  const [texto, setTexto] = useState('')
  const [enviado, setEnviado] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [vuela, setVuela] = useState(null)
  const ultima = !quien && mio?.respuestas[0]?.id
  useEffect(() => { if (ultima > leer().respuestasVistas) guardar({ respuestasVistas: ultima }) }, [ultima])
  const t = persona?.hoy?.t
  useEffect(() => { if (quien && t) guardar((e) => ({ historias: { ...e.historias, [quien]: t } })) }, [quien, t])

  const { version } = useGuardado()
  const siguiente = chats?.find((c) => c.usuario === orden[orden.indexOf(quien) + 1])?.hoy
  useEffect(() => { if (siguiente) adelantar(siguiente.ref, siguiente.vista, version, 'historia') }, [quien])

  const hay = (n) => n > 0 || orden.indexOf(quien) > 0 // después de la última, se cierra
  const tocar = (n) => {
    const sigue = orden[orden.indexOf(quien) + n]
    if (sigue !== undefined) { setQuien(sigue); setTexto(''); setEnviado(null); setVuela(null) } else if (n > 0) cerrar()
  }

  if (!quien) {
    if (!mio) return <Publicar cerrar={cerrar} avisar={avisar} personalizar={personalizar} />
    const quitar = async () => {
      setOcupado(true)
      try { await pedir('ponerHoy', { ref: '' }); await refrescar(); cerrar() } catch (x) { avisar(x.message); setOcupado(false) }
    }
    return (
      <Historia persona={yo} subtitulo={`${hace(mio.t)}. Lo ven tus amigos durante un día`} hoy={mio} cerrar={cerrar} hay={hay} tocar={tocar} verPersona={() => verPersona(null)}>
        {mio.respuestas.length > 0 ? (
          <ul className="respuestas" aria-label="Respuestas">
            {mio.respuestas.map((r) => <li key={r.id}><Retrato persona={r} medida={30} /><strong>{r.nombre}</strong><span>{r.texto}</span></li>)}
          </ul>
        ) : <p>Cuando un amigo reaccione, lo verás aquí. Nadie más lo ve.</p>}
        <button className="enlace" disabled={ocupado} onClick={quitar}>Quitarlo</button>
      </Historia>
    )
  }

  if (!persona?.hoy) return <Hoja titulo="Historia" cerrar={cerrar}><p>Ya pasó un día y no se ve más.</p></Hoja>
  const mandar = async (que) => {
    if (!que.trim() || ocupado) return
    setOcupado(true)
    try {
      await pedir('responderHoy', { con: quien, texto: que })
      setTexto('')
      setEnviado(que.trim())
      if (esReaccion(que.trim())) setVuela({ r: que.trim(), id: Date.now() })
      refrescar()
    } catch (x) { avisar(x.message) }
    setOcupado(false)
  }
  return (
    <Historia persona={persona} subtitulo={hace(persona.hoy.t)} hoy={persona.hoy} cerrar={cerrar} hay={hay} tocar={tocar} verPersona={() => verPersona(persona)}>
      {vuela && <span key={vuela.id} className="vuela" aria-hidden="true">{vuela.r}</span>}
      {enviado && !esReaccion(enviado) ? <p role="status" className="enviado">Le llegó a {primerNombre(persona.nombre)}</p> : (
        <div className="reacciones" role="group" aria-label="Reaccionar">
          {REACCIONES.map((r) => <button key={r} aria-pressed={(enviado ?? persona.hoy.mia) === r} disabled={ocupado} onClick={() => mandar(r)} aria-label={`Reaccionar con ${r}`}>{r}</button>)}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); mandar(texto) }}>
        <input value={texto} maxLength="1000" onChange={(e) => setTexto(e.target.value)} aria-label={`Responderle a ${persona.nombre}`} placeholder={`Responderle a ${primerNombre(persona.nombre)}`} />
        <button className="icono" aria-label="Enviar respuesta" disabled={!texto.trim() || ocupado}><Compartir /></button>
      </form>
      <button className="enlace" onClick={() => abrirPasaje(persona.hoy.ref, persona.nombre)}>Leer deslizando</button>
    </Historia>
  )
}
