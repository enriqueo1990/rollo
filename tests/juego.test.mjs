import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crear, paso, pasos, COSAS } from '../src/lib/juego.js'
import { NIVELES } from '../src/datos/niveles.js'
import { avanceDe, CAMINO, invitacionDe, juegoDe } from '../src/datos/juegos.js'
import { PAISAJES, METAS } from '../src/lib/juego-dibujo.js'
import { leerRef } from '../src/lib/ref.js'
import { LOCALES } from '../src/lib/biblia.js'
import { trozos } from '../src/lib/trozos.js'

const DT = 1 / 60
const texto = (v, ref) => { const { libro, cap, desde } = leerRef(ref); return JSON.parse(readFileSync(new URL(`../public/biblia/${v}/${libro}.json`, import.meta.url)))[cap - 1][desde - 1] }
const frasesDe = (nivel, v = 'nbv') => nivel.tramos.map((t) => { const x = texto(v, t.ref); return x ? trozos(x).length : 0 })
const PASTOR = { tramos: NIVELES[0].tramos, frases: [2, 2, 3, 6, 5, 3] }
const copia = (e) => ({ ...e, cosas: e.cosas.map((c) => ({ ...c })), eventos: [] })

// Juega mirando segundo y medio adelante: prueba saltar corto, largo o doble, y rodar, ahora o dentro de un rato.
// Se queda con lo que más dura y, entre lo que dura igual, con lo que recoge el rollo.
const NADA = () => ({})
const HACER = [
  (i) => ({ salto: i === 0, sostiene: i < 3 }),
  (i) => ({ salto: i === 0, sostiene: i < 12 }),
  (i) => ({ salto: i === 0 || i === 16, sostiene: true }),
  (i) => ({ salto: i === 0 || i === 30, sostiene: true }),
  (i) => ({ abajo: i < 26 }),
]
const MIRA = 90
function piloto(e) {
  let mejor = null
  for (const espera of [0, 6, 12, 20, 30, 42]) for (const hacer of espera ? HACER : [NADA, ...HACER]) {
    const s = copia(e)
    let i = 0, recogio = 0
    for (; i < MIRA && s.fase !== 'cae'; i++) {
      paso(s, DT, i < espera ? {} : hacer(i - espera))
      if (!recogio && s.eventos.includes('frase')) recogio = 1
    }
    const vale = i * 2 + recogio
    if (!mejor || vale > mejor.vale) mejor = { vale, plan: espera ? NADA : hacer }
    if (vale === MIRA * 2 + 1) return mejor.plan
  }
  return mejor.plan
}
function jugar(opciones) {
  const e = crear({ ...PASTOR, ...opciones }), eventos = []
  let plan = NADA, i = 0
  for (let t = 0; t < 400 && !['cae', 'llego'].includes(e.fase); t += DT) {
    if (i >= 30 || (plan === NADA && i >= 6) || (i > 4 && !e.saltos && !e.rueda)) { plan = piloto(e); i = 0 }
    e.cayado = false // sin ayuda: todo se tiene que poder pasar
    paso(e, DT, plan(i++))
    eventos.push(...e.eventos.splice(0))
  }
  return { e, eventos }
}

for (const [n, nivel] of NIVELES.entries()) test(`camino ${n + 1}, ${nivel.nombre}: se puede cruzar sin caer, también en la tercera vuelta`, () => {
  for (const vuelta of [0, 2]) for (let semilla = 1; semilla <= 3; semilla++) {
    const frases = frasesDe(nivel, semilla % 2 ? 'nbv' : 'rv1909')
    const { e, eventos } = jugar({ ...nivel, frases, semilla, vuelta })
    assert.equal(e.fase, 'llego', `vuelta ${vuelta}, semilla ${semilla}: cayó con ${e.causa} en ${nivel.tramos[e.verso].ref}`)
    assert.equal(eventos.filter((x) => x === 'frase').length, frases.reduce((a, b) => a + b, 0))
    assert.equal(eventos.filter((x) => x === 'verso').length, nivel.tramos.length)
    assert.equal(e.siguen, Math.max(0, ...nivel.tramos.map((t) => t.corderos ?? 0)))
    assert.ok(pasos(e) > 100)
  }
})

test('quien no salta se cae, y con el cayado se levanta una vez', () => {
  const quieta = (cayado) => {
    const e = Object.assign(crear({ ...PASTOR, semilla: 3 }), { cayado }), eventos = []
    for (let t = 0; t < 30 && e.fase === 'corre'; t += DT) { paso(e, DT); eventos.push(...e.eventos.splice(0)) }
    return { e, eventos }
  }
  const sin = quieta(false), con = quieta(true)
  assert.equal(sin.e.fase, 'cae')
  assert.ok(!sin.eventos.includes('rescate'))
  assert.equal(con.eventos.filter((x) => x === 'rescate').length, 1)
  assert.ok(con.e.x > sin.e.x)
})

test('el rollo que se pasa vuelve a salir', () => {
  const e = crear({ ...PASTOR, semilla: 5 })
  let salieron = 0, antes = null
  for (let t = 0; t < 40; t += DT) {
    e.inmune = 1
    for (const c of e.cosas) if (c.tipo === 'rollo') { c.y = 400; if (c !== antes) { antes = c; salieron++ } }
    paso(e, DT)
  }
  assert.ok(salieron > 5, `${salieron}`)
  assert.equal(e.frase, 0)
})

test('un versículo unido al anterior se saltea', () => {
  const e = crear({ ...PASTOR, frases: [1, 0, 1, 1, 1, 1], semilla: 1 })
  e.cosas = [{ tipo: 'rollo', x: 40, y: 20 }]
  for (let t = 0; t < 4 && e.verso === 0; t += DT) { e.inmune = 1; paso(e, DT) }
  assert.equal(e.verso, 2)
})

test('los diez caminos tienen paisajes, metas y cosas que existen, y texto en las versiones de la app', () => {
  assert.equal(NIVELES.length, 10)
  assert.equal(new Set(NIVELES.map((n) => n.id)).size, 10)
  for (const n of NIVELES) {
    assert.ok(METAS[n.meta], n.meta)
    for (const t of n.tramos) {
      assert.ok(PAISAJES[t.paisaje], t.paisaje)
      for (const c of t.cosas) assert.ok(COSAS[c], c)
      assert.ok(n.planea || !t.cosas.includes('abismo'), 'el abismo pide alas')
      for (const v of LOCALES) assert.ok(texto(v, t.ref), `${v} ${t.ref}`)
    }
  }
})

test('la invitación cuenta hasta dónde llegó quien invita', () => {
  const nuevo = { mejor: 0, llego: 0, caminos: {} }
  assert.equal(invitacionDe(nuevo), CAMINO)
  assert.equal(avanceDe(CAMINO), null)
  assert.equal(invitacionDe({ mejor: 90, llego: 1 }), ':juego-camino-1:', 'lo de cuando había un solo camino')
  const tres = invitacionDe({ ...nuevo, caminos: { pastor: { llego: 1 }, perdida: { llego: 1 }, montes: { llego: 1 }, mar: { mejor: 40, llego: 0 } } })
  assert.equal(avanceDe(tres), 'Llegué al final del camino 3, «Hacia los montes». ¿Me alcanzas?')
  assert.match(avanceDe(':juego-camino-10:'), /los diez caminos/)
  for (const t of [CAMINO, tres, ':juego-camino-42:']) assert.equal(juegoDe(t), 'Camino a casa')
  assert.equal(avanceDe(':juego-camino-42:'), null)
  for (const t of ['hola', '', null, undefined, ':juego-camino-0:', 'x:juego-camino:']) assert.equal(juegoDe(t), null)
})
