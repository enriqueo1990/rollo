// Los sonidos del festejo, hechos aquí mismo: unas notas cortas, sin archivos.
// El navegador solo deja sonar después de un toque, así que se prepara con el primero.
let ctx
const preparar = () => {
  try {
    ctx ??= new (window.AudioContext ?? window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* sin sonido */ }
}
if (typeof window !== 'undefined') for (const e of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(e, preparar, { passive: true })

const NOTAS = { capitulo: [523.25, 783.99], racha: [523.25, 659.25, 783.99, 1046.5], meta: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] }

export function sonar(tipo) {
  if (!ctx || ctx.state !== 'running') return
  const ahora = ctx.currentTime + 0.02
  NOTAS[tipo].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ahora + i * 0.09
    o.type = 'triangle'
    o.frequency.value = f
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.16, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.45)
  })
}
