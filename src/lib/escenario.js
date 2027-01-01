// El escenario de una historia: capas de papel ya dibujadas que se mueven según por dónde va la lectura.
// El tiempo `t` no son segundos: 0 es la portada, 1 el final de la primera parte, 2 el de la segunda…
// Al avanzar solo cambian transform y opacity, que el teléfono resuelve sin volver a dibujar.
import { H } from './trazos.js'

const CURVAS = {
  suave: (q) => q * q * (3 - 2 * q),
  recta: (q) => q,
  cae: (q) => q * q * q,
  llega: (q) => 1 - (1 - q) ** 3,
}

// Un valor puede ser un número, una función de t o una lista de claves [t, valor, curva con la que se llega].
export function valor(v, t) {
  if (typeof v === 'number') return v
  if (typeof v === 'function') return v(t)
  if (t <= v[0][0]) return v[0][1]
  for (let i = 1; i < v.length; i++) {
    const [t1, b, curva = 'suave'] = v[i]
    if (t < t1) {
      const [t0, a] = v[i - 1]
      return a + (b - a) * CURVAS[curva]((t - t0) / (t1 - t0))
    }
  }
  return v.at(-1)[1]
}

// En qué tiempo termina cada frase de una parte. Avanza con las letras leídas, pero cada versión corta y ordena el texto
// a su manera: los hitos [palabra, tiempo] fijan dónde está la escena al leer una frase, así la piedra pega en «frente» en todas.
const medidas = new WeakMap()
function finales(frases, hitos = []) {
  if (medidas.has(frases)) return medidas.get(frases)
  const largo = frases.map((f) => f.join(' ').length), total = largo.reduce((a, b) => a + b, 0)
  let suma = 0, desde = 0
  const leido = largo.map((n) => (suma += n) / total)
  const claves = [[0, 0]]
  for (const [palabra, t] of hitos) {
    const i = frases.findIndex((f, k) => k >= desde && palabra.test(f.join(' ')))
    if (i < 0 || i === frases.length - 1) continue
    if (claves.at(-1)[0] === leido[i]) claves.pop() // dos en la misma frase: vale el último
    claves.push([leido[i], t])
    desde = i
  }
  claves.push([1, 1])
  const r = leido.map((q) => {
    const k = Math.max(1, claves.findIndex(([l]) => l >= q - 1e-9)), [a, x] = claves[k - 1], [b, y] = claves[k]
    return x + (y - x) * Math.min(1, (q - a) / (b - a))
  })
  medidas.set(frases, r)
  return r
}

// Dónde queda la escena con cada tarjeta quieta.
export function tiempoDe(unidad, s, modo, hitos) {
  if (unidad.tipo === 'historia') return 0
  if (unidad.tipo === 'finHistoria' || modo !== 'revelar') return unidad.parte + 1
  return unidad.parte + finales(unidad.frases, hitos?.[unidad.parte])[s]
}

// Entre dos tarjetas, el tiempo va con el dedo. `en(k)` da el de la tarjeta a k lugares, o nada si no es de esta historia.
export function tiempoEntre(en, avance) {
  const k = Math.floor(avance)
  const a = en(k), b = en(k + 1)
  if (a === undefined || b === undefined) return a ?? b
  return a + (b - a) * (avance - k)
}

export const FUERA = 380
const SUELO = 300 // la cámara se acerca y se aleja desde acá
const canto = (l) => (Math.abs(l) < 0.3 ? (l < 0 ? -0.3 : 0.3) : l) // al darse vuelta, nunca queda de canto
const red = (n) => Math.round(n * 100) / 100

// armar recibe { ancho, foco }: el ancho visible y cuánto correr la mirada para que los botones no tapen la acción.
// Devuelve { cielo, cielos: [{ color, o }], camara: { x, z }, planos: [{ prof, capas, x, y }] }
// Un plano con x o y entra y sale entero, como en un libro de los que se arman al abrirlos; a FUERA de distancia no se pinta.
// capa: { x, y, g (giro), e (escala), lado, o, caja: [x, y, ancho, alto], dibujo, vive, hijos }. Su (0, 0) es el punto del que gira.
// `alPie`: en pantallas bajas los botones van en fila abajo; la escena sube para que no tapen a nadie.
// En teléfonos altos y angostos se achica hasta que entren ANCHO unidades: con menos, alguien quedaría cortado en el borde.
export const ANCHO = 540
// Y en los más bajos se achica todavía más: si no, un pasaje largo con letra muy grande terminaba sobre el dibujo.
const medidaDe = (alta, W, alPie) => ({ alto: Math.round(Math.min(alPie ? Math.min(alta * 0.37, Math.max(110, 134 + (alta - 480) * 0.86)) : alta * 0.42, (W * H) / ANCHO)), sube: alPie ? 46 : 0 })
// Lo que ocupa el dibujo desde abajo: el texto termina antes.
export const altoDeEscena = ({ W, H: alta }, alPie) => { const { alto, sube } = medidaDe(alta, W, alPie); return alto + sube }

export function montar(raiz, armar, { W, H: altoCaja }, alPie = false) {
  const { alto, sube } = medidaDe(altoCaja, W, alPie)
  const u = alto / H
  const ancho = W / u
  const { cielo, cielos = [], camara, planos } = armar({ ancho, foco: alPie || ancho >= 600 ? 0 : 34 })
  const frag = document.createDocumentFragment()
  raiz.style.background = cielo

  const fondos = cielos.map(({ color, o }) => {
    const d = document.createElement('div')
    d.className = 'esc-cielo'
    d.style.background = color
    frag.append(d)
    return [d, o]
  })

  const tope = (v) => (Array.isArray(v) ? Math.max(...v.map(([, n]) => n)) : typeof v === 'number' ? v : 1)
  const poner = (padre, capa, tam, movidas) => {
    const { caja, dibujo, hijos, vive, e = 1 } = capa
    tam *= tope(e)
    const nodo = document.createElement('div')
    nodo.className = 'esc-nodo'
    if (dibujo) {
      // Se dibuja al tamaño más grande que va a tener, para que nunca se vea borroso.
      const [x, y, w, h] = caja
      const m = capa.nitidez ?? (w > 600 ? 1 : tam)
      nodo.innerHTML = `<svg viewBox="${x} ${y} ${w} ${h}" width="${red(w * u * m)}" height="${red(h * u * m)}" style="left:${red(x * u * m)}px;top:${red(y * u * m)}px;transform-origin:${red(-x * u * m)}px ${red(-y * u * m)}px;${m === 1 ? '' : `scale:${red(1 / m)};`}"${vive ? ` data-vive="${vive}"` : ''}>${dibujo}</svg>`
    }
    hijos?.forEach((h) => poner(nodo, h, tam, movidas))
    padre.append(nodo)
    movidas.push([nodo, capa, '', -1]) // y lo último que se le puso: transform y opacidad
  }
  const capasDePlano = planos.map(({ prof, capas, x = 0, y = 0 }) => {
    const movidas = []
    const d = document.createElement('div')
    d.className = 'esc-nodo'
    d.style.cssText = `left:${W / 2}px;top:${altoCaja - alto - sube}px;transform-origin:0 ${red(SUELO * u)}px`
    capas.forEach((c) => poner(d, c, prof ? tope(camara.z) : 1, movidas))
    frag.append(d)
    return { d, prof, x, y, movidas }
  })
  raiz.replaceChildren(frag)

  const pintar = (t) => {
    for (const [d, o] of fondos) d.style.opacity = red(valor(o, t))
    const cx = valor(camara.x, t), z = valor(camara.z, t)
    for (const plano of capasDePlano) {
      const { d, prof } = plano, px = valor(plano.x, t), py = valor(plano.y, t)
      const fuera = py >= FUERA || Math.abs(px) >= ancho + FUERA
      if (fuera !== plano.fuera) { plano.fuera = fuera; d.style.visibility = fuera ? 'hidden' : '' }
      if (fuera) continue
      const zp = 1 - (1 - z) * Math.min(1, prof)
      d.style.transform = `translate3d(${red((px - cx * prof * zp) * u)}px,${red(py * u)}px,0) scale(${Math.round(zp * 1e4) / 1e4})`
      mover(plano.movidas, t)
    }
  }
  const mover = (movidas, t) => {
    for (const m of movidas) {
      const [nodo, { x = 0, y = 0, g = 0, e = 1, lado = 1, o = 1 }] = m
      const op = red(Math.max(0, Math.min(1, valor(o, t))))
      if (op !== m[3]) { m[3] = op; nodo.style.opacity = op; nodo.style.visibility = op ? '' : 'hidden' }
      if (!op) continue
      const es = valor(e, t), gi = valor(g, t)
      const tr = `translate3d(${red(valor(x, t) * u)}px,${red(valor(y, t) * u)}px,0)${gi ? ` rotate(${red(gi)}deg)` : ''}${es === 1 && lado === 1 ? '' : ` scale(${Math.round(es * canto(valor(lado, t)) * 1e4) / 1e4},${Math.round(es * 1e4) / 1e4})`}`
      if (tr !== m[2]) { m[2] = tr; nodo.style.transform = tr }
    }
  }
  return { pintar, capas: capasDePlano.reduce((n, p) => n + p.movidas.length, 0) }
}

const CAMBIO = 0.28
// Lleva la escena hasta donde va la lectura. Bajo el dedo lo sigue casi pegada; al soltar llega con calma,
// y nunca corre más que el ritmo de la escena (partes por segundo), así la acción se alcanza a ver.
// Si quedó más de una parte atrás, porque alguien pasa rápido, se apura.
// Volver va al doble, menos en los cambios de plano: ahí un paisaje entero cruza la pantalla y más rápido se ve como un salto.
export function conductor(pintar, quieto, ritmo = () => 0.5, cambios = []) {
  const velocidad = (t, vuelve) => (cambios.some(([a, b]) => t > a && t < b) ? Math.min(ritmo(t), CAMBIO) : ritmo(t) * (vuelve ? 2 : 1))
  let t, meta, dedo = false, cuadro = 0, antes = 0
  const paso = (ahora) => {
    const dt = Math.min(50, ahora - antes) / 1000
    antes = ahora
    const falta = meta - t
    if (Math.abs(falta) < 0.0008) { t = meta; cuadro = 0; pintar(t); return }
    const tope = dedo ? Infinity : velocidad(t, falta < 0) * Math.max(1, falta * falta * 2 - 1) * dt
    const corre = falta * (1 - Math.exp(-(dedo ? 28 : 8.5) * dt))
    t += Math.max(-tope, Math.min(tope, corre))
    pintar(t)
    cuadro = requestAnimationFrame(paso)
  }
  return {
    hacia(nueva, conDedo) {
      dedo = conDedo
      if (nueva === undefined || nueva === meta) return
      meta = nueva
      if (t === undefined || quieto()) { t = meta; pintar(t); return }
      if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(paso) }
    },
    poner(nueva) {
      if (nueva === undefined || nueva === t) return
      cancelAnimationFrame(cuadro)
      cuadro = 0
      t = meta = nueva
      pintar(t)
    },
    get t() { return t },
    parar() { cancelAnimationFrame(cuadro); cuadro = 0 },
  }
}
