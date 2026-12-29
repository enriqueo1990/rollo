import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Tarjeta from './Tarjeta.jsx'
import { Rulo } from './rulo.jsx'
import { trozos } from './lib/trozos.js'
import { hash } from './lib/azar.js'
import { aspecto, motivoPara } from './lib/aspecto.js'

const quieto = matchMedia('(prefers-reduced-motion: reduce)')
let contador = 0

// Añade a cada unidad lo que la tarjeta necesita. `base` cuenta tarjetas para que dos
// seguidas nunca compartan paleta, tampoco entre versículos distintos.
function preparar(unidades, vecina, antes) {
  const listas = unidades.map((u) => {
    const frases = u.texto ? [...(u.pregunta ? [u.pregunta.split(/\s+/)] : []), ...trozos(u.texto)] : [[]]
    return { ...u, uid: ++contador, frases, motivo: u.motivo ?? motivoPara(u.ref, u.texto), semilla: hash(u.ref ?? `${u.tipo}${contador}`) }
  })
  if (antes) {
    let base = vecina.base
    for (const u of [...listas].reverse()) u.base = base -= u.frases.length
  } else {
    let base = vecina ? vecina.base + vecina.frases.length : Math.floor(Math.random() * 1000)
    for (const u of listas) { u.base = base; base += u.frases.length }
  }
  return listas
}

export default function Rollo({ fuente, modo, letra, version, alCambiar, alCorazon, alSaltar, acciones, ref }) {
  const [unidades, setUnidades] = useState([])
  const [suya, setSuya] = useState(null) // la fuente de esas unidades
  const [pos, setPos] = useState({ u: 0, s: 0 })
  const [error, setError] = useState(false)
  const [tam, setTam] = useState({ W: innerWidth, H: innerHeight })
  const caja = useRef(null)
  const tarjetas = useRef(new Map())
  const off = useRef(0)
  const cuadro = useRef(0)
  const cargando = useRef(false)
  const vivo = useRef({})

  const pasos = useCallback((u) => (modo === 'revelar' ? u.frases.length : 1), [modo])

  const mover = useCallback((desde, n, lista = vivo.current.unidades) => {
    let { u, s } = desde
    for (let k = Math.abs(n); k > 0; k--) {
      if (n > 0) {
        if (s + 1 < pasos(lista[u])) s++
        else if (u + 1 < lista.length) { u++; s = 0 } else return null
      } else if (s > 0) s--
      else if (u > 0) { u--; s = pasos(lista[u]) - 1 } else return null
    }
    return { u, s }
  }, [pasos])

  vivo.current = { unidades, pos, tam, mover, fuente }

  // ── Carga ────────────────────────────────────────────────
  const iniciar = useCallback(() => {
    let activo = true
    setError(false)
    fuente.inicio().then(({ unidades: us, en }) => {
      if (!activo) return
      off.current = 0
      setUnidades(preparar(us))
      setSuya(fuente)
      setPos({ u: en, s: 0 })
    }, () => activo && setError(true))
    return () => { activo = false }
  }, [fuente])
  useEffect(iniciar, [iniciar])

  const [fallos, setFallos] = useState(0)
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    if (!unidades.length || cargando.current) return
    const falta = pos.u >= unidades.length - 4 ? 'despues' : pos.u <= 1 ? 'antes' : null
    if (!falta) return
    cargando.current = true
    fuente[falta]().then((us) => {
      setFallos(0)
      if (!us.length || vivo.current.fuente !== fuente) return
      if (falta === 'despues') setUnidades((l) => [...l, ...preparar(us, l.at(-1))])
      else {
        const nuevas = preparar(us, unidades[0], true)
        setUnidades((l) => [...nuevas, ...l])
        setPos((p) => ({ ...p, u: p.u + nuevas.length }))
      }
    }, () => setFallos((n) => n + 1)).finally(() => {
      cargando.current = false
      if (vivo.current.fuente !== fuente) setIntento((n) => n + 1)
    })
  }, [pos.u, unidades, fuente, intento])

  // Tras un corte se reintenta solo: al volver la conexión y, por si no avisa, cada pocos segundos.
  useEffect(() => {
    if (!fallos && !error) return
    const otra = () => (error ? iniciar() : setIntento((n) => n + 1))
    const t = setTimeout(otra, Math.min(3000 * Math.max(1, fallos), 15000))
    addEventListener('online', otra)
    return () => { clearTimeout(t); removeEventListener('online', otra) }
  }, [fallos, error, iniciar])

  // Al cambiar de modo, el paso actual puede dejar de existir.
  useEffect(() => { setPos((p) => (p.s ? { ...p, s: 0 } : p)) }, [modo])

  const actual = unidades[pos.u]
  // Mientras carga otra fuente sigue en pantalla la tarjeta de la anterior: esa no se avisa.
  useEffect(() => {
    if (actual && suya === fuente) alCambiar(actual, pos.s, aspecto(actual, pos.s).paleta)
  }, [actual, pos.s, alCambiar, suya, fuente])

  // ── Medidas ──────────────────────────────────────────────
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const { width: W, height: H } = e.contentRect
      if (W && H) setTam({ W, H })
    })
    ro.observe(caja.current)
    return () => ro.disconnect()
  }, [])

  // ── Pintado ──────────────────────────────────────────────
  // Las tarjetas se deslizan; mientras dos seguidas comparten versículo, su texto se
  // contradesplaza y queda clavado en pantalla: el papel pasa por detrás de las palabras.
  const pintar = useCallback(() => {
    const { tam: { H } } = vivo.current
    for (const [, t] of tarjetas.current) {
      const rel = t.k * H + off.current
      t.el.style.transform = `translate3d(0,${rel}px,0)`
      t.el.style.visibility = Math.abs(rel) < H ? 'visible' : 'hidden'
      // El paisaje llega y se va más despacio que el papel: se siente lejos. Solo baja, para no dejar hueco al pie.
      if (t.arte) t.arte.style.transform = quieto.matches ? 'none' : `translate3d(0,${Math.min(H, Math.abs(rel)) * 0.2}px,0)`
      const clavado = rel > 0 ? t.unidaPrevia : t.unidaSiguiente
      t.fijo.style.transform = clavado ? `translate3d(0,${-rel}px,0)` : 'none'
      const p = rel > 0 ? 1 - rel / H : 1
      const n = t.nuevas.length
      for (let i = 0; i < n; i++) {
        const q = Math.min(1, Math.max(0, ((p - 0.3) / 0.65) * (n + 1.5) - i))
        t.nuevas[i].style.opacity = quieto.matches ? 1 : q
      }
    }
  }, [])

  const registrar = useCallback((clave, datos) => {
    if (datos) tarjetas.current.set(clave, datos)
    else tarjetas.current.delete(clave)
  }, [])

  const visibles = useMemo(() => {
    if (!unidades.length) return []
    return [-2, -1, 0, 1, 2].flatMap((k) => {
      const q = mover(pos, k, unidades)
      return q ? [{ k, ...q, unidad: unidades[q.u] }] : []
    })
  }, [unidades, pos, mover])

  useLayoutEffect(pintar)

  // ── Movimiento ───────────────────────────────────────────
  const asentar = useCallback((velocidad = 0) => {
    cancelAnimationFrame(cuadro.current)
    if (quieto.matches) { off.current = 0; pintar(); return }
    // Resorte con amortiguación crítica: continúa la velocidad del dedo sin rebotar.
    const w = 0.0155
    const x0 = off.current
    const v0 = Math.max(-6, Math.min(6, velocidad))
    const t0 = performance.now()
    const paso = (ahora) => {
      const t = Math.max(0, ahora - t0)
      const x = (x0 + (v0 + w * x0) * t) * Math.exp(-w * t)
      off.current = x
      if (t > 60 && Math.abs(x) < 0.4) { off.current = 0; pintar(); return }
      pintar()
      cuadro.current = requestAnimationFrame(paso)
    }
    cuadro.current = requestAnimationFrame(paso)
  }, [pintar])

  const ir = useCallback((n, velocidad = 0) => {
    const { pos: p, tam: { H }, mover: m } = vivo.current
    const q = vivo.current.unidades.length ? m(p, n) : null
    if (q) {
      off.current = Math.max(-1.9 * H, Math.min(1.9 * H, off.current + n * H))
      vivo.current.pos = q
      setPos(q)
      navigator.vibrate?.(6)
    }
    asentar(velocidad)
  }, [asentar])

  // Al siguiente pasaje, sin pasar por las frases que faltan. Hacia atrás: al principio de este o al anterior.
  const saltar = useCallback((n) => {
    const { pos: p, tam: { H }, unidades: us } = vivo.current
    const u = n < 0 && p.s ? p.u : p.u + n
    if (!us[u]) { asentar(); return }
    off.current = n * H
    vivo.current.pos = { u, s: 0 }
    setPos({ u, s: 0 })
    navigator.vibrate?.(6)
    asentar()
    alSaltar?.()
  }, [asentar, alSaltar])

  // Mete tarjetas justo después de la que se está viendo.
  const intercalar = useCallback((us) => setUnidades((l) => {
    const i = vivo.current.pos.u + 1
    const antes = l.slice(0, i)
    const nuevas = preparar(us, antes.at(-1))
    let base = nuevas.at(-1).base + nuevas.at(-1).frases.length
    return [...antes, ...nuevas, ...l.slice(i).map((u) => { const v = { ...u, base }; base += u.frases.length; return v })]
  }), [])

  useImperativeHandle(ref, () => ({ ir, saltar, intercalar }), [ir, saltar, intercalar])

  useEffect(() => () => cancelAnimationFrame(cuadro.current), [])

  // Dedo o ratón
  const gesto = useRef(null)
  const toque = useRef({ t: 0 })
  const abajo = (e) => {
    if (e.button || !e.isPrimary) return
    gesto.current = { y: e.clientY, x: e.clientX, id: e.pointerId, base: off.current, mov: false, rastro: [[e.timeStamp, e.clientY]], boton: !!e.target.closest('button, a') }
    if (!gesto.current.boton) cancelAnimationFrame(cuadro.current)
  }
  const arrastrar = (e) => {
    const g = gesto.current
    if (!g || g.id !== e.pointerId) return
    const dy = e.clientY - g.y
    if (g.lado) return
    if (!g.mov) {
      const dx = Math.abs(e.clientX - g.x)
      if (dx > 14 && dx > Math.abs(dy) * 1.6) { g.lado = true; caja.current.setPointerCapture(e.pointerId); return }
      if (Math.abs(dy) < 6 || (dx > 8 && dx > Math.abs(dy))) return
      g.mov = true
      cancelAnimationFrame(cuadro.current)
      g.base = off.current
      g.y = e.clientY
      caja.current.setPointerCapture(e.pointerId)
      return
    }
    g.rastro.push([e.timeStamp, e.clientY])
    if (g.rastro.length > 6) g.rastro.shift()
    const { pos: p, mover: m, tam: { H }, unidades: us } = vivo.current
    let x = g.base + dy
    if (us.length && !m(p, x > 0 ? -1 : 1)) x *= 0.25 // no hay más: resiste
    off.current = Math.max(-H, Math.min(H, x))
    pintar()
  }
  const soltar = (e) => {
    const g = gesto.current
    if (!g || g.id !== e.pointerId) return
    gesto.current = null
    if (g.lado) {
      const dx = e.clientX - g.x
      if (e.type === 'pointerup' && Math.abs(dx) > 50) saltar(dx < 0 ? 1 : -1)
      else asentar()
      return
    }
    if (!g.mov) {
      if (g.boton) return
      if (off.current) asentar()
      if (e.type === 'pointerup') {
        const doble = e.timeStamp - toque.current.t < 320 && Math.hypot(e.clientX - toque.current.x, e.clientY - toque.current.y) < 40
        toque.current = doble ? { t: 0 } : { t: e.timeStamp, x: e.clientX, y: e.clientY }
        const u = vivo.current.unidades[vivo.current.pos.u]
        if (doble && u?.ref) alCorazon(u.ref, { x: e.clientX, y: e.clientY }, aspecto(u, vivo.current.pos.s))
      }
      return
    }
    const [t0, y0] = g.rastro[0]
    const [t1, y1] = g.rastro.at(-1)
    const v = e.timeStamp - t1 > 80 ? 0 : (y1 - y0) / Math.max(8, t1 - t0)
    const { H } = vivo.current.tam
    const x = off.current
    // Un impulso manda siempre, aunque la tarjeta anterior todavía esté llegando.
    if (e.type === 'pointercancel') asentar()
    else if (v < -0.3 || (x < -H * 0.22 && v < 0.3)) ir(1, v)
    else if (v > 0.3 || (x > H * 0.22 && v > -0.3)) ir(-1, v)
    else asentar(v)
  }

  // Rueda y trackpad: un gesto, una tarjeta, aunque la inercia siga mandando eventos.
  useEffect(() => {
    const el = caja.current
    let suma = 0
    let ultimo = 0
    let previo = 0
    let bloqueo = 0
    const rueda = (e) => {
      e.preventDefault()
      const d = e.deltaMode ? e.deltaY * 30 : e.deltaY
      const fuerza = Math.abs(d)
      const t = e.timeStamp
      const pausa = t - ultimo > 140
      const impulso = fuerza > previo * 1.4 + 6
      ultimo = t
      previo = fuerza
      if (pausa) suma = 0
      if (t < bloqueo || (bloqueo && !pausa && !impulso)) return
      bloqueo = 0
      suma += d
      if (Math.abs(suma) > 24) {
        ir(Math.sign(suma))
        suma = 0
        bloqueo = t + 260
      }
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  }, [ir])

  useEffect(() => {
    const tecla = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.target.closest?.('input, textarea') || (e.key === ' ' && e.target.closest?.('button'))) return
      const n = { ArrowDown: 1, PageDown: 1, j: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, k: -1 }[e.key]
      const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (n) { e.preventDefault(); ir(n) } else if (lado) { e.preventDefault(); saltar(lado) }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [ir, saltar])

  const leido = actual?.texto && (modo === 'revelar' ? actual.frases[pos.s].join(' ') : actual.frases.flat().join(' '))

  return (
    <div
      className="rollo" ref={caja}
      onPointerDown={abajo} onPointerMove={arrastrar} onPointerUp={soltar} onPointerCancel={soltar}
    >
      {error && (
        <div className="aviso">
          <p>No se pudo cargar el texto. Revisa tu conexión.</p>
          <button className="boton" onClick={iniciar}>Volver a intentar</button>
        </div>
      )}
      {visibles.map(({ k, u, s, unidad }) => (
        <Tarjeta
          key={`${unidad.uid}:${s}`} clave={`${unidad.uid}:${s}`}
          k={k} s={s} unidad={unidad} modo={modo} letra={letra} version={version} tam={tam}
          unidaPrevia={s > 0} unidaSiguiente={s < pasos(unidad) - 1}
          {...aspecto(unidad, s)}
          registrar={registrar} acciones={acciones}
        />
      ))}
      {fallos > 0 && pos.u >= unidades.length - 1 && <p className="sin-red" role="status"><Rulo ojos="dormida" medida={30} />Sin conexión. Seguimos apenas vuelva</p>}
      <p className="solo-lector" aria-live="polite">{leido}</p>
    </div>
  )
}
