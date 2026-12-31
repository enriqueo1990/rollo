// Lo que Para ti trae aparte de los pasajes sueltos: una historia, una oración o un pasaje guardado para repasar.
import { HISTORIAS } from '../datos/historias.js'
import { conEscena } from '../escenas/lista.js'
import { ORACIONES } from '../datos/oraciones.js'
import { temporadaDe } from '../datos/fechas.js'
import { textoDe } from './biblia.js'
import { barajar } from './azar.js'
import { fechaDe, hace } from './dia.js'
import { leer } from './guardado.js'
import { refValida } from './ref.js'
import { repartir } from './memoria.js'

// Cada clase vuelve a salir recién después de estos días, y lo que ya salió, después de estos otros.
const CLASES = { historia: { cada: 1, descanso: 45 }, oracion: { cada: 1, descanso: 30 }, memoria: { cada: 3, descanso: 10 } }
const LARGO = 260 // un pasaje más largo no se aprende de una mirada

const candidatos = {
  historia: () => {
    const hoy = temporadaDe()
    return barajar(HISTORIAS.filter((h) => !h.fecha || h.fecha === hoy)).sort((a, b) => !!b.fecha - !!a.fecha).map((h) => [h.id, h])
  },
  oracion: () => barajar(ORACIONES).map((o) => [o[0], o]),
  memoria: () => barajar(Object.entries(leer().corazones).filter(([r, t]) => refValida(r) && !r.startsWith('cita:') && t < Date.now() - 864e5)).map(([r]) => [r, r]),
}

// La portada y sus partes. La última dice de qué historia es: al llegar ahí, queda leída.
export async function armarHistoria(h, version) {
  const textos = await Promise.all(h.partes.map((r) => textoDe(version, r)))
  const de = h.partes.length
  return [{ tipo: 'historia', id: h.id, titulo: h.titulo, intro: h.intro, motivo: h.motivo, de, ...conEscena(h.id, 0) },
    ...h.partes.map((ref, i) => ({ tipo: 'verso', ref, texto: textos[i], motivo: h.motivo, historia: `${h.titulo}, ${i + 1} de ${de}`, ...conEscena(h.id, i), ...(i === de - 1 && { termina: h.id }) }))]
}

const armar = {
  historia: armarHistoria,
  oracion: async ([ref, ora], version) => [{ tipo: 'verso', ref, texto: await textoDe(version, ref), ora }],
  async memoria(refe, version) {
    const texto = await textoDe(version, refe)
    return texto && texto.length <= LARGO ? [{ tipo: 'memoria', refe, textoEntero: texto, palabras: repartir(texto, refe) }] : null
  },
}

// Una por tanda, la clase que hace más que no sale. `salieron` evita repetir en la misma sesión lo que todavía no se vio.
export async function siguienteAparte(version, salieron) {
  const { aparte } = leer()
  const clases = Object.keys(CLASES).filter((c) => !salieron.has(c) && hace(aparte[c], CLASES[c].cada))
    .sort((a, b) => (aparte[a] ?? '').localeCompare(aparte[b] ?? ''))
  for (const clase of clases) {
    for (const [id, dato] of candidatos[clase]().filter(([id]) => hace(aparte[`${clase}:${id}`], CLASES[clase].descanso)).slice(0, 4)) {
      const us = await armar[clase](dato, version).catch(() => null)
      if (!us) continue
      salieron.add(clase)
      us[0].aparte = [clase, `${clase}:${id}`]
      return us
    }
  }
  return []
}

// Se anota recién cuando la persona llegó a esa tarjeta.
export const conAparte = (aparte, claves, hoy = fechaDe()) => ({ ...aparte, ...Object.fromEntries(claves.map((k) => [k, hoy])) })
