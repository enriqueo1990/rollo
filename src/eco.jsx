import { useEffect, useMemo, useState } from 'react'
import { Hoja } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { textoDe } from './lib/biblia.js'
import { ideas, PREGUNTA_HOY } from './lib/trozos.js'
import { ecosNuevos, fechaDe, pasajeDelDia } from './lib/dia.js'
import { nombreRef } from './lib/ref.js'
import { Libro } from './iconos.jsx'
import { useGuardado, guardar, guardarNota, leer } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { aReceta, aspectoDe } from './lib/aspecto.js'
import { REACCIONES, nombrar, primerNombre } from './datos/reacciones.js'

const pelada = (f) => f.replace(/[\s,;:]+$/, '')
// Lo que estaba escribiendo, por si va a ver el capítulo o cierra sin querer. Solo en memoria.
let aMedias = null

// El pasaje de hoy con amigos: cada uno elige la parte que le muestra algo de Dios, y recién ahí ve la de los demás.
export function HojaEco({ cerrar, verPersona, escribir, invitar, verCapitulo }) {
  const { yo, chats } = useCuenta()
  const { version } = useGuardado()
  const [p] = useState(() => ({ dia: fechaDe(), ref: pasajeDelDia() }))
  const [texto, setTexto] = useState(null)
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [cambia, setCambia] = useState(false)
  useEffect(() => { textoDe(version, p.ref).then(setTexto, () => setError('No se pudo cargar el pasaje. Revisa tu conexión y vuelve a abrirlo')) }, [version, p])
  useEffect(() => { pedir('ecos', p).then(setD, (x) => setError(x.message)) }, [p])
  // Las respuestas que ya vio dejan de contarse en Mensajes.
  const vistas = d?.mio ? d.ecos.length : null
  useEffect(() => { if (vistas !== null) guardar({ ecoVisto: { clave: `${yo?.usuario}|${p.dia}`, n: vistas } }) }, [vistas])
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const hayAmigos = amigos.length > 0
  const elige = d && (!d.mio || cambia)
  const eligio = !texto || ideas(texto).length > 1

  if (!d || (elige && !texto)) return <Hoja titulo="Pasaje de hoy" cerrar={cerrar}><p role={error ? 'alert' : undefined}>{error ?? 'Cargando'}</p></Hoja>
  if (elige) {
    return (
      <Hoja titulo={PREGUNTA_HOY} cerrar={cerrar}>
        <Elegir {...{ p, texto, d, hayAmigos }} clave={`${yo?.usuario}|${p.dia}`} verCapitulo={() => verCapitulo(p.ref)} listo={(nuevo) => { setD(nuevo); setCambia(false); refrescar() }} />
      </Hoja>
    )
  }
  return (
    <Hoja titulo="Pasaje de hoy" cerrar={cerrar}>
      <p className="menor">{nombreRef(p.ref)}. <button className="enlace" onClick={() => verCapitulo(p.ref)}>Ver el capítulo</button></p>
      <ul className="ecos">
        <li>
          <strong className="eco-quien">{eligio ? 'Tú elegiste' : 'Tú'}</strong>
          <p className="eco-marca"><mark>{d.mio.marca}</mark></p>
          {d.mio.frase && <p>{d.mio.frase}</p>}
          {d.mio.gestos.length > 0 && <p className="eco-gestos">{d.mio.gestos.map((g) => <span key={g.usuario}>{g.gesto} {primerNombre(g.nombre)}</span>)}</p>}
          <div><button className="enlace" onClick={() => setCambia(true)}>Cambiar</button><ComoNota refe={p.ref} mio={d.mio} /></div>
        </li>
        {d.ecos.map((h) => <Eco key={h.usuario} {...{ h, p, eligio, verPersona, escribir }} />)}
      </ul>
      {!d.ecos.length && (hayAmigos
        ? <p>Por ahora, solo tú. Cuando un amigo responda, lo ves aquí.</p>
        : <><p>Invita a un amigo y lean juntos el pasaje de cada día.</p><button className="boton" onClick={invitar}>Invitar a un amigo</button></>)}
      <Preguntar {...{ p, version }} pregunta={`Es el pasaje de hoy. ${PREGUNTA_HOY}`} yo={yo?.usuario} faltan={amigos.filter((c) => !d.ecos.some((h) => h.usuario === c.usuario))} />
    </Hoja>
  )
}

// Queda en sus notas, que nadie más ve. Si ya había una de ese pasaje, se suma abajo.
function ComoNota({ refe, mio }) {
  const { notas } = useGuardado()
  const nota = mio.frase ? `«${mio.marca}»\n${mio.frase}` : `«${mio.marca}»`
  const esta = notas[refe]?.includes(nota)
  if (esta) return <span className="menor" role="status">Está en tus notas</span>
  return <button className="enlace" onClick={() => { const antes = leer().notas[refe]; guardarNota(refe, antes ? `${antes}\n\n${nota}` : nota, leer().notasN[refe]); pronto() }}>Guardar como nota</button>
}

// Una invitación de persona a persona: le llega el pasaje por el chat, con la pregunta.
function Preguntar({ p, version, pregunta, yo, faltan }) {
  const { preguntados } = useGuardado()
  const clave = `${yo}|${p.dia}`
  const ya = preguntados?.clave === clave ? preguntados.a : []
  const [error, setError] = useState(null)
  const [va, setVa] = useState(null)
  if (!faltan.length) return null
  const mandar = async (c) => {
    setVa(c.usuario)
    setError(null)
    try {
      await pedir('enviar', { con: c.usuario, ref: p.ref, vista: aReceta(p.ref, aspectoDe(p.ref, ''), version), texto: pregunta })
      guardar(({ preguntados: q }) => ({ preguntados: { clave, a: [...(q?.clave === clave ? q.a : []), c.usuario] } }))
      refrescar()
    } catch (x) { setError(x.message) }
    setVa(null)
  }
  return (
    <section className="eco-preguntar">
      <h3>Pregúntale a un amigo</h3>
      <p className="menor">Le llega el pasaje por el chat, con este mensaje: «{pregunta}»</p>
      <ul>
        {faltan.slice(0, 6).map((c) => (
          <li key={c.usuario}><Retrato persona={c} medida={36} /><strong>{c.nombre}</strong>
            {ya.includes(c.usuario) ? <span className="menor" role="status">Enviado</span> : <button className="boton claro" disabled={!!va} aria-label={`Preguntarle a ${c.nombre}`} onClick={() => mandar(c)}>{va === c.usuario ? 'Enviando' : 'Preguntarle'}</button>}</li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function Elegir({ p, texto, d, hayAmigos, clave, verCapitulo, listo }) {
  const frases = useMemo(() => ideas(texto), [texto])
  const una = frases.length === 1 // no hay qué elegir: se cuenta por qué
  const previo = aMedias?.clave === clave ? aMedias : null
  const [i, setI] = useState(() => (una ? 0 : previo ? previo.i : frases.findIndex((f) => pelada(f) === d.mio?.marca)))
  const [frase, setFrase] = useState(previo?.frase ?? d.mio?.frase ?? '')
  useEffect(() => { aMedias = { clave, i, frase } }, [clave, i, frase])
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const hacer = async (accion, datos) => {
    setOcupado(true)
    setError(null)
    try { const nuevo = await pedir(accion, { ...p, ...datos }); aMedias = null; listo(nuevo) } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); hacer('eco', { marca: pelada(frases[i]), frase }) }}>
      <p>{nombreRef(p.ref)}{!una && '. Toca una parte'}. <button type="button" className="enlace" onClick={verCapitulo}>Ver el capítulo</button></p>
      {una ? <p className="eco-marca"><mark>{frases[0]}</mark></p> : <div className="eco-texto" role="group" aria-label="Partes del pasaje">
        {frases.map((f, n) => <button key={n} type="button" aria-pressed={n === i} onClick={() => { setI(n); navigator.vibrate?.(8) }}>{f}</button>)}
      </div>}
      {d.ecos.length > 0 && !d.mio && (
        <p className="eco-esperan"><span aria-hidden="true">{d.ecos.slice(0, 3).map((h) => <Retrato key={h.usuario} persona={h} medida={32} />)}</span>{nombrar(d.ecos)} ya {d.ecos.length > 1 ? 'respondieron' : 'respondió'}. Lo ves cuando respondas.</p>
      )}
      {i >= 0 && <label>{una ? 'Cuéntalo en una línea' : '¿Por qué? Si quieres, en una línea'}<textarea rows="2" maxLength="200" value={frase} onChange={(e) => setFrase(e.target.value)} /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={ocupado || i < 0 || (una && !frase.trim())}>{hayAmigos ? 'Compartir con mis amigos' : 'Listo'}</button>
      {d.mio && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('quitarEco')}>Quitar mi respuesta</button>}
      <p className="menor">Lo ven solo tus amigos que también respondan. Mañana hay otro pasaje y esto ya no se ve.</p>
    </form>
  )
}

function Eco({ h, p, eligio, verPersona, escribir }) {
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
      <button className="eco-quien" aria-label={`Ver el perfil de ${h.nombre}`} onClick={() => verPersona({ usuario: h.usuario, nombre: h.nombre, foto: h.foto })}><Retrato persona={h} medida={36} /><strong>{nombre}{eligio && ' eligió'}</strong></button>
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

// En Mensajes, la primera conversación: las caras de quienes respondieron y qué falta.
export function FilaPasaje({ abrirHoja }) {
  const { yo, eco } = useCuenta()
  const { ecoVisto } = useGuardado()
  if (!eco || eco.dia !== fechaDe()) return null
  const { mio, quienes } = eco
  const nuevas = ecosNuevos(eco, yo, ecoVisto)
  const respondieron = quienes.length > 0 && `${nombrar(quienes)} ${quienes.length > 1 ? 'respondieron' : 'respondió'}`
  return (
    <li className="pasaje-hoy">
      <button data-nuevo={!mio || nuevas > 0 || undefined} onClick={() => abrirHoja({ tipo: 'eco' })}>
        <span className="retrato caras-eco" aria-hidden="true">{quienes.length ? quienes.slice(0, 2).map((h) => <Retrato key={h.usuario} persona={h} medida={quienes.length > 1 ? 32 : 48} />) : <Libro />}</span>
        <strong>Pasaje de hoy</strong>
        <span>{mio ? respondieron || 'Por ahora, solo tú' : respondieron ? `${respondieron}. ¿Y\u00a0tú?` : PREGUNTA_HOY}</span>
        {nuevas > 0 && <i aria-label={`${nuevas} ${nuevas > 1 ? 'respuestas nuevas' : 'respuesta nueva'}`}>{nuevas}</i>}
      </button>
    </li>
  )
}
