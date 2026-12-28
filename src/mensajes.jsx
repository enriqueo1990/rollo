import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCuenta, pedir, acceder, salir, borrarCuenta, cambiarCorreo, refrescar } from './lib/api.js'
import { refValida, tituloDe } from './lib/ref.js'
import { estadoAvisos, activarAvisos, desactivarAvisos, limpiarAviso } from './lib/avisos.js'
import { textoDe } from './lib/biblia.js'
import { CITA } from './datos/citas.js'
import { useGuardado } from './lib/guardado.js'
import { Compartir, Flecha } from './iconos.jsx'

const LARGO = 1000

export function PantallaMensajes({ con, codigo, olvidarCodigo, abrirChat, abrirPasaje }) {
  const { yo } = useCuenta()
  if (codigo) return <main className="pantalla"><Restablecer codigo={codigo} olvidarCodigo={olvidarCodigo} /></main>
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

const Clave = ({ children, name = 'clave', nueva }) => (
  <label>{children}<input name={name} type="password" required minLength={nueva ? 8 : undefined} maxLength="72" autoComplete={nueva ? 'new-password' : 'current-password'} /></label>
)
const Usuario = () => (
  <label>Usuario<input name="usuario" required maxLength="21" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" /></label>
)
const Privacidad = () => <a href={`${import.meta.env.BASE_URL}privacidad.html`} target="_blank" rel="noopener">aviso de privacidad</a>

// Llega desde el enlace del correo.
function Restablecer({ codigo, olvidarCodigo }) {
  const { enviar, error, ocupado } = useEnvio(async ({ nueva }) => { await acceder('restablecer', { codigo, nueva }); olvidarCodigo() })
  return (
    <>
      <h1>Contraseña nueva</h1>
      <form className="formulario" onSubmit={enviar}>
        <Clave name="nueva" nueva>Elige una contraseña</Clave>
        <p className="menor">Al menos 8 caracteres.</p>
        {error}
        <button className="boton" disabled={ocupado}>Guardar y entrar</button>
      </form>
      <button className="enlace" onClick={olvidarCodigo}>Volver</button>
    </>
  )
}

function Olvido({ volver }) {
  const [pedido, setPedido] = useState(false)
  const { enviar, error, ocupado } = useEnvio(async (d) => { await pedir('recuperar', d); setPedido(true) })
  return (
    <>
      <h1>Olvidé mi contraseña</h1>
      {pedido ? <p className="entrada" role="status">Si esa cuenta tiene un correo, te enviamos un enlace que sirve durante una hora. Mira también en el correo no deseado.</p> : (
        <form className="formulario" onSubmit={enviar}>
          <Usuario />
          {error}
          <button className="boton" disabled={ocupado}>Enviarme un enlace</button>
          <p className="menor">Si no dejaste un correo en tu cuenta, escribe a <a href="mailto:hola@rollobiblia.com">hola@rollobiblia.com</a>.</p>
        </form>
      )}
      <button className="enlace" onClick={volver}>Volver</button>
    </>
  )
}

function Entrada() {
  const [nueva, setNueva] = useState(true)
  const [olvido, setOlvido] = useState(false)
  const { enviar, error, ocupado } = useEnvio((d) => acceder(nueva ? 'registro' : 'entrar', d))
  if (olvido) return <Olvido volver={() => { setOlvido(false); setNueva(false) }} />
  return (
    <>
      <h1>Mensajes</h1>
      <p className="entrada">Envía pasajes a tus amigos y conversen sobre lo que leen. Para lo demás no hace falta cuenta.</p>
      <form className="formulario" onSubmit={enviar}>
        {nueva && <label>Tu nombre<input name="nombre" required maxLength="40" autoComplete="name" /></label>}
        <Usuario />
        <Clave nueva={nueva}>Contraseña</Clave>
        {nueva && <p className="menor">Al menos 8 caracteres.</p>}
        {nueva && <label>Correo, si quieres<input name="correo" type="email" maxLength="254" autoComplete="email" /></label>}
        {nueva && <p className="menor">Solo para recuperar tu contraseña. Nadie más lo ve.</p>}
        {nueva && <label className="acepto"><input name="edad" type="checkbox" required /><span>Tengo 13 años o más y leí el <Privacidad /></span></label>}
        {error}
        <button className="boton" disabled={ocupado}>{nueva ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      <button className="enlace" onClick={() => setNueva(!nueva)}>{nueva ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button>
      {!nueva && <button className="enlace" onClick={() => setOlvido(true)}>Olvidé mi contraseña</button>}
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
      <Avisos />
      <Cuenta yo={yo} />
    </>
  )
}

function Avisos() {
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { estadoAvisos().then(setEstado, () => {}) }, [])
  const cambiar = (accion) => async () => {
    setError(null)
    setOcupado(true)
    try { setEstado(await accion()) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  if (!estado || estado === 'no') return null
  return (
    <section className="cuenta">
      <h2>Avisos</h2>
      {estado === 'instalar' && <p>Para que tu iPhone te avise, agrega Rollo a la pantalla de inicio: toca Compartir en Safari y luego «Agregar a inicio».</p>}
      {estado === 'bloqueados' && <p>Los avisos de Rollo están bloqueados. Actívalos en los ajustes de tu dispositivo.</p>}
      {estado === 'apagados' && <><p>Te avisamos quién te escribió, sin mostrar el mensaje.</p><button className="boton" disabled={ocupado} onClick={cambiar(activarAvisos)}>{ocupado ? 'Activando' : 'Avisarme de mensajes nuevos'}</button></>}
      {estado === 'activos' && <><p>Este dispositivo te avisa cuando llega un mensaje.</p><button className="enlace" onClick={cambiar(desactivarAvisos)}>Dejar de avisarme</button></>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function Cuenta({ yo }) {
  const [abierto, setAbierto] = useState(null)
  const [hecho, setHecho] = useState(null)
  const abrir = (que) => { setAbierto(que); setHecho(null) }
  const listo = (mensaje) => { setAbierto(null); setHecho(mensaje) }
  const clave = useEnvio(async (d) => { await pedir('cambiarClave', d); listo('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.') })
  const correo = useEnvio(async (d) => { await cambiarCorreo(d); listo(d.correo ? 'Correo guardado.' : 'Correo quitado.') })
  const borrar = useEnvio(({ clave: c }) => borrarCuenta(c))
  const cancelar = <button type="button" className="enlace" onClick={() => abrir(null)}>Cancelar</button>
  return (
    <section className="cuenta">
      <h2>Tu cuenta</h2>
      <p>{yo.nombre}, @{yo.usuario}</p>
      {hecho && <p role="status"><strong>{hecho}</strong></p>}
      {!abierto && (
        <>
          <button className="enlace" onClick={() => abrir('correo')}>{yo.correo ? 'Cambiar mi correo' : 'Agregar un correo'}</button>
          <button className="enlace" onClick={() => abrir('clave')}>Cambiar mi contraseña</button>
          <button className="enlace" onClick={salir}>Salir</button>
          <button className="enlace" onClick={() => abrir('borrar')}>Borrar mi cuenta</button>
          <p className="menor">Lee el <Privacidad />.</p>
        </>
      )}
      {abierto === 'correo' && (
        <form className="formulario" onSubmit={correo.enviar}>
          <label>Correo<input name="correo" type="email" maxLength="254" defaultValue={yo.correo ?? ''} autoComplete="email" /></label>
          <p className="menor">Solo para recuperar tu contraseña. Déjalo vacío para quitarlo.</p>
          <Clave>Tu contraseña</Clave>
          {correo.error}
          <button className="boton" disabled={correo.ocupado}>Guardar correo</button>{cancelar}
        </form>
      )}
      {abierto === 'clave' && (
        <form className="formulario" onSubmit={clave.enviar}>
          <Clave>Contraseña actual</Clave>
          <Clave name="nueva" nueva>Contraseña nueva</Clave>
          {clave.error}
          <button className="boton" disabled={clave.ocupado}>Cambiar contraseña</button>{cancelar}
        </form>
      )}
      {abierto === 'borrar' && (
        <form className="formulario" onSubmit={borrar.enviar}>
          <p>Se borran tu cuenta y todos tus mensajes, también para quienes los recibieron. No se puede deshacer.</p>
          <Clave>Tu contraseña</Clave>
          {borrar.error}
          <button className="boton peligro" disabled={borrar.ocupado}>Borrar todo</button>{cancelar}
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
        limpiarAviso(con)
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
