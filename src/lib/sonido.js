// Los sonidos del festejo, hechos aquí mismo, sin archivos: campanitas como de marimba, con un
// poco de eco, que suben y terminan en un acorde. El navegador solo deja sonar después de un
// toque, así que se prepara con el primero.
let ctx, salida, reloj, listo = false, sostienen = 0
const esperan = new Set() // lo que quiere sonar apenas se pueda
const GESTOS = ['pointerdown', 'touchend', 'keydown']
// Dormido no ocupa el audio del teléfono: no corta la música ni deja el parlante «en uso».
const dormir = (ms) => { clearTimeout(reloj); reloj = setTimeout(() => { if (!sostienen) ctx?.suspend?.().catch(() => {}) }, ms) }
const preparar = () => {
  try {
    if (!ctx) {
      // «ambient»: se mezcla con la música que ya suena y respeta el modo silencio.
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch { /* no lo admite */ }
      ctx = new (window.AudioContext ?? window.webkitAudioContext)()
      const tope = ctx.createDynamicsCompressor() // que el acorde no sature
      tope.threshold.value = -14; tope.ratio.value = 4
      const eco = ctx.createDelay(), vuelta = ctx.createGain(), mojado = ctx.createGain()
      eco.delayTime.value = 0.13; vuelta.gain.value = 0.28; mojado.gain.value = 0.2
      salida = ctx.createGain()
      salida.connect(tope); salida.connect(eco); eco.connect(vuelta).connect(eco); eco.connect(mojado).connect(tope)
      tope.connect(ctx.destination)
    }
    if (listo) return
    // Basta despertarlo una vez dentro de un toque; después se puede despertar solo.
    Promise.resolve(ctx.resume()).then(() => {
      if (ctx.state !== 'running' || listo) return
      listo = true
      for (const e of GESTOS) window.removeEventListener(e, preparar)
      dormir(300)
      for (const f of esperan) f()
      esperan.clear()
    }, () => {})
  } catch { /* sin sonido */ }
}
if (typeof window !== 'undefined') for (const e of GESTOS) window.addEventListener(e, preparar, { passive: true })

// Una campanita: la nota y tres armónicos que se apagan cada vez más rápido.
const PARCIALES = [[1, 1, 1], [2, 0.42, 0.55], [3, 0.16, 0.3], [4.2, 0.07, 0.16]]
function campana(f, t, vol = 0.22, largo = 0.7) {
  for (const [k, fuerza, dura] of PARCIALES) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f * k
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol * fuerza, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + largo * dura)
    o.connect(g).connect(salida)
    o.start(t)
    o.stop(t + largo * dura + 0.02)
  }
}
// El «pop» del número cuando sube.
function pop(t) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(520, t)
  o.frequency.exponentialRampToValueAtTime(1500, t + 0.07)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.2, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
  o.connect(g).connect(salida)
  o.start(t)
  o.stop(t + 0.14)
}

// Para algo que suena largo, como la música de las historias: llama a hacer(ctx) cuando el navegador deja sonar
// y mantiene el audio despierto hasta que se suelta. soltar(ms): cuánto falta para que termine de apagarse.
export function conAudio(hacer) {
  let vivo = true
  sostienen++
  const dar = () => { if (vivo) Promise.resolve(ctx.resume()).then(() => { if (vivo && ctx.state === 'running') hacer(ctx) }, () => {}) }
  if (listo) dar()
  else esperan.add(dar)
  return (ms = 0) => {
    if (!vivo) return
    vivo = false
    esperan.delete(dar)
    sostienen--
    dormir(ms)
  }
}

const DO5 = 523.25, MI5 = 659.25, SOL5 = 783.99, DO6 = 1046.5, MI6 = 1318.51, SOL6 = 1567.98, DO7 = 2093
// [nota, cuándo, volumen, largo]
const MELODIAS = {
  capitulo: [[SOL5, 0], [DO6, 0.1, 0.24, 0.9]],
  racha: [[MI5, 0], [SOL5, 0.085], [DO6, 0.17], [MI6, 0.3, 0.16, 1.1], [SOL6, 0.3, 0.13, 1.1], [DO7, 0.3, 0.09, 1.2]],
  meta: [[DO5, 0], [MI5, 0.075], [SOL5, 0.15], [DO6, 0.225], [MI6, 0.36, 0.17, 1.2], [SOL6, 0.36, 0.14, 1.2], [DO7, 0.36, 0.1, 1.3], [SOL6, 0.62, 0.12, 0.8], [DO7, 0.74, 0.14, 1.6], [MI6, 0.74, 0.1, 1.6]],
}
export const SUBE_A = 0.78 // segundos: cuándo cambia el número, para que el «pop» caiga justo

// Las notas del juego: cada frase del salmo trae la que sigue de una misma melodía.
const CAMINO = [DO5, MI5, SOL5, DO6, SOL5, MI5, 587.33, SOL5, 880, DO6, 880, SOL5]
const cuandoSuene = (hacer) => {
  if (!ctx) return
  const ya = () => { if (ctx.state === 'running') hacer(ctx.currentTime + 0.01) }
  if (ctx.state === 'running') ya()
  else Promise.resolve(ctx.resume()).then(ya, () => {})
  dormir(4000)
}
export const nota = (n) => cuandoSuene((t) => { const f = CAMINO[(n - 1) % CAMINO.length]; campana(f, t, 0.2, 0.8); campana(f * 1.5, t + 0.07, 0.07, 0.6) })
// Un toquecito de madera: saltar (1), dar la vuelta en el aire (más agudo) o tropezar (más grave).
export const toque = (k = 1) => cuandoSuene((t) => {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'triangle'
  o.frequency.setValueAtTime(300 * k, t)
  o.frequency.exponentialRampToValueAtTime((k < 1 ? 160 : 520) * k, t + 0.09)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(k < 1 ? 0.2 : 0.06, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + (k < 1 ? 0.3 : 0.11))
  o.connect(g).connect(salida)
  o.start(t)
  o.stop(t + 0.32)
})

export function sonar(tipo) {
  if (!ctx) return false
  const tocar = () => {
    if (ctx.state !== 'running') return
    const t0 = ctx.currentTime + 0.03
    for (const [f, t, vol, largo] of MELODIAS[tipo]) campana(f, t0 + t, vol, largo)
    if (tipo !== 'capitulo') pop(t0 + SUBE_A)
  }
  if (ctx.state === 'running') tocar()
  else Promise.resolve(ctx.resume()).then(tocar, () => {})
  dormir(4000)
  return true
}
