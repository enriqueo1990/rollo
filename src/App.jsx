import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Rollo from './Rollo.jsx'
import { PantallaTemas, PantallaLibros } from './pantallas.jsx'
import { HojaNota, HojaCapitulo, HojaAjustes } from './hojas.jsx'
import { Inicio, Temas, Libro, Corazon, Ajustes, Revelar, Completo, Flecha, Cerrar, Mensaje, Perfil } from './iconos.jsx'
import { PantallaPerfil, HojaPerfil, HojaGuardado, HojaPersona } from './perfil.jsx'
import { HojaAyuda } from './ayuda.jsx'
import { HojaCompartir } from './compartir.jsx'
import { PantallaMensajes, HojaCuenta } from './mensajes.jsx'
import { useCuenta, sinLeer, refrescar } from './lib/api.js'
import { useGuardado, guardar, leer, alternarCorazon } from './lib/guardado.js'
import { crearFuente } from './lib/fuentes.js'
import { leerRef } from './lib/ref.js'
import { leerEnlace } from './lib/enlace.js'
import { VERSIONES } from './lib/biblia.js'
import { PALETAS } from './lib/paletas.js'
import { TEMA } from './datos/temas.js'
import { iniciarSincronia, sincronizar, pronto } from './lib/sincronia.js'

iniciarSincronia()

const NAV = [
  ['inicio', 'Inicio', Inicio], ['temas', 'Temas', Temas], ['libros', 'Libros', Libro], ['mensajes', 'Mensajes', Mensaje], ['perfil', 'Mi perfil', Perfil],
]

// Un enlace compartido, …/rollo/#p=JHN.3.16, abre ese pasaje.
function enlazado() {
  if (!location.hash.startsWith('#p=')) return undefined
  const e = leerEnlace(location.hash)
  history.replaceState(null, '', location.pathname + location.search)
  // Quien llega por primera vez lee la misma versión que le enviaron; los demás, la suya.
  if (e && !leer().aprendio && Object.hasOwn(VERSIONES, e.version ?? '')) guardar({ version: e.version })
  return e?.ref
}
const llegada = enlazado()

// …/#clave=… viene del correo para elegir una contraseña nueva.
function codigoDeClave() {
  const codigo = location.hash.match(/^#clave=([0-9a-f]{64})$/)?.[1]
  if (codigo) history.replaceState(null, '', location.pathname + location.search)
  return codigo
}
const codigoInicial = codigoDeClave()

// …/#con=usuario viene de tocar un aviso.
function conversacion() {
  const con = location.hash.match(/^#con=([a-z0-9._]{3,20})$/)?.[1]
  if (con) history.replaceState(null, '', location.pathname + location.search)
  return con ?? null
}
const conInicial = conversacion()

export default function App() {
  const { chats, yo } = useCuenta()
  const nuevos = sinLeer(chats)
  const [con, setCon] = useState(conInicial)
  const [codigo, setCodigo] = useState(codigoInicial)
  const g = useGuardado()
  const [vista, setVista] = useState(codigoInicial || conInicial ? 'mensajes' : 'inicio')
  const [origen, setOrigen] = useState({ tipo: 'parati', ref: llegada })
  const [paleta, setPaleta] = useState(PALETAS[0])
  const [hoja, setHoja] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [latido, setLatido] = useState(null)
  const rollo = useRef(null)
  const actual = useRef(null)

  const seguidos = g.temas.join()
  const fuente = useMemo(() => crearFuente(origen, {
    version: g.version, seguidos: seguidos ? seguidos.split(',') : [], citas: g.citas, primeraVez: !leer().aprendio,
  }), [origen, g.version, g.citas, seguidos])

  useEffect(() => {
    // Safari toma el color de sus barras del fondo del documento.
    const color = vista === 'inicio' ? paleta.campo : '#ffffff'
    document.querySelector('meta[name=theme-color]').content = color
    document.documentElement.style.background = document.body.style.background = color
  }, [paleta, vista])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2200)
    return () => clearTimeout(t)
  }, [aviso])

  const alCambiar = useCallback((unidad, s, p) => {
    setPaleta(p)
    if (actual.current && (actual.current.unidad !== unidad || actual.current.s !== s)) {
      if (!leer().aprendio) guardar({ aprendio: true })
    }
    actual.current = { unidad, s }
    if (origen.tipo !== 'leer') return
    if (unidad.tipo === 'fin') guardar((e) => ({ capitulos: { ...e.capitulos, [`${unidad.libro}.${unidad.cap}`]: true } }))
    else {
      const { libro, cap, desde } = leerRef(unidad.ref)
      guardar({ lugar: { libro, cap, ver: desde } })
    }
  }, [origen])

  const alCorazon = useCallback((ref, punto) => {
    alternarCorazon(ref, true)
    setLatido({ ...punto, id: Date.now() })
  }, [])

  // Sin cuenta, esas hojas no tienen qué mostrar: que no reaparezcan cuando entre otra persona.
  if (!yo && (hoja?.tipo === 'cuenta' || hoja?.tipo === 'perfil')) setHoja(null)

  // Al entrar en la cuenta, y poco después de cada cambio.
  useEffect(() => { if (yo) sincronizar().catch(() => {}) }, [yo?.usuario])
  useEffect(() => { if (yo && Object.keys(g.pendientes).length) pronto() }, [g.pendientes, yo])

  const acciones = useMemo(() => ({
    corazon: (ref) => alternarCorazon(ref),
    nota: (ref) => setHoja({ tipo: 'nota', ref }),
    ayuda: () => setHoja({ tipo: 'ayuda' }),
    contexto: (ref) => setHoja({ tipo: 'capitulo', ref }),
    compartir: (ref, texto, vista) => setHoja({ tipo: 'compartir', ref, texto, vista }),
  }), [])

  const abrir = (o) => { setOrigen(o); setVista('inicio'); setHoja(null) }
  const irAChat = (quien) => { setHoja(null); setCon(quien); setVista('mensajes') }
  useEffect(() => {
    // El aviso se tocó con la app ya abierta.
    const oir = (e) => { if (e.data?.con) irAChat(e.data.con); refrescar() }
    navigator.serviceWorker?.addEventListener('message', oir)
    return () => navigator.serviceWorker?.removeEventListener('message', oir)
  }, [])
  useEffect(() => { if (chats) (nuevos ? navigator.setAppBadge?.(nuevos) : navigator.clearAppBadge?.())?.catch(() => {}) }, [chats, nuevos])
  useEffect(() => {
    const oir = () => {
      const c = codigoDeClave()
      if (c) { setCodigo(c); setVista('mensajes'); return }
      const quien = conversacion()
      if (quien) { irAChat(quien); return }
      const ref = enlazado()
      if (ref) abrir({ tipo: 'parati', ref })
    }
    addEventListener('hashchange', oir)
    return () => removeEventListener('hashchange', oir)
  }, [])
  const leerDesde = (ref) => {
    const { libro, cap, desde } = leerRef(ref)
    guardar({ lugar: { libro, cap, ver: desde } })
    abrir({ tipo: 'leer', libro, cap, ver: desde })
  }
  // Cambia lo que trae el rollo sin perder el pasaje en pantalla.
  const seguirAqui = (cambio) => {
    const { tipo, ref } = actual.current?.unidad ?? {}
    guardar(cambio)
    setOrigen((o) => (o.tipo === 'leer' ? { ...o, ...leer().lugar } : { ...o, de: undefined, ref: tipo === 'verso' ? ref : undefined }))
  }
  const pestaña = (tipo) => abrir(tipo === 'leer' ? { tipo, ...leer().lugar } : { tipo })
  const enInicio = vista === 'inicio'

  return (
    <div className="app" style={{ '--campo': paleta.campo, '--tinta': paleta.tinta, '--hondo': paleta.hondo }}>
      <main className="escena" inert={!enInicio} aria-hidden={!enInicio}>
        <h1 className="solo-lector">Rollo: desliza la Palabra</h1>
        <Rollo ref={rollo} {...{ fuente, alCambiar, alCorazon, acciones }} modo={g.modo} letra={g.letra} version={g.version} />
        <div className="cabecera">
          <button className="icono" onClick={() => setHoja({ tipo: 'ajustes' })} aria-label="Ajustes"><Ajustes /></button>
          {origen.tipo === 'tema' ? (
            <button className="chapa" onClick={() => pestaña('parati')} aria-label={`Salir de ${TEMA[origen.id].nombre}`}>
              {TEMA[origen.id].nombre}<Cerrar />
            </button>
          ) : (
            <div className="pestañas">
              <button aria-current={origen.tipo === 'parati' || undefined} onClick={() => pestaña('parati')}>Para ti</button>
              <button aria-current={origen.tipo === 'leer' || undefined} onClick={() => pestaña('leer')}>Leer</button>
            </div>
          )}
          <button
            className="icono" onClick={() => {
              const modo = g.modo === 'revelar' ? 'completo' : 'revelar'
              guardar({ modo })
              setAviso(modo === 'revelar' ? 'El versículo se revela al deslizar' : 'Un versículo completo por tarjeta')
            }}
            aria-label={g.modo === 'revelar' ? 'Ver el versículo completo' : 'Revelar el versículo al deslizar'}
          >{g.modo === 'revelar' ? <Revelar /> : <Completo />}</button>
        </div>
        {!g.aprendio && <p className="pista">Desliza hacia arriba</p>}
        <div className="flechas">
          <button onClick={() => rollo.current.ir(-1)} aria-label="Anterior"><Flecha arriba /></button>
          <button onClick={() => rollo.current.ir(1)} aria-label="Siguiente"><Flecha /></button>
        </div>
        {latido && <span key={latido.id} className="latido" style={{ left: latido.x, top: latido.y }} onAnimationEnd={() => setLatido(null)}><Corazon lleno /></span>}
      </main>

      {vista === 'temas' && <PantallaTemas abrir={(id) => abrir({ tipo: 'tema', id })} verAyuda={acciones.ayuda} />}
      {vista === 'libros' && <PantallaLibros leerDesde={leerDesde} />}
      {vista === 'mensajes' && <PantallaMensajes con={con} codigo={codigo} olvidarCodigo={() => setCodigo(null)} abrirChat={setCon} verAyuda={acciones.ayuda} irAPasajes={() => setVista('inicio')} verPersona={(persona) => setHoja({ tipo: 'persona', persona })} abrirPasaje={(ref, de) => abrir({ tipo: 'parati', ref, de })} />}
      {vista === 'perfil' && <PantallaPerfil abrirHoja={setHoja} irAMensajes={() => setVista('mensajes')} />}

      <nav className="nav" data-claro={!enInicio || undefined} aria-label="Principal">
        {NAV.map(([id, nombre, Icono]) => (
          <button key={id} aria-current={vista === id ? 'page' : undefined} onClick={() => { setVista(id); setCon(null) }}>
            <Icono lleno={vista === id && id !== 'libros'} />{nombre}
            {id === 'mensajes' && nuevos > 0 && <i aria-label={`${nuevos} sin leer`}>{nuevos}</i>}
          </button>
        ))}
      </nav>

      <div className="tostada" role="status">{aviso && <span>{aviso}</span>}</div>

      {hoja?.tipo === 'nota' && <HojaNota key={hoja.ref} refe={hoja.ref} cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'capitulo' && <HojaCapitulo refe={hoja.ref} cerrar={() => setHoja(null)} leerDesde={leerDesde} />}
      {hoja?.tipo === 'compartir' && <HojaCompartir refe={hoja.ref} texto={hoja.texto} vista={hoja.vista} irAMensajes={() => { setHoja(null); setVista('mensajes') }} avisar={setAviso} cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'perfil' && yo && <HojaPerfil avisar={setAviso} cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'ayuda' && <HojaAyuda cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'persona' && <HojaPersona persona={hoja.persona} cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'guardado' && <HojaGuardado key={hoja.ref} refe={hoja.ref} acciones={acciones} cerrar={() => setHoja(null)} leer={() => abrir({ tipo: 'parati', ref: hoja.ref })} />}
      {hoja?.tipo === 'cuenta' && yo && <HojaCuenta cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'ajustes' && <HojaAjustes seguirAqui={seguirAqui} cerrar={() => setHoja(null)} />}
    </div>
  )
}
