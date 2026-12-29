import { useEffect, useMemo, useState } from 'react'
import { Hoja } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { textoDe } from './lib/biblia.js'
import { trozos } from './lib/trozos.js'
import { fechaDe, pasajeDelDia } from './lib/dia.js'
import { nombreRef } from './lib/ref.js'
import { useGuardado } from './lib/guardado.js'
import { REACCIONES, nombrar, primerNombre } from './datos/reacciones.js'

const pelada = (f) => f.join(' ').replace(/[\s,;:]+$/, '')

// El pasaje de hoy con amigos: cada uno marca la frase que más le quedó, y recién ahí ve la de los demás.
export function HojaEco({ cerrar, verPersona, escribir, invitar }) {
  const { chats } = useCuenta()
  const { version } = useGuardado()
  const [p] = useState(() => ({ dia: fechaDe(), ref: pasajeDelDia() }))
  const [texto, setTexto] = useState(null)
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [cambia, setCambia] = useState(false)
  useEffect(() => { textoDe(version, p.ref).then(setTexto, () => setError('No se pudo cargar el pasaje. Revisa tu conexión y vuelve a abrirlo')) }, [version, p])
  useEffect(() => { pedir('ecos', p).then(setD, (x) => setError(x.message)) }, [p])
  const hayAmigos = chats?.some((c) => c.estado === 'amigos')
  const elige = d && (!d.mio || cambia)

  if (!d || (elige && !texto)) return <Hoja titulo="Pasaje de hoy" cerrar={cerrar}><p role={error ? 'alert' : undefined}>{error ?? 'Cargando'}</p></Hoja>
  if (elige) {
    return (
      <Hoja titulo="¿Qué te quedó?" cerrar={cerrar}>
        <Elegir {...{ p, texto, d, hayAmigos }} listo={(nuevo) => { setD(nuevo); setCambia(false); refrescar() }} />
      </Hoja>
    )
  }
  return (
    <Hoja titulo="Pasaje de hoy" cerrar={cerrar}>
      <p className="menor">{nombreRef(p.ref)}</p>
      <ul className="ecos">
        <li>
          <strong className="eco-quien">A ti te quedó</strong>
          <p className="eco-marca"><mark>{d.mio.marca}</mark></p>
          {d.mio.frase && <p>{d.mio.frase}</p>}
          {d.mio.gestos.length > 0 && <p className="eco-gestos">{d.mio.gestos.map((g) => <span key={g.usuario}>{g.gesto} {primerNombre(g.nombre)}</span>)}</p>}
          <button className="enlace" onClick={() => setCambia(true)}>Cambiar</button>
        </li>
        {d.ecos.map((h) => <Eco key={h.usuario} {...{ h, p, verPersona, escribir }} />)}
      </ul>
      {!d.ecos.length && (hayAmigos
        ? <p>Por ahora, solo tú. Cuando un amigo responda, lo ves aquí.</p>
        : <><p>Invita a un amigo y lean juntos el pasaje de cada día.</p><button className="boton" onClick={invitar}>Invitar a un amigo</button></>)}
    </Hoja>
  )
}

function Elegir({ p, texto, d, hayAmigos, listo }) {
  const frases = useMemo(() => trozos(texto), [texto])
  const [i, setI] = useState(() => frases.findIndex((f) => pelada(f) === d.mio?.marca))
  const [frase, setFrase] = useState(d.mio?.frase ?? '')
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const hacer = async (accion, datos) => {
    setOcupado(true)
    setError(null)
    try { listo(await pedir(accion, { ...p, ...datos })) } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); hacer('eco', { marca: pelada(frases[i]), frase }) }}>
      <p>{nombreRef(p.ref)}. Toca la frase que más te habló.</p>
      <div className="eco-texto" role="group" aria-label="Frases del pasaje">
        {frases.map((f, n) => <button key={n} type="button" aria-pressed={n === i} onClick={() => { setI(n); navigator.vibrate?.(8) }}>{f.join(' ')}</button>)}
      </div>
      {d.ecos.length > 0 && !d.mio && (
        <p className="eco-esperan"><span aria-hidden="true">{d.ecos.slice(0, 3).map((h) => <Retrato key={h.usuario} persona={h} medida={32} />)}</span>{nombrar(d.ecos)} ya {d.ecos.length > 1 ? 'respondieron' : 'respondió'}. Lo ves cuando respondas.</p>
      )}
      {i >= 0 && <label>¿Por qué? Si quieres, en una línea<textarea rows="2" maxLength="200" value={frase} onChange={(e) => setFrase(e.target.value)} /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={ocupado || i < 0}>{hayAmigos ? 'Compartir con mis amigos' : 'Listo'}</button>
      {d.mio && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('quitarEco')}>Quitar mi respuesta</button>}
      <p className="menor">Lo ven solo tus amigos que también respondan. Mañana hay otro pasaje y esto ya no se ve.</p>
    </form>
  )
}

function Eco({ h, p, verPersona, escribir }) {
  const [mia, setMia] = useState(h.mia)
  const [error, setError] = useState(null)
  const nombre = primerNombre(h.nombre)
  const mandar = async (r) => {
    const antes = mia
    setMia(r)
    setError(null)
    navigator.vibrate?.(8)
    try { await pedir('gesto', { ...p, con: h.usuario, texto: r }) } catch (x) { setMia(antes); setError(x.message) }
  }
  return (
    <li>
      <button className="eco-quien" aria-label={`Ver el perfil de ${h.nombre}`} onClick={() => verPersona({ usuario: h.usuario, nombre: h.nombre, foto: h.foto })}><Retrato persona={h} medida={36} /><strong>A {nombre} le quedó</strong></button>
      <p className="eco-marca"><mark>{h.marca}</mark></p>
      {h.frase && <p>{h.frase}</p>}
      <div className="eco-reacciones" role="group" aria-label={`Reaccionar a lo de ${h.nombre}`}>
        {REACCIONES.map((r) => <button key={r} aria-pressed={mia === r} aria-label={`Reaccionar con ${r}`} onClick={() => mandar(r)}><span key={mia === r}>{r}</span></button>)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="enlace" onClick={() => escribir({ con: h.usuario, nombre: h.nombre }, h.marca)}>Escribirle a {nombre}</button>
    </li>
  )
}

// En Mensajes, debajo de las historias: para volver a la conversación del día.
export function FilaEco({ abrirHoja }) {
  const { chats, eco } = useCuenta()
  if (!eco || eco.dia !== fechaDe() || !chats?.some((c) => c.estado === 'amigos')) return null
  const { mio, quienes } = eco
  const dice = quienes.length ? `${nombrar(quienes)} ${quienes.length > 1 ? 'contaron qué les quedó' : 'contó qué le quedó'}` : mio ? 'Por ahora, solo tú' : 'Cuéntales a tus amigos qué te quedó'
  return (
    <button className="lectura-viva del-dia" onClick={() => abrirHoja({ tipo: 'eco' })}>
      <span><strong>Pasaje de hoy: {nombreRef(pasajeDelDia())}</strong><small>{dice}</small></span><u>{mio ? 'Ver' : 'Responder'}</u>
    </button>
  )
}
