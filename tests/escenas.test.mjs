import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ESCENAS, conEscena, traerEscena } from '../src/escenas/lista.js'
import { HISTORIA } from '../src/datos/historias.js'
import { LOCALES, cortar } from '../src/lib/biblia.js'
import { leerRef } from '../src/lib/ref.js'
import { trozos } from '../src/lib/trozos.js'
import { PALETAS } from '../src/lib/paletas.js'
import { ANCHO, conductor, tiempoDe, tiempoEntre, valor } from '../src/lib/escenario.js'

const libros = {}
const textoDe = (version, ref) => { const r = leerRef(ref); return cortar(libros[version + r.libro] ??= JSON.parse(readFileSync(new URL(`../public/biblia/${version}/${r.libro}.json`, import.meta.url))), r) }
const TAMAÑOS = [{ ancho: ANCHO, foco: 34 }, { ancho: 300, foco: 0 }, { ancho: 1400, foco: 0 }]
const todas = (capas) => capas.flatMap((c) => [c, ...todas(c.hijos ?? [])])
const luz = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0)
const fundir = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

test('los valores van de clave en clave y no se pasan', () => {
  const v = [[1, 10], [2, 20], [3, 0, 'recta']]
  assert.deepEqual([0, 1, 1.5, 2, 2.5, 3, 9].map((t) => valor(v, t)), [10, 10, 15, 20, 10, 0, 0])
  assert.equal(valor(7, 3), 7)
})

test('entre dos tarjetas el tiempo sigue al dedo, y fuera de la historia espera', () => {
  const en = (k) => ({ '-1': 2, 0: 2.5, 1: 3 })[k]
  assert.equal(tiempoEntre(en, 0), 2.5)
  assert.equal(tiempoEntre(en, 0.5), 2.75)
  assert.equal(tiempoEntre(en, -0.5), 2.25)
  assert.equal(tiempoEntre(en, 1.5), 3) // la que sigue ya no es de la historia
})

test('todas las historias tienen su escena', () => {
  assert.deepEqual(Object.keys(HISTORIA).filter((id) => !conEscena(id, 0)?.escena && !ESCENAS[id]), [])
})

// Las capas que se ven en t, con su lugar en la pantalla. La cámara está cerca de su sitio, así que alcanza con sumar.
const aLaVista = ({ planos, camara }, t) => {
  const vistas = []
  const recorre = (c, x, o, e, plano) => {
    o *= valor(c.o ?? 1, t)
    if (o < 0.02) return
    x += valor(c.x ?? 0, t) * e
    e *= valor(c.e ?? 1, t)
    vistas.push({ c, x, o, plano })
    c.hijos?.forEach((h) => recorre(h, x, o, Math.abs(e), plano))
  }
  for (const p of planos) if (valor(p.y ?? 0, t) < 8) p.capas.forEach((c) => recorre(c, valor(p.x ?? 0, t) - valor(camara.x, t) * p.prof, 1, 1, p))
  return vistas
}

for (const id of Object.keys(ESCENAS)) {
  const { partes, titulo } = HISTORIA[id]
  const { armar, hitos, cambios = [] } = await traerEscena(id)
  const pausas = (version) => partes.map((ref, parte) => {
    const u = { tipo: 'verso', parte, frases: trozos(textoDe(version, ref)) }
    return u.frases.map((f, s) => ({ frase: f.join(' '), t: tiempoDe(u, s, 'revelar', hitos), completo: tiempoDe(u, 0, 'completo', hitos) }))
  })

  test(`${titulo}: el tiempo avanza en cada tarjeta y cada parte termina en su número`, () => {
    assert.equal(tiempoDe({ tipo: 'historia', ...conEscena(id, 0) }, 0, 'revelar', hitos), 0)
    assert.equal(tiempoDe({ tipo: 'finHistoria', ...conEscena(id, partes.length) }, 0, 'revelar', hitos), partes.length + 1)
    for (const version of LOCALES) {
      let antes = 0
      pausas(version).forEach((frases, parte) => {
        for (const { frase, t, completo } of frases) {
          assert.ok(t > antes, `${version}: ${frase}`)
          assert.equal(completo, parte + 1)
          antes = t
        }
        assert.equal(antes, parte + 1)
      })
    }
  })

  // Lo que pasó con la primera versión de Goliat: se leía «golpeó en la frente» con la piedra todavía en el aire.
  test(`${titulo}: al terminar cada frase la escena está donde dice su palabra, en todas las versiones`, () => {
    for (const version of LOCALES) pausas(version).forEach((frases, parte) => {
      let desde = 0, dichos = 0
      for (const [palabra, q] of hitos[parte] ?? []) {
        const i = frases.findIndex((f, k) => k >= desde && palabra.test(f.frase))
        if (i < 0) continue
        desde = i
        dichos++
        // Si otra palabra más adelante cae en la misma frase, manda esa.
        assert.ok(frases[i].t >= parte + q - 1e-9, `${version}: «${frases[i].frase}» llega a ${frases[i].t}, y ${palabra} es en ${parte + q}`)
      }
      if (hitos[parte]) assert.ok(dichos > 0, `${version}, parte ${parte + 1}: ninguna palabra aparece en el texto`)
    })
  })

  test(`${titulo}: ninguna frase termina en medio de un cambio de plano`, () => {
    for (const version of LOCALES) for (const { frase, t } of pausas(version).flat())
      for (const [a, b] of cambios) assert.ok(t <= a || t >= b, `${version}: «${frase}» termina en ${t.toFixed(3)}, entre ${a} y ${b}`)
  })

  test(`${titulo}: en ninguna pausa queda alguien a medio darse vuelta`, () => {
    const giran = todas(armar(TAMAÑOS[0]).planos.flatMap((p) => p.capas)).map((c) => c.lado).filter(Array.isArray)
    for (const version of LOCALES) for (const { frase, t } of pausas(version).flat()) for (const claves of giran) {
      const i = claves.findIndex(([b]) => t < b), [a, b] = [claves[i - 1]?.[1], claves[i]?.[1]]
      if (a * b < 0) assert.ok(Math.abs(valor(claves, t)) > 0.95, `${version}: «${frase}» para en ${t.toFixed(3)}, a mitad de ${JSON.stringify(claves)}`)
    }
  })

  test(`${titulo}: las claves están en orden y todo da números, en cualquier pantalla`, () => {
    for (const pantalla of TAMAÑOS) {
      const { planos, camara, cielos } = armar(pantalla)
      const capas = todas(planos.flatMap((p) => p.capas))
      const valores = [...capas.flatMap((c) => ['x', 'y', 'g', 'e', 'lado', 'o'].map((k) => c[k])), camara.x, camara.z, ...cielos.map((c) => c.o), ...planos.flatMap((p) => [p.x, p.y])].filter((v) => v !== undefined)
      for (const v of valores) {
        if (Array.isArray(v)) v.forEach(([t], i) => assert.ok(!i || t >= v[i - 1][0], `claves en desorden: ${JSON.stringify(v)}`))
        for (let t = 0; t <= partes.length + 1; t += 0.05) assert.ok(Number.isFinite(valor(v, t)), JSON.stringify(v))
      }
      for (const c of capas) if (c.dibujo) assert.ok(c.caja?.every(Number.isFinite) && !/NaN|undefined/.test(c.dibujo), c.dibujo.slice(0, 80))
    }
  })

  test(`${titulo}: en cada parte pasa algo`, () => {
    const { planos } = armar(TAMAÑOS[0])
    const capas = todas(planos.flatMap((p) => p.capas))
    const foto = (t) => capas.map((c) => ['x', 'y', 'g', 'o'].map((k) => valor(c[k] ?? 0, t).toFixed(1)).join()).join('|')
    for (let p = 0; p < partes.length; p++) assert.notEqual(foto(p + 0.35), foto(p + 0.75), `parte ${p + 1}`)
  })

  test(`${titulo}: en cada pausa hay algo que mirar, y nadie quedó transparente ni a medio agacharse`, () => {
    const escena = armar(TAMAÑOS[0]), borde = TAMAÑOS[0].ancho / 2
    for (const version of LOCALES) for (const { frase, t } of pausas(version).flat()) {
      const donde = `${version}: «${frase}», en ${t.toFixed(3)}`, vistas = aLaVista(escena, t)
      // Ni el fondo ni lo del cielo cuentan: tiene que haber una figura o un objeto dentro de la pantalla.
      assert.ok(vistas.some(({ c, x, o, plano }) => plano !== escena.planos[0] && o > 0.95 && c.dibujo && c.caja[2] < 500 && Math.abs(x) < borde), `${donde}: no hay nada`)
      for (const { c, o } of vistas) if (c.es === 'persona') {
        assert.ok(o > 0.95, `${donde}: alguien se ve al ${Math.round(o * 100)} %`)
        for (const [a] of c.pasos.slice(1)) assert.ok(Math.abs(t - a) >= 0.03, `${donde}: alguien cambia de postura en ${a}`)
      }
    }
  })

  test(`${titulo}: en el teléfono más angosto, nadie que esté quieto queda cortado por el borde`, () => {
    const escena = armar(TAMAÑOS[0]), borde = TAMAÑOS[0].ancho / 2
    for (const version of LOCALES) for (const { frase, t } of [{ frase: 'portada', t: 0 }, ...pausas(version).flat()]) {
      const luego = new Map(aLaVista(escena, t + 0.006).map(({ c, x }) => [c, x])), z = valor(escena.camara.z, t)
      for (const { c, x, plano } of aLaVista(escena, t)) {
        if (c.es !== 'persona' || Math.abs((luego.get(c) ?? x + 9) - x) > 0.5) continue
        const lugar = Math.abs(x) * (1 - (1 - z) * Math.min(1, plano.prof))
        assert.ok(Math.abs(lugar - borde) > 14, `${version}: «${frase}», en ${t.toFixed(3)}: alguien en ${Math.round(x)}, con el borde en ${borde}`)
      }
    }
  })

  test(`${titulo}: nada salta de un lugar a otro mientras se ve`, () => {
    const escena = armar(TAMAÑOS[0]), paso = 0.001, afuera = TAMAÑOS[0].ancho / 2 + 100
    const quieta = (v) => typeof v === 'function' ? 0 : v ?? 0 // la lluvia y la honda dan vueltas a propósito
    let antes = new Map()
    for (let t = 0; t <= partes.length + 1; t += paso) {
      const ahora = new Map(aLaVista(escena, t).filter(({ o }) => o > 0.1).map(({ c, x }) => [c, { x: typeof c.x === 'function' ? 0 : x, y: valor(quieta(c.y), t), g: valor(quieta(c.g), t) }]))
      for (const [c, { x, y, g }] of ahora) {
        const a = antes.get(c)
        if (!a || (Math.abs(x) > afuera && Math.abs(a.x) > afuera)) continue
        assert.ok(Math.abs(x - a.x) < 45 && Math.abs(y - a.y) < 30 && Math.abs(g - a.g) < 30, `en ${t.toFixed(3)} salta ${[x - a.x, y - a.y, g - a.g].map(Math.round)}: ${(c.dibujo ?? c.es ?? 'grupo').slice(0, 90)}`)
      }
      antes = ahora
    }
  })

  test(`${titulo}: el texto se lee sobre el cielo en todo momento`, () => {
    const { cielo, cielos } = armar(TAMAÑOS[0])
    const { tinta } = PALETAS[ESCENAS[id].color]
    for (let t = 0; t <= partes.length + 1; t += 0.05) {
      const fondo = cielos.reduce((c, { color, o }) => fundir(c, color, valor(o, t)), cielo)
      const [a, b] = [luz(tinta), luz(fondo)].sort((x, y) => y - x)
      assert.ok((a + .05) / (b + .05) >= 4.5, `en ${t.toFixed(2)}, sobre ${fondo}`)
    }
  })
}

test('la escena llega a donde va la lectura, sin pasarse, y con movimiento reducido va directo', () => {
  let ahora = 0
  const cola = []
  globalThis.requestAnimationFrame = (f) => cola.push(f)
  globalThis.cancelAnimationFrame = () => {}
  const real = performance.now
  performance.now = () => ahora
  try {
    const pasos = []
    const c = conductor((t) => pasos.push(t), () => false)
    c.hacia(0, false)
    c.hacia(1, false)
    for (let i = 0; i < 600 && cola.length; i++) { ahora += 16; cola.shift()(ahora) }
    assert.equal(pasos.at(-1), 1)
    assert.ok(pasos.every((t, i) => !i || (t >= pasos[i - 1] && t <= 1)))
    assert.ok(pasos.length > 40, 'una parte entera se recorre, no se salta')
    // Con el ritmo de una pelea, la parte entera dura al menos cuatro segundos; quien se adelanta varias partes no espera tanto.
    const lento = conductor(() => {}, () => false, () => 0.2)
    const dura = (meta) => { const t0 = ahora; lento.hacia(meta, false); while (cola.length) { ahora += 16; cola.shift()(ahora) } return ahora - t0 }
    lento.hacia(0, false)
    assert.ok(dura(1) > 4000)
    assert.ok(dura(4) < 12000)
    // Un cambio de plano dura lo mismo a la ida que a la vuelta, aunque volver sea más rápido.
    const vistos = [], plano = [[0.4, 0.52]]
    const cambia = conductor((t) => vistos.push([t, ahora]), () => false, () => 0.4, plano)
    const cruza = (meta) => { vistos.length = 0; cambia.hacia(meta, false); while (cola.length) { ahora += 16; cola.shift()(ahora) } const en = vistos.filter(([t]) => t > 0.4 && t < 0.52); return en.at(-1)[1] - en[0][1] }
    cambia.hacia(0, false)
    assert.ok(cruza(1) > 350)
    assert.ok(cruza(0) > 350)
    const directos = []
    const d = conductor((t) => directos.push(t), () => true)
    d.hacia(0, false)
    d.hacia(1, false)
    assert.deepEqual(directos, [0, 1])
  } finally { performance.now = real }
})
