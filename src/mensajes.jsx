import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCuenta, pedir, acceder, salir, borrarCuenta, refrescar } from './lib/api.js'
import { refValida, tituloDe } from './lib/ref.js'
import { textoDe } from './lib/biblia.js'
import { CITA } from './datos/citas.js'
import { useGuardado } from './lib/guardado.js'
import { Compartir, Flecha } from './iconos.jsx'

const LARGO = 1000

export function PantallaMensajes({ con, abrirChat, abrirPasaje }) {
  const { yo } = useCuenta()
  if (!yo) return <main className="pantalla"><Entrada /></main>
  if (con) return <Chat key={con} con={con} volver={() => abrirChat(null)} abrirPasaje={abrirPasaje} />
  return <main className="pantalla"><Lista abrirChat={abrirChat} /></main>
}

// Un formulario que muestra su error y no se envía dos veces.
function useEnvio(accion) {
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true)
    setError(null)
    try { await accion(Object.fromEntries(new FormData(e.target))) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  return { enviar, ocupado, error: error && <p className="error" role="alert">{error}</p> }
}

function Entrada() {
  const [nueva, setNueva] = useState(true)
  const { enviar, error, ocupado } = useEnvio((d) => acceder(nueva ? 'registro' : 'entrar', d))
  return (
    <>
      <h1>Mensajes</h1>
      <p className="entrada">Envía pasajes a tus amigos y conversen sobre lo que leen. Para lo demás no hace falta cuenta.</p>
      <form className="formulario" onSubmit={enviar}>
        {nueva && <label>Tu nombre<input name="nombre" required maxLength="40" autoComplete="name" /></label>}
        <label>Usuario<input name="usuario" required maxLength="21" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" /></label>
        <label>Contraseña<input name="clave" type="password" required minLength={nueva ? 8 : undefined} maxLength="72" autoComplete={nueva ? 'new-password' : 'current-password'} /></label>
        {nueva && <p className="menor">Al menos 8 caracteres. Guárdala bien: no pedimos correo para recuperarla.</p>}
        {error}
        <button className="boton" disabled={ocupado}>{nueva ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      <button className="enlace" onClick={() => setNueva(!nueva)}>{nueva ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button>
    </>
  )
}

function Lista({ abrirChat }) {
  const { yo, chats } = useCuenta()
  useEffect(() => { refrescar() }, [])
  const buscar = useEnvio(async ({ con }) => abrirChat((await pedir('buscar', { con })).persona.usuario))
  return (
    <>
      <h1>Mensajes</h1>
      <form className="buscar" onSubmit={buscar.enviar}>
        <input name="con" required maxLength="21" aria-label="Usuario de tu amigo" placeholder="Usuario de tu amigo" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" />
        <button className="boton" disabled={buscar.ocupado}>Escribirle</button>
      </form>
      {buscar.error}
      {chats?.length ? (
        <ul className="chats">
          {chats.map((c) => (
            <li key={c.usuario}>
              <button onClick={() => abrirChat(c.usuario)} data-nuevo={c.nuevos > 0 || undefined}>
                <strong>{c.nombre}</strong>
                <span>{c.mio && 'Tú: '}{c.texto || (refValida(c.ref) ? tituloDe(c.ref) : 'Un pasaje')}</span>
                {c.nuevos > 0 && <i aria-label={`${c.nuevos} sin leer`}>{c.nuevos}</i>}
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="entrada">{chats ? `Pídele su usuario a un amigo, o pásale el tuyo: @${yo.usuario}` : 'Cargando'}</p>}
      <Cuenta yo={yo} />
    </>
  )
}

function Cuenta({ yo }) {
  const [borrando, setBorrando] = useState(false)
  const borrar = useEnvio(({ clave }) => borrarCuenta(clave))
  return (
    <section className="cuenta">
      <h2>Tu cuenta</h2>
      <p>{yo.nombre}, @{yo.usuario}</p>
      <button className="enlace" onClick={salir}>Salir</button>
      {!borrando ? <button className="enlace" onClick={() => setBorrando(true)}>Borrar mi cuenta</button> : (
        <form className="formulario" onSubmit={borrar.enviar}>
          <p>Se borran tu cuenta y todos tus mensajes, también para quienes los recibieron. No se puede deshacer.</p>
          <label>Tu contraseña<input name="clave" type="password" required autoComplete="current-password" /></label>
          {borrar.error}
          <button className="boton peligro" disabled={borrar.ocupado}>Borrar todo</button>
          <button type="button" className="enlace" onClick={() => setBorrando(false)}>No borrar</button>
        </form>
      )}
    </section>
  )
}

function Pasaje({ refe, abrir }) {
  const { version } = useGuardado()
  const [texto, setTexto] = useState(CITA[refe]?.pregunta ?? CITA[refe]?.texto ?? '')
  useEffect(() => { if (!CITA[refe]) textoDe(version, refe).then(setTexto, () => {}) }, [version, refe])
  return (
    <button className="pasaje" onClick={() => abrir(refe)}>
      <strong>{tituloDe(refe)}</strong>
      <span>{texto}</span>
    </button>
  )
}

function Chat({ con, volver, abrirPasaje }) {
  const [persona, setPersona] = useState(null)
  const [mensajes, setMensajes] = useState([])
  const [bloqueado, setBloqueado] = useState(false)
  const [error, setError] = useState(null)
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const ultimo = useRef(0)
  const lista = useRef(null)

  const traer = useCallback(async () => {
    if (document.hidden) return
    try {
      const r = await pedir('chat', { con, desde: ultimo.current })
      const nuevos = r.mensajes.filter((m) => m.id > ultimo.current)
      setPersona(r.persona)
      setBloqueado(r.bloqueado)
      setError(null)
      if (nuevos.length) {
        ultimo.current = nuevos.at(-1).id
        setMensajes((l) => [...l, ...nuevos])
        refrescar()
      }
    } catch (x) { setError(x.message) }
  }, [con])
  useEffect(() => {
    traer()
    const t = setInterval(traer, 6000)
    document.addEventListener('visibilitychange', traer)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', traer) }
  }, [traer])
  useLayoutEffect(() => { lista.current.scrollTop = lista.current.scrollHeight }, [mensajes])

  const enviar = async (e) => {
    e.preventDefault()
    if (!texto.trim() || ocupado) return
    setOcupado(true)
    try {
      await pedir('enviar', { con, texto })
      setTexto('')
      await traer()
    } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const bloquear = async () => {
    try { setBloqueado((await pedir('bloquear', { con, valor: !bloqueado })).bloqueado) } catch (x) { setError(x.message) }
  }

  return (
    <main className="pantalla chat">
      <header>
        <button className="icono atras" aria-label="Volver a Mensajes" onClick={volver}><Flecha arriba /></button>
        <h1>{persona?.nombre ?? `@${con}`}<small>@{con}</small></h1>
        <button className="enlace" onClick={bloquear}>{bloqueado ? 'Desbloquear' : 'Bloquear'}</button>
      </header>
      <ul ref={lista} className="hilo" aria-live="polite">
        {persona && !mensajes.length && <li className="vacio">Escríbele, o envíale un pasaje desde el botón de compartir.</li>}
        {mensajes.map((m) => (
          <li key={m.id} data-mio={m.mio || undefined}>
            {refValida(m.ref) && <Pasaje refe={m.ref} abrir={(ref) => abrirPasaje(ref, m.mio ? undefined : persona.nombre)} />}
            {m.texto && <p>{m.texto}</p>}
          </li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      {!bloqueado && (
        <form onSubmit={enviar}>
          <textarea rows="1" maxLength={LARGO} aria-label="Mensaje" placeholder="Mensaje" value={texto} onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); e.target.form.requestSubmit() } }} />
          <button className="icono" aria-label="Enviar mensaje" disabled={!texto.trim() || ocupado}><Compartir /></button>
        </form>
      )}
    </main>
  )
}

// En la hoja de compartir: a quién, y con qué palabras.
export function EnviarAmigo({ refe, irAMensajes, avisar, cerrar }) {
  const { yo, chats } = useCuenta()
  const [con, setCon] = useState(null)
  const envio = useEnvio(async ({ otro, texto }) => {
    const para = con ?? otro?.trim()
    if (!para) throw new Error('Elige a quién enviárselo')
    await pedir('enviar', { con: para, ref: refe, texto })
    refrescar()
    avisar('Enviado')
    cerrar()
  })
  if (!yo) return <button className="boton" onClick={irAMensajes}>Enviar a un amigo en Rollo</button>
  return (
    <form className="formulario" onSubmit={envio.enviar}>
      {!!chats?.length && (
        <div className="amigos" role="group" aria-label="Enviar a">
          {chats.map((c) => <button type="button" key={c.usuario} aria-pressed={con === c.usuario} onClick={() => setCon(con === c.usuario ? null : c.usuario)}>{c.nombre}</button>)}
        </div>
      )}
      {!con && <label>{chats?.length ? 'O su usuario' : 'Usuario de tu amigo'}<input name="otro" maxLength="21" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" /></label>}
      <label>Mensaje<textarea name="texto" rows="2" maxLength={LARGO} placeholder="Pensé en ti con este pasaje" /></label>
      {envio.error}
      <button className="boton" disabled={envio.ocupado}>Enviar</button>
    </form>
  )
}
