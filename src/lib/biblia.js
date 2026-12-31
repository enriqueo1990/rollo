import { leerRef } from './ref.js'
import { TEMAS, PRIMERO } from '../datos/temas.js'
import { CONOCIDOS } from '../datos/conocidos.js'
import { HISTORIAS } from '../datos/historias.js'
import { ORACIONES } from '../datos/oraciones.js'
import { TEMPORADAS } from '../datos/fechas.js'

// La primera es la inicial. Para sumar otra: su texto en public/biblia/<id>/ y una línea aquí; aparece sola en la
// elección del comienzo y en Ajustes. La Versión Biblia Libre (vbl) sigue en public/, sin ofrecerse.
export const VERSIONES = {
  nbv: { nombre: 'Nueva Biblia Viva', nota: 'En palabras de hoy, fácil de entender.',
    credito: 'Biblica® Open Nueva Biblia Viva™. Copyright © 2006, 2008 by Biblica, Inc.', licencia: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es' },
  // Con derechos: el texto no está en el repositorio. Lo pide el servidor a API.Bible, un capítulo por vez (servidor/publico/biblia.php).
  nvi: { nombre: 'Nueva Versión Internacional', nota: 'Clara y muy usada en las iglesias. Necesita conexión.', remota: true, rotulo: 'NVI © Biblica, Inc.', credito: 'Santa Biblia, Nueva Versión Internacional® NVI® © 1999, 2015, 2022 por Biblica, Inc. Usado con permiso. Reservados todos los derechos en todo el mundo.', enlace: 'https://www.biblica.com' },
  ntv: { nombre: 'Nueva Traducción Viviente', nota: 'Natural y fácil de seguir. Necesita conexión.', remota: true, rotulo: 'NTV © Tyndale House Foundation', credito: 'Santa Biblia, Nueva Traducción Viviente, © 2010 Tyndale House Foundation. Usado con permiso de Tyndale House Publishers, Carol Stream, Illinois 60188. Todos los derechos reservados.', enlace: 'https://www.tyndale.com' },
  // El aviso y su enlace van tal cual los pide Lockman para webs y apps: lockman.org/espanol/permiso-para-citar
  nbla: { nombre: 'Nueva Biblia de las Américas', nota: 'Más cercana al original, palabra por palabra. Necesita conexión.', remota: true, rotulo: 'NBLA © The Lockman Foundation', credito: 'Escrituras tomadas de la Nueva Biblia de las Américas (NBLA), Copyright © 2005 por The Lockman Foundation. Usadas con permiso.', enlace: 'https://www.NuevaBiblia.com', sitio: 'www.NuevaBiblia.com', reserva: 'Todos los derechos reservados.' },
  rv1909: { nombre: 'Reina Valera 1909', nota: 'La clásica, de dominio público.' },
}
export const esRemota = (version) => !!VERSIONES[version]?.remota
export const LOCALES = Object.keys(VERSIONES).filter((v) => !esRemota(v))
// Lo que se lee junto al pasaje: las que tienen derechos lo dicen siempre.
export const rotuloDe = (version) => VERSIONES[version].rotulo ?? VERSIONES[version].nombre

const memoria = new Map()

function pedir(ruta) {
  if (!memoria.has(ruta)) {
    const p = fetch(`${import.meta.env?.BASE_URL ?? '/'}biblia/${ruta}.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    p.catch(() => memoria.delete(ruta))
    memoria.set(ruta, p)
  }
  return memoria.get(ruta)
}

export const cargarLibro = (version, libro) => pedir(`${version}/${libro}`)

// La NBLA trae ¶ donde empieza un párrafo. También se saca acá, por los capítulos ya guardados en el teléfono.
export const sinMarcas = (d) => ({ ...d, versos: d.versos.map((v) => (typeof v === 'string' ? v.replace(/\s*¶\s*/g, ' ').trim() : v)) })

const URL_API = import.meta.env?.VITE_API ?? (import.meta.env?.DEV ? 'http://localhost:5198/' : 'https://api.rollobiblia.com/')
function pedirRemoto(version, libro, cap) {
  const clave = `${version}/${libro}.${cap}`
  if (!memoria.has(clave)) {
    const p = fetch(`${URL_API}biblia.php?v=${version}&c=${libro}.${cap}`, { signal: AbortSignal.timeout(12000) }).then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const datos = sinMarcas(await r.json())
      contar(datos.fums)
      return datos
    })
    p.catch(() => memoria.delete(clave))
    memoria.set(clave, p)
  }
  return memoria.get(clave)
}

// API.Bible pide saber cuántas veces se lee cada capítulo. Va un número al azar que no tiene relación con la cuenta.
const sesion = globalThis.crypto?.randomUUID?.()
function contar(t) {
  if (!t || !globalThis.localStorage || import.meta.env?.DEV) return
  let d
  try { d = localStorage.getItem('rollo-lector') ?? crypto.randomUUID(); localStorage.setItem('rollo-lector', d) } catch { d = sesion }
  fetch(`https://fums.api.bible/f3?${new URLSearchParams({ t, dId: d, sId: sesion })}`, { mode: 'no-cors', keepalive: true, credentials: 'omit', referrerPolicy: 'origin' }).catch(() => {})
}

// { versos, titulo?, notas? }
export async function cargarCapitulo(version, libro, cap) {
  if (esRemota(version)) return pedirRemoto(version, libro, cap)
  const [l, titulo] = await Promise.all([cargarLibro(version, libro), tituloSalmo(version, libro, cap)])
  return { versos: l[cap - 1], titulo }
}
export const cargarVersos = async (version, libro, cap) => (esRemota(version) ? (await pedirRemoto(version, libro, cap)).versos : (await cargarLibro(version, libro))[cap - 1])

async function tituloSalmo(version, libro, cap) {
  return libro === 'PSA' ? (await pedir(`${version}/titulos`))[cap] : undefined
}

// Algunas traducciones unen versículos: el texto va en el primero y los demás llevan 0.
export function unir(versos, desde, hasta = desde) {
  while (versos[desde - 1] === 0) desde--
  while (versos[hasta] === 0) hasta++
  return [desde, hasta]
}
// La referencia de una tarjeta. Una lista de nombres muy larga se nombra por su primer versículo.
export function refUnida(versos, libro, cap, v) {
  const [desde, hasta] = unir(versos, v)
  return `${libro}.${cap}.${desde}${hasta > desde && hasta - desde <= 5 ? `-${hasta}` : ''}`
}

export const cortarVersos = (versos, { desde, hasta }) => versos.slice(unir(versos, desde)[0] - 1, hasta).filter(Boolean).join(' ')
export const cortar = (libro, partes) => cortarVersos(libro[partes.cap - 1], partes)

// Los pasajes de los temas y los más conocidos van juntos en un archivo chico que arma vite.config.js:
// así una tarjeta no espera libros enteros.
export const EN_TEMAS = new Set([PRIMERO, ...TEMAS.flatMap((t) => t.refs), ...CONOCIDOS])
// Lo demás que trae Para ti va en el mismo archivo.
export const A_MANO = new Set([...EN_TEMAS, ...HISTORIAS.flatMap((h) => h.partes), ...ORACIONES.map(([r]) => r), ...Object.values(TEMPORADAS).flatMap((t) => t.refs)])

export async function textoDe(version, ref) {
  if (esRemota(version)) {
    const partes = leerRef(ref)
    const texto = cortarVersos(await cargarVersos(version, partes.libro, partes.cap), partes)
    if (!texto) throw new Error(`Sin texto: ${version} ${ref}`)
    return texto
  }
  const juntos = A_MANO.has(ref) && await pedir(`${version}/temas`).catch(() => null)
  if (juntos?.[ref]) return juntos[ref]
  const partes = leerRef(ref)
  return cortar(await cargarLibro(version, partes.libro), partes)
}

// Deja en el dispositivo, sin apuro y de a uno, los libros de lo que se está leyendo: «Ver el capítulo» sigue
// andando sin conexión. Los guarda el service worker.
let fila = Promise.resolve()
export function guardarLibros(version, refs) {
  if (esRemota(version) || !globalThis.navigator?.serviceWorker || navigator.connection?.saveData) return
  for (const libro of new Set(refs.map((r) => leerRef(r).libro))) {
    fila = fila.then(async () => {
      await navigator.serviceWorker.ready
      const url = new URL(`biblia/${version}/${libro}.json`, document.baseURI).href
      if (await (await caches.open('biblia')).match(url)) return
      await new Promise((r) => setTimeout(r, 1500))
      await (await fetch(url, { priority: 'low' })).arrayBuffer()
    }).catch(() => {})
  }
}
