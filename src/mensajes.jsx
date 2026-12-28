import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCuenta, pedir, acceder, cambiarCorreo, refrescar } from './lib/api.js'
import { refValida, tituloDe } from './lib/ref.js'
import { estadoAvisos, activarAvisos, desactivarAvisos, limpiarAviso } from './lib/avisos.js'
import { cerrarSesion, eliminarCuenta } from './lib/sincronia.js'
import { pideAyuda } from './datos/ayuda.js'
import { textoDe, VERSIONES } from './lib/biblia.js'
import { aReceta, deReceta } from './lib/aspecto.js'
import { dibujarLamina, rotulos } from './lib/lamina.js'
import { CITA } from './datos/citas.js'
import { Hoja } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { useGuardado, guardar, leer } from './lib/guardado.js'
import { Compartir, Flecha, Corazon, Cerrar, Responder } from './iconos.jsx'

const LARGO = 1000

export function PantallaMensajes({ con, codigo, olvidarCodigo, abrirChat, abrirPasaje, verPersona, verAyuda, irAPasajes }) {
  const { yo } = useCuenta()
  if (codigo) return <main className="pantalla"><Restablecer codigo={codigo} olvidarCodigo={olvidarCodigo} /></main>
  if (!yo) return <main className="pantalla"><Entrada /></main>
  if (con) return <Chat key={con} con={con} volver={() => abrirChat(null)} {...{ abrirPasaje, verPersona, verAyuda, irAPasajes }} />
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
  const solicitudes = chats?.filter((c) => c.estado === 'recibida') ?? []
  const charlas = chats?.filter((c) => c.estado !== 'recibida')
  const buscar = useEnvio(async ({ con }) => abrirChat((await pedir('buscar', { con })).persona.usuario))
  return (
    <>
      <h1>Mensajes</h1>
      <form className="buscar" onSubmit={buscar.enviar}>
        <input name="con" required maxLength="21" aria-label="Usuario de tu amigo" placeholder="Usuario de tu amigo" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" />
        <button className="boton" disabled={buscar.ocupado}>Escribirle</button>
      </form>
      {buscar.error}
      {solicitudes.length > 0 && (
        <section className="solicitudes">
          <h2>Quieren compartirte un pasaje</h2>
          <ul className="chats">
            {solicitudes.map((c) => (
              <li key={c.usuario}>
                <button onClick={() => abrirChat(c.usuario)} data-nuevo={c.nuevos > 0 || undefined}>
                  <Retrato persona={c} medida={48} />
                  <strong>@{c.usuario}</strong>
                  <span>{refValida(c.ref) ? tituloDe(c.ref) : 'Un pasaje'}</span>
                  {c.nuevos > 0 && <i aria-label="Sin ver">{c.nuevos}</i>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {charlas?.length ? (
        <ul className="chats">
          {charlas.map((c) => (
            <li key={c.usuario}>
              <button onClick={() => abrirChat(c.usuario)} data-nuevo={c.nuevos > 0 || undefined}>
                <Retrato persona={c} medida={48} />
                <strong>{c.nombre}</strong>
                <span>{c.mio && 'Tú: '}{c.texto || (refValida(c.ref) ? tituloDe(c.ref) : 'Un pasaje')}</span>
                {c.nuevos > 0 && <i aria-label={`${c.nuevos} sin leer`}>{c.nuevos}</i>}
              </button>
            </li>
          ))}
        </ul>
      ) : !solicitudes.length && <p className="entrada">{chats ? `Pídele su usuario a un amigo, o pásale el tuyo: @${yo.usuario}` : 'Cargando'}</p>}
      <Avisos soloOfrecer />
    </>
  )
}

// En Mi perfil: datos de la cuenta y avisos.
export function HojaCuenta({ cerrar }) {
  const { yo } = useCuenta()
  return <Hoja titulo="Mi cuenta" cerrar={cerrar}><Cuenta yo={yo} /><Avisos /></Hoja>
}

function Avisos({ soloOfrecer }) {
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
  if (!estado || estado === 'no' || (soloOfrecer && estado === 'activos')) return null
  return (
    <section className="cuenta">
      <h3>Avisos</h3>
      {estado === 'instalar' && <p>Para que tu iPhone te avise, agrega Rollo a la pantalla de inicio: toca Compartir en Safari y luego «Agregar a inicio».</p>}
      {estado === 'bloqueados' && <p>Los avisos de Rollo están bloqueados. Actívalos en los ajustes de tu dispositivo.</p>}
      {estado === 'apagados' && <><p>Te avisamos quién te escribió, sin mostrar el mensaje.</p><button className="boton" disabled={ocupado} onClick={cambiar(activarAvisos)}>{ocupado ? 'Activando' : 'Avisarme de mensajes nuevos'}</button></>}
      {estado === 'activos' && <><p>Este dispositivo te avisa cuando llega un mensaje.</p><button className="enlace" onClick={cambiar(desactivarAvisos)}>Dejar de avisarme</button></>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function Bloqueados() {
  const [personas, setPersonas] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { pedir('bloqueados').then((r) => setPersonas(r.personas), (x) => setError(x.message)) }, [])
  const soltar = (usuario) => pedir('bloquear', { con: usuario, valor: false }).then(() => {
    setPersonas((l) => l.filter((p) => p.usuario !== usuario))
    refrescar()
  }, (x) => setError(x.message))
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {personas && !personas.length && <p>No bloqueaste a nadie.</p>}
      <ul className="bloqueados">
        {personas?.map((p) => <li key={p.usuario}><span>{p.nombre} <small>@{p.usuario}</small></span><button className="enlace" onClick={() => soltar(p.usuario)}>Desbloquear</button></li>)}
      </ul>
    </>
  )
}

function Cuenta({ yo }) {
  const [abierto, setAbierto] = useState(null)
  const [hecho, setHecho] = useState(null)
  const abrir = (que) => { setAbierto(que); setHecho(null) }
  const listo = (mensaje) => { setAbierto(null); setHecho(mensaje) }
  const clave = useEnvio(async (d) => { await pedir('cambiarClave', d); listo('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.') })
  const correo = useEnvio(async (d) => { await cambiarCorreo(d); listo(d.correo ? 'Correo guardado.' : 'Correo quitado.') })
  const borrar = useEnvio(({ clave: c }) => eliminarCuenta(c))
  const [saliendo, setSaliendo] = useState(false)
  const irse = async () => {
    setSaliendo(true)
    try { await cerrarSesion() } catch (x) { setHecho(`No se pudo salir. ${x.message}`); setSaliendo(false) }
  }
  const cancelar = <button type="button" className="enlace" onClick={() => abrir(null)}>Cancelar</button>
  return (
    <section className="cuenta">
      <p>{yo.nombre}, @{yo.usuario}</p>
      {hecho && <p role="status"><strong>{hecho}</strong></p>}
      {!abierto && (
        <>
          <button className="enlace" onClick={() => abrir('correo')}>{yo.correo ? 'Cambiar mi correo' : 'Agregar un correo'}</button>
          <button className="enlace" onClick={() => abrir('clave')}>Cambiar mi contraseña</button>
          <button className="enlace" onClick={() => abrir('bloqueados')}>Personas bloqueadas</button>
          <button className="enlace" disabled={saliendo} onClick={irse}>Salir</button>
          <button className="enlace" onClick={() => abrir('borrar')}>Borrar mi cuenta</button>
          <p className="menor">Al salir, tus guardados y notas dejan de verse en este dispositivo, y vuelven cuando entres. Las notas están solo aquí: no se copian a otros dispositivos. Lee el <Privacidad />.</p>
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
      {abierto === 'bloqueados' && <><Bloqueados />{cancelar}</>}
      {abierto === 'borrar' && (
        <form className="formulario" onSubmit={borrar.enviar}>
          <p>Se borran tu cuenta, tus guardados del servidor y todos tus mensajes, también para quienes los recibieron. No se puede deshacer.</p>
          <Clave>Tu contraseña</Clave>
          {borrar.error}
          <button className="boton peligro" disabled={borrar.ocupado}>Borrar todo</button>{cancelar}
        </form>
      )}
    </section>
  )
}

const resumen = (m) => m.texto || (refValida(m.ref) ? tituloDe(m.ref) : 'Un pasaje')

// La tarjeta tal como la veía quien la envió, dibujada aquí con su receta.
const dibujos = new Map()
function dibujo(refe, receta, propia) {
  const enviada = receta?.split('.')[3]
  const version = Object.hasOwn(VERSIONES, enviada ?? '') ? enviada : propia
  const clave = `${refe}|${receta ?? version}`
  if (!dibujos.has(clave)) {
    const p = (async () => {
      const texto = CITA[refe]?.texto ?? await textoDe(version, refe)
      if (!texto) throw new Error('Sin texto')
      const blob = await dibujarLamina({ texto, ...rotulos(refe, version), ...deReceta(refe, receta, texto) }, 'publicacion')
      return { texto, url: URL.createObjectURL(blob) }
    })()
    p.catch(() => dibujos.delete(clave))
    dibujos.set(clave, p)
  }
  return dibujos.get(clave)
}

function Captura({ refe, receta, abrir }) {
  const { version } = useGuardado()
  const [d, setD] = useState(null)
  useEffect(() => {
    let activo = true
    dibujo(refe, receta, version).then((x) => activo && setD(x), () => activo && setD({ fallo: true }))
    return () => { activo = false }
  }, [refe, receta, version])
  return (
    <button className="captura" onClick={(e) => abrir(refe, e)}>
      {d?.url ? <img src={d.url} alt={`${tituloDe(refe)}: ${d.texto}`} draggable="false" /> : <span>{tituloDe(refe)}</span>}
    </button>
  )
}

// Un globo: se desliza hacia el centro para responder, y dos toques le ponen un corazón.
const DOBLE = 300
const LLEGA = 54
function Globo({ m, quien, amor, responder, amar, abrirPasaje, irA }) {
  const el = useRef(null)
  const g = useRef({ toque: 0 })
  useEffect(() => () => clearTimeout(g.current.espera), [])
  const sentido = m.mio ? -1 : 1

  const correrse = (x, suave) => {
    el.current.style.transition = suave ? 'translate .22s cubic-bezier(.2, .85, .25, 1)' : 'none'
    el.current.style.translate = x ? `${x * sentido}px` : ''
    el.current.toggleAttribute('data-listo', x >= LLEGA)
  }
  const abajo = (e) => {
    if (e.button || !e.isPrimary) return
    Object.assign(g.current, { x: e.clientX, y: e.clientY, id: e.pointerId, corre: false, fuera: false, avance: 0 })
  }
  const mover = (e) => {
    const s = g.current
    if (s.id !== e.pointerId || s.fuera) return
    const dx = (e.clientX - s.x) * sentido
    const dy = Math.abs(e.clientY - s.y)
    if (!s.corre) {
      if (dy > 10 || dx < -10) { s.fuera = true; return } // está leyendo o seleccionando
      if (dx < 10) return
      s.corre = true
      el.current.setPointerCapture(e.pointerId)
    }
    const antes = s.avance
    s.avance = Math.max(0, dx < LLEGA ? dx : LLEGA + (dx - LLEGA) * 0.25)
    if (antes < LLEGA && s.avance >= LLEGA) navigator.vibrate?.(8)
    correrse(s.avance)
  }
  const soltar = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    s.id = null
    if (s.corre) {
      correrse(0, true)
      if (e.type === 'pointerup' && s.avance >= LLEGA) responder(m)
      return
    }
    if (s.fuera || e.type !== 'pointerup' || e.target.closest('.gestos, .citado')) return
    s.doble = e.timeStamp - s.toque < DOBLE
    s.toque = s.doble ? 0 : e.timeStamp
    if (s.doble) { clearTimeout(s.espera); amar(m) }
  }
  // Abrir el pasaje espera un instante, por si el toque era el primero de dos.
  const abrir = (ref, e) => {
    const s = g.current
    if (!e.detail) return abrirPasaje(ref)
    if (s.corre || s.doble) return
    clearTimeout(s.espera)
    s.espera = setTimeout(() => abrirPasaje(ref), DOBLE)
  }

  return (
    <li id={`m${m.id}`} data-mio={m.mio || undefined} data-amor={!!amor || undefined}>
      <span className="flecha-responder" aria-hidden="true"><Responder /></span>
      <div ref={el} className="globo" data-captura={refValida(m.ref) || undefined} onPointerDown={abajo} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
        onMouseDown={(e) => e.detail > 1 && e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
        {m.responde && (
          <button className="citado" onClick={() => irA(m.responde.id)}>
            <strong>{m.responde.mio ? 'Tú' : quien}</strong><span>{resumen(m.responde)}</span>
          </button>
        )}
        {refValida(m.ref) && <Captura refe={m.ref} receta={m.vista} abrir={abrir} />}
        {m.texto && <p>{m.texto}</p>}
        {amor && <span className="amor" role="img" aria-label={amor.mio && amor.suyo ? 'Corazón de los dos' : amor.mio ? 'Tu corazón' : `Corazón de ${quien}`}><Corazon lleno />{amor.mio && amor.suyo && 2}</span>}
        <span className="gestos">
          <button aria-label="Responder" onClick={() => responder(m)}><Responder /></button>
          <button aria-label="Corazón" aria-pressed={!!amor?.mio} onClick={() => amar(m)}><Corazon lleno={!!amor?.mio} /></button>
        </span>
      </div>
    </li>
  )
}

function Chat({ con, volver, abrirPasaje, verPersona, verAyuda, irAPasajes }) {
  const [persona, setPersona] = useState(null)
  const [mensajes, setMensajes] = useState([])
  const [bloqueado, setBloqueado] = useState(false)
  const [estado, setEstado] = useState(null)
  const [opciones, setOpciones] = useState(false)
  const puede = estado === 'amigos' && !bloqueado
  const [error, setError] = useState(null)
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const ultimo = useRef(0)
  const lista = useRef(null)
  const campo = useRef(null)
  const { gestos } = useGuardado()
  const [corazones, setCorazones] = useState({})
  const cambios = useRef(0) // una respuesta pedida antes de mi último corazón llega vieja
  const [aQuien, setAQuien] = useState(null)

  const traer = useCallback(async () => {
    if (document.hidden) return
    const vuelta = cambios.current
    try {
      const r = await pedir('chat', { con, desde: ultimo.current })
      const nuevos = r.mensajes.filter((m) => m.id > ultimo.current)
      setPersona(r.persona)
      setBloqueado(r.bloqueado)
      setEstado(r.estado)
      setError(null)
      if (vuelta === cambios.current) {
        const c = {}
        for (const { id, mio } of r.corazones) c[id] = { ...c[id], [mio ? 'mio' : 'suyo']: true }
        setCorazones((v) => (JSON.stringify(v) === JSON.stringify(c) ? v : c))
      }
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
  // Pegada al final mientras no se suba a leer, también cuando algo crece después.
  const alFinal = useRef(true)
  useLayoutEffect(() => {
    const el = lista.current
    if (alFinal.current || mensajes.at(-1)?.mio) el.scrollTop = el.scrollHeight
  }, [mensajes, corazones, aQuien, bloqueado])
  useEffect(() => {
    const el = lista.current
    const ro = new ResizeObserver(() => { if (alFinal.current) el.scrollTop = el.scrollHeight })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const enviar = async (e) => {
    e.preventDefault()
    if (!texto.trim() || ocupado) return
    setOcupado(true)
    try {
      await pedir('enviar', { con, texto, responde: aQuien?.id ?? null })
      setTexto('')
      setAQuien(null)
      await traer()
    } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const responder = (m) => {
    if (!puede) return
    setAQuien(m)
    campo.current?.focus()
    if (!gestos) guardar({ gestos: true })
  }
  const amar = async (m) => {
    if (!puede) return
    const valor = !corazones[m.id]?.mio
    const poner = (v) => setCorazones(({ [m.id]: c, ...resto }) => (v || c?.suyo ? { ...resto, [m.id]: { ...c, mio: v || undefined } } : resto))
    cambios.current++
    poner(valor)
    if (valor) navigator.vibrate?.(8)
    if (!gestos) guardar({ gestos: true })
    try { await pedir('corazon', { id: m.id, valor }) } catch (x) { poner(!valor); setError(x.message) }
    cambios.current++
  }
  const irA = (id) => {
    const li = document.getElementById(`m${id}`)
    if (!li) return
    li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    li.classList.remove('señalado')
    requestAnimationFrame(() => li.classList.add('señalado'))
  }
  const hacer = (accion, datos, irse) => async () => {
    try {
      await pedir(accion, { con, ...datos })
      refrescar()
      if (irse) volver()
      else await traer()
    } catch (x) { setError(x.message) }
  }
  // Solo mira lo último que se dijo o se está escribiendo, y solo aquí.
  const alerta = pideAyuda(texto) || mensajes.slice(-6).some((m) => pideAyuda(m.texto))

  return (
    <main className="pantalla chat">
      <header>
        <button className="icono atras" aria-label="Volver a Mensajes" onClick={volver}><Flecha arriba /></button>
        <button className="quien" disabled={!persona} onClick={() => verPersona(persona)} aria-label={`Ver el perfil de ${persona?.nombre ?? con}`}><Retrato persona={persona ?? { usuario: con, nombre: con }} medida={40} /></button>
        <h1>{persona?.nombre ?? `@${con}`}<small>@{con}</small></h1>
        <button className="enlace" onClick={() => setOpciones(true)}>Opciones</button>
      </header>
      <ul ref={lista} className="hilo" aria-live="polite" onScroll={({ currentTarget: l }) => { alFinal.current = l.scrollHeight - l.scrollTop - l.clientHeight < 40 }}>
        {estado === 'amigos' && !mensajes.length && <li className="vacio">Escríbele, o envíale un pasaje desde el botón de compartir.</li>}
        {mensajes.map((m) => (
          <Globo key={m.id} m={m} quien={persona.nombre} amor={corazones[m.id]} responder={responder} amar={amar} irA={irA}
            abrirPasaje={(ref) => abrirPasaje(ref, m.mio ? undefined : persona.nombre)} />
        ))}
        {!gestos && puede && mensajes.length > 0 && <li className="vacio">Desliza un mensaje para responderlo. Tócalo dos veces para ponerle un corazón.</li>}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      {alerta && <p className="alerta">Si tú o tu amigo están en peligro, no lo lleven solos. <button className="enlace" onClick={verAyuda}>Ver ayuda</button></p>}
      {bloqueado && <div className="umbral"><p>Bloqueaste a esta persona.</p><button className="boton claro" onClick={hacer('bloquear', { valor: false })}>Desbloquear</button></div>}
      {!bloqueado && estado === 'recibida' && (
        <div className="umbral">
          <p><strong>¿Conoces a @{con}?</strong> Si aceptas, podrán escribirse y verá tu foto y tu bio. Si rechazas, no se entera.</p>
          <div className="botones">
            <button className="boton" onClick={hacer('aceptar')}>Aceptar</button>
            <button className="boton claro" onClick={hacer('ocultar', {}, true)}>Rechazar</button>
          </div>
        </div>
      )}
      {!bloqueado && estado === 'enviada' && <div className="umbral"><p>Le llegó tu pasaje. Podrán escribirse cuando te acepte.</p></div>}
      {!bloqueado && estado === 'nueva' && (
        <div className="umbral"><p>La primera vez se empieza con un pasaje. Elige uno, toca Compartir y escribe @{con}.</p><button className="boton" onClick={irAPasajes}>Elegir un pasaje</button></div>
      )}
      {puede && aQuien && (
        <div className="respondiendo">
          <p><strong>Respondes a {aQuien.mio ? 'tu mensaje' : persona.nombre}</strong><span>{resumen(aQuien)}</span></p>
          <button className="icono" aria-label="No responder a este mensaje" onClick={() => setAQuien(null)}><Cerrar /></button>
        </div>
      )}
      {puede && (
        <form onSubmit={enviar}>
          <textarea ref={campo} rows="1" maxLength={LARGO} aria-label="Mensaje" placeholder="Mensaje" value={texto} onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); e.target.form.requestSubmit() } }} />
          <button className="icono" aria-label="Enviar mensaje" disabled={!texto.trim() || ocupado}><Compartir /></button>
        </form>
      )}
      {opciones && (
        <HojaOpciones {...{ con, bloqueado, verAyuda }} cerrar={() => setOpciones(false)} salir={volver}
          verPerfil={persona && (() => verPersona(persona))} hayMensajes={mensajes.length > 0} />
      )}
    </main>
  )
}

const MOTIVOS = [['acoso', 'Me molesta, me amenaza o insiste'], ['sexual', 'Me pide o me manda algo sexual'], ['suplantacion', 'Se hace pasar por otra persona'], ['otro', 'Otra cosa']]

function HojaOpciones({ con, bloqueado, verPerfil, verAyuda, hayMensajes, cerrar, salir }) {
  const [paso, setPaso] = useState(null)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const hacer = (accion, datos, despues) => async () => {
    setOcupado(true)
    setError(null)
    try { await pedir(accion, { con, ...datos }); refrescar(); despues() } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const irse = () => { cerrar(); salir() }
  const denuncia = useEnvio(async ({ motivo, detalle }) => {
    await pedir('denunciar', { con, motivo, detalle })
    refrescar()
    setPaso('denunciado')
  })
  const luego = (f) => () => { cerrar(); f() }
  return (
    <Hoja titulo={paso === 'denunciar' ? 'Denunciar' : `@${con}`} cerrar={paso === 'denunciado' ? irse : cerrar}>
      {!paso && (
        <ul className="opciones">
          {verPerfil && <li><button onClick={luego(verPerfil)}>Ver perfil</button></li>}
          {hayMensajes && <li><button onClick={() => setPaso('quitar')}>Quitar conversación</button></li>}
          <li><button disabled={ocupado} onClick={bloqueado ? hacer('bloquear', { valor: false }, irse) : () => setPaso('bloquear')}>{bloqueado ? 'Desbloquear' : 'Bloquear'}</button></li>
          <li><button className="grave" onClick={() => setPaso('denunciar')}>Denunciar</button></li>
          <li><button onClick={luego(verAyuda)}>Necesito ayuda</button></li>
        </ul>
      )}
      {paso === 'quitar' && (
        <>
          <p>Deja de verse en tu lista. La otra persona conserva la suya, y si te vuelve a escribir, aparece de nuevo.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('ocultar', {}, irse)}>Quitar</button><button className="boton claro" onClick={() => setPaso(null)}>Volver</button></div>
        </>
      )}
      {paso === 'bloquear' && (
        <>
          <p>No podrá escribirte ni ver tu foto y tu bio, y la conversación sale de tu lista. Puedes deshacerlo en Mi perfil, Cuenta y avisos.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('bloquear', { valor: true }, irse)}>Bloquear</button><button className="boton claro" onClick={() => setPaso(null)}>Volver</button></div>
        </>
      )}
      {paso === 'denunciar' && (
        <form className="formulario" onSubmit={denuncia.enviar}>
          <fieldset>
            <legend>¿Qué pasó?</legend>
            {MOTIVOS.map(([id, t]) => <label key={id} className="opcion"><input type="radio" name="motivo" value={id} required /><span>{t}</span></label>)}
          </fieldset>
          <label>Si quieres, cuéntanos más<textarea name="detalle" rows="2" maxLength="500" /></label>
          <p className="menor">Se bloquea a @{con}, sin avisarle. Quien administra Rollo recibe tu denuncia con una copia de los últimos mensajes, que se guarda 90 días.</p>
          {denuncia.error}
          <button className="boton peligro" disabled={denuncia.ocupado}>Denunciar y bloquear</button>
        </form>
      )}
      {paso === 'denunciado' && (
        <>
          <p><strong>Gracias por avisar.</strong> Recibimos tu denuncia y @{con} ya no puede escribirte. La revisa una sola persona, así que puede tardar.</p>
          <p>Si estás en peligro, no esperes a que la leamos. Cuéntaselo hoy a un adulto de confianza.</p>
          <div className="botones"><button className="boton" onClick={() => { irse(); verAyuda() }}>Ver ayuda</button><button className="boton claro" onClick={irse}>Listo</button></div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

// En la hoja de compartir: a quién, y con qué palabras.
export function EnviarAmigo({ refe, vista, irAMensajes, avisar, cerrar }) {
  const { yo, chats } = useCuenta()
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const [con, setCon] = useState(null)
  const envio = useEnvio(async ({ otro, texto }) => {
    const para = con ?? otro?.trim()
    if (!para) throw new Error('Elige a quién enviárselo')
    await pedir('enviar', { con: para, ref: refe, texto: con ? texto : '', vista: aReceta(refe, vista, leer().version) })
    refrescar()
    avisar(con ? 'Enviado' : 'Enviado. Podrán escribirse cuando te acepte')
    cerrar()
  })
  if (!yo) return <button className="boton" onClick={irAMensajes}>Enviar a un amigo en Rollo</button>
  return (
    <form className="formulario" onSubmit={envio.enviar}>
      {!!amigos.length && (
        <div className="amigos" role="group" aria-label="Enviar a">
          {amigos.map((c) => <button type="button" key={c.usuario} aria-pressed={con === c.usuario} onClick={() => setCon(con === c.usuario ? null : c.usuario)}><Retrato persona={c} medida={30} />{c.nombre}</button>)}
        </div>
      )}
      {!con && <label>{amigos.length ? 'O el usuario de alguien nuevo' : 'Usuario de tu amigo'}<input name="otro" maxLength="21" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" /></label>}
      {con ? <label>Mensaje<textarea name="texto" rows="2" maxLength={LARGO} placeholder="Pensé en ti con este pasaje" /></label>
        : <p className="menor">La primera vez le llega solo el pasaje. Cuando te acepte, podrán escribirse.</p>}
      {envio.error}
      <button className="boton" disabled={envio.ocupado}>Enviar</button>
    </form>
  )
}
