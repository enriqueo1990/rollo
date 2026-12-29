import { leerRef } from './ref.js'
import { TEMAS, PRIMERO } from '../datos/temas.js'
import { CONOCIDOS } from '../datos/conocidos.js'

// La primera es la inicial. Para sumar otra: su texto en public/biblia/<id>/ y una línea aquí; aparece sola en la
// elección del comienzo y en Ajustes. La Versión Biblia Libre (vbl) sigue en public/, sin ofrecerse.
export const VERSIONES = {
  nbv: { nombre: 'Nueva Biblia Viva', nota: 'En palabras de hoy, fácil de entender.',
    credito: 'Biblica® Open Nueva Biblia Viva™. Copyright © 2006, 2008 by Biblica, Inc.', licencia: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es' },
  rv1909: { nombre: 'Reina Valera 1909', nota: 'La clásica, de dominio público.' },
}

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

export async function tituloSalmo(version, libro, cap) {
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

export const cortar = (libro, { cap, desde, hasta }) => {
  const versos = libro[cap - 1]
  return versos.slice(unir(versos, desde)[0] - 1, hasta).filter(Boolean).join(' ')
}

// Los pasajes de los temas y los más conocidos van juntos en un archivo chico que arma vite.config.js:
// así una tarjeta no espera libros enteros.
export const EN_TEMAS = new Set([PRIMERO, ...TEMAS.flatMap((t) => t.refs), ...CONOCIDOS])

export async function textoDe(version, ref) {
  const juntos = EN_TEMAS.has(ref) && await pedir(`${version}/temas`).catch(() => null)
  if (juntos?.[ref]) return juntos[ref]
  const partes = leerRef(ref)
  return cortar(await cargarLibro(version, partes.libro), partes)
}

// Deja en el dispositivo, sin apuro y de a uno, los libros de lo que se está leyendo: «Ver el capítulo» sigue
// andando sin conexión. Los guarda el service worker.
let fila = Promise.resolve()
export function guardarLibros(version, refs) {
  if (!globalThis.navigator?.serviceWorker || navigator.connection?.saveData) return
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
