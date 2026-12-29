// Camino a casa: Rulo cruza un pasaje (datos/niveles.js) y junta sus frases. Aquí van solo las reglas; no saben de pantallas (el dibujo está en
// juego-dibujo.js y los toques en juego.jsx), así que una prueba puede jugar la partida entera.
// Medidas en puntos y segundos. x crece hacia adelante; y es la altura sobre el suelo.
const GRAVEDAD = 2500
const SALTO = 700
const SEGUNDO = 560 // el salto en el aire
const SOSTENER = 0.17 // mantener el dedo alarga el salto hasta aquí
const RODAR = 0.55
const PLANEAR = 0.85 // lo que dura el planeo en cada salto, donde hay alas
const BAJA = -95 // y lo despacio que cae
const ANTES = 0.13 // un toque un poco antes de pisar también cuenta
export const PASO = 30 // puntos por cada paso de la cuenta

// abajo: desde qué altura estorba (0: apoyado en el suelo). foso: solo estorba a quien pisa.
export const COSAS = {
  piedra: { w: 38, h: 26 },
  zarza: { w: 46, h: 34 },
  tronco: { w: 58, h: 28 },
  roca: { w: 40, h: 50 },
  cantaro: { w: 30, h: 42 },
  cerca: { w: 40, h: 40 },
  lobo: { w: 54, h: 36, anda: -45 },
  arroyo: { w: 92, h: 0, foso: true },
  grieta: { w: 84, h: 0, foso: true },
  rama: { w: 60, h: 118, abajo: 37 },
  // Bajan hacia él: la piedra que rueda y la ola.
  rodada: { w: 36, h: 35, anda: -75 },
  ola: { w: 66, h: 36, anda: -40 },
  coral: { w: 42, h: 40 },
  // Se cruza planeando, o con el salto doble.
  abismo: { w: 200, h: 0, foso: true },
  // La puerta estrecha: por arriba no se pasa.
  arco: { w: 48, h: 250, abajo: 37 },
  ave: { w: 44, h: 66, abajo: 38, anda: -60 },
}

// mulberry32: el azar vive en la partida, para poder repetirla.
function azar(e) {
  e.semilla = (e.semilla + 0x6d2b79f5) | 0
  let t = Math.imul(e.semilla ^ (e.semilla >>> 15), 1 | e.semilla)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// frases: cuántas tiene cada versículo. Donde la traducción une dos, el segundo trae 0 y se saltea.
export function crear({ tramos, frases, planea = false, luz = false, meta = 'casa', verso = 0, vuelta = 0, semilla = Date.now(), ancho = 390, siguen = 0 }) {
  while (!frases[verso] && verso < frases.length - 1) verso++
  const e = {
    tramos, frases, planea, luz, meta, vuelo: 0, planeando: false, vuelta, semilla: semilla | 0, ancho, verso, frase: 0,
    fase: 'corre', t: 0, enVerso: 0, x: 0, v: tramos[verso].v * 0.8,
    y: 0, vy: 0, saltos: 0, sostiene: 0, rueda: 0, pedido: 0, pisa: 0,
    cosas: [], proxima: 0, ultima: null, rolloEn: 0, cayado: false, debeCayado: !!tramos[verso].cayado,
    inmune: 0, rescate: 0, espera: 0, siguen, casa: null, causa: null, eventos: [],
  }
  e.proxima = Math.max(ancho, 520)
  e.rolloEn = 420
  return e
}

export const pasos = (e) => Math.floor(e.x / PASO)
export const velocidad = (e) => Math.min(540, (e.tramos[e.verso].v + Math.min(30, e.enVerso * 1.2)) * (1 + 0.17 * e.vuelta))

const choca = (e, c) => {
  const k = COSAS[c.tipo], medio = e.rueda ? 15 : 17
  if (k.foso) return e.y <= 0 && e.x > c.x + 9 && e.x < c.x + k.w - 9
  if (e.x + medio <= c.x + 5 || e.x - medio >= c.x + k.w - 5) return false
  return e.y + 2 < k.h - 3 && e.y + (e.rueda ? 31 : 46) > (k.abajo ?? 0)
}
const toca = (e, c) => Math.abs(e.x - c.x) < 34 && c.y + 17 > e.y && c.y - 17 < e.y + (e.rueda ? 34 : 52)

function sembrar(e) {
  const borde = e.x + Math.max(e.ancho, 420) + 80
  if (e.espera || e.fase !== 'corre') return
  while (e.proxima < borde) {
    const { cosas } = e.tramos[e.verso]
    let tipo = cosas[Math.floor(azar(e) * cosas.length)]
    if (tipo === e.ultima) tipo = cosas[Math.floor(azar(e) * cosas.length)]
    // Lo que abre cada versículo es siempre lo mismo: con eso se aprende.
    if (!e.ultima && !e.vuelta) tipo = cosas[0]
    e.ultima = tipo
    const k = COSAS[tipo], v = velocidad(e), x = e.proxima
    e.cosas.push({ tipo, x, n: Math.floor(azar(e) * 1e6) })
    const hueco = v * (1.02 + azar(e) * 0.65) + k.w
    // Un solo rollo a la vez: sobre lo que hay que saltar, debajo de la rama o en el tramo libre.
    if (x > e.rolloEn && !e.cosas.some((c) => c.tipo === 'rollo')) {
      const encima = azar(e) < 0.55 && !k.anda && tipo !== 'abismo'
      e.cosas.push(encima
        ? { tipo: 'rollo', x: x + k.w / 2, y: k.abajo ? 17 : k.h + 62 }
        : { tipo: 'rollo', x: x + k.w + (hueco - k.w) * 0.56, y: azar(e) < 0.5 ? 26 : 88 })
      e.rolloEn = Infinity // hasta que lo recoja o se le pase
    } else if (e.debeCayado && !e.cayado && e.enVerso > 1.5) {
      e.cosas.push({ tipo: 'cayado', x: x + k.w + (hueco - k.w) * 0.56, y: 60 })
      e.debeCayado = false
    }
    e.proxima += hueco
  }
}

function caer(e, c) {
  if (e.cayado) {
    // «Tu vara y tu cayado»: lo levanta y lo pasa por encima.
    Object.assign(e, { cayado: false, rescate: 1.15, inmune: 2.1, rueda: 0, planeando: false, vy: 0, saltos: 1 })
    e.eventos.push('rescate')
    return
  }
  Object.assign(e, { fase: 'cae', t: 0, causa: c.tipo, vy: COSAS[c.tipo].foso ? 0 : 420, rueda: 0, siguen: 0, planeando: false })
  e.eventos.push('cae')
}

function siguiente(e) {
  do e.verso++; while (e.verso < e.frases.length && !e.frases[e.verso])
  e.frase = 0
  e.enVerso = 0
  e.ultima = null
  e.debeCayado = !!e.tramos[e.verso].cayado
  e.proxima = Math.max(e.proxima, e.x + Math.max(e.ancho, 420) + 40)
  e.rolloEn = e.x
  e.eventos.push('paisaje')
}
const esUltimo = (e) => !e.frases.slice(e.verso + 1).some(Boolean)

function recoger(e, c) {
  c.fuera = true
  if (c.tipo === 'cayado') { e.cayado = true; e.eventos.push('cayado'); return }
  e.frase++
  e.rolloEn = e.x + velocidad(e) * 2.4
  e.siguen = Math.max(e.siguen, e.tramos[e.verso].corderos ?? 0)
  e.eventos.push('frase')
  if (e.frase < e.frases[e.verso]) return
  e.eventos.push('verso')
  // Lo que todavía no entró en pantalla se quita: hay un respiro para leer el versículo entero.
  e.cosas = e.cosas.filter((o) => o.x < e.x + e.ancho * 0.8)
  if (esUltimo(e)) {
    e.fase = 'llega'
    e.casa = e.x + velocidad(e) * 3.4
  } else e.espera = 3
}

// toques: { salto: acaba de tocar, sostiene: sigue apretado, abajo: quiere rodar }
export function paso(e, dt, { salto = false, sostiene = false, abajo = false } = {}) {
  e.t += dt
  if (e.fase === 'llego') return e
  if (e.fase === 'cae') {
    e.v = Math.max(0, e.v - 620 * dt)
    e.x += e.v * dt
    e.vy -= GRAVEDAD * dt
    const piso = COSAS[e.causa].foso ? -30 : 0
    e.y = Math.max(piso, e.y + e.vy * dt)
    if (e.y === piso && e.vy < 0) e.vy = e.vy < -260 ? -e.vy * 0.4 : 0
    return e
  }
  e.enVerso += dt
  const meta = velocidad(e)
  e.v += (meta - e.v) * Math.min(1, dt * 1.6)
  e.x += e.v * dt
  e.inmune = Math.max(0, e.inmune - dt)
  e.pisa = Math.max(0, e.pisa - dt)
  e.pedido = salto ? ANTES : Math.max(0, e.pedido - dt)

  if (e.rescate) {
    e.rescate = Math.max(0, e.rescate - dt)
    const p = 1 - e.rescate / 1.15
    e.y = Math.max(0, Math.sin(Math.PI * Math.min(1, p)) * 128)
    if (!e.rescate) { e.y = 0; e.saltos = 0; e.vy = 0 }
  } else {
    if (e.pedido && e.saltos < 2) {
      if (e.saltos) e.eventos.push('vuelta')
      else e.eventos.push('salto')
      e.vy = e.saltos ? SEGUNDO : SALTO
      Object.assign(e, { pedido: 0, sostiene: e.saltos ? 0 : SOSTENER, rueda: 0, vuelo: e.saltos ? e.vuelo : PLANEAR })
      e.saltos++
    }
    const enAire = e.saltos > 0 || e.y > 0
    if (enAire) {
      e.sostiene = sostiene && !abajo ? Math.max(0, e.sostiene - dt) : 0
      if (abajo && !salto) e.vy = Math.min(e.vy, -900)
      e.vy -= GRAVEDAD * (e.sostiene && e.vy > 0 ? 0.45 : 1) * dt
      e.planeando = e.planea && sostiene && !abajo && e.vy < 0 && e.vuelo > 0
      if (e.planeando) { e.vuelo -= dt; e.vy = Math.max(e.vy, BAJA) }
      e.y += e.vy * dt
      if (e.y <= 0) {
        Object.assign(e, { planeando: false, y: 0, vy: 0, saltos: 0, pisa: 0.16 })
        e.eventos.push('pisa')
        if (abajo) e.rueda = RODAR
      }
    } else if (abajo) {
      if (!e.rueda) e.eventos.push('rueda')
      e.rueda = Math.max(e.rueda, e.rueda ? 0.12 : RODAR)
    } else e.rueda = Math.max(0, e.rueda - dt)
  }

  for (const c of e.cosas) {
    const k = COSAS[c.tipo]
    if (k?.anda && c.x < e.x + e.ancho) c.x += k.anda * dt
    if (!k) {
      if (toca(e, c)) recoger(e, c)
      else if (c.x < e.x - 60) {
        c.fuera = true
        // El que se pasa vuelve a salir pronto.
        if (c.tipo === 'rollo') e.rolloEn = e.x + velocidad(e) * 0.6
        else e.debeCayado = true
      }
    } else if (e.fase === 'corre' && !e.inmune && choca(e, c)) { caer(e, c); break }
    if (c.x < e.x - 320) c.fuera = true
  }
  if (e.cosas.some((c) => c.fuera)) e.cosas = e.cosas.filter((c) => !c.fuera)

  if (e.fase === 'corre' && e.espera) {
    e.espera = Math.max(0, e.espera - dt)
    if (!e.espera) siguiente(e)
  }
  if (e.fase === 'llega' && e.x >= e.casa && !e.y) { Object.assign(e, { fase: 'llego', t: 0, v: 0, rueda: 0 }); e.eventos.push('llego') }
  sembrar(e)
  return e
}
