// Piezas de movimiento que comparten los paneles, las historias y los botones.
export const CURVA = 'cubic-bezier(.2, .85, .25, 1)'
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// El fondo oscuro de un diálogo. `seguir` lo aclara al paso del dedo: es una animación quieta que se adelanta a mano.
export function velo(d) {
  let a = null
  const poner = (cuadros, opciones) => {
    const antes = a
    try { a = d.animate({ opacity: cuadros }, { fill: 'forwards', pseudoElement: '::backdrop', easing: 'linear', ...opciones }) } catch { a = null }
    antes?.cancel()
    return a
  }
  return {
    // avance: de 0 (puesto) a 1 (se fue).
    seguir(avance) {
      if (!a || a.playState !== 'paused') poner([1, 0], { duration: 1000 })?.pause()
      if (a) a.currentTime = Math.max(0, Math.min(1, avance)) * 1000
    },
    // El último cuadro queda puesto: quien cierra el diálogo no ve volver el fondo.
    ir(desde, hasta, duration) {
      const suya = poner([desde, hasta], { duration: quieto() ? 0 : duration, easing: CURVA })
      if (suya && hasta === 1) suya.onfinish = () => { suya.cancel(); if (a === suya) a = null }
    },
  }
}

// Dónde fue el último toque: de ahí sale lo que se abre.
let toque = null
globalThis.addEventListener?.('click', (e) => {
  const r = e.target.closest?.('button, a, .captura')?.getBoundingClientRect()
  toque = r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, t: performance.now() } : null
}, true)
export const ultimoToque = () => (toque && performance.now() - toque.t < 1200 ? toque : null)

// Un corazón o un marcador que se acaba de llenar.
export function saltito(el) {
  if (el && !quieto()) el.animate([{ scale: .6 }, { scale: 1.28, offset: .45 }, { scale: 1 }], { duration: 340, easing: 'ease-out' })
}
