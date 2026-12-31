import { useEffect, useRef, useState } from 'react'
import { CITA } from './datos/citas.js'
import { HISTORIA } from './datos/historias.js'
import { ESCENAS } from './escenas/lista.js'
import { PALETAS } from './lib/paletas.js'
import { textoDe, VERSIONES } from './lib/biblia.js'
import { deReceta } from './lib/aspecto.js'
import { FORMATOS, dibujarLamina, rotulos } from './lib/lamina.js'
import { useGuardado } from './lib/guardado.js'
import { tituloDe } from './lib/ref.js'

// La tarjeta tal como la veía quien la envió, dibujada aquí con su receta.
const dibujos = new Map()
const listos = new Map() // los que ya terminaron, para mostrarlos sin pasar por el vacío
// Se dibuja al tamaño en que se ve, no al de compartir: tarda mucho menos y se ve igual.
const ANCHO = 260 // la más ancha del chat y del perfil, en puntos
// La historia que se cita en el chat: la misma tarjeta, dibujada al tamaño de una miniatura.
const CHICA = 'historia-chica'
const formaDe = (formato) => (formato === CHICA ? 'historia' : formato)
const escalaDe = (formato) => formato === CHICA ? Math.min(1, (Math.max(2, devicePixelRatio) * 96) / FORMATOS.historia.W) : Math.min(1, (devicePixelRatio * (formato === 'historia' ? innerHeight / FORMATOS.historia.H : ANCHO / FORMATOS[formato].W)))
// Se dibujan de a una y en los ratos libres, para no trabar el desplazamiento. Va primero la última que se pidió.
const pila = []
let dibujando = false
const rato = () => new Promise((r) => (globalThis.requestIdleCallback ? requestIdleCallback(r, { timeout: 800 }) : setTimeout(r, 0)))

async function vaciar() {
  if (dibujando) return
  dibujando = true
  while (pila.length) {
    await rato()
    await pila.pop().hacer()
  }
  dibujando = false
}
const enTurno = (clave, pintar) => new Promise((ok, mal) => {
  pila.push({ clave, hacer: () => pintar().then(ok, mal) })
  vaciar()
})

function versionDe(receta, propia) {
  const enviada = receta?.split('.')[3]
  return Object.hasOwn(VERSIONES, enviada ?? '') ? enviada : propia
}
const claveDe = (refe, receta, propia, formato) => `${refe}|${receta ?? versionDe(receta, propia)}|${formato}`

function dibujo(refe, receta, propia, formato) {
  const version = versionDe(receta, propia)
  const clave = claveDe(refe, receta, propia, formato)
  const espera = pila.findIndex((x) => x.clave === clave)
  if (espera >= 0) pila.push(...pila.splice(espera, 1))
  if (!dibujos.has(clave)) {
    const p = (async () => {
      const texto = CITA[refe]?.texto ?? await textoDe(version, refe)
      if (!texto) throw new Error('Sin texto')
      const pintar = () => dibujarLamina({ texto, ...rotulos(refe, version), ...deReceta(refe, receta, texto), marca: false }, formaDe(formato), escalaDe(formato))
      const d = { texto, url: URL.createObjectURL(await enTurno(clave, pintar)) }
      listos.set(clave, d)
      return d
    })()
    p.catch(() => dibujos.delete(clave))
    dibujos.set(clave, p)
  }
  return dibujos.get(clave)
}

// Adelanta un dibujo que seguramente se va a pedir.
export const adelantar = (refe, receta, propia, formato) => { dibujo(refe, receta, propia, formato).catch(() => {}) }

// Una historia entera, con la portada que tiene en Explorar.
export function PortadaHistoria({ id, abrir }) {
  const Caja = abrir ? 'button' : 'div', p = PALETAS[ESCENAS[id].color]
  return (
    <Caja className="captura de-historia" style={{ background: p.campo, color: p.tinta }} onClick={abrir}>
      <img src={`${import.meta.env.BASE_URL}historias/${id}.webp`} alt="" width="864" height="540" decoding="async" draggable="false" />
      <span><small>Historia de la Biblia</small><strong>{HISTORIA[id].titulo}</strong></span>
    </Caja>
  )
}

export function Captura({ refe, receta, abrir, formato = 'publicacion' }) {
  const { version } = useGuardado()
  const Caja = abrir ? 'button' : 'div'
  const caja = useRef(null)
  const fondo = deReceta(refe, receta, '').paleta // mientras se dibuja
  const [d, setD] = useState(() => listos.get(claveDe(refe, receta, version, formato)))
  useEffect(() => {
    let activo = true
    const pedir = () => dibujo(refe, receta, version, formato).then((x) => activo && setD(x), () => activo && setD({ fallo: true }))
    // En una conversación larga, primero las que están por verse; las demás, cuando ya se puede leer.
    const luego = setTimeout(pedir, 1500)
    const ojo = new IntersectionObserver((vistas) => {
      if (!vistas.some((v) => v.isIntersecting)) return
      ojo.disconnect()
      clearTimeout(luego)
      pedir()
    }, { root: caja.current.closest('.hilo'), rootMargin: '1000px 0px' })
    ojo.observe(caja.current)
    return () => { activo = false; clearTimeout(luego); ojo.disconnect() }
  }, [refe, receta, version, formato])
  return (
    <Caja ref={caja} className="captura" style={{ background: fondo.campo, color: fondo.tinta }} onClick={abrir && ((e) => abrir(refe, e))}>
      {d?.url ? <img src={d.url} alt={`${tituloDe(refe)}: ${d.texto}`} draggable="false" /> : <span>{tituloDe(refe)}</span>}
    </Caja>
  )
}
