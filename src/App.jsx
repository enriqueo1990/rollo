import { useLados } from './lib/lados.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Rollo from './Rollo.jsx'
import { Inicio, Explorar, Corazon, Ajustes, Flecha, Cerrar, Mensaje, Perfil, Musica } from './iconos.jsx'
import { convieneOfrecer } from './lib/instalacion.js'
import { ecosNuevos, conVisto, fechaDe, pasajeDelDia } from './lib/dia.js'
import { conAparte } from './lib/aparte.js'
import { HISTORIA, historiaDe } from './datos/historias.js'
import { racha, conDia, METAS } from './lib/racha.js'
import { conMusica } from './escenas/lista.js'
import { sonar } from './lib/sonido.js'
import { LIBRO } from './datos/libros.js'
import { Lampara, textoRacha } from './lampara.jsx'
import { Rulo } from './rulo.jsx'
import { URL_API, useCuenta, cuenta, sinLeer, porVer, sinVer, pedir, refrescar, enviando } from './lib/api.js'
import { antesDeRecargar, dondeEstaba } from './lib/actualizar.js'
import { aReceta, aspectoDe, deReceta } from './lib/aspecto.js'
import { CITA } from './datos/citas.js'
import { ruloNuevo } from './datos/novedades.js'
import { useGuardado, guardar, leer, alternarCorazon, guardarTarjeta, conLugar, conLeido, pasoANbv, vioHistoria } from './lib/guardado.js'
import { crearFuente } from './lib/fuentes.js'
import { leerRef, lugarDe } from './lib/ref.js'
import { leerEnlace } from './lib/enlace.js'
import { abrirCodigo, conPase } from './lib/conectar.js'
import { VERSIONES, textoDe } from './lib/biblia.js'
import { PALETAS } from './lib/paletas.js'
import { paletaDe } from './lib/aspecto.js'
import { TEMA } from './datos/temas.js'
import { ofrecerAvisos } from './lib/avisos.js'
import { contarVisita, redDe } from './lib/visita.js'
import { fondoDelTema, ponerTema, seguirTelefono } from './lib/tema.js'
import { iniciarSincronia, sincronizar, pronto, prontoLugar } from './lib/sincronia.js'

iniciarSincronia()

// Los enlaces de historias entran por abrir.html (scripts/paginas.mjs); al recargar, ya es la app de siempre.
if (location.pathname.endsWith('/abrir.html')) history.replaceState(null, '', location.pathname.slice(0, -10) + location.search + location.hash)

// Antes de que se lea y se quite lo que trae el enlace.
const red = redDe(location, document.referrer)
if (new URLSearchParams(location.search).has('r')) history.replaceState(null, '', location.pathname + location.hash)
try { contarVisita(URL_API, red, !!leer().aprendio, localStorage) } catch { /* bloqueado: no se cuenta */ }

// Las demás pantallas llegan después de la primera tarjeta y quedan en memoria: publicar una versión
// nueva no rompe la que está abierta.
let pantallas = null
let fallas = 0
async function traerPantallas(urge) {
  try { pantallas = await import('./pantallas-extra.js') } catch (x) {
    // Si la versión abierta ya no está en el servidor, se abre la nueva; una sola vez, y solo si hay conexión.
    if (++fallas > 1 && urge && !sessionStorage.getItem('rollo-recarga') && (await fetch('./', { cache: 'no-store' })).ok) {
      sessionStorage.setItem('rollo-recarga', '1')
      location.reload()
    }
    throw x
  }
}
function usePantallas(urge) {
  const [, setListas] = useState(false)
  useEffect(() => {
    if (pantallas) return
    let espera
    const traer = () => traerPantallas(urge).then(() => setListas(true), () => { espera = setTimeout(traer, 3000) })
    if (urge) traer()
    else espera = setTimeout(traer, 300)
    return () => clearTimeout(espera)
  }, [urge])
  return pantallas
}

const NAV = [
  ['inicio', 'Inicio', Inicio], ['explorar', 'Explorar', Explorar], ['mensajes', 'Mensajes', Mensaje], ['perfil', 'Mi perfil', Perfil],
]

// Un enlace compartido, …/rollo/#p=JHN.3.16, abre ese pasaje.
function enlazado() {
  if (!/^#(p|de)=/.test(location.hash)) return undefined
  const e = leerEnlace(location.hash)
  history.replaceState(null, '', location.pathname + location.search)
  // Quien llega por primera vez lee la misma versión que le enviaron; los demás, la suya.
  if (e?.de && e.de !== cuenta().yo?.usuario) {
    guardar({ invita: { de: e.de, ref: e.ref, historia: e.historia, t: Date.now(), codigo: e.codigo } })
    abrirCodigo().catch(() => {}) // sin conexión, se prueba otra vez al confirmar
  }
  if (e && !leer().aprendio && Object.hasOwn(VERSIONES, e.version ?? '')) guardar({ version: e.version })
  return e ?? undefined
}
// Si recarga o vuelve antes de conectar, el pasaje y la invitación siguen ahí unos días.
function pendiente() {
  const { invita } = leer()
  return invita?.t > Date.now() - 3 * 864e5 && invita.de !== cuenta().yo?.usuario ? { ...invita, vuelve: true } : undefined
}
const llegada = enlazado() ?? pendiente()
const deEnlace = (e) => ({ ...(e?.historia ? { tipo: 'historia', id: e.historia } : { tipo: 'parati', ref: e?.ref }), invita: e?.de && e.de !== cuenta().yo?.usuario ? e.de : undefined })
// Una invitación sin pasaje va directo a conectar.
const invitado = !!llegada && !llegada.ref && !llegada.historia && !llegada.vuelve

// …/#clave=… viene del correo para elegir una contraseña nueva.
function codigoDeClave() {
  const codigo = location.hash.match(/^#clave=([0-9a-f]{64})$/)?.[1]
  if (codigo) history.replaceState(null, '', location.pathname + location.search)
  return codigo
}
const codigoInicial = codigoDeClave()

// …/#correo=… viene del correo para confirmarlo. Puede abrirse en otro navegador, sin la cuenta.
function correoPorConfirmar() {
  const codigo = location.hash.match(/^#correo=([0-9a-f]{64})$/)?.[1]
  if (codigo) history.replaceState(null, '', location.pathname + location.search)
  return codigo
}
const correoInicial = correoPorConfirmar()

// …/#con=usuario o …/#grupo=cuál viene de tocar un aviso.
function conversacion() {
  const grupo = location.hash.match(/^#grupo=(\d{1,12})$/)?.[1]
  const con = grupo ? `#${grupo}` : location.hash.match(/^#con=([a-z0-9._]{3,20})$/)?.[1]
  if (con) history.replaceState(null, '', location.pathname + location.search)
  return con ?? null
}
const conInicial = conversacion()

// …/#mensajes, …/#dia, …/#hoy=usuario y …/#mia=cuál vienen de tocar el aviso del pasaje de hoy, de la historia de un amigo o de una respuesta a la mía.
function desdeAviso() {
  const m = location.hash.match(/^#(?:(dia|eco|mensajes)|hoy=([a-z0-9._]{3,20})|mia=(\d{6,12}))$/)
  if (m) history.replaceState(null, '', location.pathname + location.search)
  return m && (m[1] ? { [m[1]]: true } : m[3] ? { mia: Number(m[3]) } : { hoy: m[2] })
}
const avisoInicial = desdeAviso()

// Se recargó sola para ponerse al día: sigue donde estaba, salvo que un enlace o un aviso pida otra cosa.
const estaba = dondeEstaba()
const sigue = llegada && !llegada.vuelve || codigoInicial || conInicial || avisoInicial ? null : estaba

// …/#admin es la página de administración. La dirección queda puesta: se puede guardar y «Atrás» la cierra.
const enAdmin = () => location.hash === '#admin'

const VISTAS = NAV.map(([id]) => id)
const SECCIONES = ['hoy', 'temas', 'libros', 'lecturas']

// Guarda el último aviso mientras se va, para que no se corte de golpe.
function Tostada({ aviso }) {
  const [texto, setTexto] = useState(aviso)
  if (aviso && aviso !== texto) setTexto(aviso)
  useEffect(() => {
    if (aviso || !texto) return
    const t = setTimeout(() => setTexto(null), 180)
    return () => clearTimeout(t)
  }, [aviso, texto])
  return <div className="tostada" role="status">{texto && <span key={texto} data-sale={!aviso || undefined}>{texto}</span>}</div>
}

export default function App() {
  const { chats, grupos, yo, historias, eco } = useCuenta()
  const miRacha = racha(useGuardado().dias)
  const [con, setCon] = useState(conInicial ?? sigue?.con ?? null)
  const [codigo, setCodigo] = useState(codigoInicial)
  const g = useGuardado()
  const nuevos = sinLeer(chats, grupos) + ecosNuevos(eco, yo, g.ecoVisto)
  const [vista, setVista] = useState(codigoInicial || conInicial || avisoInicial?.hoy || avisoInicial?.mia || avisoInicial?.eco || avisoInicial?.mensajes || (invitado && !cuenta().yo) ? 'mensajes' : enAdmin() ? 'perfil' : sigue?.vista ?? 'inicio')
  const [pideAdmin, setPideAdmin] = useState(enAdmin)
  const admin = pideAdmin && !!yo?.admin
  const [origen, setOrigen] = useState(avisoInicial?.dia ? { tipo: 'parati', ref: pasajeDelDia(), deHoy: true } : sigue?.origen ?? deEnlace(llegada))
  const [seccion, setSeccion] = useState(sigue?.seccion ?? 'hoy')
  const [busca, setBusca] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [cargada, setCargada] = useState(null) // la fuente que ya mostró su primera tarjeta
  const [paleta, setPaleta] = useState(PALETAS[0])
  const [hoja, setHoja] = useState(invitado && leer().invita && cuenta().yo ? { tipo: 'conectar' } : avisoInicial?.hoy ? { tipo: 'hoy', usuario: avisoInicial.hoy } : avisoInicial?.mia ? { tipo: 'hoy', t: avisoInicial.mia } : avisoInicial?.eco ? { tipo: 'eco' } : null)
  // Lo que se quería hacer antes de pedir la cuenta: se retoma al entrar.
  const [borrador, setBorrador] = useState(null)
  const [pistaLado, setPistaLado] = useState(false)
  const pasos = useRef(0)
  const leidos = useRef(0)
  const personalizadas = useRef({})
  const [luego, setLuego] = useState(invitado && leer().invita && !cuenta().yo ? { tipo: 'conectar' } : null)
  const [aviso, setAviso] = useState(pasoANbv ? 'Ahora lees la Nueva Biblia Viva. En Ajustes puedes volver a la Reina Valera' : null)
  const [latido, setLatido] = useState(null)
  const [luegoTerminos, setLuegoTerminos] = useState(false)
  const faltanTerminos = yo?.terminos === false && !luegoTerminos
  const { app, vecina, volver, gestos } = useLados({
    vistas: VISTAS, secciones: SECCIONES, estado: { vista, con: yo && !codigo && con, seccion, buscando: buscando || !!busca },
    ir: (a) => { if (a.tipo === 'chat') setCon(null); else if (a.tipo === 'seccion') setSeccion(a.id); else { setVista(a.id); setCon(null); setLuego(null) } },
  })
  const seVe = (id) => vista === id || vecina === id
  const P = usePantallas(vista !== 'inicio' || !!hoja || !!vecina || faltanTerminos || admin)
  const rollo = useRef(null)
  const actual = useRef(null)
  const [enHistoria, setEnHistoria] = useState(false) // la tarjeta en pantalla lleva música

  const fuente = useMemo(() => crearFuente(origen, {
    version: g.version, seguidos: leer().temas, citas: g.citas, primeraVez: !leer().aprendio,
  }), [origen, g.version, g.citas, g.temasAqui])

  useEffect(() => {
    // Safari toma el color de sus barras del fondo del documento.
    const pintar = () => {
      ponerTema(g.tema)
      const color = !admin && vista === 'inicio' ? paleta.campo : !admin && vista === 'perfil' ? paletaDe(yo?.usuario).campo : fondoDelTema()
      document.querySelector('meta[name=theme-color]').content = color
      document.documentElement.style.background = document.body.style.background = color
    }
    pintar()
    return seguirTelefono(pintar)
  }, [paleta, vista, yo?.usuario, admin, g.tema])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), Math.max(2200, aviso.length * 65))
    return () => clearTimeout(t)
  }, [aviso])

  const dueño = useRef(g.dueño)
  const alCambiar = useCallback((unidad, s, p) => {
    // Acaba de salir: lo que quedó en pantalla era de esa persona y ya no se anota.
    if (dueño.current && dueño.current !== leer().dueño) return
    setPaleta(p)
    setEnHistoria(conMusica(unidad))
    setCargada(fuente)
    const otra = actual.current && actual.current.unidad !== unidad
    if (actual.current && (otra || actual.current.s !== s)) {
      if (!leer().aprendio) guardar({ aprendio: true })
    }
    actual.current = { unidad, s }
    // Cuando ya le tomó la mano a deslizar, se le cuenta que de lado se salta. Una sola vez.
    if (origen.tipo !== 'leer' && !leer().lado && ++pasos.current === 9) { guardar({ lado: true }); setPistaLado(true) }
    if (origen.tipo !== 'leer') {
      const hoy = fechaDe()
      if (unidad.deHoy && leer().diaVisto !== hoy) guardar({ diaVisto: hoy })
      if (unidad.tipo === 'animo') guardar({ animoVisto: hoy })
      if (unidad.recuerdo) guardar({ recuerdoVisto: hoy })
      if (unidad.aparte && leer().aparte[unidad.aparte[1]] !== hoy) guardar((e) => ({ aparte: conAparte(e.aparte, unidad.aparte, hoy) }))
      // Leída por acá o por Explorar, Para ti no la repite por un tiempo.
      if (unidad.termina && leer().historiasLeidas[unidad.termina] !== hoy) guardar((e) => ({ historiasLeidas: { ...e.historiasLeidas, [unidad.termina]: hoy }, aparte: conAparte(e.aparte, [`historia:${unidad.termina}`], hoy) }))
      if (unidad.amigo) vioHistoria(unidad.amigo.usuario, unidad.amigo.t)
      if (unidad.sigue) {
        const { libro, cap, desde } = leerRef(unidad.ref)
        guardar({ asoma: { libro, cap, ver: desde } })
        return
      }
      if (unidad.tipo === 'verso' && leer().vistos[unidad.ref] !== hoy) guardar((e) => ({ vistos: conVisto(e.vistos, unidad.ref, hoy) }))
      return
    }
    if (unidad.tipo === 'fin') {
      // El festejo: la primera vez del día la lámpara sube.
      const c = `${unidad.libro}.${unidad.cap}`, antes = leer(), subio = !antes.dias[fechaDe()]
      guardar((e) => ({ ...conLeido(e, c), ...conDia(e) }))
      const n = racha(leer().dias).n
      const entero = Array.from({ length: LIBRO[unidad.libro].capitulos }, (_, i) => leer().capitulos[`${unidad.libro}.${i + 1}`]).every(Boolean) && !antes.capitulos[c]
      const meta = (subio && METAS.includes(n)) || entero
      if (leer().rachas && (subio || antes.festejo?.c !== c)) {
        guardar({ festejo: { c, subio, meta, entero, nuevo: !antes.capitulos[c], t: Date.now(), volvio: subio && n === 1 && Object.keys(antes.dias).length > 0 } })
        if (leer().sonido) sonar(meta ? 'meta' : subio ? 'racha' : 'capitulo')
        navigator.vibrate?.(meta ? [20, 60, 20, 60, 40] : 18)
        // La primera vez se cuenta qué es y que se puede apagar. Una sola vez.
        if (!antes.rachaVista) { guardar({ rachaVista: true }); setTimeout(() => setHoja((h) => h ?? { tipo: 'rachaNueva' }), 4200) }
      }
      if (cuenta().yo) pronto()
      if (!origen.juntos) guardar({ leyo: true })
      const j = leer().juntos
      const dia = unidad.dia ?? (j?.libro === unidad.libro && j.cap === unidad.cap ? j.dia : undefined)
      if (j?.solo && dia !== undefined) guardar((e) => ({ planes: { ...e.planes, [j.plan]: [...new Set([...(e.planes[j.plan] ?? []), dia])] } }))
    }
    else if (!origen.juntos) { // leer con un amigo no mueve el lugar propio
      const lugar = lugarDe(unidad)
      if (!lugar) return
      leidos.current = otra ? leidos.current + 1 : 0
      guardar((e) => ({ ...conLugar(e, lugar), ...(leidos.current >= 3 && { leyo: true, asoma: null }) }))
      if (cuenta().yo) prontoLugar()
    }
  }, [origen, fuente])

  // Ya conectaron por otro lado: la invitación no hace falta.
  const conecto = !!g.invita && hoja?.tipo !== 'conectar' && chats?.some((c) => c.usuario === g.invita.de && (c.estado === 'amigos' || (c.estado === 'enviada' && !g.invita.codigo && !conPase(g.invita))))
  useEffect(() => { if (conecto) guardar({ invita: null }) }, [conecto])

  const ofrecer = () => { if (convieneOfrecer()) setTimeout(() => setHoja((h) => h ?? { tipo: 'instalar' }), 1400) }
  const alGuardar = () => { if (Object.keys(leer().corazones).length >= 2) ofrecer() }
  const alCorazon = useCallback((ref, punto, vista) => {
    alternarCorazon(ref, true, aReceta(ref, vista, leer().version))
    alGuardar()
    setLatido({ ...punto, id: Date.now() })
  }, [])

  // Sin cuenta, esas hojas no tienen qué mostrar: que no reaparezcan cuando entre otra persona.
  if (!yo && ['cuenta', 'avisos', 'sobre', 'perfil', 'conectar', 'hoy', 'eco', 'leerCon', 'planes', 'lectura'].includes(hoja?.tipo)) setHoja(null)

  // Al salir o cambiar de cuenta, el capítulo que quedó abierto detrás era de la otra persona.
  useEffect(() => {
    if (dueño.current && dueño.current !== g.dueño) { actual.current = null; setBusca(''); setOrigen({ tipo: 'parati' }) }
    dueño.current = g.dueño
  }, [g.dueño])

  // Al entrar en la cuenta, y poco después de cada cambio.
  useEffect(() => { if (yo) sincronizar().catch(() => {}) }, [yo?.usuario])
  useEffect(() => { if (yo && Object.keys(g.pendientes).length) pronto() }, [g.pendientes, yo])

  // Los avisos se ofrecen al entrar o después de invitar, cuando no hay otra cosa abierta.
  const libre = !!P && !!yo && !hoja && !luego && !con && !admin && !codigo && !faltanTerminos
  const invito = useRef(false) // acaba de mandar una invitación desde el enlace de alguien
  useEffect(() => {
    if (!libre) return
    let activo = true
    const t = setTimeout(() => {
      const momentos = invito.current ? ['envio', 'entrar'] : ['entrar']
      invito.current = false
      ofrecerAvisos(yo.usuario, momentos).then((o) => { if (o && activo) setHoja((h) => h ?? { tipo: 'avisos', ...o }) }, () => {})
    }, 900)
    return () => { activo = false; clearTimeout(t) }
  }, [yo?.usuario, libre])

  const conCuenta = (h) => {
    if (cuenta().yo) { setHoja(h); return }
    setLuego(h)
    setHoja(null)
    setCon(null)
    setVista('mensajes')
  }
  if (yo && luego) {
    setHoja(luego)
    setLuego(null)
    if (['compartir', 'compartirHistoria'].includes(luego.tipo)) setVista('inicio')
  }

  const acciones = useMemo(() => ({
    corazon: (ref, vista) => { alternarCorazon(ref, false, vista && aReceta(ref, vista, leer().version)); if (leer().corazones[ref]) alGuardar() },
    frase: (desde, frase) => { setBorrador({ ...desde, frase }); irAChat(desde.con) },
    version: (version) => {
      if (version === leer().version) { rollo.current.ir(1); return }
      guardar({ version, aprendio: true })
      setOrigen({ tipo: 'parati' })
    },
    nota: (ref) => setHoja({ tipo: 'nota', ref }),
    contar: (id) => setOrigen({ tipo: 'historia', id }),
    compartirHistoria: (id) => setHoja({ tipo: 'compartirHistoria', id }),
    saltar: (n) => rollo.current.saltar(n),
    ayuda: () => setHoja({ tipo: 'ayuda' }),
    versiones: (ref) => setHoja({ tipo: 'versiones', ref }),
    memoria: (ref, texto, vista) => setHoja((h) => ({ tipo: 'memoria', ref, texto, vista: vista && { ...vista, foto: undefined }, volver: h })),
    subir: async (ref) => {
      try { await pedir('ponerHoy', { ref, vista: aReceta(ref, aspectoDe(ref, ''), leer().version) }); refrescar(); setAviso('Está en tu historia'); return true } catch (x) { setAviso(x.message) }
    },
    historia: (usuario, t) => setHoja({ tipo: 'hoy', usuario, t }),
    leccion: (plan) => setHoja({ tipo: 'leccion', plan }),
    conectar: () => conCuenta({ tipo: 'conectar' }),
    eco: () => conCuenta({ tipo: 'eco' }),
    lectura: (id) => conCuenta({ tipo: 'lectura', id }),
    tema: (id) => { setOrigen({ tipo: 'tema', id }); setVista('inicio') },
    contexto: (ref) => setHoja({ tipo: 'capitulo', ref }),
    // Desde Mi perfil se comparte esa tarjeta guardada tal cual (fija); desde un versículo, la última que se personalizó.
    compartir: (ref, texto, vista, fija) => setHoja({ tipo: 'compartir', ref, texto, vista: (fija ? vista : personalizadas.current[ref] ?? vista) ?? aspectoDe(ref, '') }),
  }), [])

  const abrir = (o) => { setOrigen(o); setVista('inicio'); setHoja(null) }
  // Las historias de los amigos aparecen en Para ti, después de la tarjeta que se está viendo.
  const puestas = useRef({})
  const nuevasDe = porVer(chats, g.historias)
  useEffect(() => {
    if (origen.tipo !== 'parati' || origen.ref || cargada !== fuente || !g.aprendio) return
    if (puestas.current.fuente !== fuente) puestas.current = { fuente, ya: new Set() }
    const { ya } = puestas.current
    // De cada amigo, la primera que falta ver; las demás van apareciendo en las próximas vueltas.
    const faltan = nuevasDe.map((c) => ({ ...c, h: sinVer(c, g.historias)[0] })).filter((c) => !ya.has(`${c.usuario}${c.h.t}`)).slice(0, 3)
    if (!faltan.length) return
    faltan.forEach((c) => ya.add(`${c.usuario}${c.h.t}`))
    Promise.allSettled(faltan.map(async (c) => {
      const amigo = { usuario: c.usuario, nombre: c.nombre, t: c.h.t, frase: c.h.frase }
      return CITA[c.h.ref] ? { tipo: 'cita', ...CITA[c.h.ref], ref: c.h.ref, amigo } : { tipo: 'verso', ref: c.h.ref, texto: await textoDe(g.version, c.h.ref), amigo }
    })).then((l) => {
      const us = l.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
      if (us.length && puestas.current.fuente === fuente) rollo.current?.intercalar(us)
    })
  }, [chats, cargada, fuente, origen, g.aprendio])

  // Si queda abierta de un día para el otro, al volver empieza con el pasaje de hoy.
  useEffect(() => {
    const volver = () => {
      if (!document.hidden && leer().aprendio && leer().diaVisto && leer().diaVisto !== fechaDe()) setOrigen((o) => (o.tipo === 'parati' ? { tipo: 'parati' } : o))
    }
    document.addEventListener('visibilitychange', volver)
    return () => document.removeEventListener('visibilitychange', volver)
  }, [])

  const alSaltar = useCallback(() => { setPistaLado(false); if (!leer().lado) guardar({ lado: true }) }, [])
  const irAChat = (quien) => { setHoja(null); setCon(quien); setVista('mensajes') }
  useEffect(() => {
    // El aviso se tocó con la app ya abierta.
    const oir = (e) => {
      const { con: quien, hoy, dia, mia, eco, lista, grupo } = e.data ?? {}
      if (dia) abrir({ tipo: 'parati', ref: pasajeDelDia(), deHoy: true })
      else if (eco) { setCon(null); setVista('mensajes'); setHoja({ tipo: 'eco' }) }
      else if (mia) { setCon(null); setVista('mensajes'); refrescar().then(() => setHoja({ tipo: 'hoy', t: mia })) }
      else if (hoy) { setCon(null); setVista('mensajes'); setHoja({ tipo: 'hoy', usuario: hoy }) } else if (quien) irAChat(quien)
      else if (grupo) irAChat(`#${grupo}`)
      else if (lista) { setHoja(null); setCon(null); setVista('mensajes') }
      refrescar()
    }
    navigator.serviceWorker?.addEventListener('message', oir)
    return () => navigator.serviceWorker?.removeEventListener('message', oir)
  }, [])
  useEffect(() => { if (chats) (nuevos ? navigator.setAppBadge?.(nuevos) : navigator.clearAppBadge?.())?.catch(() => {}) }, [chats, nuevos])
  const confirmar = (codigo) => pedir('confirmarCorreo', { codigo }).then(() => { setAviso('Correo confirmado. Con él recuperas tu cuenta'); refrescar() }, (x) => setAviso(x.message))
  useEffect(() => { if (correoInicial) confirmar(correoInicial) }, [])
  useEffect(() => {
    const oir = () => {
      setPideAdmin(enAdmin())
      if (enAdmin()) { setHoja(null); setVista('perfil'); return }
      const c = codigoDeClave()
      if (c) { setCodigo(c); setVista('mensajes'); return }
      const correo = correoPorConfirmar()
      if (correo) { confirmar(correo); return }
      const aviso = desdeAviso()
      if (aviso?.dia) { abrir({ tipo: 'parati', ref: pasajeDelDia(), deHoy: true }); return }
      if (aviso?.mensajes) { setHoja(null); setCon(null); setVista('mensajes'); return }
      if (aviso) { setVista('mensajes'); setHoja(aviso.eco ? { tipo: 'eco' } : aviso.mia ? { tipo: 'hoy', t: aviso.mia } : { tipo: 'hoy', usuario: aviso.hoy }); return }
      const quien = conversacion()
      if (quien) { irAChat(quien); return }
      const e = enlazado()
      if (e?.ref || e?.historia) abrir(deEnlace(e))
      else if (e && leer().invita) conCuenta({ tipo: 'conectar' })
    }
    addEventListener('hashchange', oir)
    return () => removeEventListener('hashchange', oir)
  }, [])
  const leerDesde = (ref) => {
    const { libro, cap, desde } = leerRef(ref)
    guardar((e) => conLugar(e, { libro, cap, ver: desde }))
    abrir({ tipo: 'leer', libro, cap, ver: desde })
  }
  // Cambia lo que trae el rollo sin perder el pasaje en pantalla.
  const seguirAqui = (cambio) => {
    const { tipo, ref, libro, cap } = actual.current?.unidad ?? {}
    guardar(cambio)
    // En una lectura de plan, el capítulo en pantalla no es el lugar propio.
    const aqui = () => { const r = ref && leerRef(ref); return r ? { libro: r.libro, cap: r.cap, ver: r.desde } : { libro, cap, ver: 1 } }
    setOrigen((o) => (o.tipo === 'leer' ? { ...o, ...(o.juntos && (ref || libro) ? aqui() : leer().lugar) } : { ...o, de: undefined, invita: undefined, deHoy: undefined, responde: undefined, ref: tipo === 'verso' ? ref : undefined }))
  }
  const leerPlan = ({ dias, ...j }) => { guardar({ juntos: j }); abrir({ tipo: 'leer', libro: j.libro, cap: j.cap, ver: 1, juntos: true, dias }) }
  useEffect(() => antesDeRecargar({
    enviando,
    lugar: () => {
      const { tipo, ref, libro, cap } = actual.current?.unidad ?? {}
      const r = tipo === 'verso' && leerRef(ref)
      const o = origen.tipo === 'parati' ? { tipo: 'parati', ref: ['verso', 'cita'].includes(tipo) ? ref : undefined }
        : origen.tipo === 'historia' ? { ...origen, ref: ref ?? tipo }
        : origen.tipo !== 'leer' ? { ...origen, ref: ['verso', 'cita'].includes(tipo) ? ref : undefined }
          : { ...origen, ...(!origen.juntos ? leer().lugar : r ? { libro: r.libro, cap: r.cap, ver: r.desde } : libro && { libro, cap, ver: 1 }) }
      return { vista, con, seccion, origen: o }
    },
  }))
  const pestaña = (tipo) => abrir(tipo === 'leer' ? { tipo, ...leer().lugar } : { tipo })
  const enInicio = vista === 'inicio'
  const fuera = origen.tipo === 'tema' ? TEMA[origen.id].nombre : origen.tipo === 'historia' ? HISTORIA[origen.id].titulo : null
  // Dentro de una conversación la barra de abajo queda tapada: ese lugar es para leer.
  const enChat = !!P && vista === 'mensajes' && !!con && !!yo && !codigo

  return (<>
    <div ref={app} className="app" inert={admin} data-chat={enChat || undefined} {...gestos} style={{ '--campo': paleta.campo, '--tinta': paleta.tinta, '--hondo': paleta.hondo }}>
      <main className="escena" data-vista="inicio" data-oculta={!seVe('inicio') || undefined} inert={!enInicio} aria-hidden={!enInicio}>
        <h1 className="solo-lector">Rollo Biblia: desliza la Palabra</h1>
        <Rollo ref={rollo} musica={enInicio && g.musica} {...{ fuente, alCambiar, alCorazon, acciones }} alSaltar={alSaltar} modo={origen.tipo === 'leer' ? g.modoLeer : g.modo} letra={g.letra} version={g.version} />
        <div className="cabecera">
          <button className="icono" onClick={() => setHoja({ tipo: 'ajustes' })} aria-label="Ajustes"><Ajustes /></button>
          {fuera ? (
            <button className="chapa" onClick={() => pestaña('parati')} aria-label={`Salir de ${fuera}`}>
              {fuera}<Cerrar />
            </button>
          ) : (
            <div className="pestañas">
              <button aria-current={origen.tipo === 'parati' || undefined} onClick={() => pestaña('parati')}>Para ti</button>
              <button aria-current={origen.tipo === 'leer' || undefined} onClick={() => pestaña('leer')}>Leer</button>
            </div>
          )}
          {enHistoria ? <button className="icono" onClick={() => guardar({ musica: !g.musica })} aria-label={g.musica ? 'Silenciar la música' : 'Poner la música'}><Musica callada={!g.musica} /></button>
            : P && nuevasDe.length > 0 ? <P.Caritas personas={nuevasDe} abrir={() => setHoja({ tipo: 'hoy', usuario: nuevasDe[0].usuario })} />
            : g.rachas && miRacha.n > 0 ? <button className="chapa-racha" data-hoy={miRacha.hoy || undefined} onClick={() => setHoja({ tipo: 'racha' })} aria-label={`Tu lámpara: ${textoRacha(miRacha.n)}`}><Lampara medida={22} />{miRacha.n}</button> : <span />}
        </div>
        {!g.aprendio && <p className={origen.invita ? 'pista alta con-rulo' : 'pista con-rulo'}><Rulo ojos="abiertos" medida={34} />Hola, soy Rulo. Desliza hacia arriba</p>}
        {pistaLado && <p className="pista alta de-lado" onAnimationIteration={(e) => { if (e.elapsedTime > 5) setPistaLado(false) }}>De lado, pasas al siguiente pasaje</p>}
        <div className="flechas">
          <button onClick={() => rollo.current.ir(-1)} aria-label="Anterior"><Flecha arriba /></button>
          <button onClick={() => rollo.current.ir(1)} aria-label="Siguiente"><Flecha /></button>
        </div>
        {latido && <span key={latido.id} className="latido" style={{ left: latido.x, top: latido.y }} onAnimationEnd={() => setLatido(null)}><Corazon lleno /></span>}
      </main>

      {P && seVe('explorar') && <div key="explorar" className="capa" data-vista="explorar" inert={vista !== 'explorar'}><P.PantallaExplorar seccion={seccion} cambiar={setSeccion} {...{ busca, buscando, setBuscando }} buscar={setBusca} abrirPasaje={(ref) => abrir({ tipo: 'parati', ref })} abrirHoy={(ref) => abrir({ tipo: 'parati', ref, deHoy: true })} abrir={(id) => abrir({ tipo: 'tema', id })} abrirHistoria={(id) => abrir({ tipo: 'historia', id })} leerDesde={leerDesde} abrirHoja={setHoja} /></div>}
      {P && seVe('mensajes') && <div key="mensajes" className="capa" data-vista="mensajes" inert={vista !== 'mensajes'}><P.PantallaMensajes con={con} luego={luego} codigo={codigo} olvidarCodigo={() => setCodigo(null)} volver={volver} abrirChat={setCon} abrirHoja={setHoja} verAyuda={acciones.ayuda} irAPasajes={() => setVista('inicio')} verPersona={(persona) => setHoja({ tipo: 'persona', persona })} borrador={borrador} usarBorrador={() => setBorrador(null)} abrirPasaje={(ref, de, responde) => { const h = historiaDe(ref); abrir(h ? { tipo: 'historia', id: h.id } : { tipo: 'parati', ref, de, responde }); if (de) ofrecer() }} /></div>}
      {P && seVe('perfil') && <div key="perfil" className="capa" data-vista="perfil" inert={vista !== 'perfil'}><P.PantallaPerfil abrirHoja={setHoja} irAMensajes={() => setVista('mensajes')} /></div>}

      <nav className="nav" inert={enChat} data-claro={!enInicio || undefined} aria-label="Principal">
        {NAV.map(([id, nombre, Icono]) => (
          <button key={id} aria-current={vista === id ? 'page' : undefined} onClick={() => { setVista(id); setCon(null); setLuego(null) }}>
            <Icono lleno={vista === id} />{nombre}
            {id === 'mensajes' && (nuevos > 0 ? <i className="contador" aria-label={`${nuevos} sin leer`}>{nuevos}</i>
              : (nuevasDe.length > 0 || historias.some((h) => h.respuestas.some((r) => r.id > g.respuestasVistas && !r.leido))) ? <i className="contador punto" aria-label="Novedades de tus amigos" />
                : yo && ruloNuevo(g.rulo) && <i className="contador punto" aria-label="Rulo tiene algo que contarte" />)}
          </button>
        ))}
      </nav>

      <Tostada aviso={aviso} />

      {P && hoja?.tipo === 'nota' && <P.HojaNota key={hoja.ref} refe={hoja.ref} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'capitulo' && <P.HojaCapitulo refe={hoja.ref} cerrar={() => setHoja((h) => (h?.tipo === 'capitulo' ? h.volver ?? null : h))} leerDesde={leerDesde} />}
      {P && hoja?.tipo === 'compartir' && <P.HojaCompartir refe={hoja.ref} texto={hoja.texto} vista={hoja.vista} personalizar={() => setHoja({ ...hoja, tipo: 'editor' })} sinFoto={() => setHoja({ ...hoja, vista: { ...hoja.vista, foto: undefined } })} irAMensajes={() => conCuenta(hoja)} invitar={() => setHoja({ tipo: 'enlace' })} aHistoria={(vista) => setHoja({ tipo: 'hoy', nueva: { ref: hoja.ref, vista } })} avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'compartirHistoria' && <P.HojaCompartirHistoria id={hoja.id} irAMensajes={() => conCuenta(hoja)} invitar={() => setHoja({ tipo: 'enlace' })} avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'editor' && (
        <P.Editor refe={hoja.ref} texto={hoja.texto} vista={hoja.vista} cerrar={() => setHoja({ ...hoja, tipo: 'compartir' })}
          listo={(vista) => {
            // La foto no se guarda: es solo para compartirla ahora.
            if (!vista.foto) { guardarTarjeta(hoja.ref, aReceta(hoja.ref, vista, leer().version)); setAviso('Guardada en Mi perfil') }
            // Mientras la app siga abierta, volver a compartir ese versículo trae la tarjeta como quedó.
            personalizadas.current[hoja.ref] = vista
            setHoja({ ...hoja, tipo: 'compartir', vista })
          }} />
      )}
      {P && hoja?.tipo === 'perfil' && yo && <P.HojaPerfil avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'sobre' && yo && <P.HojaSobre avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'crearGrupo' && yo && <P.HojaCrearGrupo cerrar={() => setHoja(null)} irAChat={irAChat} />}
      {P && hoja?.tipo === 'enlace' && <P.HojaEnlace crearCuenta={() => conCuenta({ tipo: 'enlace' })} avisar={setAviso} cerrar={() => setHoja(null)} irAChat={irAChat} />}
      {P && hoja?.tipo === 'conectar' && yo && g.invita && (
        <P.HojaConectar invita={g.invita} alInvitar={() => { invito.current = true }} avisar={setAviso} irAChat={irAChat} cerrar={() => { setHoja(null); guardar({ invita: null }) }} />
      )}
      {P && hoja?.tipo === 'juego' && <P.HojaJuego cerrar={() => setHoja((h) => (h?.tipo === 'juego' ? null : h))} abrirPasaje={(ref) => leerDesde(ref)} invitar={yo && chats?.some((c) => c.estado === 'amigos') ? () => setHoja({ tipo: 'invitarJuego' }) : undefined} />}
      {P && hoja?.tipo === 'invitarJuego' && yo && <P.HojaInvitarJuego avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'avisos' && yo && <P.HojaAvisos estado={hoja.estado} momento={hoja.momento} avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'instalar' && <P.HojaInstalar cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'hoy' && yo && chats && (
        <P.HojaHoy key={hoja.nueva ? 'nueva' : 'ver'} usuario={hoja.usuario} t={hoja.t} nueva={hoja.nueva} subir={(ref, vista) => setHoja({ tipo: 'hoy', nueva: { ref, vista } })} personalizar={async (ref, receta) => {
          try { const texto = CITA[ref]?.texto ?? await textoDe(g.version, ref); setHoja({ tipo: 'editor', ref, texto, vista: deReceta(ref, receta, '') }) } catch { setAviso('No se pudo cargar el pasaje. Revisa tu conexión') }
        }} avisar={setAviso} cerrar={() => setHoja(null)}
          abrirPasaje={(ref, de) => abrir({ tipo: 'parati', ref, de })}
          verPersona={(persona) => { if (persona) setHoja({ tipo: 'persona', persona }); else { setHoja(null); setVista('perfil') } }} />
      )}
      {P && hoja?.tipo === 'eco' && yo && <P.HojaEco cerrar={() => setHoja(null)} verPersona={(persona) => setHoja({ tipo: 'persona', persona })} escribir={acciones.frase} invitar={() => setHoja({ tipo: 'enlace' })} verCapitulo={(ref) => setHoja({ tipo: 'capitulo', ref, volver: { tipo: 'eco' } })} />}
      {P && hoja?.tipo === 'tema' && <P.HojaTema key={hoja.id} id={hoja.id} cerrar={() => setHoja(null)} abrir={(id, ref) => abrir({ tipo: 'tema', id, ref })} />}
      {P && hoja?.tipo === 'libro' && <P.HojaLibro key={hoja.id} id={hoja.id} cerrar={() => setHoja(null)} leerDesde={leerDesde} />}
      {P && hoja?.tipo === 'leerCon' && yo && <P.HojaLeerCon cerrar={() => setHoja(null)} elegir={(c) => setHoja({ tipo: 'planes', con: c.usuario, nombre: c.nombre })} />}
      {P && hoja?.tipo === 'planes' && yo && <P.HojaPlanes con={hoja.con} nombre={hoja.nombre} cerrar={() => setHoja(null)} abrirLectura={(id) => setHoja({ tipo: 'lectura', id })} />}
      {P && hoja?.tipo === 'lectura' && yo && (
        <P.HojaLectura key={hoja.id} id={hoja.id} cerrar={() => setHoja(null)} abrirLectura={(id) => setHoja({ tipo: 'lectura', id })}
          leer={leerPlan} />
      )}
      {P && hoja?.tipo === 'leccion' && (
        <P.HojaLeccion key={hoja.plan} plan={hoja.plan} cerrar={() => setHoja(null)} abrirPlan={(plan) => setHoja({ tipo: 'leccion', plan })}
          leer={leerPlan} />
      )}
      {P && !hoja && faltanTerminos && <P.HojaTerminos cerrar={() => setLuegoTerminos(true)} />}
      {P && hoja?.tipo === 'ayuda' && <P.HojaAyuda cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'persona' && <P.HojaPersona persona={hoja.persona} cerrar={() => setHoja(null)} abrirHoja={setHoja} irAChat={irAChat} abrirPasaje={(ref, vista) => setHoja({ tipo: 'ver', ref, vista, persona: hoja.persona, subtitulo: 'En su perfil', volver: hoja })} />}
      {P && hoja?.tipo === 'ver' && <P.HojaVer persona={hoja.persona} subtitulo={hoja.subtitulo} refe={hoja.ref} vista={hoja.vista} avisar={setAviso} cerrar={() => setHoja((h) => (h?.tipo === 'ver' ? h.volver ?? null : h))}
        leer={() => { setHoja(null); if (hoja.leer) hoja.leer(); else abrir({ tipo: 'parati', ref: hoja.ref }) }} verPersona={() => { if (hoja.persona.usuario === yo?.usuario) { setHoja(null); setVista('perfil') } else setHoja({ tipo: 'persona', persona: hoja.persona }) }}
        compartir={async (ref, receta) => {
          try { const texto = CITA[ref]?.texto ?? await textoDe(g.version, ref); setHoja({ tipo: 'compartir', ref, texto, vista: deReceta(ref, receta, texto) }) } catch { setAviso('No se pudo cargar el pasaje. Revisa tu conexión') }
        }} />}
      {P && hoja?.tipo === 'guardado' && <P.HojaGuardado key={hoja.ref} refe={hoja.ref} ver={() => setHoja({ tipo: 'ver', ref: hoja.ref, vista: g.vistas[hoja.ref], persona: yo ?? { usuario: '', nombre: 'Tu tarjeta' }, subtitulo: 'Guardada en Mi perfil', volver: hoja })} acciones={acciones} cerrar={() => setHoja(null)} leer={() => abrir({ tipo: 'parati', ref: hoja.ref })} />}
      {P && hoja?.tipo === 'elegir' && yo && <P.HojaElegir avisar={setAviso} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'cuenta' && yo && <P.HojaCuenta abre={hoja.abre} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'versiones' && <P.HojaVersiones refe={hoja.ref} elegir={(version) => { setHoja(null); seguirAqui({ version }) }} cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'memoria' && <P.HojaMemoria refe={hoja.ref} texto={hoja.texto} vista={hoja.vista} version={g.version} cerrar={() => setHoja(hoja.volver ?? null)} />}
      {P && hoja?.tipo === 'rachaNueva' && <P.HojaRachaNueva cerrar={() => setHoja(null)} />}
      {P && hoja?.tipo === 'racha' && <P.HojaRacha cerrar={() => setHoja(null)} leer={() => { setHoja(null); setVista('inicio'); pestaña('leer') }} />}
      {P && hoja?.tipo === 'ajustes' && <P.HojaAjustes invitar={() => setHoja({ tipo: 'enlace' })} seguirAqui={seguirAqui} cerrar={() => setHoja(null)} />}
    </div>
    {P && admin && <P.PaginaPanel cerrar={() => { history.replaceState(null, '', location.pathname + location.search); setPideAdmin(false) }} />}
  </>)
}
