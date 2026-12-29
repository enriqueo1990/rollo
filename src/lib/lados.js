// Moverse de lado por la app con el dedo: de un chat a Mensajes, entre las secciones de Explorar y entre pestañas.
// La pantalla sigue al dedo y se ve la que viene. En las tarjetas de Inicio, de lado sigue pasando de pasaje:
// desde ahí se sale por el borde derecho.
import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CURVA, quieto } from './movimiento.js'

const BORDE = 24
const poner = (el, x) => { if (el) el.style.transform = x === null ? '' : `translateX(${x}px)` }

// Hacia dónde lleva cada lado. n: 1 es deslizar a la izquierda (lo siguiente); -1, a la derecha (lo anterior).
export function destino({ vista, con, seccion, buscando }, n, vistas, secciones) {
  if (vista === 'mensajes' && con) return n < 0 ? { tipo: 'chat' } : null
  if (vista === 'explorar' && !buscando) {
    const otra = secciones[secciones.indexOf(seccion) + n]
    if (otra) return { tipo: 'seccion', id: otra }
  }
  const id = vistas[vistas.indexOf(vista) + n]
  return id ? { tipo: 'vista', id } : null
}

export const alcanza = (dx, ancho, ms) => Math.abs(dx) > ancho * .33 || (Math.abs(dx) > 30 && Math.abs(dx) / Math.max(ms, 1) > .4)

function correDeLado(t, tope) {
  for (let e = t; e && e !== tope; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX) && !e.matches('.pantalla')) return true
  return false
}

export function useLados({ vistas, secciones, estado, ir }) {
  const app = useRef(null)
  const g = useRef({})
  const [vecina, setVecina] = useState(null)
  const vivo = useRef(estado)
  vivo.current = estado
  const buscar = (q) => app.current.querySelector(q)

  // Con un toque también se ve de qué lado viene lo nuevo.
  const antes = useRef(estado)
  useLayoutEffect(() => {
    const a = antes.current
    antes.current = estado
    if (g.current.deslizo) { g.current.deslizo = false; return }
    if (quieto()) return
    const cambio = a.vista !== estado.vista ? [vistas, a.vista, estado.vista, `[data-vista=${estado.vista}]`]
      : a.seccion !== estado.seccion && estado.vista === 'explorar' ? [secciones, a.seccion, estado.seccion, '.seccion'] : null
    if (!cambio) return
    const [lista, de, a2, q] = cambio
    // Lo anterior ya no está: desde opacidad 0, el primer cuadro sería blanco.
    buscar(q)?.animate([{ transform: `translateX(${lista.indexOf(a2) > lista.indexOf(de) ? 36 : -36}px)`, opacity: a2 === 'inicio' ? 1 : .6 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: CURVA })
  }, [estado.vista, estado.seccion])

  // Lleva lo que se arrastra hasta x; las otras capas lo acompañan.
  const pintar = (x) => {
    const s = g.current, W = s.ancho
    poner(s.el, x)
    if (s.a?.tipo === 'chat') poner(s.otra, -(W - x) * .25)
    else if (s.a?.tipo === 'vista') poner(s.otra, s.a.id === 'inicio' ? 0 : x + s.n * W)
  }
  const llevar = (de, hasta, listo) => {
    const s = g.current
    s.pasando = true
    // Sigue a la velocidad que traía el dedo: la curva empieza con esa misma pendiente.
    const falta = Math.abs(hasta - de), v = Math.max(0, (s.v ?? 0) * Math.sign(hasta - de))
    const t0 = performance.now(), dura = quieto() ? 0 : v > .2 ? Math.max(130, Math.min(300, 3 * falta / v)) : 160 + 130 * Math.min(1, falta / s.ancho)
    const paso = (t) => {
      const p = dura ? Math.max(0, Math.min(1, (t - t0) / dura)) : 1
      pintar(de + (hasta - de) * (1 - (1 - p) ** 3))
      if (p < 1) return requestAnimationFrame(paso)
      listo?.()
      poner(s.el, null)
      poner(s.otra, null)
      Object.assign(s, { pasando: false, el: null, otra: null, a: null })
      setVecina(null)
    }
    requestAnimationFrame(paso)
  }
  const cambiar = (a) => { g.current.deslizo = a.tipo !== 'chat'; flushSync(() => ir(a)) }

  // Volver con el botón se ve igual que volver con el dedo.
  const volver = () => {
    const s = g.current
    if (s.pasando) return
    Object.assign(s, { id: null, n: -1, v: 0, ancho: app.current.clientWidth, a: { tipo: 'chat' }, el: buscar('.chat'), otra: buscar('.tras-chat') })
    llevar(0, s.ancho, () => cambiar({ tipo: 'chat' }))
  }

  const preparar = (s, n) => {
    if (s.a?.tipo === 'vista') poner(s.otra, null)
    s.n = n
    s.a = destino(vivo.current, n, vistas, secciones)
    if (s.a?.tipo === 'vista') flushSync(() => setVecina(s.a.id))
    const nuevo = s.a?.tipo === 'chat' ? buscar('.chat') : s.a?.tipo === 'seccion' ? buscar('.seccion') : buscar(`[data-vista=${vivo.current.vista}]`)
    if (s.el && s.el !== nuevo) poner(s.el, null)
    s.el = nuevo
    s.otra = s.a?.tipo === 'chat' ? buscar('.tras-chat') : s.a?.tipo === 'vista' ? buscar(`[data-vista=${s.a.id}]`) : null
  }

  const soltar = (e) => {
    const s = g.current
    if (s.id !== e.pointerId) return
    s.id = null
    if (!s.corre) return
    if (e.timeStamp - s.tu > 80) s.v = 0
    if (e.type !== 'pointerup' || !s.a || !alcanza(s.dx, s.ancho, e.timeStamp - s.t)) return llevar(s.x1, 0)
    const { a } = s, fuera = -s.n * s.ancho
    if (a.tipo !== 'seccion') return llevar(s.x1, fuera, () => cambiar(a))
    const { el } = s
    llevar(s.x1, fuera, () => {
      cambiar(a)
      if (!quieto()) el.animate([{ transform: `translateX(${-fuera}px)` }, { transform: 'none' }], { duration: 220, easing: CURVA })
    })
  }
  const gestos = {
    onPointerDownCapture: (e) => {
      const s = g.current
      if (s.id != null && !e.isPrimary) return
      s.corre = false
      s.id = null
      if (s.pasando || !e.isPrimary || e.pointerType === 'mouse' || e.target.closest('dialog, .nav, input, textarea')) return
      const { vista } = vivo.current
      const alBorde = vista === 'inicio' ? e.clientX > innerWidth - BORDE : e.clientX < BORDE
      if (vista === 'inicio' && !alBorde) return
      if (!alBorde) {
        // El mensaje de la otra persona se desliza hacia este mismo lado para responderlo.
        if (e.target.closest('.hilo li:not([data-mio]) .globo') || correDeLado(e.target, app.current)) return
      } else if (vista === 'inicio' ? !e.target.closest('button, a') : e.target.closest('.globo')) e.stopPropagation()
      Object.assign(s, { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, x1: 0, n: 0, a: null, v: 0, tu: e.timeStamp })
    },
    onPointerMoveCapture: (e) => {
      const s = g.current
      if (s.id !== e.pointerId) return
      const dx = e.clientX - s.x, dy = e.clientY - s.y
      if (!s.corre) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s.id = null; return }
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4) return
        // Un globo propio se desliza a la izquierda para responderlo.
        if (dx < 0 && e.target.closest('.globo')) { s.id = null; return }
        s.corre = true
        s.ancho = app.current.clientWidth
        document.activeElement?.closest('.pantalla')?.contains(e.target) && document.activeElement.blur()
        app.current.setPointerCapture(e.pointerId)
      }
      const n = dx < 0 ? 1 : -1
      if (n !== s.n) preparar(s, n)
      const dt = e.timeStamp - s.tu
      if (dt > 0) { s.v = .6 * (dx - s.dx) / dt + .4 * s.v; s.tu = e.timeStamp }
      s.dx = dx
      s.x1 = s.a ? dx : dx / 5 // no hay nada de ese lado: resiste
      pintar(s.x1)
    },
    onPointerUpCapture: soltar,
    onPointerCancelCapture: soltar,
    // Soltar después de deslizar no es un toque.
    onClickCapture: (e) => { if (e.detail && g.current.corre) { g.current.corre = false; e.stopPropagation(); e.preventDefault() } },
  }
  return { app, vecina, volver, gestos }
}
