import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useCuenta, cuenta, pedir, enviarA, charlas, salida, acceder, entrarCon, cambiarCorreo, pedirConfirmacion, crearRescate, refrescar, mostrarVisto, mostrarGuardados } from './lib/api.js'
import { urge } from './lib/dia.js'
import { refValida, tituloDe } from './lib/ref.js'
import { HISTORIA, historiaDe } from './datos/historias.js'
import { estadoAvisos, activarAvisos, desactivarAvisos, preferirAvisos, limpiarAviso, ofrecerAvisos, ahoraNo } from './lib/avisos.js'
import { cerrarSesion, eliminarCuenta, llevarNotas } from './lib/sincronia.js'
import { pideAyuda } from './datos/ayuda.js'
import { aReceta, burbujaDe } from './lib/aspecto.js'
import { Hoja, Contacto, Espera, despedir } from './hojas.jsx'
import { Fila, Interruptor, Seccion, Segmentos } from './sistema.jsx'
import { FormSobre } from './sobre.jsx'
import { Retrato } from './perfil.jsx'
import { Captura, PortadaHistoria } from './captura.jsx'
import { FilaHoy } from './hoy.jsx'
import { FilaPasaje } from './eco.jsx'
import { esReaccion, primerNombre } from './datos/reacciones.js'
import { PLANES } from './datos/planes.js'
import { useGuardado, guardar, leer } from './lib/guardado.js'
import { RuloVivo } from './rulo-vivo.jsx'
import { PorUso, Sticker } from './sticker.jsx'
import { usarSticker } from './lib/usados.js'
import { Rulo } from './rulo.jsx'
import { RULO, deRulo, ruloNuevo } from './datos/novedades.js'
import { avanceDe, invitacionDe, juegoDe } from './datos/juegos.js'
import { stickerDe, nombreDe, codigoDe } from './datos/stickers.js'
import { Compartir, Flecha, Corazon, Cerrar, Responder, Mas, Invitar, Puntos, Grupo, Callado } from './iconos.jsx'
import { Invitacion } from './invitacion.jsx'
import { CaraDeChat, CaraGrupo, Caras, ChatGrupo, claveDe, loUltimoDe, quienesEstan } from './grupos.jsx'
import { DOS_SEMANAS } from './lib/ofrecer.js'
import { sinSoltar, useTeclado } from './lib/teclado.js'

export const LARGO = 1000

export function PantallaMensajes({ con, volver, borrador, usarBorrador, luego, codigo, olvidarCodigo, abrirChat, abrirPasaje, verPersona, verAyuda, irAPasajes, abrirHoja }) {
  const { yo } = useCuenta()
  // Al abrir un chat, el foco va a su nombre; al volver, a su fila. Si no, el teclado y el lector de pantalla empiezan de cero.
  const antes = useRef(null)
  useEffect(() => {
    const de = antes.current
    antes.current = con
    if (de === con || (!de && !con)) return
    const capa = document.querySelector('.capa[data-vista=mensajes]')
    if (!capa || capa.inert) return
    const fila = [...capa.querySelectorAll('[data-con]')].find((b) => b.dataset.con === de)
    ;(con ? capa.querySelector('.chat h1') : fila ?? capa.querySelector('.titular h1'))?.focus({ preventScroll: true })
  }, [con])
  if (codigo) return <main className="pantalla"><Restablecer codigo={codigo} olvidarCodigo={olvidarCodigo} /></main>
  if (!yo) return <main className="pantalla"><Entrada luego={luego} mirar={irAPasajes} /></main>
  return (
    <>
      <main className={con ? 'pantalla tras-chat' : 'pantalla'} inert={!!con} aria-hidden={!!con}><Lista activa={!con} abrirChat={abrirChat} abrirHoja={abrirHoja} /></main>
      {con === RULO ? <ChatRulo volver={volver} abrirHoja={abrirHoja} /> : con?.[0] === '#' ? <ChatGrupo key={con} clave={con} {...{ volver, abrirPasaje, verAyuda, abrirHoja }} /> : con && <Chat key={con} con={con} borrador={borrador?.con === con ? borrador : null} usarBorrador={usarBorrador} volver={volver} {...{ abrirPasaje, verPersona, verAyuda, abrirHoja }} />}
    </>
  )
}

// Un formulario que muestra su error y no se envía dos veces.
export function useEnvio(accion) {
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
  <label>{children}{nueva && <small>Al menos 8 caracteres</small>}<input name={name} type="password" required minLength={nueva ? 8 : undefined} maxLength="72" autoComplete={nueva ? 'new-password' : 'current-password'} /></label>
)
const Usuario = (props) => (
  <label>Usuario<small>Así te encuentran tus amigos. De 3 a 20 letras o números</small><input {...props} name="usuario" required maxLength="21" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" /></label>
)
// Para entrar sirve cualquiera de los dos.
const UsuarioOCorreo = () => (
  <label>Usuario o correo<input name="usuario" required maxLength="254" autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck="false" /></label>
)
const Terminos = () => <a href={`${import.meta.env.BASE_URL}terminos.html`} target="_blank" rel="noopener">términos de uso</a>
const Privacidad = () => <a href={`${import.meta.env.BASE_URL}privacidad.html`} target="_blank" rel="noopener">aviso de privacidad</a>

// Llega desde el enlace del correo.
function Restablecer({ codigo, olvidarCodigo }) {
  const { enviar, error, ocupado } = useEnvio(async ({ nueva }) => { await acceder('restablecer', { codigo, nueva }); olvidarCodigo() })
  return (
    <div className="entrada-cuenta">
      <div className="titular"><h1>Contraseña nueva</h1></div>
      <form className="formulario" onSubmit={enviar}>
        <Clave name="nueva" nueva>Elige una contraseña</Clave>
        {error}
        <button className="boton" disabled={ocupado}>Guardar y entrar</button>
      </form>
      <button className="enlace" onClick={olvidarCodigo}>Volver</button>
    </div>
  )
}

function Olvido({ volver }) {
  const [pedido, setPedido] = useState(false)
  const [conCodigo, setConCodigo] = useState(false)
  const { enviar, error, ocupado } = useEnvio(async (d) => { await pedir('recuperar', d); setPedido(true) })
  const rescate = useEnvio((d) => acceder('usarRescate', d))
  if (conCodigo) return (
    <div className="entrada-cuenta">
      <div className="titular"><h1>Entrar con mi código</h1></div>
      <form className="formulario" onSubmit={rescate.enviar}>
        <UsuarioOCorreo />
        <label>Código de recuperación<input name="codigo" required maxLength="40" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck="false" /></label>
        <Clave name="nueva" nueva>Elige una contraseña nueva</Clave>
        <p className="menor">El código sirve una sola vez.</p>
        {rescate.error}
        <button className="boton" disabled={rescate.ocupado}>Guardar y entrar</button>
      </form>
      <button className="enlace" onClick={() => setConCodigo(false)}>Volver</button>
    </div>
  )
  return (
    <div className="entrada-cuenta">
      <div className="titular"><h1>Olvidé mi contraseña</h1></div>
      {pedido ? <p className="entrada" role="status">Si esa cuenta tiene un correo, te enviamos un enlace que sirve durante una hora. Mira también en el correo no deseado.</p> : (
        <form className="formulario" onSubmit={enviar}>
          <UsuarioOCorreo />
          {error}
          <button className="boton" disabled={ocupado}>Enviarme un enlace</button>
        </form>
      )}
      <button className="enlace" onClick={() => setConCodigo(true)}>Tengo un código de recuperación</button>
      <p className="menor">Si no dejaste un correo ni guardaste un código, escribe a <a href="mailto:hola@rollobiblia.com">hola@rollobiblia.com</a>.</p>
      <button className="enlace" onClick={volver}>Volver</button>
    </div>
  )
}

const enfocar = (el) => { el?.focus(); el?.closest('.pantalla')?.scrollTo(0, 0) }

// Se escribe como se quiera y queda como el servidor lo acepta.
const deUsuario = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trimStart().replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 20)

const VUELVE = [
  ['correo', 'Con mi correo', 'Te enviamos un enlace para volver a entrar.'],
  ['codigo', 'Con un código', 'Te lo damos al crear la cuenta, para que lo guardes. No hace falta un correo.'],
]

function Entrada({ luego, mirar }) {
  const { invita } = useGuardado()
  const [nueva, setNueva] = useState(true)
  const [olvido, setOlvido] = useState(false)
  // Mientras no lo cambie, se le propone uno con su primer nombre: el apellido no se publica sin querer.
  const [usuario, setUsuario] = useState('')
  const [propio, setPropio] = useState(false)
  const [cifra] = useState(() => 10 + Math.floor(Math.random() * 90))
  const proponer = (nombre) => { if (propio) return; const n = deUsuario(primerNombre(nombre.trim())).slice(0, 17); setUsuario(n && `${n}${cifra}`) }
  const [vuelve, setVuelve] = useState('correo')
  // Con código, primero se muestra: al entrar, la app sigue sola a la invitación o al chat y lo taparía.
  const [recien, setRecien] = useState(null)
  const { enviar, error, ocupado } = useEnvio(async (d) => {
    if (!nueva) return acceder('entrar', d)
    const r = await pedir('registro', { ...d, rescate: vuelve === 'codigo' })
    if (r.codigo) setRecien(r); else entrarCon(r)
  })
  if (recien) return (
    <div className="entrada-cuenta">
      <div className="titular"><h1 ref={enfocar} tabIndex="-1">Tu código de recuperación</h1></div>
      <Rescate codigo={recien.codigo} usuario={recien.yo.usuario} listo={() => entrarCon(recien)} />
    </div>
  )
  if (olvido) return <Olvido volver={() => { setOlvido(false); setNueva(false) }} />
  const invitado = luego?.tipo === 'conectar' && invita
  return (
    <div className="entrada-cuenta">
      <div className="titular"><h1>{invitado ? `@${invita.de} te invita a leer la Biblia` : 'Mensajes'}</h1></div>
      <p className="entrada">{['compartir', 'compartirHistoria'].includes(luego?.tipo) ? `Crea tu cuenta, invita a tus amigos y envíales ${luego.id ? HISTORIA[luego.id].titulo : tituloDe(luego.ref)}.`
        : invitado ? 'En Rollo Biblia los amigos leen juntos y conversan. Crea tu cuenta para conectar.'
          : 'Conversa con tus amigos sobre lo que leen. Para lo demás no hace falta cuenta.'}</p>
      <div className="segmentos" role="group" aria-label="Con o sin cuenta" style={{ '--n': 2, '--va': +!nueva }}>
        <button aria-pressed={nueva} onClick={() => setNueva(true)}>Crear cuenta</button>
        <button aria-pressed={!nueva} onClick={() => setNueva(false)}>Ya tengo cuenta</button>
      </div>
      <form className="formulario" onSubmit={enviar}>
        {nueva && <label>Tu nombre<input name="nombre" required maxLength="40" autoComplete="name" onChange={(e) => proponer(e.target.value)} /></label>}
        {nueva ? <Usuario value={usuario} onFocus={(e) => { if (!propio) e.target.select() }} onChange={(e) => { setPropio(true); setUsuario(deUsuario(e.target.value)) }} minLength={3} /> : <UsuarioOCorreo />}
        <Clave nueva={nueva}>Contraseña</Clave>
        {nueva && <Segmentos titulo="Si olvidas la contraseña" nombre="vuelve" valor={vuelve} opciones={VUELVE} cambiar={setVuelve} />}
        {nueva && vuelve === 'correo' && <label>Tu correo<small>Solo para recuperar tu cuenta. Nadie más lo ve</small><input name="correo" type="email" required maxLength="254" autoComplete="email" /></label>}
        {nueva && <label className="acepto"><input name="edad" type="checkbox" required /><span>Tengo 13 años o más y acepto los <Terminos /> y el <Privacidad /></span></label>}
        {error}
        <button className="boton" disabled={ocupado}>{nueva ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      {!nueva && <button className="enlace" onClick={() => setOlvido(true)}>Olvidé mi contraseña</button>}
      {invitado && <button className="enlace" onClick={mirar}>Primero quiero ver la app</button>}
    </div>
  )
}

// Al invitar: el usuario no siempre dice quién es. La nota se ve antes de aceptar.
export function Presentarse({ invitar, boton = 'Enviar invitación', ocupado, children }) {
  const [nota, setNota] = useState('')
  const [yendo, setYendo] = useState(false)
  const [falta, setFalta] = useState(false)
  const campo = useRef(null)
  const enviar = async (e) => {
    e.preventDefault()
    if (yendo) return
    // Las mismas tres letras que pide el servidor.
    if ((nota.match(/\p{L}/gu) ?? []).length < 3) { setFalta(true); campo.current.focus(); return }
    setYendo(true)
    await invitar(nota.trim())
    setYendo(false)
  }
  return (
    <form className="presentarse" onSubmit={enviar}>
      <label>Dile quién eres<input ref={campo} value={nota} onChange={(e) => { setNota(e.target.value); setFalta(false) }} aria-required="true" aria-invalid={falta || undefined} maxLength="80" placeholder="Soy Marta, del coro" autoComplete="off" enterKeyHint="send" /></label>
      {falta && <p className="error" role="alert">Escribe quién eres, para que te reconozca</p>}
      <div className="botones"><button className="boton" disabled={ocupado || yendo}>{boton}</button>{children}</div>
    </form>
  )
}

function Lista({ activa, abrirChat, abrirHoja }) {
  const { yo, chats, grupos, fallo } = useCuenta()
  useEffect(() => { if (activa) refrescar() }, [activa])
  const invitaciones = chats?.filter((c) => c.estado === 'recibida') ?? []
  const charlas = chats?.filter((c) => c.estado !== 'recibida' && !c.oculto).concat(grupos?.filter((g) => g.estado === 'dentro') ?? []).sort((a, b) => urge(b) - urge(a) || b.t - a.t)
  const aGrupos = grupos?.filter((g) => g.estado === 'invitado') ?? []
  const porResponder = [...invitaciones, ...aGrupos].sort((a, b) => b.t - a.t)
  const [todas, setTodas] = useState(false)
  const [nuevo, setNuevo] = useState(false)
  const { rulo } = useGuardado()
  // Con algo nuevo, Rulo va por fecha, como los demás, pero nunca antes de quien pide oración. Ya leído, al final.
  const dijo = deRulo(rulo).at(-1)
  const lugar = ruloNuevo(rulo) ? charlas?.findIndex((c) => !urge(c) && c.t < dijo.t) ?? -1 : -1
  const antesDeRulo = lugar < 0 ? charlas?.length : lugar
  const hayAmigos = chats?.some((c) => c.estado === 'amigos')
  const [error, setError] = useState(null)
  const aceptar = async (con) => { try { await pedir('aceptar', { con }); await refrescar(); abrirChat(con) } catch (x) { setError(x.message) } }
  const [dicho, setDicho] = useState('')
  const [sigue, setSigue] = useState(null)
  const tarjetas = useRef(null)
  const titulo = useRef(null)
  const rechazar = async (con) => {
    const lugar = porResponder.findIndex((c) => c.usuario === con)
    setDicho('')
    try { await pedir('ocultar', { con }); await refrescar(); setDicho('Invitación rechazada'); setSigue(lugar) } catch (x) { setError(x.message) }
  }
  // Se fue la tarjeta que tenía el foco: pasa a la que ocupa su lugar.
  useEffect(() => {
    if (sigue === null) return
    setSigue(null)
    if (document.activeElement && document.activeElement !== document.body) return
    const quedan = [...tarjetas.current?.querySelectorAll('.cabeza') ?? []].filter((b) => b.offsetParent)
    ;(quedan[Math.min(sigue, quedan.length - 1)] ?? titulo.current)?.focus()
  }, [sigue])
  return (
    <>
      <div className="titular chico"><h1 ref={titulo} tabIndex={-1}>Mensajes</h1>{grupos && hayAmigos
        ? <button className="icono" aria-label="Invitar a un amigo o crear un grupo" aria-haspopup="dialog" onClick={() => setNuevo(true)}><Mas /></button>
        : <button className="icono" aria-label="Invitar a un amigo" onClick={() => abrirHoja({ tipo: 'enlace' })}><Invitar /></button>}</div>
      {nuevo && (
        <Hoja titulo="Nuevo" cerrar={() => setNuevo(false)}>
          <ul className="opciones">
            <li><button onClick={() => { setNuevo(false); abrirHoja({ tipo: 'enlace' }) }}><Invitar /><span>Invitar a un amigo<small>Con su usuario, un enlace o tu código QR</small></span></button></li>
            <li><button onClick={() => { setNuevo(false); abrirHoja({ tipo: 'crearGrupo' }) }}><Grupo /><span>Crear un grupo<small>Para conversar entre varios amigos</small></span></button></li>
          </ul>
        </Hoja>
      )}
      <FilaHoy abrirHoja={abrirHoja} />
      {error && <p className="error" role="alert">{error}</p>}
      <p className="solo-lector" role="status">{dicho}</p>
      {porResponder.length > 0 && (
        <section className="invitaciones">
          <div className="titulo-invitaciones"><h2>Invitaciones{porResponder.length > 1 && <span className="cuantos">{porResponder.length}</span>}</h2>{porResponder.length > 3 && <button aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : 'Ver todas'}</button>}</div>
          <ul ref={tarjetas} className="tarjetas-invitacion" data-varias={porResponder.length > 1 || undefined} data-todas={todas || undefined}>
            {porResponder.map((c) => (c.usuario ? (
              <Invitacion key={c.usuario} forma="li" de={c.usuario} color={c.color} cara={<Retrato persona={c} medida={44} />} nueva={c.nuevos > 0} titulo={c.nombre} bajo={`@${c.usuario}`} nota={c.nota} abrir={() => abrirChat(c.usuario)}>
                <button className="boton" aria-label={`Aceptar a @${c.usuario}`} onClick={() => aceptar(c.usuario)}>Aceptar</button>
                <button className="boton claro" aria-label={`Rechazar a @${c.usuario}`} onClick={() => rechazar(c.usuario)}>Rechazar</button>
              </Invitacion>
            ) : (
              <Invitacion key={claveDe(c.id)} forma="li" de={claveDe(c.id)} cara={<CaraGrupo id={c.id} medida={44} />} nueva={c.nuevos > 0} titulo={c.nombre} bajo={`Grupo de ${c.de.nombre}`} gente={c.gente?.length > 0 && <><Caras gente={c.gente} medida={28} /><span>{quienesEstan(c)}</span></>} abrir={() => abrirChat(claveDe(c.id))}>
                <button className="boton" aria-label={`Ver invitación a ${c.nombre}`} onClick={() => abrirChat(claveDe(c.id))}>Ver invitación</button>
              </Invitacion>
            )))}
          </ul>
          {invitaciones.length > 0 && <p className="menor">Acepta solo a quien conoces. Si rechazas, no se entera.</p>}
        </section>
      )}
      {!porResponder.length && chats && <Cuidar yo={yo} abrirHoja={abrirHoja} />}
      {charlas?.length > 0 && <h2 className="solo-lector">Conversaciones</h2>}
      {chats && (
        <ul className="chats conversaciones">
          {hayAmigos && <FilaPasaje abrirHoja={abrirHoja} />}
          {charlas.map((c, i) => (
            <Fragment key={c.usuario ?? claveDe(c.id)}>
            {i === antesDeRulo && <FilaRulo m={dijo} nuevo={ruloNuevo(rulo)} abrir={() => abrirChat(RULO)} />}
            <li>
              <button data-con={c.usuario ?? claveDe(c.id)} onClick={() => abrirChat(c.usuario ?? claveDe(c.id))} data-nuevo={(c.nuevos > 0 && !c.silencio) || urge(c) || c.acepto || undefined}>
                {c.usuario ? <Retrato persona={c} medida={56} /> : <CaraDeChat g={c} />}
                <strong>{c.nombre}</strong>
                <span className="ultimo"><span>{c.usuario ? loUltimo(c) : loUltimoDe(c)}</span><time>{hace(c.t)}</time>{c.silencio && <span className="callado"><Callado /><span className="solo-lector">Silenciado</span></span>}</span>
                {c.nuevos > 0 && <i className="contador" data-calla={c.silencio || undefined} aria-label={`${c.nuevos} sin leer`}>{c.nuevos}</i>}
              </button>
            </li>
            </Fragment>
          ))}
          {antesDeRulo === charlas.length && <FilaRulo m={dijo} nuevo={ruloNuevo(rulo)} abrir={() => abrirChat(RULO)} />}
        </ul>
      )}
      {chats && !charlas.length && !invitaciones.length && !aGrupos.length && !hayAmigos && (
        <div className="vacia">
          <RuloVivo gesto="saluda" medida={132} />
          <h2>Aquí van a estar tus amigos</h2>
          <p>Muéstrale tu código a alguien que tengas cerca, o mándale tu enlace.</p>
          <button className="boton" onClick={() => abrirHoja({ tipo: 'enlace' })}>Mostrar mi código</button>
        </div>
      )}
      {!chats && (fallo ? <SinCargar fallo={fallo} /> : <Espera forma="chats" />)}
    </>
  )
}

function SinCargar({ fallo }) {
  const [probando, setProbando] = useState(false)
  const otra = async () => { setProbando(true); await Promise.all([refrescar(), new Promise((r) => setTimeout(r, 500))]); setProbando(false) }
  return (
    <div className="vacia">
      <Rulo ojos="dormida" medida={110} />
      <div role="status">
        <h2>{fallo === 'red' ? 'Sin conexión' : 'No pudimos traer tus mensajes'}</h2>
        <p>{fallo === 'red' ? 'Tus mensajes aparecen apenas vuelva.' : 'Es un problema nuestro. Prueba en un momento.'}</p>
      </div>
      <button className="boton" disabled={probando} onClick={otra}>{probando ? 'Probando…' : 'Reintentar'}</button>
    </div>
  )
}

const CaraRulo = ({ medida }) => <span className="retrato cara-rulo" style={{ '--medida': `${medida}px` }} aria-hidden="true"><Rulo medida={Math.round(medida * .8)} /></span>

function FilaRulo({ m, nuevo, abrir }) {
  return (
    <li>
      <button data-con={RULO} onClick={abrir} data-nuevo={nuevo || undefined}>
        <CaraRulo medida={56} />
        <strong>Rulo</strong>
        <span className="ultimo"><span>{m.texto}</span><time>{hace(m.t)}</time></span>
        {nuevo && <i className="contador punto" aria-label="Sin leer" />}
      </button>
    </li>
  )
}

// Rulo cuenta lo nuevo de la app. No se le puede escribir: nadie leería la respuesta.
function ChatRulo({ volver, abrirHoja }) {
  const { rulo } = useGuardado()
  const mensajes = deRulo(rulo)
  const ultima = mensajes.at(-1).id
  const lista = useRef(null)
  useLayoutEffect(() => { lista.current.scrollTop = lista.current.scrollHeight }, [])
  useEffect(() => { if (ultima > leer().rulo.visto) guardar((e) => ({ rulo: { ...e.rulo, visto: ultima } })) }, [ultima])
  return (
    <main className="pantalla chat">
      <div className="cima">
        <header>
          <button className="icono atras" aria-label="Volver a Mensajes" onClick={volver}><Flecha arriba /></button>
          <CaraRulo medida={36} />
          <h1 tabIndex={-1}>Rulo<small>Novedades de Rollo Biblia</small></h1>
        </header>
      </div>
      <ul ref={lista} className="hilo">
        {mensajes.map((m, i) => {
          const hora = pausa(mensajes[i - 1], m)
          const cierra = !mensajes[i + 1] || pausa(m, mensajes[i + 1])
          return (
            <Fragment key={m.id}>
              {hora && <li className="hora">{cuando(m.t)}</li>}
              {m.gesto && <li data-suyo data-abre={hora || undefined}><div className="globo" data-sticker={m.gesto}><Sticker gesto={m.gesto} nombre={nombreDe(m.gesto)} medida={112} /></div></li>}
              <li data-suyo data-abre={(hora && !m.gesto) || undefined}>
                {cierra && <CaraRulo medida={28} />}
                <div className="globo">
                  <p>{m.texto}</p>
                  {m.boton && <button className="boton" onClick={() => abrirHoja({ tipo: m.boton[1] })}>{m.boton[0]}</button>}
                </div>
              </li>
            </Fragment>
          )
        })}
      </ul>
      <div className="pie"><p className="menor rulo-pie">Aquí solo escribe Rulo. Si tienes una duda o una idea, escríbenos a <a href="mailto:hola@rollobiblia.com">hola@rollobiblia.com</a>.</p></div>
    </main>
  )
}

// En Mi perfil: datos de la cuenta y avisos. Cada trámite es un paso adentro, con su flecha para volver.
const TRAMITES = { correo: 'Mi correo', rescate: 'Código de recuperación', clave: 'Cambiar mi contraseña', sobre: 'País, edad y género', bloqueados: 'Personas bloqueadas', borrar: 'Borrar mi cuenta' }
export function HojaCuenta({ abre = null, cerrar }) {
  const { yo } = useCuenta()
  const [paso, setPaso] = useState(abre) // desde «Cuida tu cuenta» se va directo a eso
  const [hecho, setHecho] = useState(null)
  const abrir = (que) => { setHecho(null); setPaso(que) }
  const listo = (mensaje) => { setPaso(null); setHecho(mensaje) }
  return (
    <Hoja titulo={TRAMITES[paso] ?? 'Cuenta y avisos'} cerrar={cerrar} atras={paso && (() => setPaso(null))}>
      {paso ? <Tramite {...{ yo, paso, listo }} /> : (
        <>
          <div className="ficha-persona"><Retrato persona={yo} medida={56} /><p><strong>{yo.nombre}</strong><span className="usuario">@{yo.usuario}</span></p></div>
          {hecho && <p className="alerta" role="status">{hecho}</p>}
          <Avisos />
          <Visibles />
          <Cuenta {...{ yo, abrir, setHecho }} />
          <Contacto />
        </>
      )}
    </Hoja>
  )
}

const HORAS = Array.from({ length: 17 }, (_, i) => i + 6)
const enPalabras = (h) => new Date(2026, 0, 1, h).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' })

function Avisos() {
  const [a, setA] = useState(null)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { estadoAvisos().then(setA, () => {}) }, [])
  const cambiar = (accion) => async () => {
    setError(null)
    setOcupado(true)
    try { setA(await accion()) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const preferir = (cambio) => cambiar(() => preferirAvisos({ ...a, ...cambio }))()
  if (!a || a.estado === 'no') return null
  if (a.estado !== 'activos') return (
    <section className="ajuste">
      <h3>Avisos</h3>
      <div className="umbral">
        <p>{a.estado === 'instalar' ? 'Para que tu iPhone te avise, agrega Rollo Biblia a la pantalla de inicio: toca Compartir en Safari y luego «Agregar a inicio».'
          : a.estado === 'bloqueados' ? 'Los avisos de Rollo Biblia están bloqueados. Actívalos en los ajustes de tu dispositivo.'
            : 'Entérate cuando un amigo te acepta, te escribe o sube una historia.'}</p>
        {error && <p className="error" role="alert">{error}</p>}
        {a.estado === 'apagados' && <button className="boton" disabled={ocupado} onClick={cambiar(activarAvisos)}>{ocupado ? 'Activando' : 'Activar avisos'}</button>}
      </div>
    </section>
  )
  return (
    <>
      <Seccion titulo="Avisos">
        <Interruptor checked disabled={ocupado} onChange={cambiar(desactivarAvisos)} ayuda="Cuando un amigo te acepta, te escribe o sube una historia.">Avisos en este dispositivo</Interruptor>
        <Interruptor checked={a.detalle} disabled={ocupado} onChange={(e) => preferir({ detalle: e.target.checked })} ayuda="Se puede leer con el teléfono bloqueado. Los pedidos de oración nunca se muestran.">Mostrar lo que me escriben</Interruptor>
        <Interruptor checked={a.hora !== null} disabled={ocupado} onChange={(e) => preferir({ hora: e.target.checked ? 480 : null })} ayuda="Uno por día, a la hora que elijas.">Pasaje de hoy</Interruptor>
        {a.hora !== null && (
          <label className="hora-aviso">Llega a las<select value={Math.floor(a.hora / 60)} disabled={ocupado} onChange={(e) => preferir({ hora: e.target.value * 60 })}>{HORAS.map((h) => <option key={h} value={h}>{enPalabras(h)}</option>)}</select></label>
        )}
      </Seccion>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

// Al invitar o escribirle a alguien: es cuando se entiende para qué sirven.
export function useOferta(listo) {
  const { yo } = useCuenta()
  const [estado, setEstado] = useState(null)
  useEffect(() => {
    if (listo && yo) ofrecerAvisos(yo.usuario, ['envio']).then((o) => { if (o) setEstado(o.estado) }, () => {})
  }, [listo, yo?.usuario])
  return [estado, setEstado]
}
export function OfrecerAvisos({ oferta: [estado, setEstado], nombre }) {
  const { yo } = useCuenta()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  if (!yo || !['apagados', 'instalar', 'bloqueados'].includes(estado)) return null
  const activar = async () => {
    setError(null)
    setOcupado(true)
    try { setEstado((await activarAvisos()).estado) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  return (
    <div className="umbral">
      <p>{estado === 'instalar' ? `Para que tu iPhone te avise cuando ${nombre} te responda, toca Compartir en Safari y luego «Agregar a inicio».`
        : estado === 'bloqueados' ? `Los avisos están bloqueados. Para saber cuándo ${nombre} te responde, actívalos en los ajustes de tu dispositivo.`
          : `Activa los avisos y te avisamos cuando ${nombre} te responda.`}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="botones">
        {estado === 'apagados' && <button className="boton" disabled={ocupado} onClick={activar}>{ocupado ? 'Activando' : 'Activar avisos'}</button>}
        <button className="boton claro" onClick={() => { ahoraNo(yo.usuario); setEstado(null) }}>{estado === 'apagados' ? 'Ahora no' : 'Entendido'}</button>
      </div>
    </div>
  )
}

// Al entrar en la cuenta o después de invitar: sin avisos, los mensajes esperan a que uno se acuerde de abrir la app.
// El permiso del teléfono solo se puede pedir al tocar el botón.
export function HojaAvisos({ estado: inicial, momento, avisar, cerrar }) {
  const { yo } = useCuenta()
  const [estado, setEstado] = useState(inicial)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const activar = async () => {
    setError(null)
    setOcupado(true)
    try {
      const a = await activarAvisos()
      if (a.estado === 'activos') { avisar('Avisos activados'); despedir(cerrar) } else setEstado(a.estado)
    } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  return (
    <Hoja titulo={momento === 'envio' ? 'Te avisamos cuando te responda' : 'Entérate cuando te escriban'} cerrar={cerrar}>
      <Rulo medida={104} />
      {estado === 'bloqueados' ? <p>Los avisos de Rollo Biblia están bloqueados. Puedes activarlos en los ajustes de tu dispositivo.</p>
        : <p>Con los avisos activados sabes cuándo un amigo te escribe o alguien te invita, aunque tengas Rollo Biblia cerrada.</p>}
      {estado === 'instalar' && (
        <>
          <p>Para que tu iPhone te avise, primero ponla en tu pantalla de inicio:</p>
          <ol className="pasos">
            <li>Abre rollobiblia.com en Safari.</li>
            <li>Toca Compartir, el cuadrado con la flecha hacia arriba.</li>
            <li>Elige «Agregar a inicio».</li>
            <li>Ábrela desde el ícono, entra con tu cuenta y activa los avisos.</li>
          </ol>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="botones">
        {estado === 'apagados' && <button className="boton" disabled={ocupado} onClick={activar}>{ocupado ? 'Activando' : 'Activar avisos'}</button>}
        <button className="boton claro" onClick={() => { ahoraNo(yo.usuario); cerrar() }}>{estado === 'apagados' ? 'Ahora no' : 'Entendido'}</button>
      </div>
    </Hoja>
  )
}

// Qué ven los demás y qué se guarda. Cada interruptor dice qué pasa al apagarlo.
function Visibles() {
  const { yo } = useCuenta()
  const { notasCuenta } = useGuardado()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const cambiar = (accion) => async (e) => {
    setError(null)
    setOcupado(true)
    try { await accion(e.target.checked) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  return (
    <>
      <Seccion titulo="Privacidad">
        <Interruptor checked={!!yo.abierto} disabled={ocupado} onChange={cambiar(mostrarGuardados)} ayuda="Los ven en tu perfil las personas con las que se aceptaron. Tus notas no las ve nadie.">Mis amigos ven mis guardados</Interruptor>
        <Interruptor checked={yo.visto !== false} disabled={ocupado} onChange={cambiar(mostrarVisto)} ayuda="Vale para los dos: si lo apagas, tampoco lo ves tú.">Mostrar «Visto» y «escribiendo…»</Interruptor>
        <Interruptor checked={notasCuenta} disabled={ocupado} onChange={cambiar(llevarNotas)} ayuda="Las verás en todos tus dispositivos. Tus amigos no las ven, pero quien administra el servidor podría leerlas. Si lo apagas, se borran de la cuenta y siguen en este dispositivo.">Guardar mis notas en mi cuenta</Interruptor>
      </Seccion>
      {error && <p className="error" role="alert">{error}</p>}
    </>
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

// Quien no puede recuperar su cuenta se entera antes de necesitarlo. «Ahora no» la guarda dos semanas.
function Cuidar({ yo, abrirHoja }) {
  const { cuidarNo } = useGuardado()
  const [error, setError] = useState(null)
  const [enviado, setEnviado] = useState(false)
  if (yo.rescate || yo.confirmado || (!enviado && Date.now() - cuidarNo < DOS_SEMANAS)) return null
  const mandar = () => { setError(null); pedirConfirmacion().then(() => setEnviado(true), (x) => setError(x.message)) }
  return (
    <section className="invita-sobre cuidar">
      {enviado ? <p role="status">Te enviamos un enlace a <b>{yo.correo}</b>. Mira también en el correo no deseado.</p>
        : yo.correo ? <p><strong>Confirma tu correo.</strong> ¿Está bien escrito? <b>{yo.correo}</b> es lo que te devuelve la cuenta si olvidas la contraseña.</p>
          : <p><strong>Cuida tu cuenta.</strong> Si olvidas la contraseña, hoy no tienes cómo volver a entrar.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div>
        {!enviado && (yo.correo ? <button className="boton claro" onClick={mandar}>Enviarme el enlace</button> : <button className="boton claro" onClick={() => abrirHoja({ tipo: 'cuenta', abre: 'correo' })}>Agregar un correo</button>)}
        {yo.correo ? <button className="enlace" onClick={() => abrirHoja({ tipo: 'cuenta', abre: 'correo' })}>Cambiarlo</button> : <button className="enlace" onClick={() => abrirHoja({ tipo: 'cuenta', abre: 'rescate' })}>Usar un código</button>}
        <button className="enlace" onClick={() => { setEnviado(false); guardar({ cuidarNo: Date.now() }) }}>{enviado ? 'Listo' : 'Ahora no'}</button>
      </div>
    </section>
  )
}

// El código se ve una sola vez: el servidor guarda nada más que su huella.
function Rescate({ codigo, usuario, listo }) {
  const [copiado, setCopiado] = useState(null)
  const copiar = () => navigator.clipboard.writeText(`Rollo Biblia, @${usuario}. Código de recuperación: ${codigo}`).then(() => setCopiado('Copiado. Pégalo en un lugar seguro.'), () => setCopiado('No se pudo copiar. Anótalo a mano.'))
  return (
    <div className="formulario">
      <p>Guárdalo donde lo encuentres: en tus notas o en un papel. No lo volvemos a mostrar, y quien lo tenga puede entrar en tu cuenta.</p>
      <output className="rescate">{codigo}</output>
      {copiado && <p className="menor" role="status">{copiado}</p>}
      <button className="boton claro" onClick={copiar}>Copiar</button>
      <button className="boton" onClick={listo}>Ya lo guardé</button>
    </div>
  )
}

function Cuenta({ yo, abrir, setHecho }) {
  const { notasCuenta } = useGuardado()
  const [envio, setEnvio] = useState('Te enviamos un enlace para abrir')
  const confirmar = () => pedirConfirmacion().then(() => setEnvio('Enlace enviado. Mira también en el correo no deseado'), (x) => setEnvio(x.message))
  const [saliendo, setSaliendo] = useState(false)
  const irse = async () => {
    setSaliendo(true)
    try { await cerrarSesion() } catch (x) { setHecho(`No se pudo salir. ${x.message}`); setSaliendo(false) }
  }
  return (
    <>
      <Seccion titulo="Tu cuenta">
        <Fila onClick={() => abrir('correo')} ayuda={yo.correo ?? 'Para recuperar tu contraseña'}>{yo.correo ? 'Cambiar mi correo' : 'Agregar un correo'}</Fila>
        {yo.correo && !yo.confirmado && <Fila onClick={confirmar} ayuda={<span role="status">{envio}</span>}>Confirmar mi correo</Fila>}
        <Fila onClick={() => abrir('rescate')} ayuda={yo.rescate ? 'Ya tienes uno' : 'Para volver a entrar sin dejar un correo'}>{yo.rescate ? 'Cambiar mi código de recuperación' : 'Crear un código de recuperación'}</Fila>
        <Fila onClick={() => abrir('clave')}>Cambiar mi contraseña</Fila>
        <Fila onClick={() => abrir('sobre')}>País, edad y género</Fila>
        <Fila onClick={() => abrir('bloqueados')}>Personas bloqueadas</Fila>
      </Seccion>
      <section className="ajuste">
        <button className="boton claro" disabled={saliendo} onClick={irse}>{saliendo ? 'Saliendo…' : 'Salir de mi cuenta'}</button>
        <p className="menor">Tus guardados y notas dejan de verse en este dispositivo, y vuelven cuando entres. {!notasCuenta && 'Las notas están solo aquí: no se copian a otros dispositivos.'}</p>
      </section>
      <div className="grupo"><Fila grave onClick={() => abrir('borrar')}>Borrar mi cuenta</Fila></div>
    </>
  )
}

function Tramite({ yo, paso, listo }) {
  const clave = useEnvio(async (d) => { await pedir('cambiarClave', d); listo('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.') })
  const correo = useEnvio(async (d) => { await cambiarCorreo(d); listo(!d.correo ? 'Correo quitado.' : cuenta().yo.confirmado ? 'Correo guardado.' : 'Correo guardado. Te enviamos un enlace para confirmarlo.') })
  const [codigo, setCodigo] = useState(null)
  const rescate = useEnvio(async (d) => setCodigo(await crearRescate(d)))
  const borrar = useEnvio(({ clave: c }) => eliminarCuenta(c))
  if (paso === 'sobre') return <FormSobre listo={() => listo('Guardado.')} />
  if (paso === 'bloqueados') return <Bloqueados />
  if (paso === 'correo') return (
    <form className="formulario" onSubmit={correo.enviar}>
      <label>Correo<small>Solo para recuperar tu contraseña. Déjalo vacío para quitarlo</small><input name="correo" type="email" maxLength="254" defaultValue={yo.correo ?? ''} autoComplete="email" /></label>
      <Clave>Tu contraseña</Clave>
      {correo.error}
      <button className="boton" disabled={correo.ocupado}>Guardar correo</button>
    </form>
  )
  if (paso === 'rescate') return codigo ? <Rescate codigo={codigo} usuario={yo.usuario} listo={() => listo('Código guardado. Si olvidas tu contraseña, entra con él.')} /> : (
    <form className="formulario" onSubmit={rescate.enviar}>
      <p>Es un código para volver a entrar si olvidas la contraseña, sin dejar un correo. {yo.rescate && 'El que tenías deja de servir.'}</p>
      <Clave>Tu contraseña</Clave>
      {rescate.error}
      <button className="boton" disabled={rescate.ocupado}>Crear el código</button>
    </form>
  )
  if (paso === 'clave') return (
    <form className="formulario" onSubmit={clave.enviar}>
      <Clave>Contraseña actual</Clave>
      <Clave name="nueva" nueva>Contraseña nueva</Clave>
      {clave.error}
      <button className="boton" disabled={clave.ocupado}>Cambiar contraseña</button>
    </form>
  )
  return (
    <form className="formulario" onSubmit={borrar.enviar}>
      <p>Se borran tu cuenta, tus guardados del servidor y todos tus mensajes, también para quienes los recibieron. No se puede deshacer.</p>
      <Clave>Tu contraseña</Clave>
      {borrar.error}
      <button className="boton peligro" disabled={borrar.ocupado}>Borrar todo</button>
    </form>
  )
}

// Una línea que diga qué pasó: en la lista de chats (`lista`) y en las citas.
export function resumen(m) {
  const tu = m.mio
  if (m.oracion > 0) return tu ? '🙏 Pediste oración' : '🙏 Pide que ores por algo'
  if (m.lectura) return m.avance ? `${tu ? 'Leíste' : 'Leyó'} un capítulo de ${PLANES[m.lectura.plan]?.nombre ?? 'lo que leen juntos'}` : tu ? 'Invitaste a leer juntos' : 'Te invita a leer juntos'
  if ((m.hoy === true || m.deHoy) && esReaccion(m.texto)) return tu ? `Reaccionaste ${m.texto} a su historia` : `Reaccionó ${m.texto} a tu historia`
  if (juegoDe(m.texto)) return `${tu ? 'Invitaste' : 'Te invita'} a jugar ${juegoDe(m.texto)}`
  if (stickerDe(m.texto)) return `Sticker: ${nombreDe(stickerDe(m.texto))}`
  return m.texto || (historiaDe(m.ref) ? `Historia: ${tituloDe(m.ref)}` : refValida(m.ref) ? tituloDe(m.ref) : 'Un pasaje')
}

// En la lista, lo último que pasó en cada conversación, dicho como una frase.
function loUltimo(c) {
  if (c.estado === 'enviada') return 'Esperando que te acepte'
  // El pedido sigue pendiente: se marca, sin tapar lo que se dijo después.
  if (c.pide) return !c.mio && c.oracion === 1 ? '🙏 Te pide que ores por algo' : `🙏 ${loUltimo({ ...c, pide: false }).replace(/^🙏 /, '')}`
  const historia = historiaDe(c.ref)
  const pasaje = !c.texto && !c.lectura && (historia || refValida(c.ref))
  // Solo mientras lo último siga siendo el pasaje con el que se empezó: lo que se escriba después es lo que se muestra.
  if (c.estado === 'amigos' && c.mio && !c.hablo && pasaje) return 'Te aceptó. Escríbele'
  if (pasaje) return `${c.mio ? 'Enviaste' : 'Te envió'} ${historia ? 'la historia ' : ''}${tituloDe(c.ref)}`
  if (juegoDe(c.texto)) return resumen(c)
  const gesto = stickerDe(c.texto)
  if (gesto) return `${c.mio ? 'Enviaste' : 'Te envió'} un sticker: ${nombreDe(gesto)}`
  return `${c.mio && c.texto && !c.lectura && !(c.oracion > 0) && !(c.deHoy && esReaccion(c.texto)) ? 'Tú: ' : ''}${resumen(c)}`
}

// Con segundo valor, deja el mensaje empezado en lugar de mandarlo.
// En un chat sin mensajes: quedan escritas para mandarlas o cambiarlas.
const PRIMERAS = ['¿Qué estás leyendo?', '¿Por qué puedo orar por ti?']
const RAPIDAS = [['Uf, este'], ['Justo hoy'], ['Amén'], ['Lo necesitaba'], ['Me quedo con…', 'Me quedo con '], ['No entiendo…', 'Hay algo que no entiendo: '], ['¿Oramos por esto?']]

// En la lista alcanza con saber más o menos cuándo.
function hace(t) {
  const min = Math.max(0, Math.floor((Date.now() / 1000 - t) / 60))
  if (min < 1) return 'ahora'
  if (min < 60) return `${min} min`
  if (min < 1440) return `${Math.floor(min / 60)} h`
  if (min < 10080) return `${Math.floor(min / 1440)} d`
  return `${Math.floor(min / 10080)} sem`
}
export function cuando(t) {
  const d = new Date(t * 1000)
  const hora = d.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' })
  if (d.toDateString() === new Date().toDateString()) return hora
  return `${d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hora}`
}

function HojaMas({ con, nombre, cerrar, listo, leerJuntos }) {
  const [pide, setPide] = useState(false)
  const pedido = useEnvio(async ({ texto }) => { await pedir('enviar', { con, texto, oracion: true }); listo() })
  const juego = useEnvio(async () => { await pedir('enviar', { con, texto: invitacionDe(leer().juego) }); listo() })
  return (
    <Hoja titulo={pide ? 'Pedir oración' : `Con ${nombre}`} cerrar={cerrar}>
      <form id="invitar-juego" onSubmit={juego.enviar} hidden />
      {!pide && juego.error}
      {!pide ? (
        <ul className="opciones">
          <li><button onClick={leerJuntos}><i aria-hidden="true">📖</i><span>Leer juntos<small>Un libro corto, cada uno a su ritmo</small></span></button></li>
          <li><button disabled={juego.ocupado} form="invitar-juego"><i aria-hidden="true">🐑</i><span>Invitar a jugar Camino a casa<small>Un juego con diez pasajes. Le llega con un botón para jugar</small></span></button></li>
          <li><button onClick={() => setPide(true)}><i aria-hidden="true">🙏</i><span>Pedirle que ore por mí<small>Le llega como pedido de oración. Lo ve solo {primerNombre(nombre)}</small></span></button></li>
        </ul>
      ) : (
        <form className="formulario" onSubmit={pedido.enviar}>
          <label>¿Por qué quieres que ore {nombre}?<textarea name="texto" rows="3" maxLength="500" required /></label>
          <p className="menor">Si es por otra persona, cuenta solo lo que ella querría que se sepa.</p>
          {pedido.error}
          <button className="boton" disabled={pedido.ocupado}>Pedir oración</button>
        </form>
      )}
    </Hoja>
  )
}

// Un globo: se desliza hacia el centro para responder, y dos toques le ponen un corazón.
const DOBLE = 300
const LLEGA = 54
const APRETADO = 450
// Al levantar el dedo, ese toque no tiene que elegir nada del menú que se abrió debajo.
function sinToque() {
  const tragar = (e) => { e.preventDefault(); e.stopPropagation() }
  const fin = () => {
    removeEventListener('pointerup', fin, true)
    removeEventListener('pointercancel', fin, true)
    setTimeout(() => removeEventListener('click', tragar, true), 250)
  }
  addEventListener('click', tragar, true)
  addEventListener('pointerup', fin, true)
  addEventListener('pointercancel', fin, true)
}
export const Globo = memo(function Globo({ m, abre, autor, mas, retrato, llega, quien, amor, orado, frase, orar, verOpciones, responder, amar, abrirPasaje, abrirLectura, abrirJuego, irA }) {
  const historia = historiaDe(m.ref)
  const conTarjeta = historia || refValida(m.ref)
  const el = useRef(null)
  const g = useRef({ toque: 0 })
  useEffect(() => () => { clearTimeout(g.current.espera); clearTimeout(g.current.apretado) }, [])
  const sentido = m.mio ? -1 : 1

  const correrse = (x, suave) => {
    el.current.style.transition = suave ? 'translate var(--medio) var(--curva)' : 'none'
    el.current.style.translate = x ? `${x * sentido}px` : ''
    el.current.toggleAttribute('data-listo', x >= LLEGA)
  }
  const abajo = (e) => {
    if (e.button || !e.isPrimary) return
    Object.assign(g.current, { x: e.clientX, y: e.clientY, id: e.pointerId, corre: false, fuera: false, avance: 0 })
    clearTimeout(g.current.apretado)
    // Con mouse están los botones al costado, y apretar sirve para seleccionar.
    if (e.pointerType !== 'mouse') g.current.apretado = setTimeout(() => {
      Object.assign(g.current, { id: null, toque: 0 })
      sinToque()
      navigator.vibrate?.(12)
      verOpciones(m)
    }, APRETADO)
  }
  const mover = (e) => {
    const s = g.current
    if (s.id !== e.pointerId || s.fuera) return
    const dx = (e.clientX - s.x) * sentido
    const dy = Math.abs(e.clientY - s.y)
    if (dy > 10 || Math.abs(dx) > 10) clearTimeout(s.apretado)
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
    clearTimeout(s.apretado)
    if (s.id !== e.pointerId) return
    s.id = null
    if (s.corre) {
      correrse(0, true)
      if (e.type === 'pointerup' && s.avance >= LLEGA) responder(m)
      return
    }
    if (s.fuera || e.type !== 'pointerup' || e.target.closest('.gestos, .citado, .invitacion, .ore')) return
    s.doble = e.timeStamp - s.toque < DOBLE
    s.toque = s.doble ? 0 : e.timeStamp
    if (s.doble) { clearTimeout(s.espera); amar(m) }
  }
  // Abrir el pasaje espera un instante, por si el toque era el primero de dos.
  const abrir = (ref, e) => {
    const s = g.current
    if (!e.detail) return abrirPasaje(ref, m)
    if (s.corre || s.doble) return
    clearTimeout(s.espera)
    s.espera = setTimeout(() => abrirPasaje(ref, m), DOBLE)
  }

  return (
    <li id={`m${m.id}`} data-mio={m.mio || undefined} data-suyo={!m.mio || undefined} data-abre={abre || undefined} data-amor={!!amor || undefined} data-llega={llega || undefined}>
      {retrato && <Retrato persona={retrato} medida={28} />}
      <span className="flecha-responder" aria-hidden="true"><Responder /></span>
      <div ref={el} className="globo" data-sticker={(!conTarjeta && !m.oracion && stickerDe(m.texto)) || undefined} data-suelto={(conTarjeta && !m.lectura && !(m.oracion > 0)) || undefined} data-hoy={m.hoy || undefined} data-oracion={m.oracion > 0 || undefined} onPointerDown={abajo} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
        onContextMenu={(e) => { if (e.nativeEvent.pointerType !== 'mouse' && matchMedia('(hover: none)').matches) e.preventDefault() }}
        onMouseDown={(e) => e.detail > 1 && e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
        {autor && <strong className="escribe" style={{ '--quien': burbujaDe(m.de.usuario, m.de.color) }}>{autor}</strong>}
        {m.responde && (
          <button className="citado" onClick={() => irA(m.responde.id)}>
            <strong>{m.responde.mio ? 'Tú' : m.responde.quien ?? quien}</strong><span>{resumen(m.responde)}</span>
          </button>
        )}
        {m.hoy && <span className="de-hoy">{m.mio ? 'Respondiste a su historia' : 'Respondió a tu historia'}</span>}
        {historia ? <PortadaHistoria id={historia.id} abrir={(e) => abrir(m.ref, e)} /> : conTarjeta && <Captura refe={m.ref} receta={m.vista} abrir={abrir} formato={m.hoy ? 'historia-chica' : undefined} />}
        {m.lectura && (
          <button className="invitacion" onClick={() => abrirLectura(m.lectura.id)}>
            <span>{m.avance ? (m.mio ? 'Leíste' : `${primerNombre(quien)} leyó`) : m.mio ? 'Invitaste a leer juntos' : 'Te invita a leer juntos'}</span><strong>{PLANES[m.lectura.plan]?.nombre}{m.avance ? `, capítulo ${m.avance}` : ''}</strong><u>{m.conFrase && !m.mio && !frase ? 'Léelo y verás lo que te dejó' : 'Abrir'}</u>
          </button>
        )}
        {juegoDe(m.texto) && (
          <button className="invitacion" onClick={abrirJuego}>
            <span>{m.mio ? 'Invitaste a jugar' : 'Te invita a jugar'}</span><strong>{juegoDe(m.texto)}</strong>{avanceDe(m.texto) && <em>{avanceDe(m.texto)}</em>}<u>Jugar</u>
          </button>
        )}
        {frase && <p className="dejo">{frase}</p>}
        {m.oracion > 0 && <strong className="titulo-oracion"><span aria-hidden="true">🙏</span> {m.mio ? 'Pediste oración' : `${primerNombre(quien)} te pide que ores por esto`}</strong>}
        {stickerDe(m.texto) ? <Sticker gesto={stickerDe(m.texto)} nombre={nombreDe(stickerDe(m.texto))} medida={112} />
          : m.texto && !juegoDe(m.texto) && <p className={m.hoy && esReaccion(m.texto) ? 'reaccion' : undefined}>{m.texto}</p>}
        {m.oracion > 0 && (orado ? <span className="orando"><span aria-hidden="true">🙏</span> {m.mio ? `${primerNombre(quien)} está orando por ti` : 'Estás orando por esto'}</span>
          : m.mio ? <span className="orando">Le llegó como pedido de oración</span>
            : <button className="ore" onClick={() => orar(m.id)}><span aria-hidden="true">🙏</span> Estoy orando</button>)}
        {amor && <span className="amor" role="img" aria-label={amor.n ? `${amor.n} ${amor.n > 1 ? 'corazones' : 'corazón'}` : amor.mio && amor.suyo ? 'Corazón de los dos' : amor.mio ? 'Tu corazón' : `Corazón de ${quien}`}><Corazon lleno />{amor.n ? amor.n > 1 && amor.n : amor.mio && amor.suyo && 2}</span>}
        <span className="gestos">
          <button aria-label="Responder" onClick={() => responder(m)}><Responder /></button>
          <button aria-label="Corazón" aria-pressed={!!amor?.mio} onClick={() => amar(m)}><Corazon lleno={!!amor?.mio} /></button>
          {mas && <button aria-label="Más opciones de este mensaje" onClick={() => verOpciones(m)}><Puntos /></button>}
        </span>
      </div>
    </li>
  )
})

// Entre dos mensajes pasó más de una hora (o es el primero): va la hora y empieza otro grupo.
export const pausa = (antes, m) => !antes || m.t - antes.t > 3600

// Lo que acaba de mandar, mientras viaja. Mismo globo que cuando llega, para que no salte al confirmarse.
export function Saliente({ s, abre, quien, reintentar, editar, quitar }) {
  const gesto = stickerDe(s.texto)
  return (
    <li data-mio data-abre={abre || undefined} data-llega>
      <div className="globo" data-sticker={gesto || undefined} data-saliendo={s.estado}>
        {s.a && <span className="citado"><strong>{s.a.mio ? 'Tú' : quien}</strong><span>{resumen(s.a)}</span></span>}
        {gesto ? <Sticker gesto={gesto} nombre={nombreDe(gesto)} medida={112} /> : <p>{s.texto}</p>}
      </div>
      {s.estado === 'fallo' && (
        <div className="no-salio" role="alert">
          <p>{s.error}</p>
          <button className="enlace" onClick={reintentar}>Reintentar</button>{gesto ? <button className="enlace" onClick={quitar}>Borrar</button> : <button className="enlace" onClick={() => editar(s)}>Editar</button>}
        </div>
      )}
    </li>
  )
}

function Chat({ con, borrador, usarBorrador, volver, abrirPasaje, verPersona, verAyuda, abrirHoja }) {
  const { yo, lecturas } = useCuenta()
  const lectura = lecturas.find((l) => l.usuario === con)
  const [previa] = useState(() => charlas.get(con))
  const [persona, setPersona] = useState(previa?.persona ?? null)
  const [mensajes, setMensajes] = useState(previa?.mensajes ?? [])
  const [bloqueado, setBloqueado] = useState(false)
  const [leyo, setLeyo] = useState(0) // hasta cuál de los míos leyó
  const [escribe, setEscribe] = useState(false)
  const [mande, setMande] = useState(false) // un mensaje o la invitación
  const oferta = useOferta(mande)
  const avisado = useRef(0) // cuándo se le dijo que estoy escribiendo
  const [estado, setEstado] = useState(previa?.estado ?? null)
  const [nota, setNota] = useState(null) // quién dice ser quien me invitó
  const [otraVez, setOtraVez] = useState(false) // ya se puede mandar la segunda invitación
  const [opciones, setOpciones] = useState(false)
  const [apretado, setApretado] = useState(null)
  const puede = estado === 'amigos' && !bloqueado
  const [error, setError] = useState(null)
  // Llega de tocar «Responder a esta frase» mientras se leía.
  const [frase] = useState(borrador)
  const [texto, setTexto] = useState(frase?.frase ? `«${frase.frase.replace(/[\s,;:.]+$/, '')}» ` : '')
  const [mas, setMas] = useState(false)
  const [stickers, setStickers] = useState(false)
  const [orados, setOrados] = useState(previa?.orados ?? [])
  const salientes = useSyncExternalStore(salida.oir, () => salida.de(con))
  const ultimo = useRef(mensajes.at(-1)?.id ?? 0)
  const llegados = useRef(new Set()) // los que aparecen con el chat abierto entran con movimiento; los demás ya estaban
  const lista = useRef(null)
  const campo = useRef(null)
  const pantalla = useRef(null)
  useTeclado(pantalla)
  const { gestos } = useGuardado()
  const [corazones, setCorazones] = useState(previa?.corazones ?? {})
  const [frases, setFrases] = useState(previa?.frases ?? {})
  const cambios = useRef(0) // una respuesta pedida antes de mi último corazón llega vieja
  const [aQuien, setAQuien] = useState(null)
  // Con algo ya escrito, se sigue desde el final.
  const seguir = () => requestAnimationFrame(() => {
    const c = campo.current
    c?.focus()
    c?.setSelectionRange(c.value.length, c.value.length)
  })
  const citado = frase && mensajes.find((m) => m.id === frase.id)
  useEffect(() => { if (citado) { setAQuien(citado); seguir(); usarBorrador() } }, [!!citado])
  // Viene del pasaje de hoy: no cita un mensaje, solo deja la frase puesta. Se usa una vez.
  useEffect(() => { if (puede && borrador && !borrador.id) { seguir(); usarBorrador() } }, [puede])

  const primero = useRef(mensajes[0]?.id)
  const [hayMas, setHayMas] = useState(previa?.hayMas ?? false)
  const [trayendo, setTrayendo] = useState(false)
  const ancla = useRef(null) // cuánto faltaba hasta el final: al sumar arriba, lo que se lee no se mueve
  // Corazones, oraciones y frases de todo lo que está a la vista.
  const ponerEstado = (r, vuelta) => {
    setOrados((v) => (v.join() === r.orados.join() ? v : r.orados))
    setFrases((v) => { const f = Object.fromEntries((r.frases ?? []).map((x) => [x.id, x.frase])); return JSON.stringify(v) === JSON.stringify(f) ? v : f })
    if (vuelta !== cambios.current) return
    const c = {}
    for (const { id, mio } of r.corazones) c[id] = { ...c[id], [mio ? 'mio' : 'suyo']: true }
    setCorazones((v) => (JSON.stringify(v) === JSON.stringify(c) ? v : c))
  }
  const subiendo = useRef(false)
  const anteriores = async () => {
    if (subiendo.current) return false
    subiendo.current = true
    setTrayendo(true)
    const vuelta = cambios.current
    try {
      const r = await pedir('chat', { con, antes: primero.current, primero: primero.current })
      const viejos = r.mensajes.filter((m) => m.id < primero.current)
      if (viejos.length) {
        primero.current = viejos[0].id
        const el = lista.current
        if (el) ancla.current = el.scrollHeight - el.scrollTop
        alFinal.current = false
        setMensajes((l) => [...viejos, ...l])
        ponerEstado(r, vuelta)
      }
      setHayMas(!!r.hayMas)
      setError(null)
      return viejos.length > 0 && !!r.hayMas
    } catch (x) { setError(x.message); return false } finally { subiendo.current = false; setTrayendo(false) }
  }

  const movido = useRef(Date.now()) // la última vez que alguien escribió con el chat abierto
  const traer = useCallback(async () => {
    if (document.hidden) return
    const vuelta = cambios.current
    const tramo = primero.current
    const entero = !ultimo.current
    try {
      const r = await pedir('chat', { con, desde: ultimo.current, primero: tramo })
      const nuevos = r.mensajes.filter((m) => m.id > ultimo.current)
      setPersona((v) => (JSON.stringify(v) === JSON.stringify(r.persona) ? v : r.persona))
      setBloqueado(r.bloqueado)
      setLeyo(r.visto ?? 0)
      setEscribe(!!r.escribe)
      if (r.escribe) movido.current = Date.now()
      setEstado(r.estado)
      setOtraVez(!!r.otraVez)
      setNota(r.nota ?? null)
      setError(null)
      // Si mientras tanto se trajeron anteriores, esta respuesta no los incluye.
      if (tramo === primero.current) ponerEstado(r, vuelta)
      if (nuevos.length) {
        primero.current ??= nuevos[0].id
        if (entero) setHayMas(!!r.hayMas)
        ultimo.current = nuevos.at(-1).id
        movido.current = Date.now()
        const mios = salida.llegaron(con, nuevos)
        if (!entero) nuevos.forEach((m) => { if (!mios.has(m.id)) llegados.current.add(m.id) })
        setMensajes((l) => [...l, ...nuevos])
        limpiarAviso(con)
        refrescar()
      }
    } catch (x) { setError(x.message) }
  }, [con])
  useEffect(() => {
    let t
    let abierto = true
    // Mientras se conversa se pregunta más seguido; en silencio, con más calma.
    const vuelta = async () => {
      await traer()
      clearTimeout(t)
      if (abierto) t = setTimeout(vuelta, Date.now() - movido.current < 120000 ? 2000 : 6000)
    }
    // El aviso al teléfono llega antes que la próxima vuelta: trae el mensaje en ese momento.
    const alAviso = (e) => { if (e.data?.refrescar) vuelta() }
    vuelta()
    document.addEventListener('visibilitychange', vuelta)
    navigator.serviceWorker?.addEventListener('message', alAviso)
    return () => {
      abierto = false
      clearTimeout(t)
      document.removeEventListener('visibilitychange', vuelta)
      navigator.serviceWorker?.removeEventListener('message', alAviso)
    }
  }, [traer])
  useEffect(() => { if (estado === 'amigos' && !bloqueado) charlas.set(con, { persona, mensajes, estado, orados, corazones, frases, hayMas }) }, [persona, mensajes, estado, orados, corazones, frases, hayMas, bloqueado])
  // Pegada al final mientras no se suba a leer, también cuando algo crece después.
  const alFinal = useRef(true)
  const visto = useRef(0)
  useLayoutEffect(() => {
    const el = lista.current
    if (ancla.current !== null) { el.scrollTop = el.scrollHeight - ancla.current; ancla.current = null; return }
    if (alFinal.current || (mensajes.at(-1)?.mio && mensajes.at(-1).id !== visto.current)) el.scrollTop = el.scrollHeight
    visto.current = mensajes.at(-1)?.id
  }, [mensajes, corazones, frases, aQuien, bloqueado, salientes, leyo])
  useEffect(() => {
    const el = lista.current
    const ro = new ResizeObserver(() => { if (alFinal.current) el.scrollTop = el.scrollHeight })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const mandar = (que, a) => {
    if (!que.trim()) return
    setTexto('')
    setAQuien(null)
    alFinal.current = true
    movido.current = Date.now()
    salida.mandar(con, { texto: que.trim(), a })
    avisado.current = 0
    setMande(true)
  }
  const salieron = salientes.filter((s) => s.estado === 'enviado').length
  useEffect(() => { if (salieron) traer() }, [salieron, traer])
  const editar = (s) => {
    salida.quitar(con, s.clave)
    setTexto((t) => (t ? `${s.texto}\n${t}` : s.texto))
    setAQuien(s.a)
    seguir()
  }
  const escribir = (e) => {
    setTexto(e.target.value)
    if (!e.target.value.trim() || yo?.visto === false || Date.now() - avisado.current < 3000) return
    avisado.current = Date.now()
    pedir('escribiendo', { con }).catch(() => {})
  }
  const enviar = (e) => { e.preventDefault(); mandar(texto, aQuien) }
  const orar = async (id) => {
    try { await pedir('orar', { id }); setOrados((l) => [...l, id]); refrescar() } catch (x) { setError(x.message) }
  }
  // Te mandaron un pasaje y no sabes qué decir: algo para empezar.
  const final = mensajes.at(-1)
  // Va debajo de lo último que leyó, mientras no haya contestado.
  const ultimoVisto = final?.mio && leyo ? mensajes.findLast((m) => !m.mio || m.id <= leyo) : null
  // El último pedido de oración, aunque se haya seguido hablando. Decir «Estoy orando» no lo cierra:
  // queda a mano decir algo más, hasta que se le escriba.
  const pedido = puede && !texto && !aQuien && !salientes.length && mensajes.findLast((m) => m.oracion > 0 && !m.mio
    && (!orados.includes(m.id) || (Date.now() / 1000 - m.t < 2 * 86400 && !mensajes.some((x) => x.mio && x.id > m.id))))
  const oro = pedido && orados.includes(pedido.id)
  const sugerir = puede && !pedido && !texto && !aQuien && !salientes.length && final && !final.mio && !final.hoy && refValida(final.ref)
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
  const irA = async (id) => {
    // Lo citado puede estar más arriba de lo que se trajo.
    while (id < primero.current && await anteriores());
    await new Promise(requestAnimationFrame)
    const li = document.getElementById(`m${id}`)
    if (!li) return
    li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    li.classList.remove('señalado')
    requestAnimationFrame(() => li.classList.add('señalado'))
  }
  const hacer = (accion, datos, irse) => async () => {
    try {
      await pedir(accion, { con, ...datos })
      charlas.delete(con)
      refrescar()
      if (irse) volver()
      else await traer()
      return true
    } catch (x) { setError(x.message) }
  }
  const invitar = async (nota) => { if (await hacer('invitar', { nota })()) setMande(true) }
  // Los globos reciben siempre las mismas funciones: escribir una letra no vuelve a armar toda la conversación.
  const vivas = useRef({})
  vivas.current = {
    responder, amar, irA, orar,
    verOpciones: (m) => { if (puede || m.texto) setApretado(m) },
    abrirLectura: (id) => abrirHoja({ tipo: 'lectura', id }),
    abrirJuego: () => abrirHoja({ tipo: 'juego' }),
    // Primero se ve la tarjeta en grande, como la armó quien la envió; desde ahí se lee.
    // Una historia se abre directo.
    abrirPasaje: (ref, m) => historiaDe(ref) ? abrirPasaje(ref) : abrirHoja({
      tipo: 'ver', ref, vista: m.vista, persona: m.mio !== !!m.hoy ? yo : persona, subtitulo: m.hoy ? (m.mio ? 'De su historia' : 'De tu historia') : m.mio ? 'La enviaste tú' : 'Te la envió',
      leer: () => abrirPasaje(ref, m.mio ? undefined : persona.nombre, puede ? { con, id: m.id, nombre: persona.nombre } : undefined),
    }),
  }
  const fijas = useMemo(() => Object.fromEntries(Object.keys(vivas.current).map((k) => [k, (...a) => vivas.current[k](...a)])), [])
  // Solo mira lo último que se dijo o se está escribiendo, y solo aquí.
  const alerta = pideAyuda(texto) || mensajes.slice(-6).some((m) => pideAyuda(m.texto))

  return (
    <main ref={pantalla} className="pantalla chat" style={{ '--mio': burbujaDe(yo?.usuario) }}>
      <div className="cima">
      <header>
        <button className="icono atras" aria-label="Volver a Mensajes" onClick={volver}><Flecha arriba /></button>
        <button className="quien" disabled={!persona} onClick={() => verPersona(persona)} aria-label={`Ver el perfil de ${persona?.nombre ?? con}`}><Retrato persona={persona ?? { usuario: con, nombre: con }} medida={36} /></button>
        <h1 tabIndex={-1}>{persona?.nombre ?? `@${con}`}<small role="status">{escribe ? <span className="escribiendo">escribiendo…</span> : `@${con}`}</small></h1>
        <button className="icono" aria-label="Más opciones" aria-haspopup="dialog" onClick={() => setOpciones(true)}><Puntos /></button>
      </header>
      {lectura && (
        <button className="lectura-viva" onClick={() => abrirHoja({ tipo: 'lectura', id: lectura.id })}>
          <span><strong>{PLANES[lectura.plan]?.nombre}</strong><small>Vas por {lectura.mias} de {lectura.total}. {primerNombre(lectura.nombre)}, por {lectura.suyas}</small></span><u>Seguir</u>
        </button>
      )}
      </div>
      <ul ref={lista} className="hilo" aria-live="polite" onScroll={({ currentTarget: l }) => { alFinal.current = l.scrollHeight - l.scrollTop - l.clientHeight < 40 }}>
        {!estado && !error && !mensajes.length && <Espera forma="globos" />}
        {estado === 'amigos' && !mensajes.length && !salientes.length && (
          <li className="vacio">
            Ya pueden escribirse. ¿Cómo empezar?
            {puede && (!texto || PRIMERAS.includes(texto)) && (
              <div className="sugeridas" role="group" aria-label="Para empezar">
                {PRIMERAS.map((t) => <button key={t} onClick={() => { setTexto(t); seguir() }}>{t}</button>)}
                <button onClick={() => abrirHoja({ tipo: 'planes', con, nombre: persona.nombre })}>Leamos algo juntos</button>
              </div>
            )}
          </li>
        )}
        {hayMas && mensajes.length > 0 && <li className="anteriores"><button className="boton claro" disabled={trayendo} onClick={anteriores}>{trayendo ? 'Trayendo…' : 'Ver mensajes anteriores'}</button></li>}
        {mensajes.map((m, i) => {
          const hora = pausa(mensajes[i - 1], m)
          const sigue = mensajes[i + 1]
          return (
          <Fragment key={m.id}>
          {hora && <li className="hora">{cuando(m.t)}</li>}
          <Globo m={m} abre={hora || !mensajes[i - 1].mio !== !m.mio} retrato={!m.mio && (!sigue || sigue.mio || pausa(m, sigue)) ? persona : undefined} llega={llegados.current.has(m.id)} quien={persona.nombre} amor={corazones[m.id]} orado={orados.includes(m.id)} frase={frases[m.id]} {...fijas} />
          {ultimoVisto?.mio && ultimoVisto === m && <li className="visto">Visto</li>}
          </Fragment>
          )
        })}
        {salientes.map((s, i) => (
          <Fragment key={s.clave}>
          {!i && s.t - (mensajes.at(-1)?.t ?? 0) > 3600 && <li className="hora">{cuando(s.t)}</li>}
          <Saliente s={s} abre={!i && (!final?.mio || s.t - final.t > 3600)} quien={persona?.nombre ?? con} reintentar={() => salida.reintentar(con)} editar={editar} quitar={() => salida.quitar(con, s.clave)} />
          </Fragment>
        ))}
        {salientes.some((s) => s.espero && ['espera', 'enviando'].includes(s.estado)) && <li className="visto" role="status">Sin enviar. Sale solo cuando haya conexión</li>}
        {!gestos && puede && mensajes.length > 0 && <li className="vacio">Desliza un mensaje para responderlo o tócalo dos veces para ponerle un corazón.</li>}
      </ul>
      <div className="pie">
      {error && <p className="error" role="alert">{error}</p>}
      {alerta && <p className="alerta con-boton"><span>Si tú o tu amigo están en peligro, no lo lleven solos.</span><button className="enlace" onClick={verAyuda}>Ver ayuda</button></p>}
      {bloqueado && <div className="umbral"><p>Bloqueaste a esta persona.</p><button className="boton claro" onClick={hacer('bloquear', { valor: false })}>Desbloquear</button></div>}
      {!bloqueado && estado === 'recibida' && (
        <>
          <Invitacion grande de={con} color={persona.color} cara={<Retrato persona={persona} medida={84} />} titulo={persona.nombre} bajo={`@${con} te invita a conectar`} nota={nota}>
            <button className="boton" onClick={hacer('aceptar')}>Aceptar</button>
            <button className="boton claro" onClick={hacer('ocultar', {}, true)}>Rechazar</button>
          </Invitacion>
          <div className="bajo-invitacion">
            <p className="menor">Acepta solo si conoces a esta persona: podrán escribirse y verá tu foto y tu bio. Si rechazas, no se entera.</p>
            <button className="suave" onClick={hacer('bloquear', { valor: true }, true)}>Bloquear</button>
          </div>
        </>
      )}
      {!bloqueado && estado === 'enviada' && (
        <div className="umbral">
          <p>Le enviaste una invitación. Podrán escribirse cuando te acepte.{otraVez && ' Puedes enviársela una vez más.'}</p>
          {/* Con mensajes suyos ya fueron amigos: no hay invitación que cancelar. */}
          {otraVez && <Presentarse invitar={invitar} boton="Enviar otra vez" />}
          {(otraVez || !mensajes.some((m) => !m.mio)) && (
            <div className="botones">
              <button className="boton claro" onClick={hacer('cancelarInvitacion', {}, true)}>Cancelar invitación</button>
            </div>
          )}
        </div>
      )}
      {!bloqueado && estado === 'nueva' && (
        <div className="umbral"><p>Para escribirse, primero envíale una invitación. Hazlo solo si conoces a esta persona.</p><Presentarse invitar={invitar} /></div>
      )}
      {!bloqueado && !texto && !aQuien && (estado === 'amigos' || estado === 'enviada') && <OfrecerAvisos oferta={oferta} nombre={primerNombre(persona.nombre)} />}
      {pedido && (
        <div className="rapidas" role="group" onMouseDown={sinSoltar} aria-label="Responder al pedido de oración">
          {!oro && pedido !== final && <button className="fuerte" onClick={() => orar(pedido.id)}>🙏 Estoy orando</button>}
          {['¿Quieres hablar?', 'Cuenta conmigo'].map((t) => <button key={t} onClick={() => { if (!oro) orar(pedido.id); mandar(t, pedido) }}>{t}</button>)}
        </div>
      )}
      {sugerir && (
        <div className="rapidas" role="group" onMouseDown={sinSoltar} aria-label="Respuestas rápidas">
          {RAPIDAS.map(([t, inicio]) => <button key={t} onClick={() => { if (!inicio) mandar(t, final); else { setAQuien(final); setTexto(inicio); seguir() } }}>{t}</button>)}
        </div>
      )}
      {puede && aQuien && (
        <div className="respondiendo">
          <p><strong>Respondes a {aQuien.mio ? 'tu mensaje' : persona.nombre}</strong><span>{resumen(aQuien)}</span></p>
          <button className="icono" aria-label="No responder a este mensaje" onMouseDown={sinSoltar} onClick={() => setAQuien(null)}><Cerrar /></button>
        </div>
      )}
      {puede && (
        <form onSubmit={enviar}>
          <button type="button" className="icono" aria-label="Leer juntos o pedir oración" onClick={() => setMas(true)}><Mas /></button>
          <textarea ref={campo} rows="1" maxLength={LARGO} aria-label="Mensaje" placeholder="Mensaje" value={texto} onChange={escribir}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); e.target.form.requestSubmit() } }} />
          {texto.trim() ? <button className="icono" aria-label="Enviar mensaje" onMouseDown={sinSoltar}><Compartir /></button>
            : <button type="button" className="icono con-rulo-boton" aria-label="Stickers de Rulo" onClick={() => setStickers(true)}><Rulo medida={34} /></button>}
        </form>
      )}
      </div>
      {stickers && (
        <Hoja titulo="Stickers de Rulo" cerrar={() => setStickers(false)}>
          <ul className="stickers"><PorUso>{([g, n]) => <li key={g}><button onClick={() => { usarSticker(g); mandar(codigoDe(g), aQuien); despedir(() => setStickers(false)) }}><Sticker gesto={g} nombre={n} medida={92} siempre /><span>{n}</span></button></li>}</PorUso></ul>
        </Hoja>
      )}
      {mas && <HojaMas con={con} nombre={persona.nombre} cerrar={() => setMas(false)} listo={() => { setMas(false); traer() }} leerJuntos={() => { setMas(false); abrirHoja({ tipo: 'planes', con, nombre: persona.nombre }) }} />}
      {apretado && (
        <HojaMensaje m={apretado} frase={frases[apretado.id]} amado={!!corazones[apretado.id]?.mio} puede={puede} cerrar={() => setApretado(null)}
          responder={() => { setApretado(null); requestAnimationFrame(() => responder(apretado)) }} amar={() => { setApretado(null); amar(apretado) }} />
      )}
      {opciones && (
        <HojaOpciones {...{ con, bloqueado, verAyuda }} amigos={estado === 'amigos'} cerrar={() => setOpciones(false)} salir={volver}
          verPerfil={persona && (() => verPersona(persona))} hayMensajes={mensajes.length > 0} />
      )}
    </main>
  )
}

// Al mantener apretado un mensaje.
export function HojaMensaje({ m, frase, amado, puede, responder, amar, denunciar, cerrar }) {
  const [aviso, setAviso] = useState(null)
  const texto = [frase, !juegoDe(m.texto) && m.texto].filter(Boolean).join('\n')
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); despedir(cerrar) } catch { setAviso('No se pudo copiar en este navegador') }
  }
  return (
    <Hoja titulo={m.mio ? 'Tu mensaje' : 'Mensaje'} cerrar={cerrar}>
      <p className="cita resumen">{resumen(m)}</p>
      <ul className="opciones">
        {puede && <li><button onClick={responder}>Responder</button></li>}
        {puede && <li><button onClick={amar}>{amado ? 'Quitar mi corazón' : 'Ponerle un corazón'}</button></li>}
        {texto && <li><button onClick={copiar}>Copiar texto</button></li>}
        {denunciar && <li><button className="grave" onClick={denunciar}>Denunciar</button></li>}
      </ul>
      {aviso && <p className="error" role="alert">{aviso}</p>}
    </Hoja>
  )
}

const MOTIVOS = [['acoso', 'Me molesta, me amenaza o insiste'], ['sexual', 'Me pide o me manda algo sexual'], ['suplantacion', 'Se hace pasar por otra persona'], ['otro', 'Otra cosa']]

export function FormDenuncia({ denuncia, volver, children }) {
  return (
    <form className="formulario" onSubmit={denuncia.enviar}>
      <fieldset className="ajuste">
        <legend>¿Qué pasó?</legend>
        <div className="grupo">{MOTIVOS.map(([id, t]) => <label key={id} className="renglon"><span>{t}</span><input type="radio" name="motivo" value={id} required /></label>)}</div>
      </fieldset>
      <label>Si quieres, cuéntanos más<textarea name="detalle" rows="2" maxLength="500" /></label>
      <p className="menor">{children}</p>
      {denuncia.error}
      <div className="botones"><button className="boton peligro" disabled={denuncia.ocupado}>Denunciar</button><button type="button" className="boton claro" onClick={volver}>Volver</button></div>
    </form>
  )
}

function HojaOpciones({ con, bloqueado, amigos, verPerfil, verAyuda, hayMensajes, cerrar, salir }) {
  const [paso, setPaso] = useState(null)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const hacer = (accion, datos, despues) => async () => {
    setOcupado(true)
    setError(null)
    try { await pedir(accion, { con, ...datos }); charlas.delete(con); refrescar(); despues() } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const irse = () => { cerrar(); salir() }
  const luego = (f) => () => { cerrar(); f() }
  const denuncia = useEnvio(async ({ motivo, detalle }) => {
    await pedir('denunciar', { con, motivo, detalle })
    charlas.delete(con)
    refrescar()
    setPaso('denunciado')
  })
  return (
    <Hoja titulo={paso === 'denunciar' ? `Denunciar a @${con}` : `@${con}`} cerrar={paso === 'denunciado' ? irse : cerrar} atras={paso && paso !== 'denunciado' && (() => setPaso(null))}>
      {!paso && (
        <ul className="opciones">
          {verPerfil && <li><button onClick={luego(verPerfil)}>Ver perfil</button></li>}
          {hayMensajes && <li><button onClick={() => setPaso('quitar')}>Quitar conversación</button></li>}
          {amigos && !bloqueado && <li><button onClick={() => setPaso('amigo')}>Quitar de mis amigos</button></li>}
          <li><button className={bloqueado ? undefined : 'grave'} disabled={ocupado} onClick={bloqueado ? hacer('bloquear', { valor: false }, irse) : () => setPaso('bloquear')}>{bloqueado ? 'Desbloquear' : 'Bloquear'}</button></li>
          <li><button className="grave" onClick={() => setPaso('denunciar')}>Denunciar</button></li>
        </ul>
      )}
      {paso === 'quitar' && (
        <>
          <p>Se vacía para ti y sale de tu lista. Siguen siendo amigos: ves sus historias, puedes escribirle, y si te escribe aparece de nuevo.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('ocultar', {}, irse)}>Quitar</button><button className="boton claro" onClick={() => setPaso(null)}>Volver</button></div>
        </>
      )}
      {paso === 'amigo' && (
        <>
          <p>Ya no podrán escribirse ni ver sus historias y guardados, y la conversación sale de tu lista. No le avisamos. Si cambias de idea, busca su usuario y acéptalo.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('quitarAmigo', {}, irse)}>Quitar</button><button className="boton claro" onClick={() => setPaso(null)}>Volver</button></div>
        </>
      )}
      {paso === 'bloquear' && (
        <>
          <p>No podrá escribirte ni ver tu foto y tu bio, y la conversación sale de tu lista. Puedes deshacerlo en Mi perfil, Cuenta y avisos.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('bloquear', { valor: true }, irse)}>Bloquear</button><button className="boton claro" onClick={() => setPaso(null)}>Volver</button></div>
        </>
      )}
      {paso === 'denunciar' && (
        <FormDenuncia denuncia={denuncia} volver={() => setPaso(null)}>También se bloquea, y no le avisamos. Quien administra Rollo Biblia recibe tu denuncia con una copia de los últimos mensajes entre ustedes. Se borra a los 90 días.</FormDenuncia>
      )}
      {paso === 'denunciado' && (
        <>
          <p><strong>Gracias por avisar.</strong> Recibimos tu denuncia y @{con} ya no puede escribirte.</p>
          <p>La revisa una persona y puede tardar. Si estás en peligro, no esperes: cuéntaselo hoy a un adulto de confianza.</p>
          <div className="botones"><button className="boton" onClick={irse}>Listo</button><button className="boton claro" onClick={() => { irse(); verAyuda() }}>Ver ayuda</button></div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

// En la hoja de compartir: a qué amigos, y con qué palabras.
export function EnviarAmigo({ refe, vista, ejemplo = 'Pensé en ti con este pasaje', irAMensajes, invitar, aHistoria, avisar, cerrar, children }) {
  const { yo, chats, grupos } = useCuenta()
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const destinos = [...amigos, ...grupos?.filter((g) => g.estado === 'dentro').map((g) => ({ ...g, usuario: claveDe(g.id), grupo: true })) ?? []]
  const [elegidos, setElegidos] = useState([])
  const envio = useEnvio(async ({ texto = '' }) => {
    if (!elegidos.length) throw new Error('Elige a quién enviárselo')
    const receta = vista && aReceta(refe, vista, leer().version)
    const faltan = []
    let error
    for (const con of elegidos) {
      try { await enviarA(con, { ref: refe, texto, vista: receta }) } catch (x) { faltan.push(con); error = x }
    }
    // Lo que ya salió no se repite si hay que volver a intentar.
    setElegidos(faltan)
    if (error) throw new Error(`${elegidos.length > faltan.length ? 'A algunos les llegó. ' : ''}${error.message}`)
    refrescar()
    avisar(elegidos.length > 1 ? `Enviado a ${elegidos.length} ${elegidos.some((u) => u[0] === '#') ? 'chats' : 'amigos'}` : 'Enviado')
    despedir(cerrar)
  })
  if (!yo) return <><button className="boton" onClick={irAMensajes}>Enviar a un amigo en Rollo Biblia</button><div className="grupo">{children}</div></>
  const alternar = (u) => setElegidos((l) => (l.includes(u) ? l.filter((x) => x !== u) : l.length < 20 ? [...l, u] : l))
  return (
    <form className="formulario" onSubmit={envio.enviar}>
      {!!destinos.length && (
        <div className="caras" role="group" aria-label="Enviar a">
          {destinos.map((c) => (
            <button type="button" key={c.usuario} aria-pressed={elegidos.includes(c.usuario)} onClick={() => alternar(c.usuario)}>
              {c.grupo ? <CaraGrupo id={c.id} medida={62} /> : <Retrato persona={c} medida={62} />}<span>{c.grupo ? c.nombre : primerNombre(c.nombre)}</span>
            </button>
          ))}
          <button type="button" onClick={invitar}><span className="retrato mas" style={{ '--medida': '62px' }} aria-hidden="true">+</span><span>Invitar</span></button>
        </div>
      )}
      {chats && !destinos.length && <><p className="menor">Aquí van a aparecer tus amigos, para enviarles pasajes.</p><button type="button" className="boton" onClick={invitar}>Invitar a un amigo</button></>}
      {elegidos.length > 0 && <label>Mensaje, si quieres<textarea name="texto" rows="2" maxLength={LARGO} placeholder={ejemplo} /></label>}
      {envio.error}
      {elegidos.length > 0 && <button className="boton" disabled={envio.ocupado}>{envio.ocupado ? 'Enviando' : 'Enviar'}</button>}
      {!elegidos.length && <div className="grupo">{aHistoria && !!amigos.length && <Fila type="button" icono={<Mas />} onClick={() => aHistoria(aReceta(refe, vista, leer().version))}>Agregar a mi historia</Fila>}{children}</div>}
    </form>
  )
}

// Desde el juego: a qué amigos invitar.
export function HojaInvitarJuego({ avisar, cerrar }) {
  const { chats } = useCuenta()
  const avance = avanceDe(invitacionDe(useGuardado().juego))
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const [elegidos, setElegidos] = useState([])
  const envio = useEnvio(async () => {
    const faltan = []
    let error
    for (const con of elegidos) {
      try { await pedir('enviar', { con, texto: invitacionDe(leer().juego) }) } catch (x) { faltan.push(con); error = x }
    }
    // Lo que ya salió no se repite si hay que volver a intentar.
    setElegidos(faltan)
    refrescar()
    if (error) throw new Error(`${elegidos.length > faltan.length ? 'A algunos les llegó. ' : ''}${error.message}`)
    avisar(elegidos.length > 1 ? `Enviado a ${elegidos.length} amigos` : 'Enviado')
    despedir(cerrar)
  })
  const alternar = (u) => setElegidos((l) => (l.includes(u) ? l.filter((x) => x !== u) : l.length < 20 ? [...l, u] : l))
  return (
    <Hoja titulo="Invitar a jugar" cerrar={cerrar}>
      <form className="formulario" onSubmit={envio.enviar}>
        <p>Le llega Camino a casa al chat, con un botón para jugar{avance ? ' y tu avance:' : '.'}</p>
        {avance && <p><strong>{avance}</strong></p>}
        <div className="caras" role="group" aria-label="Invitar a">
          {amigos.map((c) => (
            <button type="button" key={c.usuario} aria-pressed={elegidos.includes(c.usuario)} onClick={() => alternar(c.usuario)}>
              <Retrato persona={c} medida={62} /><span>{primerNombre(c.nombre)}</span>
            </button>
          ))}
        </div>
        {envio.error}
        <button className="boton" disabled={envio.ocupado || !elegidos.length}>{envio.ocupado ? 'Enviando' : 'Enviar'}</button>
      </form>
    </Hoja>
  )
}
