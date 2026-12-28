import { useEffect, useRef, useState } from 'react'
import { CITA } from './datos/citas.js'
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
const escalaDe = (formato) => Math.min(1, (devicePixelRatio * (formato === 'historia' ? innerHeight / FORMATOS.historia.H : ANCHO / FORMATOS[formato].W)))
let turno = Promise.resolve() // de a una y en los ratos libres, para no trabar el desplazamiento
const rato = () => new Promise((r) => (globalThis.requestIdleCallback ? requestIdleCallback(r, { timeout: 800 }) : setTimeout(r, 0)))

function versionDe(receta, propia) {
  const enviada = receta?.split('.')[3]
  return Object.hasOwn(VERSIONES, enviada ?? '') ? enviada : propia
}
const claveDe = (refe, receta, propia, formato) => `${refe}|${receta ?? versionDe(receta, propia)}|${formato}`

function dibujo(refe, receta, propia, formato) {
  const version = versionDe(receta, propia)
  const clave = claveDe(refe, receta, propia, formato)
  if (!dibujos.has(clave)) {
    const p = (async () => {
      const texto = CITA[refe]?.texto ?? await textoDe(version, refe)
      if (!texto) throw new Error('Sin texto')
      const pintar = () => dibujarLamina({ texto, ...rotulos(refe, version), ...deReceta(refe, receta, texto) }, formato, escalaDe(formato))
      const lista = turno.then(rato).then(pintar)
      turno = lista.catch(() => {})
      const d = { texto, url: URL.createObjectURL(await lista) }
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

export function Captura({ refe, receta, abrir, formato = 'publicacion' }) {
  const { version } = useGuardado()
  const Caja = abrir ? 'button' : 'div'
  const caja = useRef(null)
  const fondo = deReceta(refe, receta, '').paleta // mientras se dibuja
  const [d, setD] = useState(() => listos.get(claveDe(refe, receta, version, formato)))
  useEffect(() => {
    let activo = true
    // En una conversación larga, solo las que están por verse.
    const ojo = new IntersectionObserver((vistas) => {
      if (!vistas.some((v) => v.isIntersecting)) return
      ojo.disconnect()
      dibujo(refe, receta, version, formato).then((x) => activo && setD(x), () => activo && setD({ fallo: true }))
    }, { root: caja.current.closest('.hilo'), rootMargin: '1000px 0px' })
    ojo.observe(caja.current)
    return () => { activo = false; ojo.disconnect() }
  }, [refe, receta, version, formato])
  return (
    <Caja ref={caja} className="captura" style={{ background: fondo.campo, color: fondo.tinta }} onClick={abrir && ((e) => abrir(refe, e))}>
      {d?.url ? <img src={d.url} alt={`${tituloDe(refe)}: ${d.texto}`} draggable="false" /> : <span>{tituloDe(refe)}</span>}
    </Caja>
  )
}
