import { useEffect, useMemo, useRef, useState } from 'react'
import { Cerrar } from './iconos.jsx'
import { aspectoDe } from './lib/aspecto.js'
import { rotuloDe } from './lib/biblia.js'
import { useBajar } from './lib/bajar.js'
import { nombreRef } from './lib/ref.js'
import { PASOS, repartir } from './lib/memoria.js'

const GUIA = ['Léelo una vez en voz alta.', 'Léelo otra vez, completando lo que falta.', 'Otra vez. Toca una palabra si no te sale.', 'Casi. Ya faltan pocas pistas.', 'Ahora dilo de memoria.']

export function HojaMemoria({ refe, texto, version, vista, cerrar }) {
  const el = useRef(null)
  const caja = useRef(null)
  const toque = useRef(null)
  const [paso, setPaso] = useState(0)
  const [vistas, setVistas] = useState([]) // las que tocó para espiar en este paso
  const palabras = useMemo(() => repartir(texto, refe), [texto, refe])
  const p = (vista ?? aspectoDe(refe, texto)).paleta
  useEffect(() => { el.current.showModal() }, [])
  useBajar(el)
  const ir = (n) => { setPaso(Math.max(0, Math.min(PASOS, n))); setVistas([]) }
  // Deslizar hacia arriba esconde más, igual que pasar de tarjeta. Si el texto se puede bajar, primero se baja.
  const abajo = (e) => { const c = caja.current; toque.current = e.touches.length === 1 && c.scrollTop + c.clientHeight >= c.scrollHeight - 2 ? [e.touches[0].clientX, e.touches[0].clientY] : null }
  const soltar = (e) => {
    if (!toque.current) return
    const [x, y] = toque.current, { clientX, clientY } = e.changedTouches[0]
    toque.current = null
    if (y - clientY > 45 && y - clientY > Math.abs(clientX - x)) ir(paso + 1)
  }
  return (
    <dialog ref={el} className="memoria" style={{ '--campo': p.campo, '--tinta': p.tinta, '--hondo': p.hondo }} aria-label={`Aprender ${nombreRef(refe)}`} onClose={cerrar} onTouchStart={abajo} onTouchEnd={soltar}>
      <header>
        <span><strong>{nombreRef(refe)}</strong><small>{rotuloDe(version)}</small></span>
        <button className="icono" aria-label="Cerrar" onClick={() => el.current.close()}><Cerrar /></button>
      </header>
      <div className="tramos" role="img" aria-label={`Paso ${paso + 1} de ${PASOS + 1}`}>{Array.from({ length: PASOS + 1 }, (_, i) => <i key={i} data-hecho={i <= paso || undefined} />)}</div>
      <p role="status">{GUIA[paso]}</p>
      <div ref={caja} className="renglones" data-largo={texto.length > 260 || undefined} lang="es">
        {palabras.map((w, i) => (
          <span key={i}>
            {w.antes}{w.paso > paso ? w.medio : vistas.includes(i) ? <u>{w.medio}</u> : <button aria-label="Palabra escondida" onClick={() => setVistas([...vistas, i])}><span aria-hidden="true">{w.medio}</span></button>}{w.despues}{' '}
          </span>
        ))}
      </div>
      <div className="botones">
        {paso > 0 && <button className="boton claro" onClick={() => ir(paso === PASOS ? 0 : paso - 1)}>{paso === PASOS ? 'Empezar de nuevo' : 'Ver más'}</button>}
        {paso < PASOS ? <button className="boton" onClick={() => ir(paso + 1)}>Esconder palabras</button> : <button className="boton" onClick={() => el.current.close()}>Listo</button>}
      </div>
    </dialog>
  )
}
