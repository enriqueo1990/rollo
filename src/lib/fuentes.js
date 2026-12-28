// Una fuente sabe qué tarjetas vienen después (y antes). Una unidad es
// cualquier { tipo, ref?, texto? }: versículos, citas breves y pausas.
import { LIBROS, LIBRO } from '../datos/libros.js'
import { TEMAS, TEMA, PRIMERO } from '../datos/temas.js'
import { cargarLibro, guardarLibros, textoDe, VERSIONES } from './biblia.js'
import { leer } from './guardado.js'
import { fechaDe, ordenar, pasajeDelDia } from './dia.js'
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
  let siguen // lo que va detrás de la primera tarjeta, que se muestra sin esperarlo
  const tanda = async (primera) => {
    const elegidas = primera ? [primera] : []
    while (elegidas.length < CADA) {
      if (!cola.length) cola = ordenar(refs, leer().vistos)
      const r = cola.shift()
      if (r === previa || (refs.length > CADA && elegidas.includes(r))) continue
      previa = r
      elegidas.push(r)
    }
    const llegan = await Promise.allSettled(elegidas.map(async (ref) => (CITA[ref] ? { tipo: 'cita', ref, ...CITA[ref] } : { tipo: 'verso', ref, texto: await textoDe(version, ref) })))
    // Sin conexión, sigue con los libros que ya están en el dispositivo. El pasaje pedido sí es imprescindible.
    const unidades = llegan.flatMap((l) => (l.status === 'fulfilled' ? [l.value] : []))
    if (!unidades.length || (primera && llegan[0].status === 'rejected')) throw llegan.find((l) => l.status === 'rejected').reason
    guardarLibros(version, unidades.flatMap((u) => (u.tipo === 'verso' ? [u.ref] : [])))
    if (primera && origen.de) unidades[0].de = origen.de
    if (primera && origen.invita) unidades[0].invita = origen.invita
    if (primera && origen.responde) unidades[0].responde = origen.responde
    const conCitas = unidades.flatMap((u, i) => {
      if (!citas || !CITA_TRAS.includes(i + 1)) return [u]
      const cita = siguienteCita(ids.filter((id) => TEMA[id].refs.includes(u.ref)), ids)
      return cita ? [u, { tipo: 'cita', ref: cita.id, ...cita }] : [u]
    })
    return [...conCitas, { tipo: 'pausa', refs: unidades.flatMap((u) => (u.tipo === 'verso' ? [u.ref] : [])) }]
  }
  return {
    async inicio() {
      // Una vez por día, Para ti empieza con el pasaje de hoy y pregunta cómo llegas.
      const suelto = origen.tipo === 'parati' && !origen.ref
      const deHoy = suelto && !primeraVez && leer().diaVisto !== fechaDe()
      const unidades = await tanda(origen.ref ?? (suelto && primeraVez ? PRIMERO : deHoy ? pasajeDelDia() : undefined))
      if (deHoy || origen.deHoy) unidades[0].deHoy = true
      if (deHoy || (suelto && primeraVez)) unidades.splice(1, 0, { tipo: 'animo' })
      // Recién llegado: ve el mismo versículo en cada versión y elige cómo leer.
      if (suelto && primeraVez) {
        const ids = Object.keys(VERSIONES)
        const [primera, ...resto] = unidades
        siguen = Promise.all(ids.map((v) => textoDe(v, PRIMERO))).then((textos) => [
          { tipo: 'version', muestras: ids.map((id, i) => ({ id, nombre: VERSIONES[id].nombre, texto: textos[i] })) }, ...resto,
        ], () => resto)
        return { unidades: [primera], en: 0 }
      }
      return { unidades, en: 0 }
    },
    despues() {
      const listas = siguen ?? tanda()
      siguen = undefined
      return listas
    },
    antes: async () => [],
  }
}
