import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crear, paso, pasos, COSAS, TRAMOS } from '../src/lib/juego.js'
import { LOCALES } from '../src/lib/biblia.js'
import { hash } from '../src/lib/azar.js'
import { conJuego, prueba } from '../src/lib/prueba.js'
import { trozos } from '../src/lib/trozos.js'

const DT = 1 / 60
const FRASES = [2, 2, 3, 6, 5, 3]
const copia = (e) => ({ ...e, cosas: e.cosas.map((c) => ({ ...c })), eventos: [] })

// Juega mirando segundo y medio adelante: prueba saltar corto, largo o doble, y rodar, ahora o dentro de un rato.
// Se queda con lo que más dura y, entre lo que dura igual, con lo que recoge el rollo.
const NADA = () => ({})
const HACER = [
  (i) => ({ salto: i === 0, sostiene: i < 3 }),
  (i) => ({ salto: i === 0, sostiene: i < 12 }),
  (i) => ({ salto: i === 0 || i === 16, sostiene: true }),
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
  const e = crear({ frases: FRASES, ...opciones }), eventos = []
  let plan = NADA, i = 0
  for (let t = 0; t < 400 && !['cae', 'llego'].includes(e.fase); t += DT) {
    if (i >= 30 || (plan === NADA && i >= 6) || (i > 4 && !e.saltos && !e.rueda)) { plan = piloto(e); i = 0 }
    e.cayado = false // sin ayuda: todo se tiene que poder pasar
    paso(e, DT, plan(i++))
    eventos.push(...e.eventos.splice(0))
  }
  return { e, eventos }
}

test('el salmo entero se puede cruzar sin caer, también en la tercera vuelta', () => {
  for (const vuelta of [0, 2]) for (let semilla = 1; semilla <= 5; semilla++) {
    const { e, eventos } = jugar({ semilla, vuelta })
    assert.equal(e.fase, 'llego', `vuelta ${vuelta}, semilla ${semilla}: cayó con ${e.causa} en el versículo ${e.verso + 1}`)
    assert.equal(eventos.filter((x) => x === 'frase').length, 21)
    assert.equal(eventos.filter((x) => x === 'verso').length, 6)
    assert.ok(e.siguen, 'al final lo siguen los dos corderos')
    assert.ok(pasos(e) > 300)
  }
})

test('quien no salta se cae, y con el cayado se levanta una vez', () => {
  const quieta = (cayado) => {
    const e = Object.assign(crear({ frases: FRASES, semilla: 3 }), { cayado }), eventos = []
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
  const e = crear({ frases: FRASES, semilla: 5 })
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
  const e = crear({ frases: [1, 0, 1, 1, 1, 1], semilla: 1 })
  e.cosas = [{ tipo: 'rollo', x: 40, y: 20 }]
  for (let t = 0; t < 4 && e.verso === 0; t += DT) { e.inmune = 1; paso(e, DT) }
  assert.equal(e.verso, 2)
})

test('hay un paisaje por versículo, con cosas que existen, en las versiones de la app', () => {
  for (const t of TRAMOS) for (const c of t.cosas) assert.ok(COSAS[c], c)
  for (const v of LOCALES) {
    const salmo = JSON.parse(readFileSync(new URL(`../public/biblia/${v}/PSA.json`, import.meta.url)))[22]
    assert.equal(salmo.length, TRAMOS.length)
    assert.ok(salmo.every((x) => x === 0 || trozos(x).length > 0))
  }
})

test('mientras está a prueba, el juego lo ven solo las cuentas anotadas', () => {
  const lista = [hash('ana.prueba')]
  assert.ok(prueba('ana.prueba', lista) && prueba('Ana.Prueba', lista))
  for (const otra of ['ana', 'ana.prueba2', '', undefined, null]) assert.ok(!prueba(otra, lista), `${otra}`)
  assert.ok(!conJuego(null) && !conJuego({ usuario: 'cualquiera' }))
})
