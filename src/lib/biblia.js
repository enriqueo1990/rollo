import { leerRef } from './ref.js'

export const VERSIONES = {
  rv1909: { nombre: 'Reina Valera 1909', nota: 'La clásica, de dominio público.' },
  vbl: { nombre: 'Versión Biblia Libre', nota: 'Español actual. Licencia CC BY-SA 4.0.' },
}

const memoria = new Map()

function pedir(ruta) {
  if (!memoria.has(ruta)) {
    const p = fetch(`${import.meta.env.BASE_URL}biblia/${ruta}.json`).then((r) => {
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

export async function textoDe(version, ref) {
  const { libro, cap, desde, hasta } = leerRef(ref)
  const versos = (await cargarLibro(version, libro))[cap - 1].slice(desde - 1, hasta)
  return versos.filter(Boolean).join(' ')
}
