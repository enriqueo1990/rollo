import { useEffect, useState } from 'react'
import { Hoja, Espera } from './hojas.jsx'
import { pedir } from './lib/api.js'
import { EDADES, GENEROS, PAISES } from './datos/sobre.js'

const SOBRE = { pais: ['Países', PAISES], edad: ['Edades', EDADES], genero: ['Género', GENEROS] }

const NOMBRE_RED = { ig: 'Instagram', tt: 'TikTok', enlace: 'Enlace de un amigo', otra: 'Otro sitio', directo: 'Directo' }

const cuantos = (n) => (n === 1 ? '1 persona' : `${n} personas`)
const aFecha = (d) => new Date(`${d}T12:00:00`)
const nombreDia = (d, i, total) => (i === total - 1 ? 'Hoy' : i === total - 2 ? 'Ayer' : aFecha(d).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }))
const corta = (d) => aFecha(d).toLocaleDateString('es', { day: 'numeric', month: 'short' })

// Solo para quien administra: números de la app. El servidor es el que decide quién puede pedirlos.
export function HojaPanel({ cerrar }) {
  const [p, setP] = useState(null)
  const [error, setError] = useState(null)
  const traer = () => { setError(null); pedir('panel', { zona: Intl.DateTimeFormat().resolvedOptions().timeZone }).then(setP, (x) => setError(x.message)) }
  useEffect(traer, [])
  return (
    <Hoja titulo="Panel" cerrar={cerrar}>
      {error && <><p className="error" role="alert">{error}</p><button className="boton claro" onClick={traer}>Probar de nuevo</button></>}
      {!p && !error && <Espera forma="filas" />}
      {p && (
        <div className="panel">
          <p className="total"><strong>{p.total}</strong> {p.total === 1 ? 'persona registrada' : 'personas registradas'}</p>
          <dl>
            <div><dt>Hoy</dt><dd>{p.hoy}</dd></div>
            <div><dt>Últimos 7 días</dt><dd>{p.semana}</dd></div>
            <div><dt>Los 7 de antes</dt><dd>{p.anterior}</dd></div>
          </dl>
          <Registros dias={p.dias} />
          <h3>Qué hacen</h3>
          <ul className="uso">
            <li><span>Entraron en los últimos 7 días</span><strong>{p.activos}</strong></li>
            <li><span>Tienen al menos un amigo</span><strong>{p.conAmigos}</strong></li>
            <li><span>Escribieron en los últimos 7 días</span><strong>{p.escriben}</strong></li>
            <li><span>Guardaron algún pasaje</span><strong>{p.guardan}</strong></li>
            <li><span>Terminaron algún capítulo</span><strong>{p.leen}</strong></li>
            <li><span>Activaron los avisos</span><strong>{p.avisos}</strong></li>
            <li><span>Denuncias sin revisar</span><strong>{p.denuncias}</strong></li>
          </ul>
          {p.visitas && <Visitas filas={p.visitas} />}
          {p.sobre.map((s) => <Reparto key={s.que} {...s} minimo={p.minimo} />)}
          <h3>Últimos registros</h3>
          <ul className="uso">{p.ultimos.map((u) => <li key={u.usuario}><span>{u.nombre} <small>@{u.usuario}</small></span><time>{new Date(u.t * 1000).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</time></li>)}</ul>
          <p className="menor">Salvo «De dónde llegan», solo cuenta a quienes crearon una cuenta.</p>
        </div>
      )}
    </Hoja>
  )
}

// Con cuenta o sin ella: dispositivos, no personas.
function Visitas({ filas }) {
  return (
    <section>
      <h3>De dónde llegan</h3>
      {filas.length === 0 ? <p className="menor">Todavía no hay visitas contadas.</p> : (
        <table className="visitas"><thead><tr><th scope="col">Llegaron por</th><th scope="col">Nuevos, 7 días</th><th scope="col">Vuelven, 7 días</th><th scope="col">Nuevos, 6 semanas</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.red}><td>{NOMBRE_RED[f.red]}</td><td>{f.nuevas}</td><td>{f.vuelven}</td><td>{f.seis}</td></tr>)}</tbody></table>
      )}
      <p className="menor">Cada dispositivo suma una vez por día. Quien escribe la dirección a mano, como desde TikTok, aparece en «Directo».</p>
    </section>
  )
}

// De quienes quisieron contarlo. Las edades van en su orden; lo demás, de más a menos.
function Reparto({ que, son, filas, minimo }) {
  const [titulo, nombres] = SOBRE[que]
  const lista = que === 'edad' ? Object.keys(EDADES).map((v) => ({ v, n: filas.find((f) => f.v === v)?.n ?? 0 })) : filas
  const tope = Math.max(1, ...lista.map((f) => f.n))
  return (
    <section>
      <h3>{titulo}</h3>
      <p className="menor">{son === 1 ? 'Respondió 1 persona.' : `Respondieron ${son} personas.`}{son < minimo && ` Se muestra desde ${minimo}, para no señalar a nadie.`}</p>
      {filas.length > 0 && <ul className="reparto">{lista.map((f) => <li key={f.v}><span>{nombres[f.v]}</span><i aria-hidden="true"><b style={{ width: `${(f.n / tope) * 100}%` }} /></i><strong>{f.n}</strong></li>)}</ul>}
    </section>
  )
}

function Registros({ dias }) {
  const [i, setI] = useState(dias.length - 1)
  const tope = Math.max(4, ...dias.map((d) => d.n))
  const elegir = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setI(Math.max(0, Math.min(dias.length - 1, Math.floor(((e.clientX - r.left) / r.width) * dias.length))))
  }
  return (
    <section>
      <h3>Registros por día</h3>
      <p className="dia" role="status">{nombreDia(dias[i].dia, i, dias.length)}: <strong>{cuantos(dias[i].n)}</strong></p>
      <div className="barras" style={{ '--n': dias.length }} onPointerDown={elegir} onPointerMove={elegir} aria-hidden="true">
        <span className="tope">{tope}</span>
        {dias.map((d, k) => <i key={d.dia} data-elegido={k === i || undefined}><b style={{ height: `${(d.n / tope) * 100}%` }} /></i>)}
      </div>
      <p className="eje" aria-hidden="true"><span>{corta(dias[0].dia)}</span><span>Hoy</span></p>
      <details><summary>Ver en una tabla</summary>
        <table><thead><tr><th scope="col">Día</th><th scope="col">Registros</th></tr></thead>
          <tbody>{dias.filter((d) => d.n).reverse().map((d) => <tr key={d.dia}><td>{corta(d.dia)}</td><td>{d.n}</td></tr>)}</tbody></table>
        <p className="menor">Los días que no aparecen no tuvieron registros.</p>
      </details>
    </section>
  )
}
