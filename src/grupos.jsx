// Grupos de chat. Quien lo crea invita a sus amigos; cada uno ve quiénes están y decide si entra.
import { historiaDe } from './datos/historias.js'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useCuenta, pedir, charlas, salida, refrescar } from './lib/api.js'
import { limpiarAviso } from './lib/avisos.js'
import { burbujaDe, paletaDe } from './lib/aspecto.js'
import { pideAyuda } from './datos/ayuda.js'
import { primerNombre } from './datos/reacciones.js'
import { codigoDe } from './datos/stickers.js'
import { sinSoltar, useTeclado } from './lib/teclado.js'
import { Hoja, Espera, despedir } from './hojas.jsx'
import { Invitacion } from './invitacion.jsx'
import { Retrato } from './perfil.jsx'
import { PorUso, Sticker } from './sticker.jsx'
import { usarSticker } from './lib/usados.js'
import { Rulo } from './rulo.jsx'
import { Cerrar, Compartir, Flecha, Grupo, Puntos } from './iconos.jsx'
import { FormDenuncia, Globo, HojaMensaje, LARGO, Presentarse, Saliente, cuando, pausa, resumen, useEnvio } from './mensajes.jsx'

// En la app un grupo se nombra como una conversación más: «#12».
export const claveDe = (id) => `#${id}`
const ENTRAN = 30

export function CaraGrupo({ id, medida }) {
  const p = paletaDe(claveDe(id))
  return <span className="retrato" style={{ '--medida': `${medida}px`, background: p.campo, color: p.tinta }} aria-hidden="true"><Grupo /></span>
}
// Las caras de quienes están, encimadas. De los amigos, con su foto.
export function Caras({ gente, medida, cuantas = 3 }) {
  const { chats } = useCuenta()
  return <span className="encimadas" aria-hidden="true">{gente.slice(0, cuantas).map((p) => <Retrato key={p.usuario} persona={chats?.find((c) => c.usuario === p.usuario && c.estado === 'amigos') ?? p} medida={medida} />)}</span>
}
// En la lista de chats: dos caras, para no confundirlo con una persona. Con una sola, su cara y el color del grupo.
export const CaraDeChat = ({ g }) => (g.gente?.length ? (
  <span className="retrato de-varios" aria-hidden="true">
    <Caras gente={g.gente} medida={34} cuantas={2} />
    {g.gente.length === 1 && <CaraGrupo id={g.id} medida={34} />}
  </span>
) : <CaraGrupo id={g.id} medida={56} />)
export function quienesEstan({ gente = [], otros = 0 }) {
  const n = gente.map((p) => primerNombre(p.nombre))
  if (otros > 3) return `${n[0]}, ${n[1]} y ${otros - 2} más`
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n.at(-1)}` : n[0] ?? ''
}
export const loUltimoDe = ({ ultimo: u }) => (u ? `${u.mio ? 'Tú' : primerNombre(u.quien)}: ${resumen(u)}` : 'Todavía no hay mensajes')

function ElegirAmigos({ amigos, elegidos, setElegidos, tope }) {
  const alternar = (u) => setElegidos((l) => (l.includes(u) ? l.filter((x) => x !== u) : l.length < tope ? [...l, u] : l))
  return (
    <div className="caras elegir-amigos" role="group" aria-label="Invitar a">
      {amigos.map((c) => (
        <button type="button" key={c.usuario} aria-pressed={elegidos.includes(c.usuario)} onClick={() => alternar(c.usuario)}>
          <Retrato persona={c} medida={62} /><span>{primerNombre(c.nombre)}</span>
        </button>
      ))}
    </div>
  )
}

export function HojaCrearGrupo({ cerrar, irAChat }) {
  const { chats } = useCuenta()
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const [elegidos, setElegidos] = useState([])
  const envio = useEnvio(async ({ nombre }) => {
    if (!elegidos.length) throw new Error('Elige a quién invitar')
    const { id } = await pedir('crearGrupo', { nombre, con: elegidos })
    refrescar()
    irAChat(claveDe(id))
  })
  return (
    <Hoja titulo="Crear un grupo" cerrar={cerrar}>
      <form className="crear-grupo" onSubmit={envio.enviar}>
        <label>Nombre del grupo<input name="nombre" required maxLength="40" autoComplete="off" placeholder="Los del jueves" /></label>
        <div>
          <p className="rotulo">¿A quién invitas?</p>
          <ElegirAmigos {...{ amigos, elegidos, setElegidos }} tope={ENTRAN - 1} />
        </div>
        <p className="menor">Cada uno ve quiénes están y decide si entra. Todos ven el nombre y el usuario de los demás.</p>
        <div className="al-pie">{envio.error}<button className="boton" disabled={envio.ocupado || !elegidos.length}>{envio.ocupado ? 'Creando' : elegidos.length ? `Crear grupo con ${elegidos.length}` : 'Crear grupo'}</button></div>
      </form>
    </Hoja>
  )
}

// Quiénes están y quiénes fueron invitados. A quien todavía no es amigo se lo puede invitar desde aquí.
function Personas({ info, traer, quitar, invitado }) {
  const { chats } = useCuenta()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(null)
  const [a, setA] = useState(null) // a quién se le está escribiendo la invitación
  const invitar = async (con, nota) => {
    setOcupado(con)
    setError(null)
    try { await pedir('invitar', { con, nota, grupo: info.id }); setA(null); refrescar(); await traer() } catch (x) { setError(x.message) }
    setOcupado(null)
  }
  const fila = (p) => (
    <li key={p.usuario}>
      <Retrato persona={(p.estado === 'amigos' && chats?.find((c) => c.usuario === p.usuario)) || p} medida={44} />
      <p><strong>{p.nombre}</strong><span>@{p.usuario}{p.creador && ', administra'}</span></p>
      {p.yo ? <span className="enviada">Tú</span>
        : p.estado === 'enviada' ? <span className="enviada">Enviada</span>
          : p.estado === 'bloqueado' ? <span className="enviada">Bloqueaste</span>
            : ['nueva', 'recibida'].includes(p.estado) && a !== p.usuario && <button className="boton claro" disabled={ocupado === p.usuario} aria-label={`${p.estado === 'nueva' ? 'Invitar' : 'Aceptar'} a @${p.usuario} como amigo`} onClick={() => { if (p.estado === 'nueva') { setError(null); setA(p.usuario) } else invitar(p.usuario) }}>{p.estado === 'nueva' ? 'Invitar' : 'Aceptar'}</button>}
      {quitar && !p.yo && <button className="icono" aria-label={`Quitar a @${p.usuario} del grupo`} onClick={() => quitar(p)}><Cerrar /></button>}
      {a === p.usuario && p.estado === 'nueva' && (
        <div className="al-invitar">
          {error && <p className="error" role="alert">{error}</p>}
          <Presentarse invitar={(nota) => invitar(p.usuario, nota)}><button type="button" className="boton claro" onClick={() => { setA(null); setError(null) }}>Ahora no</button></Presentarse>
        </div>
      )}
    </li>
  )
  const dentro = info.personas.filter((p) => p.dentro)
  // En su propia invitación no hace falta que se vea a sí mismo.
  const faltan = info.personas.filter((p) => !p.dentro && !(invitado && p.yo))
  return (
    <>
      <h3 className="rotulo">En el grupo <span className="cuantos">{dentro.length}</span></h3>
      <ul className="personas">{dentro.map(fila)}</ul>
      {faltan.length > 0 && <><h3 className="rotulo">{invitado ? 'También invitados' : 'Todavía no aceptaron'} <span className="cuantos">{faltan.length}</span></h3><ul className="personas">{faltan.map(fila)}</ul></>}
      {info.personas.some((p) => p.estado === 'nueva') && <p className="menor">«Invitar» le envía una invitación para ser amigos. Hazlo solo si conoces a esa persona.</p>}
      {error && !a && <p className="error" role="alert">{error}</p>}
    </>
  )
}

function HojaGrupo({ info, traer, cerrar, salir, denunciar }) {
  const { chats } = useCuenta()
  const [paso, setPaso] = useState(null) // null | sumar | nombre | salir | la persona que se quita
  const [elegidos, setElegidos] = useState([])
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const { id, mio } = info
  const hacer = (accion, datos, despues) => async () => {
    setOcupado(true)
    setError(null)
    try { const r = await pedir(accion, { id, ...datos }); refrescar(); await despues(r) } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const listo = async () => { await traer(); setPaso(null) }
  const nombrar = useEnvio(async ({ nombre }) => { await pedir('editarGrupo', { id, nombre }); refrescar(); await listo() })
  const estan = new Set(info.personas.map((p) => p.usuario))
  const amigos = chats?.filter((c) => c.estado === 'amigos' && !estan.has(c.usuario)) ?? []
  const lugar = ENTRAN - info.personas.length
  const sumar = hacer('invitarAGrupo', { con: elegidos }, async ({ no }) => {
    setElegidos([])
    await traer()
    if (no.length) setError(`${no.map((u) => `@${u}`).join(', ')} salió del grupo. Por ahora no puedes volver a invitarle`)
    else setPaso(null)
  })
  const volver = <button type="button" className="boton claro" onClick={() => { setPaso(null); setError(null) }}>Volver</button>
  return (
    <Hoja titulo={paso === 'sumar' ? 'Invitar al grupo' : info.nombre} cerrar={cerrar}>
      {!paso && (
        <>
          <Personas info={info} traer={traer} quitar={mio ? setPaso : undefined} />
          <ul className="opciones">
            {mio && lugar > 0 && <li><button onClick={() => setPaso('sumar')}>Invitar a otro amigo</button></li>}
            {mio && <li><button onClick={() => setPaso('nombre')}>Cambiar el nombre</button></li>}
            <li><button disabled={ocupado} aria-pressed={info.silencio} onClick={hacer('silenciarGrupo', { valor: !info.silencio }, traer)}><span>{info.silencio ? 'Volver a recibir avisos' : 'Silenciar'}{info.silencio && <small>Los mensajes llegan, sin avisos en tu teléfono</small>}</span></button></li>
            <li><button className="grave" onClick={() => setPaso('salir')}>Salir del grupo</button></li>
            {!mio && <li><button className="grave" onClick={denunciar}>Denunciar el grupo</button></li>}
          </ul>
        </>
      )}
      {paso === 'sumar' && (
        <>
          {amigos.length ? <ElegirAmigos {...{ amigos, elegidos, setElegidos }} tope={lugar} /> : <p>Todos tus amigos ya están en el grupo o tienen su invitación.</p>}
          <p className="menor">No ven lo que se dijo antes de que entraran.</p>
          <div className="botones">{amigos.length > 0 && <button className="boton" disabled={ocupado || !elegidos.length} onClick={sumar}>Invitar</button>}{volver}</div>
        </>
      )}
      {paso === 'nombre' && (
        <form className="formulario" onSubmit={nombrar.enviar}>
          <label>Nombre del grupo<input name="nombre" required maxLength="40" autoComplete="off" defaultValue={info.nombre} /></label>
          {nombrar.error}
          <div className="botones"><button className="boton" disabled={nombrar.ocupado}>Guardar</button>{volver}</div>
        </form>
      )}
      {paso === 'salir' && (
        <>
          <p>Dejas de ver el grupo y sus mensajes. Para volver, tienen que invitarte de nuevo.{info.personas.filter((p) => p.dentro).length < 2 ? ' Como no queda nadie más, el grupo se borra.' : mio && ' Pasa a administrarlo quien está hace más tiempo.'}</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('salirDeGrupo', {}, salir)}>Salir</button>{volver}</div>
        </>
      )}
      {paso?.usuario && (
        <>
          <p>{paso.dentro ? `${paso.nombre} deja de ver el grupo. Lo que escribió queda.` : `Se cancela la invitación de ${paso.nombre}.`} No le avisamos.</p>
          <div className="botones"><button className="boton" disabled={ocupado} onClick={hacer('quitarDeGrupo', { con: paso.usuario }, listo)}>Quitar</button>{volver}</div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

function HojaDenunciar({ id, m, nombre, cerrar, salir, verAyuda, alBloquear }) {
  const [hecho, setHecho] = useState(false)
  const denuncia = useEnvio(async (d) => { await pedir('denunciarGrupo', { id, ...d, ...(m && { mensaje: m.id }) }); refrescar(); setHecho(true) })
  const fin = () => { cerrar(); if (m) alBloquear(); else salir() }
  return (
    <Hoja titulo={m ? `Denunciar a @${m.de.usuario}` : 'Denunciar el grupo'} cerrar={hecho ? fin : cerrar}>
      {hecho ? (
        <>
          <p><strong>Gracias por avisar.</strong> Recibimos tu denuncia{m ? ` y ya no verás lo que escriba @${m.de.usuario}.` : ' y saliste del grupo.'}</p>
          <p>La revisa una persona y puede tardar. Si estás en peligro, no esperes: cuéntaselo hoy a un adulto de confianza.</p>
          <div className="botones"><button className="boton" onClick={fin}>Listo</button><button className="boton claro" onClick={() => { fin(); verAyuda() }}>Ver ayuda</button></div>
        </>
      ) : (
        <FormDenuncia denuncia={denuncia} volver={cerrar}>
          {m ? 'También se bloquea a esa persona' : `También sales de «${nombre}»`}, y no le avisamos a nadie. Quien administra Rollo Biblia recibe tu denuncia con una copia de los últimos mensajes del grupo que tú puedes ver. Se borra a los 90 días.
        </FormDenuncia>
      )}
    </Hoja>
  )
}

export function ChatGrupo({ clave, volver, abrirPasaje, verAyuda, abrirHoja }) {
  const id = +clave.slice(1)
  const { yo } = useCuenta()
  const [previa] = useState(() => charlas.get(clave))
  const [info, setInfo] = useState(previa?.info ?? null)
  const [mensajes, setMensajes] = useState(previa?.mensajes ?? [])
  const [corazones, setCorazones] = useState(previa?.corazones ?? {})
  const [hayMas, setHayMas] = useState(previa?.hayMas ?? false)
  const [trayendo, setTrayendo] = useState(false)
  const [error, setError] = useState(null)
  const [texto, setTexto] = useState('')
  const [aQuien, setAQuien] = useState(null)
  const [hoja, setHoja] = useState(null) // grupo | stickers | denunciar | { m }
  const [ocupado, setOcupado] = useState(false)
  const salientes = useSyncExternalStore(salida.oir, () => salida.de(clave))
  const dentro = info?.estado === 'dentro'
  const lista = useRef(null)
  const campo = useRef(null)
  const pantalla = useRef(null)
  useTeclado(pantalla)
  const primero = useRef(mensajes[0]?.id)
  const ultimo = useRef(mensajes.at(-1)?.id ?? 0)
  const llegados = useRef(new Set())
  const cambios = useRef(0) // una respuesta pedida antes de mi último corazón llega vieja
  const movido = useRef(Date.now())
  const alFinal = useRef(true)
  const ancla = useRef(null)
  const visto = useRef(0)
  const como = useRef(null)

  const traerInfo = useCallback(async () => {
    try { setInfo(await pedir('grupo', { id })); setError(null) } catch (x) { setError(x.message) }
  }, [id])
  useEffect(() => { traerInfo().then(refrescar) }, [traerInfo])
  const ponerCorazones = (l, vuelta) => {
    if (vuelta !== cambios.current) return
    const c = Object.fromEntries(l.map(({ id: m, mio, n }) => [m, { mio, suyo: n > +mio, n }]))
    setCorazones((v) => (JSON.stringify(v) === JSON.stringify(c) ? v : c))
  }
  const traer = useCallback(async () => {
    if (document.hidden) return
    const vuelta = cambios.current
    const tramo = primero.current
    const entero = !ultimo.current
    try {
      const r = await pedir('chatGrupo', { id, desde: ultimo.current, primero: tramo })
      setError(null)
      // Alguien entró o salió, o cambió algo del grupo.
      const eran = [r.nombre, r.silencio, r.mio, r.cuantos].join('|')
      if (como.current && como.current !== eran) traerInfo()
      como.current = eran
      if (tramo === primero.current) ponerCorazones(r.corazones, vuelta)
      const nuevos = r.mensajes.filter((m) => m.id > ultimo.current)
      if (!nuevos.length) return
      primero.current ??= nuevos[0].id
      if (entero) setHayMas(r.hayMas)
      ultimo.current = nuevos.at(-1).id
      movido.current = Date.now()
      const mios = salida.llegaron(clave, nuevos)
      if (!entero) nuevos.forEach((m) => { if (!mios.has(m.id)) llegados.current.add(m.id) })
      setMensajes((l) => [...l, ...nuevos])
      limpiarAviso(clave)
      refrescar()
    } catch (x) { setError(x.message) }
  }, [id])
  useEffect(() => {
    if (!dentro) return
    let t
    let abierto = true
    const vuelta = async () => {
      await traer()
      clearTimeout(t)
      if (abierto) t = setTimeout(vuelta, Date.now() - movido.current < 120000 ? 2000 : 6000)
    }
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
  }, [dentro, traer])
  useEffect(() => { if (dentro) charlas.set(clave, { info, mensajes, corazones, hayMas }) }, [info, mensajes, corazones, hayMas])
  const subiendo = useRef(false)
  const anteriores = async () => {
    if (subiendo.current) return false
    subiendo.current = true
    setTrayendo(true)
    const vuelta = cambios.current
    try {
      const r = await pedir('chatGrupo', { id, antes: primero.current, primero: primero.current })
      if (r.mensajes.length) {
        primero.current = r.mensajes[0].id
        const el = lista.current
        if (el) ancla.current = el.scrollHeight - el.scrollTop
        alFinal.current = false
        setMensajes((l) => [...r.mensajes, ...l])
        ponerCorazones(r.corazones, vuelta)
      }
      setHayMas(r.hayMas)
      return r.hayMas
    } catch (x) { setError(x.message); return false } finally { subiendo.current = false; setTrayendo(false) }
  }
  useLayoutEffect(() => {
    const el = lista.current
    if (!el) return
    if (ancla.current !== null) { el.scrollTop = el.scrollHeight - ancla.current; ancla.current = null; return }
    if (alFinal.current || (mensajes.at(-1)?.mio && mensajes.at(-1).id !== visto.current)) el.scrollTop = el.scrollHeight
    visto.current = mensajes.at(-1)?.id
  }, [dentro, mensajes, corazones, aQuien, salientes])
  useEffect(() => {
    const el = lista.current
    if (!el) return
    const ro = new ResizeObserver(() => { if (alFinal.current) el.scrollTop = el.scrollHeight })
    ro.observe(el)
    return () => ro.disconnect()
  }, [dentro])

  const mandar = (que, a) => {
    if (!que.trim()) return
    setTexto('')
    setAQuien(null)
    alFinal.current = true
    movido.current = Date.now()
    salida.mandar(clave, { texto: que.trim(), a })
  }
  const salieron = salientes.filter((s) => s.estado === 'enviado').length
  useEffect(() => { if (salieron) traer() }, [salieron, traer])
  const responder = (m) => { setAQuien(m); campo.current?.focus() }
  const amar = async (m) => {
    const valor = !corazones[m.id]?.mio
    const poner = (v) => setCorazones(({ [m.id]: c, ...resto }) => {
      const n = (c?.n ?? 0) + (v ? 1 : -1)
      return n > 0 ? { ...resto, [m.id]: { mio: v, suyo: n > +v, n } } : resto
    })
    cambios.current++
    poner(valor)
    if (valor) navigator.vibrate?.(8)
    try { await pedir('corazonGrupo', { id, mensaje: m.id, valor }) } catch (x) { poner(!valor); setError(x.message) }
    cambios.current++
  }
  const irA = async (m) => {
    while (m < primero.current && await anteriores());
    await new Promise(requestAnimationFrame)
    const li = document.getElementById(`m${m}`)
    if (!li) return
    li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    li.classList.remove('señalado')
    requestAnimationFrame(() => li.classList.add('señalado'))
  }
  const contestar = async (si) => {
    setOcupado(true)
    try {
      await pedir('responderGrupo', { id, si })
      refrescar()
      if (si) await traerInfo()
      else volver()
    } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  const vivas = useRef({})
  vivas.current = {
    responder, amar, irA,
    verOpciones: (m) => setHoja({ m }),
    abrirJuego: () => abrirHoja({ tipo: 'juego' }),
    abrirPasaje: (ref, m) => historiaDe(ref) ? abrirPasaje(ref) : abrirHoja({ tipo: 'ver', ref, vista: m.vista, persona: m.mio ? yo : m.de, subtitulo: m.mio ? 'La enviaste tú' : 'La envió al grupo', leer: () => abrirPasaje(ref, m.mio ? undefined : m.de.nombre) }),
  }
  const fijas = useMemo(() => Object.fromEntries(Object.keys(vivas.current).map((k) => [k, (...a) => vivas.current[k](...a)])), [])
  // Quien quedó bloqueado deja de verse: se arma todo de nuevo.
  const otraVez = () => {
    charlas.delete(clave)
    primero.current = undefined
    ultimo.current = 0
    setMensajes([])
    traer()
    traerInfo()
  }
  const alerta = pideAyuda(texto) || mensajes.slice(-6).some((m) => pideAyuda(m.texto))
  const cuantos = info?.personas.filter((p) => p.dentro).length
  const creador = info?.personas.find((p) => p.creador)

  return (
    <main ref={pantalla} className="pantalla chat" style={{ '--mio': burbujaDe(yo?.usuario) }}>
      <div className="cima">
        <header>
          <button className="icono atras" aria-label="Volver a Mensajes" onClick={volver}><Flecha arriba /></button>
          {dentro && <CaraGrupo id={id} medida={36} />}
          <h1 tabIndex={-1}>{!info ? 'Grupo' : dentro ? info.nombre : 'Invitación a un grupo'}{dentro && <small>{`${cuantos} ${cuantos === 1 ? 'persona' : 'personas'}${info.silencio ? ', silenciado' : ''}`}</small>}</h1>
          {dentro && <button className="icono" aria-label="Quiénes están y opciones" aria-haspopup="dialog" onClick={() => { traerInfo(); setHoja('grupo') }}><Puntos /></button>}
        </header>
      </div>
      {info && !dentro && (
        <div className="invitado">
          <Invitacion grande de={clave} cara={<CaraGrupo id={id} medida={84} />} titulo={info.nombre} bajo={`Te invita ${creador?.nombre}`}>
            <button className="boton" disabled={ocupado} onClick={() => contestar(true)}>Entrar</button>
            <button className="boton claro" disabled={ocupado} onClick={() => contestar(false)}>Rechazar</button>
          </Invitacion>
          {error && <p className="error" role="alert">{error}</p>}
          <section className="quienes"><Personas info={info} traer={traerInfo} invitado /></section>
          <p className="menor">Si aceptas, todos ven tu nombre, tu usuario y lo que escribas en el grupo, aunque no sean tus amigos. Tu foto y tu perfil, no. Si rechazas, no se entera nadie.</p>
          <div className="bajo-invitacion"><button className="suave" onClick={() => setHoja('denunciar')}>Denunciar</button></div>
        </div>
      )}
      {(dentro || !info) && (
        <ul ref={lista} className="hilo" aria-live="polite" onScroll={({ currentTarget: l }) => { alFinal.current = l.scrollHeight - l.scrollTop - l.clientHeight < 40 }}>
          {!info && !error && <Espera forma="globos" />}
          {dentro && !mensajes.length && !salientes.length && <li className="vacio">{info.mio && cuantos === 1 ? 'Ya está creado. Los demás entran cuando acepten la invitación.' : 'Aquí se ve lo que se escriba desde ahora.'}</li>}
          {hayMas && mensajes.length > 0 && <li className="anteriores"><button className="boton claro" disabled={trayendo} onClick={anteriores}>{trayendo ? 'Trayendo…' : 'Ver mensajes anteriores'}</button></li>}
          {mensajes.map((m, i) => {
            const antes = mensajes[i - 1]
            const sigue = mensajes[i + 1]
            const hora = pausa(antes, m)
            const abre = hora || antes.de.usuario !== m.de.usuario
            return (
              <Fragment key={m.id}>
                {hora && <li className="hora">{cuando(m.t)}</li>}
                <Globo mas m={m} abre={abre} autor={abre && !m.mio ? m.de.nombre : undefined} retrato={!m.mio && (!sigue || sigue.de.usuario !== m.de.usuario || pausa(m, sigue)) ? m.de : undefined} llega={llegados.current.has(m.id)} quien={m.de.nombre} amor={corazones[m.id]} {...fijas} />
              </Fragment>
            )
          })}
          {salientes.map((s, i) => (
            <Saliente key={s.clave} s={s} abre={!i && !mensajes.at(-1)?.mio} quien={s.a?.de?.nombre} reintentar={() => salida.reintentar(clave)} quitar={() => salida.quitar(clave, s.clave)}
              editar={() => { salida.quitar(clave, s.clave); setTexto((t) => (t ? `${s.texto}\n${t}` : s.texto)); setAQuien(s.a); campo.current?.focus() }} />
          ))}
          {salientes.some((s) => s.espero && ['espera', 'enviando'].includes(s.estado)) && <li className="visto" role="status">Sin enviar. Sale solo cuando haya conexión</li>}
        </ul>
      )}
      <div className="pie">
        {error && (dentro || !info) && <p className="error" role="alert">{error}</p>}
        {alerta && <p className="alerta con-boton"><span>Si alguien está en peligro, no lo lleven solos.</span><button className="enlace" onClick={verAyuda}>Ver ayuda</button></p>}
        {dentro && aQuien && (
          <div className="respondiendo">
            <p><strong>Respondes a {aQuien.mio ? 'tu mensaje' : aQuien.de.nombre}</strong><span>{resumen(aQuien)}</span></p>
            <button className="icono" aria-label="No responder a este mensaje" onMouseDown={sinSoltar} onClick={() => setAQuien(null)}><Cerrar /></button>
          </div>
        )}
        {dentro && (
          <form className="sin-mas" onSubmit={(e) => { e.preventDefault(); mandar(texto, aQuien) }}>
            <textarea ref={campo} rows="1" maxLength={LARGO} aria-label="Mensaje al grupo" placeholder="Mensaje al grupo" value={texto} onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); e.target.form.requestSubmit() } }} />
            {texto.trim() ? <button className="icono" aria-label="Enviar mensaje" onMouseDown={sinSoltar}><Compartir /></button>
              : <button type="button" className="icono con-rulo-boton" aria-label="Stickers de Rulo" onClick={() => setHoja('stickers')}><Rulo medida={34} /></button>}
          </form>
        )}
      </div>
      {hoja === 'stickers' && (
        <Hoja titulo="Stickers de Rulo" cerrar={() => setHoja(null)}>
          <ul className="stickers"><PorUso>{([g, n]) => <li key={g}><button onClick={() => { usarSticker(g); mandar(codigoDe(g), aQuien); despedir(() => setHoja(null)) }}><Sticker gesto={g} nombre={n} medida={92} siempre /><span>{n}</span></button></li>}</PorUso></ul>
        </Hoja>
      )}
      {hoja === 'grupo' && info && <HojaGrupo info={info} traer={traerInfo} cerrar={() => setHoja(null)} denunciar={() => setHoja('denunciar')} salir={() => { charlas.delete(clave); volver() }} />}
      {hoja?.m && (
        <HojaMensaje m={hoja.m} amado={!!corazones[hoja.m.id]?.mio} puede cerrar={() => setHoja(null)} denunciar={hoja.m.mio ? undefined : () => setHoja({ denuncia: hoja.m })}
          responder={() => { setHoja(null); requestAnimationFrame(() => responder(hoja.m)) }} amar={() => { setHoja(null); amar(hoja.m) }} />
      )}
      {(hoja === 'denunciar' || hoja?.denuncia) && <HojaDenunciar id={id} m={hoja.denuncia} nombre={info.nombre} cerrar={() => setHoja(null)} salir={() => { charlas.delete(clave); volver() }} verAyuda={verAyuda} alBloquear={otraVez} />}
    </main>
  )
}
