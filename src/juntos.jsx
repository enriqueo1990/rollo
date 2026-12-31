import { useEffect, useState } from 'react'
import { Hoja, Espera } from './hojas.jsx'
import { pedir } from './lib/api.js'
import { PLANES, preguntaDe } from './datos/planes.js'
import { LIBRO } from './datos/libros.js'
import { useGuardado, guardar } from './lib/guardado.js'
import { refrescar, useCuenta } from './lib/api.js'
import { Retrato } from './perfil.jsx'
import { primerNombre } from './datos/reacciones.js'
import { paletaDe } from './lib/aspecto.js'

const nombreDe = ({ libro, cap }) => `${libro === 'PSA' ? 'Salmo' : LIBRO[libro].nombre} ${cap}`

// Desde Explorar: primero con quién.
export function HojaLeerCon({ cerrar, elegir }) {
  const { chats } = useCuenta()
  return (
    <Hoja titulo="Leer con un amigo" cerrar={cerrar}>
      <p>¿Con quién?</p>
      <div className="caras">
        {chats?.filter((c) => c.estado === 'amigos').map((c) => <button key={c.usuario} onClick={() => elegir(c)}><Retrato persona={c} medida={62} /><span>{primerNombre(c.nombre)}</span></button>)}
      </div>
    </Hoja>
  )
}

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
          <li key={id}><button disabled={ocupado} onClick={() => elegir(id)}><span>{p.nombre}<small>{p.detalle}. {p.dias.length} capítulos</small></span></button></li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

// Dos que quedan para seguir, sin repetir la que se acaba de terminar.
const otras = (plan, hechas = []) => Object.keys(PLANES).filter((x) => x !== plan && !hechas.includes(x)).slice(0, 2)

export function HojaLectura({ id, cerrar, leer, abrirLectura }) {
  const [l, setL] = useState(null)
  const [error, setError] = useState(null)
  const [frase, setFrase] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { pedir('lectura', { id }).then(setL, (x) => setError(x.message)) }, [id])
  if (!l) return <Hoja titulo="Leer juntos" cerrar={cerrar}>{error ? <p role="alert">{error}</p> : <Espera forma="filas" />}</Hoja>

  const plan = PLANES[l.plan]
  const nombre = primerNombre(l.persona.nombre)
  const terminada = plan.dias.every((_, i) => i in l.mias)
  const losDos = terminada && plan.dias.every((_, i) => i in l.suyas)
  const sigue = plan.dias.findIndex((_, i) => !(i in l.mias))
  const marcar = async (e) => {
    e.preventDefault()
    setOcupado(true)
    setError(null)
    try { setL(await pedir('avance', { id, dia: sigue, frase })); setFrase(''); refrescar() } catch (x) { setError(x.message) }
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
            {i in l.suyas && (l.suyas[i] === null ? <p className="menor">{nombre} ya lo leyó.{l.dejo?.includes(i) && ' Te dejó una frase: la ves cuando lo leas.'}</p>
              : <p>{l.suyas[i] ? <><strong>{nombre}:</strong> {l.suyas[i]}</> : <span className="menor">{nombre} también lo leyó.</span>}</p>)}
            {i === sigue && (
              <form className="formulario" onSubmit={marcar}>
                <button type="button" className="boton" onClick={() => leer({ id, ...d, nombre, dias: plan.dias })}>Leer {nombreDe(d)}</button>
                <label>{preguntaDe(i)}<textarea rows="2" maxLength="280" value={frase} onChange={(e) => setFrase(e.target.value)} placeholder={`Si quieres, déjale una frase a ${nombre}`} /></label>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="boton claro" disabled={ocupado}>Ya lo leí</button>
              </form>
            )}
          </li>
        ))}
      </ol>
      {terminada && (
        <div className="cierre">
          {losDos && <div className="lomas" aria-hidden="true"><i style={{ background: paletaDe(l.persona.usuario).campo }} /><i style={{ background: paletaDe(l.plan).campo }} /></div>}
          <p><strong>{losDos ? `Terminaron ${plan.nombre} juntos.` : `Terminaste ${plan.nombre}.`}</strong> {losDos ? `Cuando se vean, cuéntense qué les quedó.` : `Cuando ${nombre} termine, lo verás aquí.`}</p>
          <p>¿Seguimos con otra?</p>
          <div className="botones">{otras(l.plan).map((x) => <button key={x} className="boton claro" onClick={async () => { try { abrirLectura((await pedir('leerJuntos', { con: l.persona.usuario, plan: x })).id) } catch (e) { setError(e.message) } }}>{PLANES[x].nombre}</button>)}</div>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      )}
    </Hoja>
  )
}

// La misma lectura, a solas. Lo leído se queda en este dispositivo.
export function HojaLeccion({ plan: id, cerrar, leer, abrirPlan }) {
  const { planes } = useGuardado()
  const plan = PLANES[id]
  const hechos = planes[id] ?? []
  const sigue = plan.dias.findIndex((_, i) => !hechos.includes(i))
  const terminadas = Object.keys(PLANES).filter((x) => planes[x]?.length === PLANES[x].dias.length)
  return (
    <Hoja titulo={plan.nombre} cerrar={cerrar}>
      <p>{plan.detalle}. {plan.dias.length} capítulos, a tu ritmo.</p>
      <ol className="lectura">
        {plan.dias.map((d, i) => (
          <li key={i} data-leido={hechos.includes(i) || undefined}>
            <h3>{nombreDe(d)}</h3>
            {i === sigue && <><p>{preguntaDe(i)}</p><button className="boton" onClick={() => leer({ solo: true, plan: id, dia: i, ...d, nombre: plan.nombre, dias: plan.dias })}>Leer {nombreDe(d)}</button></>}
          </li>
        ))}
      </ol>
      {sigue === -1 && (
        <div className="cierre">
          <p><strong>Terminaste {plan.nombre}.</strong> ¿Seguimos con otra?</p>
          <div className="botones">
            {otras(id, terminadas).map((x) => <button key={x} className="boton claro" onClick={() => abrirPlan(x)}>{PLANES[x].nombre}</button>)}
            <button className="enlace" onClick={() => guardar((e) => ({ planes: { ...e.planes, [id]: [] } }))}>Volver a empezar</button>
          </div>
        </div>
      )}
    </Hoja>
  )
}
