// Buscar en la Biblia: por cita («juan 3 16», «sal 23»), por palabras o por tema. Todo pasa en el dispositivo.
import { HISTORIAS } from '../datos/historias.js'
import { LIBROS } from '../datos/libros.js'
import { TEMAS } from '../datos/temas.js'
import { refUnida } from './biblia.js'

// Cada letra queda en su lugar, así lo que se encuentra se puede marcar en el texto original.
export const llano = (t) => t.normalize('NFC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const palabras = (t) => llano(t).match(/[a-z0-9]+/g) ?? []
const junto = (t) => palabras(t).join('')

const NOMBRES = LIBROS.map((l) => ({ l, nombre: junto(l.nombre), abrev: junto(l.abrev) }))
function libroDe(texto) {
  const t = junto(texto.replace(/^\s*(?:1(?:ra|era?|ro)|primera?)(?![a-z])/i, '1').replace(/^\s*(?:2d[ao]|segund[ao])(?![a-z])/i, '2').replace(/^\s*(?:3(?:ra|era?|ro)|tercera?)(?![a-z])/i, '3'))
  if (!t) return null
  return (NOMBRES.find((x) => x.nombre === t || x.abrev === t) ?? (t.length > 2 && NOMBRES.find((x) => x.nombre.startsWith(t))) ?? null)?.l || null
}

// { libro, cap?, desde?, hasta? } si lo escrito es una cita; si no, null.
export function leerCita(texto) {
  const m = texto.trim().match(/^((?:[1-3]\s*)?[^\d:.,]+?)\.?(?:\s*(\d{1,3})(?:(?:\s*[:.,]\s*|\s+)(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?)?$/)
  const l = m && libroDe(m[1])
  if (!l) return null
  let [cap, desde, hasta] = [m[2], m[3], m[4]].map((n) => (n ? +n : undefined))
  if (l.capitulos === 1 && cap && !desde) { desde = cap; cap = 1 } // «Judas 24»
  if (cap !== undefined && (cap < 1 || cap > l.capitulos)) return null
  if (desde === 0) return null
  if (hasta !== undefined) hasta = hasta > desde ? Math.min(hasta, desde + 5) : undefined
  return { libro: l.codigo, cap, desde, hasta }
}

export const temasDe = (texto) => {
  const t = junto(texto)
  return t.length < 3 ? [] : TEMAS.filter((x) => palabras(x.nombre).some((p) => p.startsWith(t)) || junto(x.nombre).startsWith(t))
}

// «goliat» o «hijo que volvio». Las palabras de tres letras sueltas («que», «los») no alcanzan.
export const historiasDe = (texto) => {
  const t = junto(texto)
  return t.length < 3 ? [] : HISTORIAS.filter((x) => palabras(x.titulo).some((p) => p.length > 3 && p.startsWith(t)) || (t.length > 3 && junto(x.titulo).includes(t)))
}

// «perdon» encuentra «perdonar»; las cortas van enteras, para que «no» no encuentre «noche».
const patron = (p) => (p.length < 4 ? `${p}\\b` : p)
const patrones = (texto) => [...new Set(palabras(texto))].map((p) => new RegExp(`\\b${patron(p)}`))

// Todas las palabras, en cualquier orden. Primero donde aparecen juntas, tal como se escribieron.
// `libros`: código → capítulos.
export function buscarTexto(libros, texto) {
  const ps = patrones(texto)
  if (!ps.length) return []
  const frase = new RegExp(`\\b${palabras(texto).map((p, i, l) => (i === l.length - 1 ? patron(p) : p)).join('[^a-z0-9]+')}`)
  const juntas = []
  const sueltas = []
  for (const { codigo } of LIBROS) {
    libros[codigo]?.forEach((versos, c) => versos.forEach((v, i) => {
      if (!v || !ps.every((p) => p.test(v))) return
      ;(ps.length > 1 && !frase.test(v) ? sueltas : juntas).push(refUnida(versos, codigo, c + 1, i + 1))
    }))
  }
  return [...juntas, ...sueltas]
}

// Parte el versículo en [texto, ¿es lo buscado?].
export function marcar(original, texto) {
  const t = original.normalize('NFC')
  const ps = [...new Set(palabras(texto))].sort((a, b) => b.length - a.length)
  if (!ps.length) return [[t, false]]
  const partes = []
  let en = 0
  for (const m of llano(t).matchAll(new RegExp(`\\b(?:${ps.map(patron).join('|')})`, 'g'))) {
    if (m.index > en) partes.push([t.slice(en, m.index), false])
    en = m.index + m[0].length
    partes.push([t.slice(m.index, en), true])
  }
  if (en < t.length) partes.push([t.slice(en), false])
  return partes
}
