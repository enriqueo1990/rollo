// Deslizar hacia abajo cierra un panel, como en cualquier app. Si su contenido se puede subir, primero se sube.
// Con algo ya escrito no se cierra así: se perdería por un gesto sin querer.
import { useEffect } from 'react'

const CAMPO = 'textarea, select, input:not([type=radio]):not([type=checkbox])'

export function useBajar(el) {
  useEffect(() => {
    const d = el.current
    let g = null
    let escrito = false
    const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
    const ir = (desde, hasta, listo) => {
      const a = d.animate([{ transform: `translateY(${desde}px)` }, { transform: `translateY(${hasta}px)` }], { duration: quieto() ? 0 : 180, easing: 'cubic-bezier(.2, .85, .25, 1)', fill: 'forwards' })
      a.onfinish = () => { d.style.transform = ''; listo?.(); a.cancel() }
    }
    const subido = (x) => { for (let n = x; n && n !== d; n = n.parentElement) if (n.scrollTop > 0) return false; return true }
    const abajo = (e) => {
      g = null
      if (escrito || e.touches.length > 1 || e.target.closest(`${CAMPO}, .recorte`) || matchMedia('(min-width: 700px)').matches) return
      const { clientX: x, clientY: y } = e.touches[0]
      g = { x, y, t: e.timeStamp, avance: 0, sirve: subido(e.target) }
    }
    const mover = (e) => {
      if (!g) return
      if (e.touches.length > 1) { if (g.corre) ir(g.avance, 0); g = null; return }
      const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y
      if (!g.corre) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        if (!g.sirve || dy <= Math.abs(dx) || !e.cancelable) { g = null; return }
        g.corre = true
      }
      e.preventDefault()
      g.avance = Math.max(0, dy)
      d.style.transform = `translateY(${g.avance}px)`
    }
    const soltar = (e) => {
      const s = g
      g = null
      if (!s?.corre) return
      const cierra = e.type === 'touchend' && (s.avance > Math.min(140, d.clientHeight * .4) || (s.avance > 40 && s.avance / (e.timeStamp - s.t) > .5))
      if (cierra) ir(s.avance, d.clientHeight, () => d.close())
      else ir(s.avance, 0)
    }
    const escribir = (e) => { if (e.target.matches(CAMPO)) escrito = true }
    d.addEventListener('touchstart', abajo, { passive: true })
    d.addEventListener('touchmove', mover, { passive: false })
    d.addEventListener('touchend', soltar)
    d.addEventListener('touchcancel', soltar)
    d.addEventListener('input', escribir)
    return () => {
      d.removeEventListener('touchstart', abajo)
      d.removeEventListener('touchmove', mover)
      d.removeEventListener('touchend', soltar)
      d.removeEventListener('touchcancel', soltar)
      d.removeEventListener('input', escribir)
    }
  }, [])
}
