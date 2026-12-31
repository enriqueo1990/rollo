import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Hoja, despedir } from './hojas.jsx'
import { Retrato } from './perfil.jsx'
import { Captura, adelantar } from './captura.jsx'
import { Brillo, Cerrar, Compartir, Libro, Marcador, Puntos } from './iconos.jsx'
import { useCuenta, pedir, refrescar, sinVer } from './lib/api.js'
import { REACCIONES, esReaccion, primerNombre } from './datos/reacciones.js'
import { stickerDe, nombreDe, codigoDe } from './datos/stickers.js'
import { PorUso, Sticker } from './sticker.jsx'
import { usarSticker } from './lib/usados.js'
import { Rulo } from './rulo.jsx'
import { aReceta, aspectoDe, deReceta } from './lib/aspecto.js'
import { pasajeDelDia } from './lib/dia.js'
import { refValida, tituloDe } from './lib/ref.js'
import { textoDe } from './lib/biblia.js'
import { CITA } from './datos/citas.js'
import { CURVA, quieto, saltito, ultimoToque, velo } from './lib/movimiento.js'
import { useGuardado, guardar, guardarTarjeta, alternarCorazon, leer, vioHistoria } from './lib/guardado.js'

// En Inicio, arriba: los amigos con algo nuevo.
export function Caritas({ personas, abrir }) {
  return (
    <button className="caritas" onClick={abrir} aria-label={`Ver la historia de ${personas.map((c) => primerNombre(c.nombre)).join(', ')}`}>
      {personas.slice(0, 2).map((c) => <Retrato key={c.usuario} persona={c} medida={34} />)}
    </button>
  )
}

// Primero los que tienen algo sin ver; después, por la hora de la última.
const conHistorias = (chats, vistas) => {
  const falta = (c) => sinVer(c, vistas).length > 0
  return (chats?.filter((c) => c.historias?.length) ?? []).sort((a, b) => falta(b) - falta(a) || b.hoy.t - a.hoy.t)
}
// También llegan como mensajes: las que ya leyó en el chat no se cuentan otra vez.
const respuestasNuevas = (h, desde) => h.respuestas.filter((r) => r.id > desde && !r.leido).length

// Un tramo por historia; en color, las que faltan ver.
function Aro({ total, faltan }) {
  const largo = 100 / total, hueco = total > 1 ? 3.5 : 0
  return (
    <svg className="aro" viewBox="0 0 74 74" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => <circle key={i} cx="37" cy="37" r="35" pathLength="100" data-falta={i >= total - faltan || undefined} strokeDasharray={`${largo - hueco} ${100 - largo + hueco}`} strokeDashoffset={-i * largo - hueco / 2} />)}
    </svg>
  )
}

// Las historias de cada amigo, arriba de los mensajes. Duran un día.
export function FilaHoy({ abrirHoja }) {
  const { yo, chats, historias: mias } = useCuenta()
  const { historias, respuestasVistas, version } = useGuardado()
  const nuevas = mias.reduce((n, h) => n + respuestasNuevas(h, respuestasVistas), 0)
  const lista = conHistorias(chats, historias)
  const sigue = lista[0] && sinVer(lista[0], historias)[0]
  useEffect(() => { if (sigue) adelantar(sigue.ref, sigue.vista, version, 'historia') }, [sigue?.ref, sigue?.vista, version])
  if (!chats?.some((c) => c.estado === 'amigos')) return null
  return (
    <ul className="caras fila-hoy" aria-label="Historias">
      <li>
        <button onClick={() => abrirHoja({ tipo: 'hoy' })} data-hoy={mias.length ? 'visto' : undefined}>
          {mias.length > 0 && <Aro total={mias.length} faltan={0} />}
          <Retrato persona={yo} medida={62} /><span>{mias.length > 1 ? 'Tus historias' : 'Tu historia'}</span>
          {!mias.length && <b aria-hidden="true">+</b>}
          {nuevas > 0 && <i className="contador" aria-label={`${nuevas} respuestas nuevas`}>{nuevas}</i>}
        </button>
      </li>
      {lista.map((c) => {
        const faltan = sinVer(c, historias).length
        return <li key={c.usuario}><button data-hoy={faltan ? 'nuevo' : 'visto'} aria-label={`${primerNombre(c.nombre)}${faltan ? `, ${faltan} ${faltan > 1 ? 'nuevas' : 'nueva'}` : ''}`} onClick={() => abrirHoja({ tipo: 'hoy', usuario: c.usuario })}><Aro total={c.historias.length} faltan={faltan} /><Retrato persona={c} medida={62} /><span>{primerNombre(c.nombre)}</span></button></li>
      })}
    </ul>
  )
}

const hace = (t) => {
  const min = Math.max(1, Math.round((Date.now() / 1000 - t) / 60))
  return min < 60 ? `Hace ${min} min` : `Hace ${Math.round(min / 60)} h`
}

// Como en las historias que ya conocen: de lado pasa de una persona a otra (a la izquierda la siguiente), hacia abajo
// la cierra, hacia arriba abre la respuesta, y mantenerla apretada la deja quieta: al soltar no pasa.
const APRETADO = 350
// Se abre desde lo que se tocó y al cerrarla vuelve ahí.
const DESDE = [{ transform: 'scale(.12)', opacity: 0, borderRadius: '50vw' }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1, borderRadius: '0' }]
function abrirHistoria(d) {
  const p = ultimoToque()
  d.showModal()
  if (quieto()) return
  d.style.transformOrigin = p ? `${p.x}px ${p.y}px` : '50% 60%'
  d.animate(DESDE, { duration: 300, easing: CURVA })
  velo(d).ir(0, 1, 300)
}
function irseHistoria(d) {
  if (d.dataset.sale !== undefined) return
  if (quieto()) return d.close()
  d.dataset.sale = ''
  velo(d).ir(1, 0, 210)
  d.animate([{ transform: 'none', opacity: 1, borderRadius: '0' }, { opacity: 1, offset: .5 }, { transform: 'scale(.12)', opacity: 0, borderRadius: '50vw' }], { duration: 210, easing: CURVA, fill: 'forwards' }).onfinish = () => { if (d.isConnected) d.close() }
}
function useDeslizar(el, hay, pasar, arriba) {
  const g = useRef({})
  const mover = (desde, hasta, listo, eje = 'X') => {
    if (eje === 'Y') (g.current.fondo ??= velo(el.current)).ir(1 - desde / el.current.clientHeight, 1 - hasta / el.current.clientHeight, 180)
    const a = el.current.animate([{ transform: `translate${eje}(${desde}px)` }, { transform: `translate${eje}(${hasta}px)` }], { duration: quieto() ? 0 : 180, easing: CURVA, fill: 'forwards' })
    a.onfinish = () => { if (!el.current) return; el.current.style.transform = ''; listo?.(); a.cancel() }
  }
  const soltar = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    s.id = null
    // Recién al soltar, para que el teléfono abra el teclado.
    if (s.sube) { s.sube = false; if (e.type === 'pointerup' && arriba) { s.corre = true; arriba() } return }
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
      s.corre = s.baja = s.sube = false
      s.t = e.timeStamp
      if (s.pasando || !e.isPrimary || e.button || e.target.closest('input, .respuestas, .tres-puntos')) return
      Object.assign(s, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, avance: 0 })
    },
    onPointerMove: (e) => {
      const s = g.current
      if (s.id !== e.pointerId) return
      const dx = e.clientX - s.x, dy = e.clientY - s.y
      if (!s.corre) {
        if (dy < -12 && -dy > Math.abs(dx)) { s.sube = dy < -36; return }
        s.sube = false
        s.baja = dy > 12 && dy > Math.abs(dx)
        if (!s.baja && (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3)) return
        s.corre = true
        el.current.setPointerCapture(e.pointerId)
      }
      if (s.baja) { s.avance = Math.max(0, dy); el.current.style.transform = `translateY(${s.avance}px)`; (s.fondo ??= velo(el.current)).seguir(s.avance / el.current.clientHeight); return }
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

const nada = () => {}
// La reacción sube en varias, cada una por su lado: se siente que salió.
function Lluvia({ r }) {
  const [gotas] = useState(() => Array.from({ length: 9 }, (_, i) => ({ x: Math.round((Math.random() - .5) * 220), s: (.7 + Math.random() * .9).toFixed(2), g: Math.round((Math.random() - .5) * 50), d: i ? Math.round(Math.random() * 260) : 0, a: Math.round(300 + Math.random() * 260) })))
  return <span className="lluvia" aria-hidden="true">{gotas.map((g, i) => <i key={i} style={{ '--x': `${g.x}px`, '--s': g.s, '--g': `${g.g}deg`, '--a': `-${g.a}px`, animationDelay: `${g.d}ms` }}>{r}</i>)}</span>
}
// Cuánto queda a la vista una historia antes de pasar sola: lo que lleva leerla con calma.
const segundos = (texto, frase) => Math.min(25, Math.max(7, 4 + (texto + ' ' + frase).trim().split(/\s+/).length * .33))
function useDuracion(hoy, version, auto) {
  const [d, setD] = useState(null)
  const clave = `${hoy.ref}|${hoy.t}`
  useEffect(() => {
    if (!auto) return
    let activo = true
    setD(null)
    const con = (t) => activo && setD({ clave, s: segundos(t, hoy.frase ?? '') })
    if (CITA[hoy.ref]) con(CITA[hoy.ref].texto ?? '')
    else textoDe(deReceta(hoy.ref, hoy.vista, '').version ?? version, hoy.ref).then(con, () => con(''))
    return () => { activo = false }
  }, [clave, auto])
  return d?.clave === clave ? d.s : null
}
function Historia({ persona, titulo = `Historia de ${persona.nombre}`, subtitulo, hoy, tramos = 1, tramo = 0, cerrar, hay, pasar = nada, tocar, arriba, auto = false, pausa = false, opciones, verPersona, children }) {
  const el = useRef(null)
  const { version } = useGuardado()
  // Avanza sola, como las historias que ya conocen. Se detiene al mantenerla apretada, al responder y si la pantalla no se ve.
  const [quieta, setQuieta] = useState(false)
  const [menu, setMenu] = useState(false)
  const [pregunta, setPregunta] = useState(null) // la opción que pide confirmar
  const cerrarMenu = () => { setMenu(false); setPregunta(null) }
  useEffect(cerrarMenu, [hoy.ref, hoy.t])
  const [oculta, setOculta] = useState(document.hidden)
  const [sola] = useState(() => auto && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const dura = useDuracion(hoy, version, sola)
  useEffect(() => { const ver = () => setOculta(document.hidden); document.addEventListener('visibilitychange', ver); return () => document.removeEventListener('visibilitychange', ver) }, [])
  // Al abrir, el foco queda en la historia y no en un botón: sin marco alrededor del nombre.
  useEffect(() => { abrirHistoria(el.current); el.current.focus() }, [])
  const gestos = useDeslizar(el, hay, pasar, arriba)
  const p = deReceta(hoy.ref, hoy.vista, '').paleta
  return (
    <dialog ref={el} tabIndex={-1} className="historia" style={{ '--hondo': p.hondo, '--campo': p.campo, '--tinta': p.tinta }} aria-label={titulo} onClose={cerrar} onCancel={(e) => { if (e.target === el.current) { e.preventDefault(); irseHistoria(el.current) } }} {...gestos}
      onPointerDown={(e) => { gestos.onPointerDown(e); if (!e.target.closest('button, input, a')) setQuieta(true) }} onPointerUp={(e) => { gestos.onPointerUp(e); setQuieta(false) }} onPointerCancel={(e) => { gestos.onPointerCancel(e); setQuieta(false) }}
      onKeyDown={(e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n && !e.target.closest('input')) tocar(n) }}>
      {(tramos > 1 || sola) && <div className="serie" role="img" aria-label={`Historia ${tramo + 1} de ${tramos}`} data-pausa={quieta || pausa || oculta || menu || undefined}>{Array.from({ length: tramos }, (_, i) => (
        <i key={i} data-hecho={(sola ? i < tramo : i <= tramo) || undefined}>{sola && i === tramo && dura && <b key={`${hoy.ref}${hoy.t}`} style={{ animationDuration: `${dura}s` }} onAnimationEnd={() => tocar(1)} />}</i>))}</div>}
      <header>
        <button className="quien" onClick={verPersona} aria-label={`Ver el perfil de ${persona.nombre}`}><Retrato persona={persona} medida={40} /><span><strong>{persona.nombre}</strong><small>{subtitulo}</small></span></button>
        {opciones && <button className="icono" aria-label="Más opciones" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(true)}><Puntos /></button>}
        <button className="icono" aria-label="Cerrar" onClick={() => irseHistoria(el.current)}><Cerrar /></button>
      </header>
      <div className="escenario" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); tocar(e.clientX - r.left < r.width / 3 ? -1 : 1) }}>
        <Captura key={`${hoy.ref}${hoy.t}`} refe={hoy.ref} receta={hoy.vista} formato="historia" />
      </div>
      <footer>{hoy.frase && <p className="frase">{hoy.frase}</p>}{children}</footer>
      {menu && (
        <div className="tres-puntos" onClick={(e) => e.target === e.currentTarget && cerrarMenu()} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarMenu() } }}>
          {pregunta ? (
            <div role="alertdialog" aria-label={pregunta.confirmar}>
              <p>{pregunta.confirmar}</p>
              <button className="peligro" autoFocus onClick={() => { cerrarMenu(); pregunta.accion() }}>{pregunta.si}</button>
              <button onClick={cerrarMenu}>Cancelar</button>
            </div>
          ) : (
            <div role="menu" aria-label="Opciones de la historia">
              {opciones.map((o, i) => <button key={o.texto} role="menuitem" autoFocus={!i} className={o.confirmar ? 'peligro' : undefined} onClick={() => { if (o.confirmar) setPregunta(o); else { cerrarMenu(); o.accion() } }}>{o.texto}</button>)}
              <button role="menuitem" onClick={cerrarMenu}>Cancelar</button>
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}

// Una tarjeta en grande, tal como la armó quien la envió.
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
function Publicar({ nueva, cerrar, avisar, personalizar }) {
  const { corazones, vistas } = useGuardado()
  const [ocupado, setOcupado] = useState(false)
  const [ref, setRef] = useState(nueva?.ref ?? null)
  const [frase, setFrase] = useState('')
  const vista = ref && ref === nueva?.ref ? nueva.vista : vistas[ref]
  const guardados = Object.keys(corazones).filter(refValida).sort((a, b) => corazones[b] - corazones[a])
  const refs = [...new Set([pasajeDelDia(), ...guardados])].slice(0, 9)
  const publicar = async (e) => {
    e.preventDefault()
    setOcupado(true)
    try {
      await pedir('ponerHoy', { ref, vista: vista ?? aReceta(ref, aspectoDe(ref, ''), leer().version), frase })
      refrescar()
      avisar('Está en tu historia')
      despedir(cerrar)
    } catch (x) { avisar(x.message); setOcupado(false) }
  }
  if (ref) {
    return (
      <Hoja key="previa" titulo="Así se verá" cerrar={cerrar}>
        <form className="formulario" onSubmit={publicar}>
          <div className="previa"><Captura refe={ref} receta={vista} formato="historia" /></div>
          <label>Di algo, si quieres<input value={frase} maxLength="120" onChange={(e) => setFrase(e.target.value)} placeholder="Por qué te gustó este versículo" autoComplete="off" /></label>
          <div className="botones"><button className="boton" disabled={ocupado}>Agregar a mi historia</button><button type="button" className="boton claro" disabled={ocupado} onClick={() => setRef(null)}>Elegir otro</button><button type="button" className="boton claro ancho" disabled={ocupado} onClick={() => personalizar(ref, vista)}><Brillo />Personalizar con stickers</button></div>
        </form>
      </Hoja>
    )
  }
  return (
    <Hoja key="elegir" titulo="Agregar a tu historia" cerrar={cerrar}>
      <p>Elige un versículo. Tus amigos lo ven durante un día, y puedes subir varios.</p>
      <ul className="publicar">
        {refs.map((r, i) => <li key={r}><Captura refe={r} receta={vistas[r]} abrir={() => setRef(r)} /><span>{i ? tituloDe(r) : 'Pasaje de hoy'}</span></li>)}
      </ul>
      <p className="menor">También puedes elegir otro mientras deslizas: toca Compartir y «Agregar a mi historia».</p>
    </Hoja>
  )
}

// Contestar una historia con otro versículo: el de hoy o uno guardado, con unas palabras si quiere.
function ConVersiculo({ persona, volver, avisar }) {
  const { corazones, vistas } = useGuardado()
  const [ref, setRef] = useState(null)
  const [frase, setFrase] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const quien = primerNombre(persona.nombre)
  const refs = [...new Set([pasajeDelDia(), ...Object.keys(corazones).filter(refValida).sort((a, b) => corazones[b] - corazones[a])])].slice(0, 18)
  const enviar = async (e) => {
    e.preventDefault()
    setOcupado(true)
    try {
      await pedir('enviar', { con: persona.usuario, ref, vista: vistas[ref] ?? aReceta(ref, aspectoDe(ref, ''), leer().version), texto: frase.trim() || 'Por tu historia' })
      refrescar()
      avisar(`Le llegó a ${quien}`)
      volver()
    } catch (x) { avisar(x.message); setOcupado(false) }
  }
  if (ref) {
    return (
      <Hoja key="previa" titulo={`Para ${quien}`} cerrar={volver}>
        <form className="formulario" onSubmit={enviar}>
          <div className="previa"><Captura refe={ref} receta={vistas[ref]} formato="historia" /></div>
          <label>Di algo, si quieres<input value={frase} maxLength="200" onChange={(e) => setFrase(e.target.value)} placeholder="Por tu historia" autoComplete="off" /></label>
          <div className="botones"><button className="boton" disabled={ocupado}>Enviar a {quien}</button><button type="button" className="boton claro" disabled={ocupado} onClick={() => setRef(null)}>Elegir otro</button></div>
        </form>
      </Hoja>
    )
  }
  return (
    <Hoja key="elegir" titulo="Responder con un versículo" cerrar={volver}>
      <p>Elige uno. Le llega a {quien} como mensaje.</p>
      <ul className="publicar">
        {refs.map((r, i) => <li key={r}><Captura refe={r} receta={vistas[r]} abrir={() => setRef(r)} /><span>{i ? tituloDe(r) : 'Pasaje de hoy'}</span></li>)}
      </ul>
      {refs.length < 2 && <p className="menor">Aquí aparecen también los versículos que guardes.</p>}
    </Hoja>
  )
}

export function HojaHoy({ usuario, t: enCual, nueva, subir, personalizar, cerrar, avisar, abrirPasaje, verPersona }) {
  const { yo, chats, historias: mias } = useCuenta()
  const { version, corazones } = useGuardado()
  const [conVerso, setConVerso] = useState(false)
  // Un aviso corto dentro de la historia: el de la app queda tapado por ella.
  const [nota, setNota] = useState(null)
  useEffect(() => { if (!nota) return; const r = setTimeout(() => setNota(null), 1800); return () => clearTimeout(r) }, [nota])
  const de = (q) => (q ? chats?.find((c) => c.usuario === q)?.historias : mias) ?? []
  // Se empieza por la primera sin ver. En las propias, por la que tiene respuestas nuevas.
  const inicio = (q) => (q ? sinVer({ usuario: q, historias: de(q) }, leer().historias)[0] : mias.find((h) => respuestasNuevas(h, leer().respuestasVistas)))?.t ?? de(q)[0]?.t
  // El orden se fija al abrir, para que pasar lleve siempre al siguiente. Las propias ('') van primero.
  const [orden] = useState(() => [...(mias.length ? [''] : []), ...conHistorias(chats, leer().historias).map((c) => c.usuario)])
  const [{ quien, t }, setDonde] = useState(() => ({ quien: usuario ?? '', t: enCual ?? inicio(usuario ?? '') }))
  const [otra, setOtra] = useState(!!nueva)
  const persona = quien && chats?.find((c) => c.usuario === quien)
  const lista = de(quien)
  // Si justo venció o la quitó, se muestra la que le sigue.
  const donde = Math.max(0, lista.findIndex((h) => h.t >= t))
  const h = lista[donde]
  const [texto, setTexto] = useState('')
  const [enviado, setEnviado] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [vuela, setVuela] = useState(null)
  const [responde, setResponde] = useState(false)
  const [conStickers, setConStickers] = useState(false)
  const [abierta, setAbierta] = useState(false) // la lista de respuestas a mi historia
  const campo = useRef(null)

  const ultima = quien || otra ? 0 : Math.max(0, ...mias.flatMap((x) => x.respuestas.map((r) => r.id)))
  useEffect(() => { if (ultima > leer().respuestasVistas) guardar({ respuestasVistas: ultima }) }, [ultima])
  const visto = quien && h?.t
  useEffect(() => { if (visto) vioHistoria(quien, visto) }, [quien, visto])
  const vecino = (n) => orden[orden.indexOf(quien) + n]
  const siguiente = lista[donde + 1] ?? (vecino(1) !== undefined ? de(vecino(1)).find((x) => x.t === inicio(vecino(1))) : null)
  useEffect(() => { if (siguiente) adelantar(siguiente.ref, siguiente.vista, version, 'historia') }, [siguiente?.t, version])

  const ir = (q, cual) => { setDonde({ quien: q, t: cual }); setTexto(''); setEnviado(null); setVuela(null); setResponde(false); setAbierta(false) }
  const hay = (n) => n > 0 || orden.indexOf(quien) > 0 // después de la última persona, se cierra
  const pasar = (n) => { if (vecino(n) !== undefined) ir(vecino(n), inicio(vecino(n))); else if (n > 0) cerrar() }
  const tocar = (n) => {
    if (responde || abierta) { setResponde(false); setAbierta(false); campo.current?.blur(); return } // como en las historias: tocar afuera cierra la respuesta
    if (lista[donde + n]) ir(quien, lista[donde + n].t)
    else if (n < 0 && vecino(n) !== undefined) ir(vecino(n), de(vecino(n)).at(-1)?.t)
    else if (n > 0 && vecino(1) === undefined) { const d = document.querySelector('dialog.historia[open]'); if (d) irseHistoria(d); else cerrar() } // era la última
    else pasar(n)
  }
  const comun = { hoy: h, tramos: lista.length, tramo: donde, cerrar, hay, pasar, tocar }

  if (otra || (!quien && !h)) return <Publicar nueva={nueva} cerrar={cerrar} avisar={avisar} personalizar={personalizar} />
  if (!quien) {
    const quitar = async () => {
      setOcupado(true)
      try {
        await pedir('quitarHistoria', { t: h.t })
        if (lista.length === 1) cerrar(); else setDonde({ quien, t: (lista[donde + 1] ?? lista[donde - 1]).t })
        await refrescar()
      } catch (x) { avisar(x.message) }
      setOcupado(false)
    }
    return (
      <Historia persona={yo} subtitulo={`${hace(h.t)}. Dura un día`} {...comun} auto pausa={ocupado || abierta} arriba={h.respuestas.length ? () => setAbierta(true) : undefined} verPersona={() => verPersona(null)}
        opciones={[{ texto: 'Agregar otra historia', accion: () => setOtra(true) }, { texto: 'Quitar esta historia', confirmar: '¿Quitar esta historia? Tus amigos dejan de verla.', si: 'Quitar', accion: quitar }]}>
        {!h.respuestas.length ? <p className="nadie"><Rulo ojos="dormida" medida={38} />Todavía nadie respondió. Las respuestas las ves solo tú.</p>
          : abierta ? (
            <ul className="respuestas" aria-label="Respuestas">
              {h.respuestas.map((r) => <li key={r.id}><Retrato persona={r} medida={30} /><strong>{r.nombre}</strong>{stickerDe(r.texto) ? <Sticker gesto={stickerDe(r.texto)} nombre={nombreDe(stickerDe(r.texto))} medida={56} /> : <span>{r.texto}</span>}</li>)}
            </ul>
          ) : (
            <button className="actividad" onClick={() => setAbierta(true)}>
              <span className="caras">{[...new Map(h.respuestas.map((r) => [r.usuario, r])).values()].slice(0, 3).map((r) => <Retrato key={r.usuario} persona={r} medida={28} />)}</span>
              {h.respuestas.length === 1 ? '1 respuesta' : `${h.respuestas.length} respuestas`}
              <span className="ultimas" aria-hidden="true">{h.respuestas.filter((r) => esReaccion(r.texto)).slice(0, 3).map((r) => r.texto).join('')}</span>
            </button>
          )}
      </Historia>
    )
  }

  if (conVerso && persona) return <ConVersiculo persona={persona} volver={() => setConVerso(false)} avisar={avisar} />
  if (!h) return <Hoja titulo="Historia" cerrar={cerrar}><p>Esta historia ya no se ve. Duran un día.</p></Hoja>
  const mandar = async (que) => {
    if (!que.trim() || ocupado) return
    setOcupado(true)
    try {
      await pedir('responderHoy', { con: quien, t: h.t, texto: que })
      setTexto('')
      setResponde(false)
      setConStickers(false)
      campo.current?.blur()
      setEnviado(que.trim())
      if (esReaccion(que.trim())) { setVuela({ r: que.trim(), id: Date.now() }); navigator.vibrate?.(12) }
      refrescar()
    } catch (x) { avisar(x.message) }
    setOcupado(false)
  }
  return (
    <Historia persona={persona} subtitulo={hace(h.t)} {...comun} auto pausa={responde || ocupado || !!texto} arriba={() => { setResponde(true); campo.current?.focus() }} verPersona={() => verPersona(persona)}
      opciones={[{ texto: 'Responder con un versículo', accion: () => { setResponde(false); setConVerso(true) } }, { texto: 'Leer deslizando', accion: () => abrirPasaje(h.ref, persona.nombre) }, { texto: 'Subir a mi historia', accion: () => subir(h.ref, h.vista) }, { texto: `Ver el perfil de ${primerNombre(persona.nombre)}`, accion: () => verPersona(persona) }]}>
      {vuela && <Lluvia key={vuela.id} r={vuela.r} />}
      {nota && <p key={nota.id} className="nota-historia" role="status">{nota.t}</p>}
      {enviado && !esReaccion(enviado) ? <p role="status" className="enviado">Le llegó a {primerNombre(persona.nombre)}</p> : responde && (
        conStickers ? (
          <div className="tira-stickers" role="group" aria-label="Responder con un sticker de Rulo">
            <button className="volver-caritas" aria-label="Volver a las reacciones" onClick={() => setConStickers(false)}><Cerrar /></button>
            <PorUso>{([g, n]) => <button key={g} disabled={ocupado} onClick={() => { usarSticker(g); mandar(codigoDe(g)) }}><Sticker gesto={g} nombre={n} medida={74} /></button>}</PorUso>
          </div>
        ) : (
          <div className="reacciones" role="group" aria-label="Reaccionar">
            {REACCIONES.map((r) => <button key={r} aria-pressed={(enviado ?? h.mia) === r} disabled={ocupado} onClick={() => mandar(r)} aria-label={`Reaccionar con ${r}`}>{r}</button>)}
            <button className="boton-rulo" aria-label="Stickers de Rulo" onClick={() => setConStickers(true)}><Rulo medida={40} /></button>
          </div>
        )
      )}
      <form onSubmit={(e) => { e.preventDefault(); mandar(texto) }}>
        <input ref={campo} value={texto} maxLength="1000" enterKeyHint="send" onFocus={() => setResponde(true)} onChange={(e) => setTexto(e.target.value)} aria-label={`Responderle a ${persona.nombre}`} placeholder={`Responderle a ${primerNombre(persona.nombre)}`} />
        {(responde || texto) && !texto.trim() && <button type="button" className="lado" aria-label="Responder con un versículo" onClick={() => { setResponde(false); setConVerso(true) }}><Libro /></button>}
        {!responde && !texto && <button type="button" className="lado" aria-pressed={!!corazones[h.ref]} aria-label={corazones[h.ref] ? 'Quitar de mis guardados' : 'Guardar este versículo'} onClick={(e) => { if (!corazones[h.ref]) saltito(e.currentTarget.firstElementChild); if (corazones[h.ref]) { alternarCorazon(h.ref, false); setNota({ t: 'Lo quitaste de tus guardados', id: Date.now() }) } else { guardarTarjeta(h.ref, h.vista ?? aReceta(h.ref, aspectoDe(h.ref, ''), version)); setNota({ t: 'Guardado en Mi perfil', id: Date.now() }); navigator.vibrate?.(10) } }}><Marcador lleno={!!corazones[h.ref]} /></button>}
        {responde || texto ? <button className="icono" aria-label="Enviar respuesta" disabled={!texto.trim() || ocupado}><Compartir /></button>
          : <button type="button" key={vuela?.id ?? 0} className="rapida" data-recien={!!vuela || undefined} aria-pressed={esReaccion(enviado ?? h.mia ?? '')} disabled={ocupado} onClick={() => mandar(REACCIONES[0])} aria-label={`Reaccionar con ${REACCIONES[0]}`}>{esReaccion(enviado ?? h.mia ?? '') ? enviado ?? h.mia : REACCIONES[0]}</button>}
      </form>
    </Historia>
  )
}
