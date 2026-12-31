import { useEffect, useMemo, useState } from 'react'
import { Hoja, Espera } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { textoDe } from './lib/biblia.js'
import { ideas } from './lib/trozos.js'
import { preguntaDe } from './datos/pregunta.js'
import { ecosNuevos, fechaDe, pasajeDelDia } from './lib/dia.js'
import { nombreRef } from './lib/ref.js'
import { Corazon, Flecha, Lapiz, Libro, Marcador, Mensaje } from './iconos.jsx'
import { useGuardado, guardar, guardarNota, leer } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { aReceta, aspectoDe, burbujaDe } from './lib/aspecto.js'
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

  if (!d || (elige && !texto)) return <Hoja titulo="Pasaje de hoy" cerrar={cerrar}>{error ? <p role="alert">{error}</p> : <Espera forma="partes" />}</Hoja>
  if (elige) {
    return (
      <Hoja titulo={preguntaDe(p.ref)} cerrar={cerrar}>
        <Elegir {...{ p, texto, d, hayAmigos }} clave={`${yo?.usuario}|${p.dia}`} verCapitulo={() => verCapitulo(p.ref)} listo={(nuevo) => { setD(nuevo); setCambia(false); refrescar() }} />
      </Hoja>
    )
  }
  // El pasaje una sola vez, con las caras donde eligió cada uno. Quien lee otra versión marcó otras palabras: lo suyo va abajo.
  const partes = texto ? ideas(texto) : []
  const varias = partes.length > 1
  const enParte = (h) => partes.findIndex((f) => pelada(f) === h.marca)
  const mia = enParte(d.mio)
  const iguales = varias && mia >= 0 ? d.ecos.filter((h) => enParte(h) === mia) : []
  const conPalabras = d.ecos.filter((h) => h.frase || (texto && enParte(h) < 0))
  return (
    <Hoja titulo="Pasaje de hoy" cerrar={cerrar}>
      <section className="eco-pasaje">
      {!texto && <p className="eco-marca"><mark>{d.mio.marca}</mark></p>}
      <ul className="eco-partes">
        {partes.map((f, n) => {
          const suyos = d.ecos.filter((h) => enParte(h) === n)
          const caras = varias ? [...suyos, ...(n === mia ? [{ ...yo, soyYo: true }] : [])] : []
          return (
            <li key={n}>
              <p>{suyos.length || n === mia ? <mark>{f}</mark> : f}</p>
              {caras.length > 0 && <span className="eco-caras" role="img" aria-label={`La ${caras.length > 1 ? 'eligieron' : 'eligió'} ${caras.map((h) => (h.soyYo ? 'tú' : primerNombre(h.nombre))).join(', ')}`}>{caras.slice(0, 4).map((h) => <Retrato key={h.usuario} persona={h} medida={30} />)}{caras.length > 4 && <b>+{caras.length - 4}</b>}</span>}
            </li>
          )
        })}
      </ul>
      {iguales.length > 0 && <p className="eco-iguales">{iguales.length > 1 ? `${nombrar(iguales)} eligieron lo mismo que tú` : `${primerNombre(iguales[0].nombre)} y tú eligieron lo mismo`}</p>}
        <VerCapitulo refe={p.ref} abrir={() => verCapitulo(p.ref)} />
      </section>
      <ul className="ecos" style={{ '--mio': burbujaDe(yo?.usuario) }}>
        {conPalabras.map((h) => <Eco key={h.usuario} {...{ h, p, verPersona, escribir }} otra={texto && enParte(h) < 0} />)}
        <li data-mio>
          <div className="eco-dicho">
            {(d.mio.frase || (texto && mia < 0)) && (
              <div className="eco-globo">
                {texto && mia < 0 && <p className="eco-marca"><mark>{d.mio.marca}</mark></p>}
                {d.mio.frase && <p>{d.mio.frase}</p>}
              </div>
            )}
            {d.mio.gestos.length > 0 && <p className="eco-gestos">{d.mio.gestos.map((g) => <span key={g.usuario}>{g.gesto} {primerNombre(g.nombre)}</span>)}</p>}
            <div className="eco-acciones">
              <button className="pastilla" data-solo aria-label="Cambiar mi respuesta" onClick={() => setCambia(true)}><Lapiz /></button>
              <ComoNota refe={p.ref} mio={d.mio} />
            </div>
          </div>
        </li>
      </ul>
      {!d.ecos.length && (hayAmigos
        ? <p>Por ahora, solo tú. Cuando un amigo responda, lo ves aquí.</p>
        : <><p>Invita a un amigo y lean juntos el pasaje de cada día.</p><button className="boton" onClick={invitar}>Invitar a un amigo</button></>)}
      <Preguntar {...{ p, version }} pregunta={`Es el pasaje de hoy. ${preguntaDe(p.ref)}`} yo={yo?.usuario} faltan={amigos.filter((c) => !d.ecos.some((h) => h.usuario === c.usuario))} />
    </Hoja>
  )
}

function VerCapitulo({ refe, abrir }) {
  return <button type="button" className="eco-capitulo" aria-label={`${nombreRef(refe)}. Ver el capítulo`} onClick={abrir}><Libro /><strong>{nombreRef(refe)}</strong><span>Ver el capítulo</span><Flecha /></button>
}

// Queda en sus notas, que nadie más ve. Si ya había una de ese pasaje, se suma abajo.
function ComoNota({ refe, mio }) {
  const { notas } = useGuardado()
  const nota = mio.frase ? `«${mio.marca}»\n${mio.frase}` : `«${mio.marca}»`
  const esta = notas[refe]?.includes(nota)
  if (esta) return <span className="pastilla" data-hecho role="status"><Marcador />En tus notas</span>
  return <button className="pastilla" onClick={() => { const antes = leer().notas[refe]; guardarNota(refe, antes ? `${antes}\n\n${nota}` : nota, leer().notasN[refe]); pronto() }}><Marcador />Guardar en notas</button>
}

// Una invitación de persona a persona: le llega el pasaje por el chat, con la pregunta.
function Preguntar({ p, version, pregunta, yo, faltan }) {
  const { preguntados } = useGuardado()
  const clave = `${yo}|${p.dia}`
  const ya = preguntados?.clave === clave ? preguntados.a : []
  const [error, setError] = useState(null)
  const [va, setVa] = useState(false)
  const [a, setA] = useState(null)
  if (!faltan.length) return null
  const mandar = async (c) => {
    setVa(true)
    setError(null)
    try {
      await pedir('enviar', { con: c.usuario, ref: p.ref, vista: aReceta(p.ref, aspectoDe(p.ref, ''), version), texto: pregunta })
      guardar(({ preguntados: q }) => ({ preguntados: { clave, a: [...(q?.clave === clave ? q.a : []), c.usuario] } }))
      refrescar()
      setA(null)
    } catch (x) { setError(x.message) }
    setVa(false)
  }
  return (
    <section className="eco-preguntar">
      <h3>Pregúntale a un amigo</h3>
      <ul>
        {faltan.slice(0, 12).map((c) => {
          const enviado = ya.includes(c.usuario)
          return (
            <li key={c.usuario}>
              <button aria-pressed={a?.usuario === c.usuario} disabled={va || enviado} aria-label={enviado ? `${c.nombre}. Enviado` : c.nombre} onClick={() => setA(a?.usuario === c.usuario ? null : c)}>
                <Retrato persona={c} medida={56} /><span>{enviado ? 'Enviado' : primerNombre(c.nombre)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {a && <><p className="menor">Le llega el pasaje por el chat, con este mensaje: «{pregunta}»</p><button className="boton" disabled={va} onClick={() => mandar(a)}>{va ? 'Enviando' : `Preguntarle a ${primerNombre(a.nombre)}`}</button></>}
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
      {!una && <p>Toca la parte que elijas.</p>}
      {una ? <p className="eco-marca"><mark>{frases[0]}</mark></p> : <div className="eco-texto" role="group" aria-label="Partes del pasaje">
        {frases.map((f, n) => <button key={n} type="button" aria-pressed={n === i} onClick={() => { setI(n); navigator.vibrate?.(8) }}>{f}</button>)}
      </div>}
      <VerCapitulo refe={p.ref} abrir={verCapitulo} />
      {d.ecos.length > 0 && !d.mio && (
        <p className="eco-esperan"><span aria-hidden="true">{d.ecos.slice(0, 3).map((h) => <Retrato key={h.usuario} persona={h} medida={32} />)}</span>{nombrar(d.ecos)} ya {d.ecos.length > 1 ? 'respondieron' : 'respondió'}. Lo ves cuando respondas.</p>
      )}
      {i >= 0 && <label>{una ? 'Cuéntalo en una línea' : '¿Por qué? Si quieres, en una línea'}<textarea rows="2" maxLength="200" value={frase} onChange={(e) => setFrase(e.target.value)} /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={ocupado || i < 0 || (una && !frase.trim())}>{hayAmigos ? 'Compartir con mis amigos' : 'Listo'}</button>
      {d.mio && <button type="button" className="boton claro" disabled={ocupado} onClick={() => hacer('quitarEco')}>Quitar mi respuesta</button>}
      <p className="menor">Lo ven solo tus amigos que también respondan. Mañana hay otro pasaje y esto ya no se ve.</p>
    </form>
  )
}

function Eco({ h, p, otra, verPersona, escribir }) {
  const [mia, setMia] = useState(h.mia)
  const [elige, setElige] = useState(false)
  const [error, setError] = useState(null)
  const nombre = primerNombre(h.nombre)
  const mandar = async (r) => {
    const antes = mia
    setMia(r)
    setElige(false)
    setError(null)
    navigator.vibrate?.(8)
    try { await pedir('gesto', { ...p, con: h.usuario, texto: r }) } catch (x) { setMia(antes); setError(x.message) }
  }
  return (
    <li>
      <button className="eco-cara" aria-label={`Ver el perfil de ${h.nombre}`} onClick={() => verPersona({ usuario: h.usuario, nombre: h.nombre, foto: h.foto })}><Retrato persona={h} medida={40} /></button>
      <div className="eco-dicho">
        <div className="eco-globo">
          <strong>{nombre}</strong>
          {otra && <p className="eco-marca"><mark>{h.marca}</mark></p>}
          {h.frase && <p>{h.frase}</p>}
        </div>
        <div className="eco-acciones">
          <button className="pastilla" data-solo aria-expanded={elige} aria-label={mia ? `Reaccionaste ${mia}. Cambiar` : `Reaccionar a lo de ${nombre}`} onClick={() => setElige(!elige)}>{mia ? <span className="eco-mia" key={mia}>{mia}</span> : <Corazon />}</button>
          {elige
            ? <div className="eco-reacciones" role="group" aria-label={`Reaccionar a lo de ${h.nombre}`}>{REACCIONES.map((r) => <button key={r} aria-pressed={mia === r} aria-label={`Reaccionar con ${r}`} onClick={() => mandar(r)}>{r}</button>)}</div>
            : <button className="pastilla" data-solo aria-label={`Escribirle a ${nombre}`} onClick={() => escribir({ con: h.usuario, nombre: h.nombre }, h.marca)}><Mensaje /></button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </li>
  )
}

// En Mensajes, arriba de las conversaciones. Lleva un libro y no caras: con caras parece un chat de grupo.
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
        <span className="retrato libro-hoy" aria-hidden="true"><Libro /></span>
        <strong>Pasaje de hoy</strong>
        <span>{mio ? respondieron || 'Por ahora, solo tú' : respondieron ? `${respondieron}. ¿Y\u00a0tú?` : preguntaDe(pasajeDelDia())}</span>
        {nuevas > 0 && <i className="contador" aria-label={`${nuevas} ${nuevas > 1 ? 'respuestas nuevas' : 'respuesta nueva'}`}>{nuevas}</i>}
      </button>
    </li>
  )
}
