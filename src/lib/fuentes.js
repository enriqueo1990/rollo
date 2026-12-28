// Una fuente sabe qué tarjetas vienen después (y antes). Una unidad es
// cualquier { tipo, ref?, texto? }: versículos, citas breves y pausas.
import { LIBROS, LIBRO } from '../datos/libros.js'
import { TEMAS, TEMA, PRIMERO } from '../datos/temas.js'
import { barajar } from './azar.js'
import { cargarLibro, textoDe } from './biblia.js'
import { siguienteCita } from './citas.js'
import { CITA } from '../datos/citas.js'

const CADA = 10 // versículos entre pausas
const CITA_TRAS = [3, 8] // en cada tanda: una cita cada cinco pasajes, lejos de la pausa

export function crearFuente(origen, { version, seguidos, citas, primeraVez }) {
  return origen.tipo === 'leer' ? lectura(origen, version) : mezcla(origen, version, seguidos, citas, primeraVez)
}

function lectura({ libro, cap, ver }, version) {
  const capitulo = async (i, c) => {
    const { codigo } = LIBROS[i]
    const versos = (await cargarLibro(version, codigo))[c - 1]
    const unidades = versos.flatMap((texto, v) => (texto ? [{ tipo: 'verso', ref: `${codigo}.${c}.${v + 1}`, texto }] : []))
    return [...unidades, { tipo: 'fin', libro: codigo, cap: c }]
  }
  const mover = ([i, c], n) => {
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
      const en = unidades.findIndex((u) => u.ref === `${libro}.${cap}.${ver}`)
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

function mezcla(origen, version, seguidos, citas, primeraVez) {
  const ids = origen.tipo === 'tema' ? [origen.id] : seguidos.length ? seguidos : TEMAS.map((t) => t.id)
  const refs = [...new Set(ids.flatMap((id) => TEMA[id].refs))]
  let cola = []
  let previa
  const tanda = async (primera) => {
    const elegidas = primera ? [primera] : []
    while (elegidas.length < CADA) {
      if (!cola.length) cola = barajar(refs)
      const r = cola.shift()
      if (r === previa || (refs.length > CADA && elegidas.includes(r))) continue
      previa = r
      elegidas.push(r)
    }
    const unidades = await Promise.all(elegidas.map(async (ref) => (CITA[ref] ? { tipo: 'cita', ref, ...CITA[ref] } : { tipo: 'verso', ref, texto: await textoDe(version, ref) })))
    if (primera && origen.de) unidades[0].de = origen.de
    const conCitas = unidades.flatMap((u, i) => {
      if (!citas || !CITA_TRAS.includes(i + 1)) return [u]
      const cita = siguienteCita(ids.filter((id) => TEMA[id].refs.includes(u.ref)), ids)
      return cita ? [u, { tipo: 'cita', ref: cita.id, ...cita }] : [u]
    })
    return [...conCitas, { tipo: 'pausa', refs: elegidas.filter((r) => !CITA[r]) }]
  }
  return {
    inicio: async () => ({ unidades: await tanda(origen.ref ?? (primeraVez ? PRIMERO : undefined)), en: 0 }),
    despues: () => tanda(),
    antes: async () => [],
  }
}
