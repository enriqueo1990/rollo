import { destino, alcanza } from '../src/lib/lados.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEMAS, PRIMERO } from '../src/datos/temas.js'
import { LIBROS } from '../src/datos/libros.js'
import { leerRef, refValida } from '../src/lib/ref.js'
import { enlaceA, leerEnlace, invitacionDe, codigoDe } from '../src/lib/enlace.js'
import { PASOS, repartir } from '../src/lib/memoria.js'
import { PAISES, paisProbable, pideAyuda } from '../src/datos/ayuda.js'
import { DEL_DIA, ecosNuevos, urge, fechaDe, ordenar, pasajeDelDia, conVisto } from '../src/lib/dia.js'
import { ANIMOS } from '../src/datos/animos.js'
import { PLANES } from '../src/datos/planes.js'
import { cambiarDueño, activarNotas } from '../src/lib/guardado.js'
import { conLugar, conLeido } from '../src/lib/guardado.js'
import { loMio, mezclarSigue, porSubir, mezclarLeidos } from '../src/lib/sigue.js'
import { racha, mejor, conDia, semana, diasPorSubir, mezclarDias } from '../src/lib/racha.js'
import { mezclarNotas, tandaNotas } from '../src/lib/notas.js'
import { ENSEÑAN, preguntaDe } from '../src/datos/pregunta.js'
import { ideas, trozos } from '../src/lib/trozos.js'
import { PALETAS } from '../src/lib/paletas.js'
import { CITAS } from '../src/datos/citas.js'
import { siguienteCita } from '../src/lib/citas.js'
import { aspecto, aspectoDe, aReceta, deReceta } from '../src/lib/aspecto.js'
import { arte, motivoDe, NOMBRES_MOTIVO } from '../src/lib/arte.js'
import { NUEVA } from '../src/lib/capas.js'
import { createHash } from 'node:crypto'
import { ESCENAS, escenaDe } from '../src/datos/escenas.js'
import { EN_TEMAS, cortar, refUnida, unir } from '../src/lib/biblia.js'
import { buscarTexto, leerCita, llano, marcar, temasDe } from '../src/lib/buscar.js'

const libro = (v, c) => JSON.parse(readFileSync(new URL(`../public/biblia/${v}/${c}.json`, import.meta.url)))
const VERSIONES = ['nbv', 'rv1909', 'vbl']

test('cada referencia de los temas existe en todas las versiones', () => {
  for (const v of VERSIONES) for (const r of [PRIMERO, ...TEMAS.flatMap((t) => t.refs)]) {
    const { libro: l, cap, desde, hasta } = leerRef(r)
    assert.ok(hasta - desde <= 2, `${r} es demasiado largo`)
    const vs = libro(v, l)[cap - 1]?.slice(desde - 1, hasta)
    assert.equal(vs?.filter((t) => t || t === 0).length, hasta - desde + 1, `${v} ${r}`)
    assert.ok(cortar(libro(v, l), leerRef(r)), `${v} ${r}`)
  }
})

test('ningún tema repite una referencia', () => {
  for (const t of TEMAS) assert.equal(new Set(t.refs).size, t.refs.length, t.id)
})

test('las frases conservan el texto completo de toda la Biblia', () => {
  for (const v of VERSIONES) for (const { codigo } of LIBROS) for (const t of libro(v, codigo).flat().filter(Boolean)) {
    const p = trozos(t)
    assert.equal(p.flat().join(' '), t)
    for (const f of p) assert.ok(f.length <= 11, `${codigo}: ${f.join(' ')}`)
  }
})

test('el texto contrasta con el fondo en cada paleta (AA o mejor)', () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  for (const p of [...PALETAS, ...[0, 1, 2, 3, 4].map((base) => aspecto({ tipo: 'cita', base, semilla: 1 }, 0).paleta)]) {
    const [x, y] = [lum(p.campo), lum(p.tinta)].sort((a, b) => b - a)
    assert.ok((x + 0.05) / (y + 0.05) >= 7, `${p.campo}: ${(x + 0.05) / (y + 0.05)}`)
  }
})

test('cada tema tiene citas con fuente, sin repetir y de largo razonable', () => {
  assert.equal(new Set(CITAS.map((c) => c.id)).size, CITAS.length)
  for (const { id } of TEMAS) assert.ok(CITAS.filter((c) => c.tema === id).length >= 8, id)
  for (const c of CITAS) {
    assert.ok(c.autor && c.detalle && c.texto, c.id)
    assert.ok(`${c.pregunta ?? ''} ${c.texto}`.length <= 420, `${c.id} es demasiado larga`)
    assert.match(c.texto, /[.!?]$/, c.id)
  }
})

test('la cita sigue el tema del pasaje y no se repite', () => {
  const todos = TEMAS.map((t) => t.id)
  const n = CITAS.filter((c) => c.tema === 'ansiedad').length
  const salen = Array.from({ length: n + 1 }, () => siguienteCita(['ansiedad'], todos))
  assert.ok(salen.slice(0, n).every((c) => c.tema === 'ansiedad'))
  assert.notEqual(salen[n].tema, 'ansiedad')
  while (siguienteCita([], todos)) salen.push(1)
  assert.equal(salen.length, CITAS.length)
})

test('solo se abren referencias que existen', () => {
  for (const r of [...TEMAS.flatMap((x) => x.refs), ...CITAS.map((c) => c.id)]) assert.ok(refValida(r), r)
  for (const r of ['PSA.151.1', '__proto__', 'XXX.1.1', 'PSA.1.9-2', 'cita:nada', '', null, 3]) assert.ok(!refValida(r), String(r))
})

test('la receta de una tarjeta la reproduce igual', () => {
  for (const [ref, tipo] of [['PSA.23.1', 'verso'], ['cita:H1', 'cita']]) for (let base = 0; base < 12; base++) {
    const v = aspecto({ tipo, base, semilla: 4294967295, ref }, 2)
    const r = aReceta(ref, v, 'vbl')
    assert.match(r, /^\d{1,2}\.[a-z]{2,14}\.\d{1,12}\.[a-z0-9]{2,10}$/)
    assert.deepEqual(deReceta(ref, r, ''), { ...v, version: 'vbl' })
  }
  for (const mala of [null, '99.camino.1.vbl', '1.nada.1.vbl', 'x']) assert.deepEqual(deReceta('PSA.23.1', mala, 'x'), aspectoDe('PSA.23.1', 'x'))
})

test('un enlace lleva el pasaje, la versión y quién lo comparte', () => {
  const B = 'https://rollobiblia.com'
  assert.equal(enlaceA('PSA.23.1', 'rv1909', 'ana', B), `${B}/p/PSA.23.1/?de=ana`)
  assert.equal(enlaceA('PHP.4.6-7', 'vbl', undefined, B), `${B}/p/PHP.4.6-7/vbl/`)
  assert.equal(enlaceA('cita:H1', 'vbl', 'ana', B), `${B}/p/cita-H1/?de=ana`)
  assert.equal(enlaceA('GEN.5.1', 'vbl', 'ana', B), `${B}/#p=GEN.5.1&v=vbl&de=ana`, 'los versículos sin página siguen por la app')
  assert.deepEqual(leerEnlace('#p=GEN.5.1&v=vbl&de=ana'), { ref: 'GEN.5.1', version: 'vbl', de: 'ana' })
  assert.deepEqual(leerEnlace('#p=JHN.3.16'), { ref: 'JHN.3.16', version: undefined, de: undefined }, 'los enlaces de antes siguen sirviendo')
  assert.deepEqual(leerEnlace(new URL(invitacionDe('ana.p', B)).hash), { de: 'ana.p' })
  assert.deepEqual(leerEnlace('#p=JHN.3.16&v=<b>&de=<script>'), { ref: 'JHN.3.16', version: undefined, de: undefined })
  for (const h of ['#p=', '#p=XXX.1.1', '#p=XXX.1.1&de=ana', '#de=<b>', '#otra', '']) assert.equal(leerEnlace(h), null, h)
})

test('las notas de una persona nunca se le muestran a otra', () => {
  let e = { dueño: null, corazones: { a: 1 }, notas: { a: 'antes' }, notasDe: {} }
  e = cambiarDueño(e, 'ana')
  assert.deepEqual([e.notas, e.corazones, e.pendientes], [{ a: 'antes' }, { a: 1 }, { a: true }], 'lo escrito sin cuenta pasa a ser suyo')
  e = cambiarDueño({ ...e, notas: { a: 'antes', b: 'secreta' } }, null)
  assert.deepEqual([e.notas, e.corazones], [{}, {}], 'al salir no queda nada a la vista')
  e = cambiarDueño({ ...e, notas: { a: 'suelta' } }, '__proto__')
  assert.deepEqual(e.notas, { a: 'suelta' })
  e = cambiarDueño(e, 'ana') // la sesión anterior venció sin salir
  assert.deepEqual([e.notas, e.corazones], [{ a: 'antes', b: 'secreta' }, {}])
  assert.deepEqual(cambiarDueño(e, '__proto__').notas, { a: 'suelta' })
})

test('los temas y el lugar viajan, y al salir no pasan a otra persona', () => {
  const R = { libro: 'ROM', cap: 8, ver: 1 }, base = { temas: [], temasT: 0, lugar: R, lugarT: 0, leyo: null }
  assert.deepEqual(loMio(base), {}, 'asomarse no cuenta')
  assert.deepEqual(loMio({ ...base, temas: ['gozo'], leyo: true }), { temas: { v: ['gozo'], t: 1 }, lugar: { v: R, t: 1 } })
  assert.deepEqual(conLugar(base, { ...R }), {}); assert.ok(conLugar(base, { ...R, ver: 2 }).lugarT > 0)
  assert.deepEqual(mezclarSigue({ temasT: 5, lugarT: 5 }, { temas: { v: ['x'], t: 5 }, lugar: { v: R, t: 4 } }), {})
  assert.deepEqual(mezclarSigue({ temasT: 0, lugarT: 0 }, { temas: { v: ['gozo', 'inventado'], t: 1 }, lugar: { v: { libro: 'XXX', cap: 1, ver: 1 }, t: 9 } }), { temas: ['gozo'], temasT: 1 })
  assert.deepEqual(mezclarSigue({ temasT: 0, lugarT: 0 }, undefined), {})
  const suyo = { dueño: 'ana', corazones: {}, notas: {}, notasDe: {}, vistas: {}, planes: {}, notasPend: {}, temas: ['ansiedad'], lugar: R, leyo: true }
  const e = cambiarDueño(suyo, null)
  assert.deepEqual([e.temas, e.lugar.libro, e.leyo], [[], 'JHN', null])
  assert.ok(!('temas' in cambiarDueño({ ...suyo, dueño: null }, 'ana')), 'lo elegido sin cuenta sigue ahí')
})

test('los capítulos leídos se suman y no pasan a otra persona', () => {
  let e = { capitulos: { 'JHN.1': true }, capPend: null }
  assert.deepEqual(porSubir(e), ['JHN.1'], 'los de antes de que esto existiera también suben')
  const enviados = porSubir(e); e = { ...e, ...conLeido(e, 'JHN.2') } // terminó otro mientras viajaba
  e = { ...e, ...mezclarLeidos(e, enviados, ['JHN.1', 'ROM.8', 'XXX.1', 'JHN.99']) }
  assert.deepEqual([Object.keys(e.capitulos), porSubir(e)], [['JHN.1', 'JHN.2', 'ROM.8'], ['JHN.2']])
  e = { ...e, ...mezclarLeidos(e, ['JHN.2'], ['JHN.1', 'JHN.2', 'ROM.8']) }; assert.deepEqual(porSubir(e), [])
  assert.deepEqual(conLeido(e, 'JHN.2'), {}); assert.deepEqual(porSubir({ ...e, ...conLeido(e, 'JHN.3') }), ['JHN.3'])
  assert.deepEqual(mezclarLeidos(e, [], undefined), {})
  const d = { corazones: {}, notas: {}, notasDe: {}, vistas: {}, planes: {}, notasPend: {}, ...e }
  assert.deepEqual(cambiarDueño({ ...d, dueño: 'ana' }, null).capitulos, {})
  const n = cambiarDueño({ ...d, dueño: null }, 'ana'); assert.ok(!('capitulos' in n) && n.capPend === null, 'lo leído sin cuenta se lleva a la suya')
})

test('las notas de la cuenta no pisan lo que se está escribiendo', () => {
  const base = { notas: { a: 'uno', b: 'dos' }, notasN: { a: 1 }, notasPend: { a: true }, notasHasta: 1 }
  assert.deepEqual(tandaNotas(base), [{ ref: 'a', texto: 'uno', base: 1 }])
  const f = (ref, texto, n) => ({ ref, texto, n })
  const P = 'PSA.23.1', J = 'JHN.3.16'
  const e = { notas: { [P]: 'nuevo' }, notasN: { [P]: 1 }, notasPend: { [P]: true }, notasHasta: 1 }
  assert.deepEqual(mezclarNotas(e, [{ ref: P, texto: 'viejo' }], [f(P, 'viejo', 5), f(J, 'otra', 6)]),
    { notas: { [P]: 'nuevo', [J]: 'otra' }, notasN: { [P]: 5, [J]: 6 }, notasPend: { [P]: true }, notasHasta: 6 })
  assert.deepEqual(mezclarNotas(e, [{ ref: P, texto: 'nuevo' }], [f(P, 'ajeno\n\nnuevo', 7)]).notas, { [P]: 'ajeno\n\nnuevo' })
  assert.deepEqual(mezclarNotas({ ...e, notasPend: {} }, [], [f(P, '', 8)]).notas, {}, 'borrada en otro dispositivo')
  assert.equal(tandaNotas({ notas: { a: 'x'.repeat(29000), b: 'x'.repeat(2000) }, notasN: {}, notasPend: { a: true, b: true } }).length, 1)
  const yo = { dueño: 'ana', corazones: {}, notas: { [P]: 'mía' }, notasDe: {}, ...activarNotas({ notas: {} }, true) }
  assert.deepEqual(cambiarDueño(yo, null).notasDe, {}, 'si ya está en la cuenta no queda aquí')
  assert.deepEqual(cambiarDueño({ ...yo, notasPend: { [P]: true } }, null).notasDe, { '@ana': { [P]: 'mía' } }, 'si falta subirla, se aparta')
})

test('la ayuda reconoce el peligro y no salta con la Biblia', () => {
  for (const t of ['Quiero morirme', 'ya no quiero vivir', 'pensé en suicidarme', 'Me quiero matar', 'voy a CORTARME', 'mi tío me toca sin que yo quiera']) assert.ok(pideAyuda(t), t)
  for (const t of ['Cristo murió por mí', 'quiero vivir para él', 'me toca leer mañana', 'el morir es ganancia', '', null]) assert.ok(!pideAyuda(t), String(t))
  assert.equal(paisProbable(['es-MX', 'en-US']), 'MX'); assert.equal(paisProbable(['es-ES']), 'ES'); assert.equal(paisProbable(['es']), '')
  for (const [id, p] of Object.entries(PAISES)) for (const n of p.lineas.map(([t]) => t)) assert.match(n, /^\*?[\d ]{3,14}$/, id)
})

test('el pasaje del día es el mismo para todos y no se repite pronto', () => {
  assert.equal(pasajeDelDia('2026-12-28'), pasajeDelDia('2026-12-28'))
  const dias = Array.from({ length: 200 }, (_, i) => pasajeDelDia(fechaDe(new Date(2027, 0, 1 + i, 23, 59))))
  assert.equal(new Set(dias).size, 200)
  for (const r of dias) assert.ok(refValida(r))
})

test('Para ti trae primero lo que no salió y después lo más viejo', () => {
  const o = ordenar(['a', 'b', 'c', 'd'], { a: '2026-12-02', c: '2026-12-01' })
  assert.deepEqual(new Set(o.slice(0, 2)), new Set(['b', 'd'])); assert.deepEqual(o.slice(2), ['c', 'a'])
  let v = {}
  for (let i = 0; i < 900; i++) v = conVisto(v, `r${i}`, '2027-01-01')
  assert.equal(Object.keys(v).length, 800); assert.ok(!v.r0 && v.r899)
})

test('los ánimos llevan a temas que existen y los planes a capítulos que existen', () => {
  for (const [, id] of ANIMOS) assert.ok(TEMAS.some((t) => t.id === id), id)
  for (const p of Object.values(PLANES)) for (const { libro: l, cap } of p.dias) for (const v of VERSIONES) assert.ok(libro(v, l)[cap - 1]?.length, `${l} ${cap}`)
})

test('cada pasaje de los temas y los conocidos tiene una sola escena, y existe', () => {
  const lista = Object.values(ESCENAS).flat()
  assert.deepEqual(lista.filter((r, i) => lista.indexOf(r) !== i), [], 'repetidos')
  assert.deepEqual([...EN_TEMAS].filter((r) => !lista.includes(r)), [], 'sin escena')
  assert.deepEqual(lista.filter((r) => !EN_TEMAS.has(r)), [], 'de más')
  for (const m of Object.keys(ESCENAS)) assert.ok(NOMBRES_MOTIVO.includes(m), m)
  assert.equal(escenaDe('PSA.103.12'), 'colinas', 'un versículo suelto usa la escena de su pasaje')
  assert.equal(escenaDe('GEN.5.1'), undefined)
  assert.equal(aspectoDe('PSA.23.4', '').motivo, 'ovejas', 'el mapa no necesita el texto')
})

test('las palabras con otro sentido no eligen paisaje', () => {
  for (const [t, m] of [
    ['Porque vino Juan, que ni comía ni bebía', undefined], ['Y tomando el vino, dio gracias', 'vid'], ['pan y vino', 'vid'], ['calafateóla con pez y betún', undefined], ['al monte de las Olivas', 'montes'],
    ['Sed santos, porque yo soy santo', undefined], ['Mi alma tiene sed de Dios', 'lluvia'], ['Tuve sed, y me disteis de beber', 'lluvia'],
    ['Y dijo María', undefined], ['Solícitos a guardar la unidad', undefined], ['Y dio a luz un hijo', undefined], ['Sea la luz', 'lampara'],
    ['Oíd, casa de Israel', undefined], ['Edificó su casa', 'ciudad'], ['No os congojéis por el día de mañana', undefined], ['A la mañana vendrá la alegría', 'colinas'],
    ['flor de harina amasada', undefined], ['Mirad la viña.', 'vid'],
  ]) assert.equal(motivoDe(t), m, t)
})

test('las recetas de antes se dibujan igual que siempre', () => {
  const huella = createHash('sha256')
  for (const m of NOMBRES_MOTIVO) for (const [i, p] of PALETAS.entries()) huella.update(arte(m, p, 4294967295 - i * 7919, 418))
  assert.equal(huella.digest('hex').slice(0, 16), '0bd894e0c6757036')
})

test('los paisajes por capas varían, se repiten desde la receta y no traen datos rotos', () => {
  const blanco = aspecto({ tipo: 'cita', base: 0, semilla: 1 }, 0).paleta
  for (const m of NOMBRES_MOTIVO) {
    const dibujos = new Set()
    for (let i = 0; i < 300; i++) for (const W of [418, 1240]) {
      const d = arte(m, [...PALETAS, blanco][i % 11], NUEVA + i * 7919, W)
      assert.doesNotMatch(d, /NaN|undefined|Infinity/, `${m} ${i}`)
      dibujos.add(d)
    }
    assert.equal(dibujos.size, 600, m)
  }
  // El mismo pasaje cambia según dónde cae; hacia atrás, la base puede ser negativa.
  const ver = (base) => aspecto({ tipo: 'verso', base, semilla: 4294967295, motivo: 'mar' }, 0)
  assert.notEqual(ver(0).semilla, ver(10).semilla)
  for (const base of [-900, -1, 0, 5000]) {
    const receta = aReceta('PSA.46.10', ver(base), 'rv1909')
    assert.match(receta, /^\d{1,2}\.[a-z]{2,14}\.\d{1,12}\.[a-z0-9]{2,10}$/, 'el servidor la acepta')
    assert.deepEqual(deReceta('PSA.46.10', receta, ''), { ...ver(base), version: 'rv1909' })
  }
})

test('buscar: citas como las escribe cualquiera', () => {
  const c = (t) => { const x = leerCita(t); return x && [x.libro, x.cap, x.desde, x.hasta].filter((v) => v !== undefined).join('.') }
  for (const [t, r] of [['Juan 3:16', 'JHN.3.16'], ['juan 3 16', 'JHN.3.16'], ['jn 3.16', 'JHN.3.16'], ['1 corintios 13', '1CO.13'], ['1cor 13:4-7', '1CO.13.4.7'], ['Salmo 23', 'PSA.23'], ['sal. 119:105', 'PSA.119.105'],
    ['génesis', 'GEN'], ['GENESIS 1', 'GEN.1'], ['primera de juan 4', null], ['primera juan 4:19', '1JN.4.19'], ['2da timoteo 1:7', '2TI.1.7'], ['judas 24', 'JUD.1.24'], ['Juan 3:16-90', 'JHN.3.16.21'], ['juan 99', null], ['juan 3:0', null], ['amor', null], ['', null], ['3:16', null], ['no temas', null]]) assert.equal(c(t), r, t)
  for (const l of LIBROS) { assert.equal(leerCita(l.nombre).libro, l.codigo); assert.equal(leerCita(`${l.abrev} 1:1`).libro, l.codigo) }
})

test('buscar: palabras sin tildes, en cualquier orden, y marcadas en su lugar', () => {
  const libros = Object.fromEntries(LIBROS.map((l) => [l.codigo, JSON.parse(readFileSync(`public/biblia/rv1909/${l.codigo}.json`))]))
  const llanos = Object.fromEntries(Object.entries(libros).map(([k, v]) => [k, v.map((c) => c.map(llano))]))
  assert.ok(buscarTexto(llanos, 'JEHOVA es mi pastor').includes('PSA.23.1'))
  assert.equal(buscarTexto(llanos, 'jehová es mi pastor')[0], 'PSA.23.1')
  assert.ok(buscarTexto(llanos, 'pastor jehova').includes('PSA.23.1'))
  assert.deepEqual(buscarTexto(llanos, 'xilofono'), [])
  assert.deepEqual(buscarTexto(llanos, '.*('), [])
  for (const r of buscarTexto(llanos, 'corazón')) assert.ok(refValida(r))
  const t = libros.PSA[22][0]
  const m = marcar(t, 'jehova pastor')
  assert.equal(m.map(([x]) => x).join(''), t.normalize('NFC'))
  assert.deepEqual(m.filter(([, si]) => si).map(([x]) => x), ['Jehová', 'pastor'])
  assert.deepEqual(marcar('No temas esta noche', 'no temas').filter(([, si]) => si).map(([x]) => x), ['No', 'temas'])
  assert.deepEqual(temasDe('ansie').map((x) => x.id), ['ansiedad'])
  assert.deepEqual(temasDe('a'), [])
})

test('sin tildes que hoy no se usan', () => {
  for (const l of LIBROS) assert.doesNotMatch(readFileSync(`public/biblia/rv1909/${l.codigo}.json`, 'utf8'), /(?<!\p{L})(fué|fuí|dió|vió|dí|ví|crió|guió|pié|piés|hé|fuése|fuéles?)(?!\p{L})/iu)
})

test('lo que se pega en una tarjeta viaja en la receta y vuelve igual', async () => {
  const { STICKERS, EMOJIS, PALABRAS, MAXIMO, aTexto, deTexto, idSticker, idEmoji, idPalabra, queEs } = await import('../src/lib/adornos.js')
  const ids = [...STICKERS.map((_, i) => idSticker(i)), ...EMOJIS.map((_, i) => idEmoji(i)), ...PALABRAS.map((_, i) => idPalabra(i))]
  assert.ok(STICKERS.length <= 72 && EMOJIS.length <= 72 && PALABRAS.length <= 36)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(new Set(EMOJIS).size, EMOJIS.length)
  EMOJIS.forEach((e, i) => assert.equal(queEs(idEmoji(i)).nombre, e))
  for (const [n, svg, archivo] of STICKERS) assert.doesNotMatch(svg ?? archivo, /NaN|undefined/, n)
  // Una tarjeta ya enviada apunta a su lugar en la lista: estos no se mueven.
  STICKERS.forEach(([n], i) => assert.equal(queEs(idSticker(i)).nombre, n))
  for (const [id, n] of [['s0', 'Corazón'], ['si', 'Cinta'], ['sj', 'Rulo: Hola'], ['sw', 'Rulo: Buenas noches'], ['sx', 'Rulo: Moisés'], ['r0', 'Rulo: Jonás']]) assert.equal(queEs(id).nombre, n)
  const muchos = ids.slice(0, 20).map((id, i) => ({ id, x: i / 20, y: 1, t: 35, g: -10 }))
  const s = aTexto(muchos)
  assert.equal(s.length, MAXIMO * 8)
  assert.equal(aTexto(deTexto(s)), s)
  assert.equal(deTexto(s)[0].g, 350)
  assert.deepEqual(deTexto('zz000000'), [])
  assert.deepEqual(deTexto('<b>'), [])
  const vista = { ...aspecto({ tipo: 'pasaje', base: 3, semilla: 9 }, 0), adornos: deTexto(s) }
  const receta = aReceta('JHN.3.16', vista, 'rv1909')
  assert.ok(receta.length <= 160)
  assert.equal(aReceta('JHN.3.16', deReceta('JHN.3.16', receta, ''), 'rv1909'), receta)

  // Lo que cada uno escribe viaja al final de la receta y vuelve igual, con tildes y emojis.
  const { idFrase, limpiarFrase, LARGO_FRASE } = await import('../src/lib/adornos.js')
  const frases = [[1, 'Para Cami, con cariño 💛'], [4, '¡Ánimo, ñandú!']]
  const propia = { ...aspecto({ tipo: 'pasaje', base: 3, semilla: 9 }, 0), adornos: [{ id: idFrase(1), x: 0.5, y: 0.7, t: 9, g: 0 }, { id: idSticker(0), x: 0.2, y: 0.8, t: 9, g: 0 }], frases }
  const conTexto = aReceta('JHN.3.16', propia, 'nbv')
  assert.match(conTexto, /^\d+\.[a-z]+\.\d+\.nbv\.[a-z0-9]{16}(\.~[0-5][A-Za-z0-9_-]+){2}$/)
  const vuelta = deReceta('JHN.3.16', conTexto, '')
  assert.deepEqual(vuelta.frases, frases)
  assert.equal(queEs(vuelta.adornos[0].id, vuelta.frases).nombre, '¡Ánimo, ñandú!')
  assert.equal(aReceta('JHN.3.16', vuelta, 'nbv'), conTexto)
  // Un texto dañado no rompe la tarjeta: se va el texto y queda lo demás.
  assert.deepEqual(deReceta('JHN.3.16', conTexto.replace(/~1[^.]+/, '~1!!'), '').adornos.map((a) => a.id), [idSticker(0)])
  assert.equal(limpiarFrase('  hola\n\tqué   tal  '), 'hola qué tal')
  assert.equal([...limpiarFrase('x'.repeat(60))].length, LARGO_FRASE)
})

test('los versículos que una traducción une salen juntos, desde cualquiera de ellos', () => {
  const gen = libro('nbv', 'GEN')
  assert.equal(gen[0][11], 0)
  assert.deepEqual(unir(gen[0], 12), [11, 12])
  assert.equal(refUnida(gen[0], 'GEN', 1, 11), 'GEN.1.11-12')
  assert.equal(refUnida(gen[0], 'GEN', 1, 10), 'GEN.1.10')
  assert.equal(cortar(gen, leerRef('GEN.1.12')), gen[0][10])
  assert.equal(cortar(gen, leerRef('GEN.1.11-12')), gen[0][10])
  // Toda referencia que arma la app se puede abrir, y ningún versículo queda sin texto.
  for (const { codigo } of LIBROS) libro('nbv', codigo).forEach((versos, c) => versos.forEach((t, i) => {
    assert.ok(t || t === 0, `${codigo}.${c + 1}.${i + 1}`)
    assert.ok(refValida(refUnida(versos, codigo, c + 1, i + 1)))
    assert.ok(cortar({ [c]: versos }, { cap: c + 1, desde: i + 1, hasta: i + 1 }))
  }))
})

test('aprender de memoria: esconde de a poco, siempre igual, y nunca pierde texto', () => {
  for (const t of ['«El Señor es mi pastor; nada me falta.»', 'Jesús lloró.', '— ¿Quién? —dijo él—. Yo, el 1 de ellos.']) {
    const w = repartir(t, 'PSA.23.1')
    assert.deepEqual(w, repartir(t, 'PSA.23.1'))
    assert.equal(w.map((x) => x.antes + x.medio + x.despues).join(' '), t)
    const quedan = (n) => w.filter((x) => x.medio && x.paso > n).length
    for (let n = 1; n <= PASOS; n++) assert.ok(quedan(n) <= quedan(n - 1))
    assert.equal(quedan(PASOS), 0)
  }
})

test('invitar: con cuenta el enlace dice quién; sin cuenta es la portada', () => {
  assert.equal(invitacionDe('ana', 'https://x'), 'https://x/#de=ana')
  assert.equal(invitacionDe(undefined, 'https://x'), 'https://x/')
  const k = 'aB3_-'.repeat(4) + 'xy'
  assert.equal(codigoDe('ana', k, 'https://x'), `https://x/#de=ana&k=${k}`)
  assert.deepEqual(leerEnlace(`#de=ana&k=${k}`), { de: 'ana', codigo: k })
  assert.deepEqual(leerEnlace('#de=ana&k=<b>'), { de: 'ana' }, 'un código raro queda en la invitación de siempre')
})

test('de lado: del chat se vuelve, y Explorar recorre sus secciones antes de cambiar de pestaña', () => {
  const V = ['inicio', 'explorar', 'mensajes', 'perfil'], S = ['hoy', 'temas', 'libros', 'lecturas']
  const a = (e, n) => { const d = destino(e, n, V, S); return d && (d.id ?? d.tipo) }
  assert.equal(a({ vista: 'mensajes', con: 'ana' }, -1), 'chat')
  assert.equal(a({ vista: 'mensajes', con: 'ana' }, 1), null)
  assert.equal(a({ vista: 'mensajes' }, -1), 'explorar')
  assert.equal(a({ vista: 'explorar', seccion: 'temas' }, 1), 'libros')
  assert.equal(a({ vista: 'explorar', seccion: 'temas' }, -1), 'hoy')
  assert.equal(a({ vista: 'explorar', seccion: 'hoy' }, -1), 'inicio')
  assert.equal(a({ vista: 'explorar', seccion: 'lecturas' }, 1), 'mensajes')
  assert.equal(a({ vista: 'explorar', seccion: 'temas', buscando: true }, 1), 'mensajes')
  assert.equal(a({ vista: 'perfil' }, 1), null)
  assert.ok(alcanza(40, 375, 80) && alcanza(150, 375, 900) && !alcanza(60, 375, 600))
})

test('la racha cuenta días seguidos, perdona uno por semana y no castiga el de hoy', () => {
  const d = (...l) => Object.fromEntries(l.map((x) => [`2026-12-${String(x).padStart(2, '0')}`, true])), hoy = '2026-12-20'
  assert.deepEqual(racha({}, hoy), { n: 0, hoy: false })
  assert.deepEqual(racha(d(20), hoy), { n: 1, hoy: true })
  assert.deepEqual(racha(d(17, 18, 19), hoy), { n: 3, hoy: false }, 'hoy todavía no cuenta como falta')
  assert.equal(racha(d(16, 17, 18, 20), hoy).n, 4, 'un día perdonado')
  assert.equal(racha(d(16, 17, 18), hoy).n, 3, 'ayer faltó y hoy aún no leyó: sigue encendida')
  assert.equal(racha(d(16, 17), hoy).n, 0, 'dos días seguidos sin leer la apagan')
  assert.equal(racha(d(13, 14, 16, 17, 19, 20), hoy).n, 4, 'un solo perdón por semana')
  assert.equal(racha(d(10, 11, 13, 14, 15, 16, 17, 18, 20), hoy).n, 9, 'pasada una semana se perdona otro')
  assert.equal(racha({ '2026-12-31': true, '2027-01-01': true }, '2027-01-01').n, 2, 'cruza de año')
  assert.equal(mejor(d(1, 2, 3, 4, 5, 10, 11)), 5)
  assert.deepEqual(semana(d(18, 20), hoy).map((x) => [x.letra, x.leyo, x.hoy].join()), ['L,false,false', 'M,false,false', 'M,false,false', 'J,false,false', 'V,true,false', 'S,false,false', 'D,true,true'])
  let e = { dias: d(19), diasPend: null }
  assert.deepEqual(diasPorSubir(e), ['2026-12-19'])
  const enviados = diasPorSubir(e); e = { ...e, ...conDia(e, hoy) }
  e = { ...e, ...mezclarDias(e, enviados, ['2026-12-19', '2026-12-01', 'x']) }
  assert.deepEqual([Object.keys(e.dias).sort(), diasPorSubir(e)], [['2026-12-01', '2026-12-19', '2026-12-20'], ['2026-12-20']])
  assert.deepEqual(conDia(e, hoy), {}); assert.deepEqual(mezclarDias(e, [], undefined), {})
  const c = cambiarDueño({ corazones: {}, notas: {}, notasDe: {}, vistas: {}, planes: {}, notasPend: {}, dias: d(1), dueño: 'ana' }, null); assert.deepEqual(c.dias, {}, 'los días de otra persona no pasan')
})

test('los stickers de Rulo se reconocen por su código y tienen su dibujo', async () => {
  const { STICKERS, stickerDe, codigoDe, nombreDe } = await import('../src/datos/stickers.js')
  const css = readFileSync('src/estilos/sticker.css', 'utf8')
  assert.ok(css.indexOf('[data-quieto]') > css.lastIndexOf('[data-gesto='), 'la pausa va al final, o los gestos la deshacen')
  for (const [g, n] of STICKERS) {
    assert.ok(css.includes(`[data-gesto=${g}]`), `${g} no tiene movimiento`)
    assert.equal(stickerDe(codigoDe(g)), g); assert.equal(nombreDe(g), n)
    // Un solo renglón con su cuadro, sin nada de afuera: va tal cual dentro de la página.
    const svg = readFileSync(`public/stickers/${g}.svg`, 'utf8')
    assert.match(svg, /^<svg [^>]*viewBox="[-\d. ]+">.*<\/svg>$/, g)
    assert.doesNotMatch(svg.replace('http://www.w3.org/2000/svg', ''), /NaN|undefined|<script|\son\w+=|https?:/, g)
    // Una regla que nombra una pieza que el dibujo no tiene no mueve nada.
    for (const [, pieza] of css.matchAll(new RegExp(`\\[data-gesto=${g}\\] \\.(mv-[a-z-]+)`, 'g'))) assert.ok(svg.includes(` ${pieza}"`), `${g}: ${pieza}`)
  }
  assert.equal(stickerDe('hola :rulo-ora:'), null); assert.equal(stickerDe(':rulo-nada:'), null); assert.equal(stickerDe(':rulo-constructor:'), null); assert.equal(stickerDe(''), null); assert.equal(stickerDe(undefined), null)
})

test('los stickers que más usa salen primero, y el que dejó de usar baja solo', async () => {
  const { conUso, porUso } = await import('../src/lib/usados.js')
  const { STICKERS, claveDe, idSticker, queEs } = await import('../src/lib/adornos.js')
  const lista = ['a', 'b', 'c', 'd'], dia = 864e5, orden = (u, t) => porUso(lista, (x) => x, u, t).join('')
  assert.equal(orden({}, 0), 'abcd')
  let u = conUso({}, 'c', 0); assert.equal(orden(u, 0), 'cabd')
  u = conUso(conUso(u, 'd', 1), 'd', 2); assert.equal(orden(u, 3), 'dcab', 'dos usos pesan más que uno')
  u = conUso(u, 'b', 40 * dia); assert.equal(orden(u, 40 * dia), 'bdca', 'uno de hoy pasa a dos de hace más de un mes')
  assert.equal(orden(u, 0), 'dbca', 'un reloj atrasado no rompe el orden')
  assert.deepEqual(lista, ['a', 'b', 'c', 'd'])
  assert.deepEqual(cambiarDueño({ dueño: 'ana', corazones: {}, notas: {}, notasDe: {}, vistas: {}, planes: {}, notasPend: {}, stickers: u }, null).stickers, {}, 'los de otra persona no pasan')
  STICKERS.forEach((_, i) => assert.equal(queEs(idSticker(i)).clave, claveDe(i)))
  assert.equal(new Set(STICKERS.map((_, i) => claveDe(i))).size, STICKERS.length)
})

test('las partes para elegir son ideas completas', () => {
  assert.deepEqual(ideas('Reconozcan que el Señor es Dios; él nos hizo, y somos suyos. Somos su pueblo y ovejas de su prado.'), ['Reconozcan que el Señor es Dios;', 'él nos hizo, y somos suyos.', 'Somos su pueblo y ovejas de su prado.'])
  assert.deepEqual(ideas('Hermanos: ámense unos a otros. No teman.'), ['Hermanos: ámense unos a otros. No teman.'])
  for (const ref of DEL_DIA) {
    const { libro, cap, desde, hasta } = leerRef(ref)
    const texto = JSON.parse(readFileSync(new URL(`../public/biblia/nbv/${libro}.json`, import.meta.url)))[cap - 1].slice(desde - 1, hasta).filter(Boolean).join(' ')
    if (!texto) continue // unido al versículo anterior
    const p = ideas(texto)
    assert.equal(p.join(' '), texto.split(/\s+/).filter(Boolean).join(' '), `${ref} no pierde palabras`)
    for (const x of p.slice(0, -1)) assert.match(x, /[.,;:!?…][”’»)]*$/, `${ref}: «${x}»`)
    assert.ok(p.every((x) => x.length <= 300), `${ref} entra en el servidor`)
  }
})

test('el pasaje de hoy solo suma en Mensajes a quien ya respondió', () => {
  const ana = { usuario: 'ana' }
  const eco = { dia: fechaDe(), mio: true, quienes: [{}, {}] }
  assert.equal(ecosNuevos(eco, ana, null), 2)
  assert.equal(ecosNuevos(eco, ana, { clave: `ana|${eco.dia}`, n: 1 }), 1)
  assert.equal(ecosNuevos(eco, ana, { clave: `beto|${eco.dia}`, n: 2 }), 2, 'lo que vio otra cuenta no cuenta')
  assert.equal(ecosNuevos({ ...eco, mio: false }, ana, null), 0)
  assert.equal(ecosNuevos({ ...eco, dia: '2020-01-01' }, ana, null), 0)
  assert.equal(ecosNuevos(null, ana, null), 0)
})

test('un pedido de oración va primero solo tres días', () => {
  assert.equal(urge({ pide: true, pideT: 1000 }, 1000 + 2 * 86400), true)
  assert.equal(urge({ pide: true, pideT: 1000 }, 1000 + 4 * 86400), false)
  assert.equal(urge({ pide: false, pideT: 1000 }, 1001), false)
})

test('cada pasaje de hoy tiene su pregunta, y la lista no nombra pasajes que no salen', () => {
  for (const ref of ENSEÑAN) assert.ok(DEL_DIA.includes(ref), `${ref} no está entre los del día`)
  assert.equal(preguntaDe('PRO.12.15'), '¿Qué te enseña hoy?')
  assert.equal(preguntaDe('PSA.100.3'), '¿Qué te muestra de Dios?')
})

test('la letra blanca se lee sobre las burbujas de cualquier cuenta', async () => {
  const { burbujaDe } = await import('../src/lib/aspecto.js')
  const luz = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((s, v, n) => s + v * [.2126, .7152, .0722][n], 0)
  const colores = new Set(Array.from({ length: 200 }, (_, i) => burbujaDe(`persona${i}`)))
  assert.equal(colores.size, 10)
  for (const c of colores) assert.ok(1.05 / (luz(c) + .05) >= 7, c)
})

test('el color elegido manda sobre el del usuario, y sin elegir vuelve el de siempre', async () => {
  const { colorDe } = await import('../src/lib/aspecto.js')
  const { anotarColores, NOMBRES_COLOR, PALETAS } = await import('../src/lib/paletas.js')
  const suyo = colorDe('ana'), otro = (suyo + 1) % 10
  assert.equal(NOMBRES_COLOR.length, PALETAS.length)
  assert.match(readFileSync(new URL('../servidor/publico/index.php', import.meta.url), 'utf8'), new RegExp(`const COLORES = ${PALETAS.length};`))
  anotarColores({ chats: [{ usuario: 'ana', color: otro }] }); assert.equal(colorDe('ana'), otro)
  anotarColores({ usuario: 'ana', nombre: 'Ana' }); assert.equal(colorDe('ana'), otro, 'sin el dato no se borra')
  anotarColores({ yo: { usuario: 'ana', color: null } }); assert.equal(colorDe('ana'), suyo)
})

test('Rulo: quien ya estaba ve todas las novedades, quien llega solo la bienvenida, y lo nuevo les llega a los dos', async () => {
  const { NOVEDADES, RULO, empezarRulo, deRulo, ruloNuevo } = await import('../src/datos/novedades.js')
  const { STICKERS } = await import('../src/datos/stickers.js')
  const pantallas = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(RULO, /^[a-z0-9._]{3,20}$/, 'no se confunde con una cuenta')
  NOVEDADES.forEach((n, i) => {
    assert.equal(n.id, i + 1)
    assert.ok(!i || n.dia >= NOVEDADES[i - 1].dia, 'van por fecha')
    if (n.gesto) assert.ok(STICKERS.some(([g]) => g === n.gesto))
    if (n.boton) assert.ok(pantallas.includes(`hoja?.tipo === '${n.boton[1]}' &&`), `no existe la hoja ${n.boton[1]}`)
  })
  const llega = Date.parse('2027-03-01T15:00:00Z')
  const viejo = empezarRulo(true, llega), nuevo = empezarRulo(false, llega)
  assert.deepEqual(deRulo(viejo).map((n) => n.id), NOVEDADES.map((n) => n.id))
  assert.deepEqual(deRulo(nuevo).map((n) => n.id), [1])
  assert.ok(deRulo(viejo).every((n) => n.t >= llega / 1000), 'nada es anterior a su llegada')
  for (const r of [viejo, nuevo]) {
    assert.ok(ruloNuevo(r))
    const leido = { ...r, visto: deRulo(r).at(-1).id }
    assert.ok(!ruloNuevo(leido))
    const mas = [...NOVEDADES, { id: NOVEDADES.length + 1, dia: '2027-04-01', texto: 'Otra' }]
    assert.ok(ruloNuevo(leido, mas))
    assert.equal(deRulo(leido, mas).at(-1).texto, 'Otra')
  }
})

test('Explorar: cada tema y cada libro está una vez, en su orden', async () => {
  const { GRUPOS, ESTANTES } = await import('../src/datos/explorar.js')
  const { TEMAS } = await import('../src/datos/temas.js')
  const { LIBROS } = await import('../src/datos/libros.js')
  assert.deepEqual(GRUPOS.flatMap(([, ids]) => ids).sort(), TEMAS.map((t) => t.id).sort())
  const cual = (c) => LIBROS.findIndex((l) => l.codigo === c)
  for (const t of ['NT', 'AT']) assert.deepEqual(ESTANTES[t].flatMap((e) => LIBROS.slice(cual(e.desde), cual(e.hasta) + 1)), LIBROS.filter((l) => l.testamento === t))
})
