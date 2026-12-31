// La música de fondo de las historias, hecha aquí mismo, sin archivos: no pesa, suena sin conexión y cambia con lo que se lee.
// Qué toca está en escenas/musica.js. Va baja y sin agudos fuertes, para que se pueda leer en voz alta encima.
import { CLIMAS, PARTITURA, climaEn } from '../escenas/musica.js'
import { azar, hash } from './azar.js'
import { conAudio } from './sonido.js'

const ESCALA = [0, 2, 4, 5, 7, 9, 11]
export const semitonos = (grado) => 12 * Math.floor(grado / 7) + ESCALA[((grado % 7) + 7) % 7]
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)

// Las notas de un compás: [{ i: instrumento, m: nota MIDI, t: pulso, d: pulsos que dura, v: fuerza }]. n: qué compás es; los dos primeros (-2 y -1) no llevan canto.
export function compas({ tono, voz, cuerda }, clima, n) {
  const c = CLIMAS[clima], largo = c.acordes.length, b = ((n % largo) + largo) % largo
  const raiz = c.acordes[b], tres = [raiz, raiz + 2, raiz + 4], notas = []
  for (const g of tres) notas.push({ i: 'colchon', m: tono + semitonos(g % 7), t: 0, d: c.pulsos, v: c.colchon })
  for (const [k, t, v] of c.cuerda) notas.push({ i: cuerda, m: tono - 12 + semitonos(tres[k % 3] + 7 * Math.floor(k / 3)), t, d: 2, v })
  const grave = semitonos(raiz)
  for (const [t, v] of c.bajo ?? []) notas.push({ i: 'bajo', m: tono - 12 + grave - (grave > 5 ? 12 : 0), t, d: 1.6, v })
  for (const [t, v] of c.tambor ?? []) notas.push({ i: 'tambor', m: 0, t, d: 1, v })
  // El canto va una vuelta sí y una no: es una base, no una canción.
  if (c.canto && n >= 0 && Math.floor(n / largo) % 2 === 0) {
    const alto = tono + (c.grave || tono > 60 ? 0 : 12)
    let t = 0
    for (const [g, d] of c.canto[b]) { if (g !== null) notas.push({ i: voz, m: alto + semitonos(g), t, d, v: 0.7 }); t += d }
  }
  return notas
}

// ── Los instrumentos ───────────────────────────────────────
// Las cuerdas se dibujan una sola vez, punto por punto, y después se tocan más rápido o más lento: al teléfono no le cuesta nada.
// [veces la nota, fuerza, cuánto dura]
const TIMBRES = {
  arpa: { largo: 2.8, bases: [48, 60, 72], voces: Array.from({ length: 9 }, (_, i) => [(i + 1) * (1 + 0.0002 * i * i), (i + 1) ** -1.7 * (i % 2 ? 0.8 : 1), 1.1 / (1 + i * 0.55)]) },
  caja: { largo: 1.6, bases: [48, 60, 72], voces: [[1, 1, 0.55], [2, 0.22, 0.3], [3.01, 0.16, 0.16], [5.4, 0.08, 0.06]] },
  campana: { largo: 2.4, bases: [72, 84], voces: [[1, 1, 0.8], [2, 0.2, 0.5], [4.02, 0.12, 0.22]] },
}
const HZ = 24000
const dibujos = new Map()
export function dibujarNota(tipo, base) {
  const { largo, voces } = TIMBRES[tipo], n = Math.round(largo * HZ), d = new Float32Array(n)
  for (const [k, fuerza, dura] of voces) {
    const w = (2 * Math.PI * hz(base) * k) / HZ
    if (w > 2.6) continue
    // Un seno sin llamar a Math.sin en cada punto.
    const c = 2 * Math.cos(w), baja = Math.exp(-1 / (dura * HZ))
    let a = 0, b = Math.sin(w), f = fuerza
    for (let i = 0; i < n; i++) { d[i] += a * f; const s = c * b - a; a = b; b = s; f *= baja }
  }
  const entra = HZ * 0.004, sale = HZ * 0.3
  for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / entra, (n - 1 - i) / sale) * 0.5
  return d
}
// De a una y con respiro, para no trabar la animación.
export async function afinar(ctx, { cuerda, voz }) {
  for (const tipo of new Set([cuerda, voz])) for (const base of TIMBRES[tipo]?.bases ?? []) {
    const clave = tipo + base
    if (dibujos.has(clave)) continue
    const b = ctx.createBuffer(1, Math.round(TIMBRES[tipo].largo * HZ), HZ)
    b.copyToChannel(dibujarNota(tipo, base), 0)
    dibujos.set(clave, b)
    await new Promise((r) => setTimeout(r, 12))
  }
}

// Una sala: ruido que se apaga, cada vez más opaco.
function sala(ctx) {
  const n = Math.round(ctx.sampleRate * 2.2), b = ctx.createBuffer(2, n, ctx.sampleRate), r = azar(7)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    let p = 0
    for (let i = 0; i < n; i++) { const q = i / n; p += (r() * 2 - 1 - p) * (0.5 - 0.42 * q); d[i] = p * (1 - q) ** 2 * Math.exp(-3.2 * q) * Math.min(1, i / 400) }
  }
  return b
}

// Cuánto de cada uno, y cuánto va a la sala.
const MEZCLA = { arpa: [0.34, 0.3], caja: [0.36, 0.3], campana: [0.17, 0.5], flauta: [0.085, 0.5], colchon: [0.03, 0.35], bajo: [0.2, 0.05], tambor: [0.3, 0.12] }
const NIVEL = 0.6

const TOCAR = {
  cuerda(ctx, sale, tipo, { m, v }, t) {
    const base = TIMBRES[tipo].bases.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a))
    const s = ctx.createBufferSource(), g = ctx.createGain()
    s.buffer = dibujos.get(tipo + base)
    if (!s.buffer) return
    s.playbackRate.value = hz(m) / hz(base)
    g.gain.value = v
    s.connect(g).connect(sale)
    s.start(t)
  },
  flauta(ctx, sale, { m, v }, t, dura) {
    const g = ctx.createGain(), vibra = ctx.createOscillator(), cuanto = ctx.createGain()
    vibra.frequency.value = 4.7
    cuanto.gain.setValueAtTime(0, t); cuanto.gain.linearRampToValueAtTime(hz(m) * 0.004, t + Math.min(0.9, dura))
    vibra.connect(cuanto)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + 0.09)
    g.gain.setValueAtTime(v, t + Math.max(0.1, dura - 0.12))
    g.gain.linearRampToValueAtTime(0, t + dura + 0.12)
    for (const [k, f] of [[1, 1], [2, 0.16], [3, 0.05]]) {
      const o = ctx.createOscillator(), h = ctx.createGain()
      o.frequency.value = hz(m) * k; h.gain.value = f
      cuanto.connect(o.frequency)
      o.connect(h).connect(g); o.start(t); o.stop(t + dura + 0.15)
    }
    vibra.start(t); vibra.stop(t + dura + 0.15)
    g.connect(sale)
  },
  colchon(ctx, sale, { m, v }, t, dura, brillo) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), entra = Math.min(1.3, dura * 0.4)
    f.type = 'lowpass'; f.frequency.value = 380 + brillo * 900; f.Q.value = 0.2
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + entra)
    g.gain.setValueAtTime(v, t + dura - 0.1); g.gain.linearRampToValueAtTime(0, t + dura + entra)
    for (const d of [-6, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dura + entra + 0.05) }
    f.connect(g).connect(sale)
  },
  bajo(ctx, sale, { m, v }, t, dura) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.setTargetAtTime(0, t + 0.05, dura * 0.35)
    for (const [tipo, k, f] of [['sine', 1, 1], ['triangle', 2, 0.22]]) { const o = ctx.createOscillator(), h = ctx.createGain(); o.type = tipo; o.frequency.value = hz(m) * k; h.gain.value = f; o.connect(h).connect(g); o.start(t); o.stop(t + dura * 2.6) }
    g.connect(sale)
  },
  tambor(ctx, sale, { v }, t) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.12)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.setTargetAtTime(0, t + 0.02, 0.13)
    o.connect(g).connect(sale); o.start(t); o.stop(t + 0.9)
  },
}

// Toca una historia en un contexto de audio. avanzar(ahora, momento) se llama seguido y deja escrito el medio segundo que viene.
export function crearMusica(ctx, id) {
  const p = PARTITURA[id], r = azar(hash(id))
  const salida = ctx.createGain(), tapa = ctx.createBiquadFilter(), tope = ctx.createDynamicsCompressor(), eco = ctx.createConvolver()
  tapa.type = 'lowpass'; tapa.frequency.value = 4200; tapa.Q.value = 0.1
  tope.threshold.value = -16; tope.ratio.value = 3; tope.attack.value = 0.01; tope.release.value = 0.3
  eco.buffer = sala(ctx)
  salida.connect(tapa); eco.connect(tapa); tapa.connect(tope)
  const final = ctx.createGain()
  tope.connect(final).connect(ctx.destination)
  let fase, pide, desde = 0

  const abrir = (clima, t, n) => {
    const seco = ctx.createGain(), mojado = ctx.createGain()
    seco.connect(salida); mojado.connect(eco)
    const canales = {}
    const canal = (i) => (canales[i] ??= (() => {
      const [nivel, sala] = MEZCLA[i], g = ctx.createGain(), e = ctx.createGain()
      g.gain.value = nivel; e.gain.value = sala
      g.connect(seco); g.connect(e).connect(mojado)
      return g
    })())
    return { clima, t0: t, prox: t, n, seco, mojado, canal, pulso: 60 / CLIMAS[clima].bpm }
  }
  const cerrar = ({ seco, mojado }, t, tarda) => {
    for (const g of [seco, mojado]) { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + tarda) }
    if (ctx.close && ctx.startRendering === undefined) setTimeout(() => { seco.disconnect(); mojado.disconnect() }, (t - ctx.currentTime + tarda + 0.3) * 1000)
  }
  return {
    get clima() { return fase?.clima },
    avanzar(ahora, momento) {
      const clima = climaEn(id, momento)
      if (!fase) {
        final.gain.setValueAtTime(0, ahora); final.gain.linearRampToValueAtTime(NIVEL, ahora + 1.6)
        fase = abrir(clima, ahora + 0.08, -2)
      } else if (clima === fase.clima) pide = undefined
      else if (pide !== clima) { pide = clima; desde = ahora }
      // Si pasa rápido por varios, espera a que se quede en uno. Entra en el pulso que viene, para no tropezar.
      else if (ahora - desde > 0.25) {
        const t = fase.t0 + Math.ceil((ahora + 0.1 - fase.t0) / fase.pulso) * fase.pulso
        cerrar(fase, t, 1.4)
        fase = abrir(clima, t, 0)
        pide = undefined
      }
      if (fase.prox < ahora - 0.05) fase.prox = ahora + 0.05 // el teléfono estuvo ocupado: sigue desde acá
      while (fase.prox < ahora + 0.5) {
        const c = CLIMAS[fase.clima], { pulso } = fase
        for (const q of compas(p, fase.clima, fase.n)) {
          // Nadie toca como un reloj.
          const t = fase.prox + q.t * pulso + (q.i === 'colchon' || q.i === 'tambor' ? 0 : r() * 0.014), nota = { ...q, v: q.v * (0.88 + r() * 0.24) }
          const sale = fase.canal(q.i)
          if (TIMBRES[q.i]) TOCAR.cuerda(ctx, sale, q.i, nota, t)
          else TOCAR[q.i](ctx, sale, nota, t, q.d * pulso, c.brillo)
        }
        fase.prox += c.pulsos * pulso
        fase.n++
      }
    },
    callar(ahora, tarda = 0.9) {
      final.gain.cancelScheduledValues(ahora); final.gain.setValueAtTime(final.gain.value, ahora); final.gain.linearRampToValueAtTime(0, ahora + tarda)
      setTimeout(() => final.disconnect(), tarda * 1000 + 200)
    },
  }
}

// Empieza la música de una historia. donde() dice en qué momento va la escena. Devuelve cómo callarla.
export function tocar(id, donde) {
  let musica, reloj, ctx, fin = false
  const soltar = conAudio(async (c) => {
    if (musica || fin) return
    await afinar(c, PARTITURA[id])
    if (fin) return
    ctx = c
    musica = crearMusica(c, id)
    const paso = () => { if (c.state === 'running') musica.avanzar(c.currentTime, donde()) }
    paso()
    reloj = setInterval(paso, 90)
  })
  // Con la app escondida no suena.
  const ver = () => { Promise.resolve(document.hidden ? ctx?.suspend() : ctx?.resume()).catch(() => {}) }
  document.addEventListener('visibilitychange', ver)
  return () => {
    fin = true
    clearInterval(reloj)
    document.removeEventListener('visibilitychange', ver)
    musica?.callar(ctx.currentTime)
    soltar(1500)
  }
}
