import { useEffect, useState } from 'react'
import { Hoja } from './hojas.jsx'
import { pedir } from './lib/api.js'
import { PLANES, preguntaDe } from './datos/planes.js'
import { LIBRO } from './datos/libros.js'

const nombreDe = ({ libro, cap }) => `${libro === 'PSA' ? 'Salmo' : LIBRO[libro].nombre} ${cap}`

// Elegir qué leer con un amigo.
export function HojaPlanes({ con, nombre, cerrar, abrirLectura }) {
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const elegir = async (plan) => {
    setOcupado(true)
    setError(null)
    try { abrirLectura((await pedir('leerJuntos', { con, plan })).id) } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <Hoja titulo="Leer juntos" cerrar={cerrar}>
      <p>Un capítulo por vez con {nombre}, cada uno a su ritmo.</p>
      <ul className="opciones">
        {Object.entries(PLANES).map(([id, p]) => (
          <li key={id}><button disabled={ocupado} onClick={() => elegir(id)}>{p.nombre}<small>{p.detalle}. {p.dias.length} capítulos</small></button></li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

export function HojaLectura({ id, cerrar, leer }) {
  const [l, setL] = useState(null)
  const [error, setError] = useState(null)
  const [frase, setFrase] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { pedir('lectura', { id }).then(setL, (x) => setError(x.message)) }, [id])
  if (!l) return <Hoja titulo="Leer juntos" cerrar={cerrar}><p role={error ? 'alert' : undefined}>{error ?? 'Cargando'}</p></Hoja>

  const plan = PLANES[l.plan]
  const nombre = l.persona.nombre
  const sigue = plan.dias.findIndex((_, i) => !(i in l.mias))
  const marcar = async (e) => {
    e.preventDefault()
    setOcupado(true)
    setError(null)
    try { setL(await pedir('avance', { id, dia: sigue, frase })); setFrase('') } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  return (
    <Hoja titulo={plan.nombre} cerrar={cerrar}>
      <p className="menor">Con {nombre}. Cada uno a su ritmo, sin fechas.</p>
      <ol className="lectura">
        {plan.dias.map((d, i) => (
          <li key={i} data-leido={i in l.mias || undefined}>
            <h3>{nombreDe(d)}</h3>
            {i in l.mias && l.mias[i] && <p><strong>Tú:</strong> {l.mias[i]}</p>}
            {i in l.suyas && (l.suyas[i] === null ? <p className="menor">{nombre} ya lo leyó. Cuando lo leas, verás lo que te dejó.</p>
              : <p>{l.suyas[i] ? <><strong>{nombre}:</strong> {l.suyas[i]}</> : <span className="menor">{nombre} también lo leyó.</span>}</p>)}
            {i === sigue && (
              <form className="formulario" onSubmit={marcar}>
                <button type="button" className="boton" onClick={() => leer({ id, ...d, nombre })}>Leer {nombreDe(d)}</button>
                <label>{preguntaDe(i)}<textarea rows="2" maxLength="280" value={frase} onChange={(e) => setFrase(e.target.value)} placeholder={`Si quieres, déjale una frase a ${nombre}`} /></label>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="boton claro" disabled={ocupado}>Ya lo leí</button>
              </form>
            )}
          </li>
        ))}
      </ol>
      {sigue === -1 && <p><strong>Terminaste {plan.nombre}.</strong> Cuéntale a {nombre} en persona qué te quedó.</p>}
    </Hoja>
  )
}
