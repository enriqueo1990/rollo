// Acomodar una foto antes de subirla: se mueve con un dedo y se agranda con dos, o con la barra.
import { useEffect, useRef, useState } from 'react'

const MAX = 4
const entre = (x, a, b) => Math.min(b, Math.max(a, x))

export function Recorte({ archivo, ancho, alto, redondo, tope, listo, cancelar }) {
  const [foto, setFoto] = useState(null)
  const [v, setV] = useState({ z: 1, x: .5, y: .5 }) // aumento, y qué punto de la foto queda en el centro
  const [error, setError] = useState(null)
  const marco = useRef(null)
  const dedos = useRef(new Map())

  useEffect(() => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    let activo = true
    img.src = url
    img.decode().then(() => activo && setFoto(img), () => activo && setError('No se pudo abrir esa imagen. Prueba con otra'))
    return () => { activo = false; URL.revokeObjectURL(url) }
  }, [archivo])

  // Qué parte de la foto entra en el marco, de 0 a 1.
  const parte = (z) => {
    const k = Math.max(ancho / foto.naturalWidth, alto / foto.naturalHeight) * z
    return [ancho / (foto.naturalWidth * k), alto / (foto.naturalHeight * k)]
  }
  const dentro = ({ z, x, y }) => {
    z = entre(z, 1, MAX)
    const [w, h] = parte(z)
    return { z, x: entre(x, w / 2, 1 - w / 2), y: entre(y, h / 2, 1 - h / 2) }
  }
  const correr = (dx, dy, veces = 1) => setV((s) => {
    const [w, h] = parte(s.z)
    return dentro({ z: s.z * veces, x: s.x - dx * w, y: s.y - dy * h })
  })

  const abajo = (e) => {
    if (e.button || dedos.current.size > 1) return
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    marco.current.setPointerCapture(e.pointerId)
  }
  const mover = (e) => {
    const antes = dedos.current.get(e.pointerId)
    if (!antes || !foto) return
    const r = marco.current.getBoundingClientRect()
    const ahora = { x: e.clientX, y: e.clientY }
    const otro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1]
    dedos.current.set(e.pointerId, ahora)
    const n = otro ? 2 : 1
    const veces = otro ? Math.hypot(ahora.x - otro.x, ahora.y - otro.y) / Math.max(20, Math.hypot(antes.x - otro.x, antes.y - otro.y)) : 1
    correr((ahora.x - antes.x) / r.width / n, (ahora.y - antes.y) / r.height / n, veces)
  }
  const arriba = (e) => dedos.current.delete(e.pointerId)
  const tecla = (e) => {
    const paso = { ArrowLeft: [.04, 0], ArrowRight: [-.04, 0], ArrowUp: [0, .04], ArrowDown: [0, -.04] }[e.key]
    if (paso && foto) { e.preventDefault(); correr(...paso) }
  }

  // Se sube ya recortada y chica. Al redibujarla pierde los datos ocultos, como la ubicación.
  const usar = () => {
    const [w, h] = parte(v.z)
    const [W, H] = [foto.naturalWidth, foto.naturalHeight]
    const c = document.createElement('canvas')
    c.width = ancho
    c.height = alto
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ancho, alto)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(foto, (v.x - w / 2) * W, (v.y - h / 2) * H, w * W, h * H, 0, 0, ancho, alto)
    let datos
    for (const q of [.92, .85, .75, .6]) { datos = c.toDataURL('image/jpeg', q); if (datos.length < tope) break }
    listo(datos)
  }

  const [w, h] = foto ? parte(v.z) : [1, 1]
  return (
    <div className="recortar">
      <div ref={marco} className="recorte" data-redondo={redondo || undefined} style={{ aspectRatio: `${ancho} / ${alto}` }} tabIndex="0" role="group"
        aria-label="Tu foto. Muévela con las flechas" onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba} onPointerCancel={arriba} onKeyDown={tecla}>
        {foto && <img src={foto.src} alt="" draggable="false" style={{ width: `${100 / w}%`, height: `${100 / h}%`, left: `${(.5 - v.x / w) * 100}%`, top: `${(.5 - v.y / h) * 100}%` }} />}
      </div>
      {error ? <p className="error" role="alert">{error}</p> : <p className="menor">Mueve la foto con un dedo y agrándala con dos.</p>}
      <input type="range" aria-label="Tamaño" min="1" max={MAX} step=".01" value={v.z} disabled={!foto} onChange={(e) => { const z = +e.target.value; setV((s) => dentro({ ...s, z })) }} />
      <div className="botones"><button type="button" className="boton" disabled={!foto} onClick={usar}>Usar foto</button><button type="button" className="boton claro" onClick={cancelar}>Cancelar</button></div>
    </div>
  )
}
