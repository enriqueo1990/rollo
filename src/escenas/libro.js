// Las historias se cuentan como un libro de los que se arman al abrirlos: cada cuadro se levanta del suelo y se hunde para dar lugar al que sigue.
import { FUERA, valor } from '../lib/escenario.js'
import { azar } from '../lib/azar.js'
import { GESTOS, marcha, persona } from './gente.js'
import { mata, roca } from './paisaje.js'
import { aTono, terreno } from './papel.js'

export const PISO = 298
// Hasta dónde caminar para salir de la pantalla, también en una computadora.
export const afuera = ({ ancho }) => Math.max(330, ancho / 2 + 100)
const SALE = 0.05, ENTRA = 0.07
// Los momentos en que se pasa de un cuadro a otro. Ninguna frase puede terminar ahí.
export const deCortes = (...cortes) => cortes.map((t) => [t - SALE, t + ENTRA])
const APENAS = 1e-4

// cuadros: [{ en: [[desde, hasta], …], mira, z, lejos, medio, suelo, cerca }]. Un cuadro puede volver más de una vez.
//   mira: hacia dónde corre la mirada adentro del cuadro; z: cuánto se acerca. `cerca` no se mueve con la cámara: es para los planos de cerca.
// arriba: lo que está en el cielo toda la historia; encima: lo que va delante de todos los cuadros; frente: el suelo que se une con el menú.
export function libro({ ancho: W, foco }, { cielo, cielos, hondo, arriba = [], encima = [], cuadros, frente, adorno }) {
  const borde = W * 0.75 + 60
  const ultimo = Math.max(...cuadros.flatMap((c) => c.en.map(([, b]) => b)))
  const sube = (en) => en.flatMap(([a, b]) => [
    ...(a > 0 ? [[a, FUERA], [a + ENTRA, 0, 'llega']] : [[0, 0]]),
    ...(b < ultimo ? [[b - SALE, 0], [b, FUERA, 'cae']] : []),
  ])
  const zoom = cuadros.flatMap((c) => c.en.map(([a, b]) => [a, b, c.z ?? [[a, 0.985], [b, 1.035, 'recta']]])).sort((p, q) => p[0] - q[0])
    .flatMap(([a, b, z]) => (typeof z === 'number' ? [[a, z], [b - APENAS, z]] : [[a, valor(z, a)], ...z.filter(([t]) => t > a && t < b - APENAS), [b - APENAS, valor(z, b - APENAS), 'recta']]))
  const miran = cuadros.filter((c) => c.mira)
  const corre = (t) => miran.reduce((s, c) => s + valor(c.mira, t), 0)
  const lejosMax = miran.reduce((s, c) => s + Math.max(...c.mira.map(([, v]) => Math.abs(v))), 0) * 1.25
  const r = azar(45)
  let pie = ''
  // Solo plantas: las piedras, del color del menú y medio hundidas en él, parecían manchas cortadas.
  if (adorno === 'mata') for (let x = -borde - lejosMax; x < borde + lejosMax; x += 90 + r() * 120) if (r() > 0.5) pie += mata(x, 345, 0.7 + r() * 0.4, hondo)
  const plano = (c, prof, capas) => (capas?.length ? [{ prof, y: sube(c.en), capas: [{ x: c.mira && prof ? (t) => -valor(c.mira, t) * prof : prof ? 0 : -foco, hijos: capas }] }] : [])
  return {
    cielo, cielos, camara: { x: foco, z: zoom },
    planos: [
      { prof: 0, capas: arriba },
      ...cuadros.flatMap((c) => [...plano(c, 0.3, c.lejos), ...plano(c, 0.55, c.medio), ...plano(c, 1, c.suelo), ...plano(c, 0, c.cerca)]),
      { prof: 0, capas: [...encima, frente ?? { x: miran.length ? (t) => -corre(t) * 1.25 : 0, ...terreno({ semilla: 45, desde: -borde - lejosMax, hasta: borde + lejosMax, y: 340, alto: 5, cada: 200, c: hondo, encima: pie }) }] },
    ],
  }
}

// Terrenos de lado a lado de la pantalla; `mas` lo alarga hacia la derecha cuando la mirada corre.
export const suelos = ({ ancho }, mas = 0) => (semilla, y, c, orla, { alto = 4, cada = 230, encima } = {}) => terreno({ semilla, desde: -ancho * 0.75 - 60, hasta: ancho * 0.75 + 60 + mas, y, alto, cada, c, borde: orla, encima })
export const fija = (dibujo, x = 0, y = PISO, mas = {}) => ({ x, y, caja: [-10, -10, 20, 20], dibujo, ...mas })
// Matas y piedras sueltas, lejos de donde pasa la acción si se le dice dónde.
export function sembrado(semilla, desde, hasta, y, colores, { cada = 62, s = 0.6, libre = () => true } = {}) {
  const r = azar(semilla)
  let d = ''
  for (let x = desde; x < hasta; x += cada * (0.6 + r() * 0.8)) { const a = r(), b = r(), c = colores[Math.floor(r() * colores.length)]; if (libre(x)) d += a > 0.3 ? mata(x, y + b * 10, s * (0.8 + b * 0.5), c) : roca(x, y + 2 + b * 10, s * (0.7 + b * 0.5), c) }
  return d
}

// ── Actuación. actos: qué gesto toma en cada momento: [[0, 'quieto'], [0.4, 'señala'], [0.7, { brazoA: -30 }, 0.12]] (el tercero, cuánto tarda).
const QUIETO = { torso: 0, cabeza: 0, brazoA: 6, codoA: -10, brazoB: -8, codoB: -10 }
const gesto = (g) => ({ ...QUIETO, ...(typeof g === 'string' ? GESTOS[g] : g) })
export const actua = (actos) => Object.fromEntries(Object.keys(QUIETO).map((k) => [k, actos.flatMap(([t, g, dura = 0.07], i) => {
  const v = gesto(g)[k]
  return i ? [[t, gesto(actos[i - 1][1])[k]], [Math.min(t + dura, actos[i + 1]?.[0] ?? Infinity), v]] : [[t, v]]
})]))
// Una persona que actúa y, si `x` cambia, camina. `quien` es su ropa.
export function actor(quien, { x = 0, y = PISO, actos = [[0, 'quieto']], pose, paso = 64, amplitud = quien.larga ? 15 : 26, g, ...resto }) {
  const m = typeof x === 'number' ? null : marcha(x, paso, amplitud)
  const ladeo = m && ((t) => m.vaiven(t) * 1.6 + (g === undefined ? 0 : valor(g, t)))
  return persona({ ...quien, x, y, g: ladeo ?? g, pose: { ...actua(actos), ...(m && { piernaA: m.piernaA, piernaB: m.piernaB, baja: m.brinco }), ...pose }, ...resto })
}
export const enTono = (c, t) => (capa) => aTono(capa, c, t)
// Visible solo entre a y b (o en varios tramos), sin fundido o con uno corto. Sin fundido, en b todavía se ve:
// si ahí mismo empieza su reemplazo y la lectura se detiene justo en ese punto, no puede faltar ninguno de los dos.
export const entre = (...tramos) => tramos.flatMap(([a, b, f = 0.001]) => [...(a > 0 ? [[a, 0], [a + f, 1]] : [[0, 1]]), ...(b === undefined ? [] : f > 0.001 ? [[b - f, 1], [b, 0]] : [[b, 1], [b + f, 0]])])
// Lo que se lleva en la mano, girado como se lo ve y no respecto del brazo.
export const derecho = (mundo, pose) => (t) => valor(mundo, t) - ['torso', 'brazo', 'codo'].reduce((s, k) => s + valor(pose[k] ?? 0, t), 0)
