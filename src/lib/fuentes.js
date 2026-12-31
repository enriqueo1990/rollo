// Una fuente sabe qué tarjetas vienen después (y antes). Una unidad es
// cualquier { tipo, ref?, texto? }: versículos, citas breves y pausas.
import { LIBROS, LIBRO } from '../datos/libros.js'
import { TEMAS, TEMA, PRIMERO, COMIENZO } from '../datos/temas.js'
import { CONOCIDOS } from '../datos/conocidos.js'
import { TEMPORADAS, temporadaDe } from '../datos/fechas.js'
import { cargarVersos, guardarLibros, esRemota, refUnida, textoDe, unir, VERSIONES } from './biblia.js'
import { guardar, leer } from './guardado.js'
import { fechaDe, hace, ordenar, pasajeDelDia } from './dia.js'
import { barajar } from './azar.js'
import { leerRef, refValida } from './ref.js'
import { siguienteCita } from './citas.js'
import { armarHistoria, siguienteAparte } from './aparte.js'
import { HISTORIA } from '../datos/historias.js'
import { CITA } from '../datos/citas.js'
import { ESCENAS, conEscena, traerEscena } from '../escenas/lista.js'

const CADA = 10 // versículos entre pausas
const CITA_TRAS = [3, 8] // en cada tanda: una cita cada cinco pasajes, lejos de la pausa

const MUESTRA = 'MAT.11.28' // corto: entra en tres versiones aun en un teléfono chico

export function crearFuente(origen, { version, seguidos, citas, primeraVez }) {
  if (origen.tipo === 'historia') return historia(origen, version)
  return origen.tipo === 'leer' ? lectura(origen, version) : mezcla(origen, version, seguidos, citas, primeraVez)
}

// Una historia sola, abierta desde Explorar, un chat o un enlace. `ref`: el pasaje donde seguir, o 'finHistoria'. `invita`: quién la comparte, si todavía no conectaron.
function historia({ id, ref, invita }, version) {
  return {
    async inicio() {
      const dibujo = ESCENAS[id] && traerEscena(id).catch(() => {})
      const [portada, ...partes] = await armarHistoria(HISTORIA[id], version)
      await Promise.race([dibujo, new Promise((si) => setTimeout(si, 700))]) // el texto no espera más que esto
      guardarLibros(version, partes.map((u) => u.ref))
      const unidades = [{ ...portada, sola: true, invita }, ...partes, { tipo: 'finHistoria', id, invita, motivo: portada.motivo, ...conEscena(id, partes.length) }]
      return { unidades, en: Math.max(0, unidades.findIndex((u) => ref && (u.ref ?? u.tipo) === ref)) }
    },
    despues: async () => [],
    antes: async () => [],
  }
}

function lectura({ libro, cap, ver, dias }, version) {
  const enPlan = (i, c) => dias?.findIndex((d) => d.libro === LIBROS[i].codigo && d.cap === c)
  const capitulo = async (i, c) => {
    const { codigo } = LIBROS[i]
    const versos = await cargarVersos(version, codigo, c)
    const unidades = versos.flatMap((texto, v) => (texto ? [{ tipo: 'verso', ref: refUnida(versos, codigo, c, v + 1), texto }] : []))
    return [...unidades, { tipo: 'fin', libro: codigo, cap: c, dia: enPlan(i, c) }]
  }
  const mover = ([i, c], n) => {
    if (dias) { // en una lectura, lo que sigue es su próximo capítulo
      const d = dias[enPlan(i, c) + n]
      return d ? [LIBROS.indexOf(LIBRO[d.libro]), d.cap] : null
    }
    c += n
    if (c > LIBROS[i].capitulos) return i + 1 < LIBROS.length ? [i + 1, 1] : null
    if (c < 1) return i > 0 ? [i - 1, LIBROS[i - 1].capitulos] : null
    return [i, c]
  }
  const actual = [LIBROS.indexOf(LIBRO[libro]), cap]
  let ultimo = actual
  let primero = actual
  return {
    async inicio() {
      const unidades = await capitulo(...actual)
      const versos = await cargarVersos(version, libro, cap)
      const en = unidades.findIndex((u) => u.ref === refUnida(versos, libro, cap, unir(versos, ver)[0]))
      return { unidades, en: Math.max(0, en) }
    },
    async despues() {
      const sig = mover(ultimo, 1)
      if (!sig) return []
      const u = await capitulo(...sig)
      ultimo = sig
      return u
    },
    async antes() {
      const ant = mover(primero, -1)
      if (!ant) return []
      const u = await capitulo(...ant)
      primero = ant
      return u
    },
  }
}

// Los más compartidos que ningún tema trae, ni enteros ni en parte: van con el resto en Para ti.
const DE_TEMAS = TEMAS.flatMap((t) => t.refs).map(leerRef)
export const SUELTOS = CONOCIDOS.filter((r) => {
  const { libro, cap, desde, hasta } = leerRef(r)
  return !DE_TEMAS.some((x) => x.libro === libro && x.cap === cap && x.desde <= hasta && x.hasta >= desde)
}).filter((r, i, l) => !l.some((x, j) => j !== i && x.startsWith(`${r}-`))) // Salmos 23:1 sobra si está 23:1-3

const DE_FECHA = 1 // en qué lugar de la tanda va el pasaje de la temporada
const AJENAS = [2, 5, 8] // con temas elegidos, estos lugares de cada tanda traen otros
const DESCANSO = 14 // días antes de repetir un pasaje
const ANTES_DE_CITAS = 20 // pasajes leídos antes de la primera cita: al principio, solo Biblia
const SEGUIDOS = 5 // versículos de Leer que se intercalan

// «Sigues leyendo» es para quien leyó: haber abierto Leer una vez no alcanza.
function leyoAlgo() {
  const { leyo, lugar } = leer()
  return leyo ?? !(lugar.libro === 'JHN' && lugar.cap === 1 && lugar.ver === 1)
}

function mezcla(origen, version, seguidos, citas, primeraVez) {
  const deTema = origen.tipo === 'tema'
  const ids = deTema ? [origen.id] : seguidos.length ? seguidos : TEMAS.map((t) => t.id)
  const refs = [...new Set([...ids.flatMap((id) => TEMA[id].refs), ...(deTema || seguidos.length ? [] : SUELTOS)])]
  const otras = deTema ? [] : [...new Set([...TEMAS.flatMap((t) => t.refs), ...SUELTOS])].filter((r) => !refs.includes(r))
  const paraTi = origen.tipo === 'parati' && !primeraVez
  const temporada = paraTi && TEMPORADAS[temporadaDe()]
  const salieron = new Set()
  const usadas = new Set()
  const colas = new Map()
  const sacar = (lista, siempre) => {
    if (!colas.get(lista)?.length) {
      const { vistos } = leer()
      let libres = lista.filter((r) => !usadas.has(r) && hace(vistos[r], DESCANSO))
      // Dentro de un tema, o cuando ya no queda nada descansado, se vuelve a empezar.
      if (!libres.length && siempre) { lista.forEach((r) => usadas.delete(r)); libres = lista }
      colas.set(lista, ordenar(libres, vistos))
    }
    const r = colas.get(lista).shift()
    if (r) usadas.add(r)
    return r
  }
  let siguen // lo que va detrás de la primera tarjeta, que se muestra sin esperarlo
  let pausada = false
  let cursor // por dónde va lo que se intercala de Leer
  const deLeer = async () => {
    let { libro, cap, ver } = cursor ?? leer().asoma ?? leer().lugar
    if (cursor || ver > 1) ver++
    const capitulo = () => cargarVersos(version, libro, cap)
    let versos = await capitulo()
    if (ver > versos.length) {
      const i = LIBROS.indexOf(LIBRO[libro])
      if (cap < LIBROS[i].capitulos) cap++
      else { libro = LIBROS[(i + 1) % LIBROS.length].codigo; cap = 1 }
      ver = 1
      versos = await capitulo()
    }
    const us = versos.slice(ver - 1, ver - 1 + SEGUIDOS).flatMap((texto, i) => (texto ? [{ tipo: 'verso', ref: refUnida(versos, libro, cap, ver + i), texto, sigue: true }] : []))
    cursor = { libro, cap, ver: Math.min(versos.length, ver - 1 + SEGUIDOS) }
    return us
  }
  const tanda = async (primera) => {
    const elegidas = primera ? [primera] : []
    const rotulos = new Map()
    const aparte = paraTi ? siguienteAparte(version, salieron) : []
    if (primera) usadas.add(primera)
    const faciles = primera && primeraVez && !deTema ? barajar(COMIENZO.filter((r) => r !== primera)) : []
    while (elegidas.length < CADA) {
      const facil = faciles.shift()
      if (facil) usadas.add(facil)
      const deFecha = !facil && temporada && elegidas.length === DE_FECHA && sacar(temporada.refs)
      if (deFecha) rotulos.set(deFecha, temporada.rotulo)
      const r = facil || deFecha || (AJENAS.includes(elegidas.length) && sacar(otras)) || sacar(refs) || sacar(otras) || (elegidas.length < 4 && sacar(refs, true))
      if (!r) break
      if (elegidas.includes(r)) { if (refs.length <= CADA) break; continue }
      elegidas.push(r)
    }
    // Cada pasaje de una versión con derechos es un pedido: uno lento no frena a los demás.
    const tarda = esRemota(version) && new Promise((_, no) => setTimeout(no, primera ? 1500 : 4000, new Error('tarda')))
    if (tarda) tarda.catch(() => {})
    const llegan = await Promise.allSettled(elegidas.map(async (ref) => (CITA[ref] ? { tipo: 'cita', ref, ...CITA[ref] } : { tipo: 'verso', ref, texto: await (tarda && ref !== elegidas[0] ? Promise.race([textoDe(version, ref), tarda]) : textoDe(version, ref)) })))
    // Sin conexión, sigue con los libros que ya están en el dispositivo. El pasaje pedido sí es imprescindible.
    const unidades = llegan.flatMap((l) => (l.status === 'fulfilled' ? [l.value] : []))
    if (!unidades.length || (primera && llegan[0].status === 'rejected')) throw llegan.find((l) => l.status === 'rejected').reason
    guardarLibros(version, unidades.flatMap((u) => (u.tipo === 'verso' ? [u.ref] : [])))
    for (const u of unidades) if (rotulos.has(u.ref)) u.fecha = rotulos.get(u.ref)
    const yaCitas = citas && (deTema || Object.keys(leer().vistos).length >= ANTES_DE_CITAS)
    const conCitas = unidades.flatMap((u, i) => {
      if (!yaCitas || !CITA_TRAS.includes(i + 1)) return [u]
      const cita = siguienteCita(ids.filter((id) => TEMA[id].refs.includes(u.ref)), ids)
      return cita ? [u, { tipo: 'cita', ref: cita.id, ...cita }] : [u]
    })
    // Antes del último: detrás siempre queda algo a donde saltar.
    conCitas.splice(-1, 0, ...await aparte)
    // Unos versículos seguidos de donde va en Leer: siempre hay algo que no vio.
    if (origen.tipo === 'parati' && !primeraVez && leyoAlgo()) {
      const seguidosDe = await deLeer().catch(() => [])
      conCitas.splice(Math.ceil(conCitas.length / 2), 0, ...seguidosDe)
    }
    if (pausada) return conCitas
    pausada = true
    const pasaron = unidades.filter((u) => u.tipo === 'verso')
    return [...conCitas, { tipo: 'pausa', refs: pasaron.map((u) => u.ref), textos: Object.fromEntries(pasaron.map((u) => [u.ref, u.texto])) }]
  }
  // La versión que se pide al servidor deja bajado con qué va a abrir la próxima vez, y el pasaje de mañana.
  const preparar = async () => {
    const m = new Date()
    m.setDate(m.getDate() + 1)
    const ref = sacar(refs)
    await Promise.allSettled([textoDe(version, pasajeDelDia(fechaDe(m))), ref && textoDe(version, ref).then(() => guardar({ preparada: { version, ref } }))])
  }
  const preparada = () => {
    const { preparada: p, vistos } = leer()
    return p?.version === version && refs.includes(p.ref) && hace(vistos[p.ref], DESCANSO) ? p.ref : sacar(refs)
  }
  return {
    async inicio() {
      const suelto = origen.tipo === 'parati' && !origen.ref
      const deHoy = suelto && !primeraVez && leer().diaVisto !== fechaDe()
      if (!esRemota(version) || primeraVez) return completo(suelto, deHoy)
      // Cada pasaje es un pedido: la primera tarjeta sale apenas llega la suya, y las demás entran detrás.
      const ref = origen.ref ?? (deHoy ? pasajeDelDia() : preparada())
      if (!ref) return completo(suelto, deHoy)
      const llega = CITA[ref] ? '' : textoDe(version, ref).catch(() => null) // antes que los demás pedidos
      const todo = completo(suelto, deHoy, ref)
      todo.then(() => paraTi && preparar()).catch(() => {})
      const texto = await llega
      if (texto === null) return todo
      siguen = todo.then(({ unidades }) => unidades.slice(1))
      siguen.catch(() => {})
      return { unidades: [marcar(CITA[ref] ? { tipo: 'cita', ref, ...CITA[ref] } : { tipo: 'verso', ref, texto }, deHoy)], en: 0 }
    },
    despues() {
      const listas = siguen ?? tanda()
      siguen = undefined
      return listas
    },
    antes: async () => [],
  }

  function marcar(u, deHoy) {
    if (origen.de) u.de = origen.de
    if (origen.responde) u.responde = origen.responde
    if (deHoy || origen.deHoy) u.deHoy = true
    if (origen.invita) Object.assign(u, { invita: origen.invita, suelta: !origen.ref })
    return u
  }

  async function completo(suelto, deHoy, abre) {
    // Una vez por día, Para ti empieza con el pasaje de hoy y pregunta cómo llegas.
    // Un versículo que esta versión deja en las notas (Mateo 17:21) abre en el anterior.
    const unidades = await tanda(origen.ref ?? (suelto && primeraVez ? PRIMERO : deHoy ? pasajeDelDia() : abre)).catch((e) => {
      if (!origen.ref && !deHoy && abre) return tanda() // sin conexión: con lo que haya en el teléfono
      if (!origen.ref || !/^Sin texto/.test(e.message)) throw e
      const { libro, cap, desde } = leerRef(origen.ref)
      return tanda(`${libro}.${cap}.${desde > 1 ? desde - 1 : 2}`)
    })
    marcar(unidades[0], deHoy)
    const recuerdo = deHoy && await recordar(version)
    if (recuerdo) unidades.splice(2, 0, recuerdo)
    if (suelto && (primeraVez || (deHoy && hace(leer().animoVisto, 7)))) unidades.splice(1, 0, { tipo: 'animo' })
    // Recién llegado: ve un mismo versículo en cada versión y elige cómo leer.
    if (suelto && primeraVez) {
      const ids = ['nbv', 'ntv', 'nvi'] // las más claras; las demás, en cada tarjeta
      const [primera, ...resto] = unidades
      const espera = new Promise((_, no) => setTimeout(no, 4000, new Error('tarda')))
      siguen = Promise.allSettled(ids.map((v) => Promise.race([textoDe(v, MUESTRA), espera]))).then((textos) => {
        const muestras = ids.flatMap((id, i) => (textos[i].status === 'fulfilled' ? [{ id, nombre: VERSIONES[id].rotulo ?? VERSIONES[id].nombre, texto: textos[i].value }] : []))
        return muestras.length > 1 ? [{ tipo: 'version', muestras }, ...resto] : resto
      })
      espera.catch(() => {})
      return { unidades: [primera], en: 0 }
    }
    return { unidades, en: 0 }
  }
}

// Una vez por semana, algo que guardó hace un tiempo.
async function recordar(version) {
  const { corazones, recuerdoVisto } = leer()
  if (!hace(recuerdoVisto, 7)) return null
  const dias = (t) => Math.round((Date.now() - t) / 864e5)
  const [ref] = barajar(Object.keys(corazones).filter((r) => refValida(r) && !CITA[r] && dias(corazones[r]) >= 25))
  if (!ref) return null
  const meses = Math.round(dias(corazones[ref]) / 30)
  try { return { tipo: 'verso', ref, texto: await textoDe(version, ref), recuerdo: meses < 2 ? 'Hace un mes guardaste esto' : `Hace ${meses} meses guardaste esto` } } catch { return null }
}
