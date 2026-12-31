import { useEffect, useRef, useState } from 'react'
import { Espera } from './hojas.jsx'
import { Cerrar } from './iconos.jsx'
import { pedir } from './lib/api.js'
import { EDADES, GENEROS, PAISES } from './datos/sobre.js'

const SOBRE = { pais: ['Países', PAISES], edad: ['Edades', EDADES], genero: ['Género', GENEROS] }
const NOMBRE_RED = { ig: 'Instagram', fb: 'Facebook', tt: 'TikTok', enlace: 'Enlace de un amigo', otra: 'Otro sitio', directo: 'Directo' }
const MOTIVO = { acoso: 'Acoso', sexual: 'Contenido sexual', suplantacion: 'Se hace pasar por otra persona', otro: 'Otro motivo' }

const num = (n) => n.toLocaleString('es')
const suma = (l, k) => l.reduce((n, f) => n + f[k], 0)
const aFecha = (d) => new Date(`${d}T12:00:00`)
const nombreDia = (d, i, total) => (i === total - 1 ? 'Hoy' : i === total - 2 ? 'Ayer' : aFecha(d).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }))
const corta = (d) => aFecha(d).toLocaleDateString('es', { day: 'numeric', month: 'short' })
const cuando = (t) => new Date(t * 1000).toLocaleDateString('es', { day: 'numeric', month: 'short' })

// La página de administración, …/#admin. El servidor es el que decide quién puede pedir los números.
export function PaginaPanel({ cerrar }) {
  const [p, setP] = useState(null)
  const [hora, setHora] = useState(null)
  const [error, setError] = useState(null)
  const [trayendo, setTrayendo] = useState(false)
  const titulo = useRef(null)
  const traer = () => {
    setError(null); setTrayendo(true)
    pedir('panel', { zona: Intl.DateTimeFormat().resolvedOptions().timeZone })
      .then((r) => { setP(r); setHora(new Date()) }, (x) => setError(x.message)).finally(() => setTrayendo(false))
  }
  useEffect(() => { titulo.current.focus(); traer() }, [])
  return (
    <main className="admin">
      <header>
        <h1 ref={titulo} tabIndex="-1">Administración</h1>
        {hora && <p className="menor" role="status">Actualizado a las {hora.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</p>}
        <button className="boton claro" onClick={traer} disabled={trayendo}>Actualizar</button>
        <button className="icono" aria-label="Volver a la app" onClick={cerrar}><Cerrar /></button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!p && !error && <Espera forma="filas" />}
      {p && <Tablero p={p} />}
    </main>
  )
}

function Tablero({ p }) {
  const nuevas = suma(p.visitas, 'nuevas'), vuelven = suma(p.visitas, 'vuelven')
  return (
    <>
      <dl className="cifras">
        <Cifra que="Personas registradas" n={p.total}>{p.hoy ? `${num(p.hoy)} hoy` : 'Ninguna hoy'}</Cifra>
        <Cifra que="Registros, 7 días" n={p.semana}>Los 7 de antes: {num(p.anterior)}</Cifra>
        <Cifra que="Entraron, 7 días" n={p.activos}>En 30 días: {num(p.activosMes)}</Cifra>
        <Cifra que="Visitas, 7 días" n={nuevas + vuelven}>{num(nuevas)} de nuevos, {num(vuelven)} de quienes vuelven</Cifra>
        <Cifra que="Denuncias sin revisar" n={p.denuncias} alerta={p.denuncias > 0}>{p.denuncias ? 'Hay que revisarlas' : 'Todo al día'}</Cifra>
      </dl>
      <div className="tablero">
        {p.denuncias > 0 && (
          <section className="entera">
            <h2>Denuncias sin revisar</h2>
            <ul className="uso">{p.pendientes.map((d, i) => <li key={i}><span>{MOTIVO[d.motivo] ?? d.motivo}</span><time>{cuando(d.t)}</time></li>)}</ul>
            <p className="menor">Se leen y se resuelven en el servidor, con denuncias.php.</p>
          </section>
        )}
        <Dias titulo="Registros por día" dias={p.dias} series={[['n', 'Registros', 'var(--nuevos)']]} />
        <Dias titulo="Visitas por día" dias={p.visitasDias} series={[['nuevas', 'Nuevos', 'var(--nuevos)'], ['vuelven', 'Vuelven', 'var(--vuelven)']]}
          nota="Con cuenta o sin ella. Cada dispositivo suma una vez por día; el día cambia a la medianoche de Greenwich." />
        <Llegadas filas={p.visitas} />
        <Dias titulo="Leyeron por día" dias={p.lectores} series={[['n', 'Personas que leyeron', 'var(--nuevos)']]} nota="Personas con cuenta que terminaron un capítulo ese día." />
        <section className="entera">
          <h2>Qué hacen</h2>
          <p className="menor">De {num(p.total)} {p.total === 1 ? 'persona registrada' : 'personas registradas'}.</p>
          <Barras largo tope={p.total} filas={[['Entraron en los últimos 7 días', p.activos], ['Tienen al menos un amigo', p.conAmigos], ['Escribieron en los últimos 7 días', p.escriben], ['Guardaron algún pasaje', p.guardan], ['Terminaron algún capítulo', p.leen], ['Activaron los avisos', p.avisos]]} />
          <p>Mensajes enviados en 7 días: <strong>{num(p.mensajes)}</strong>. Los 7 de antes: {num(p.mensajesAntes)}.</p>
        </section>
        {p.sobre.map((s) => <Reparto key={s.que} {...s} minimo={p.minimo} />)}
        <section className="entera">
          <h2>Últimos registros</h2>
          <ul className="uso nuevas">{p.ultimos.map((u) => <li key={u.usuario}><span>{u.nombre} <small>@{u.usuario}</small></span><time>{cuando(u.t)}</time></li>)}</ul>
        </section>
      </div>
    </>
  )
}

const Cifra = ({ que, n, alerta, children }) => (
  <div data-alerta={alerta || undefined}><dt>{que}</dt><dd className="cifra">{num(n)}</dd><dd className="menor">{children}</dd></div>
)

const Barras = ({ filas, tope, largo }) => (
  <ul className="reparto" data-largo={largo || undefined}>{filas.map(([nombre, n]) => <li key={nombre}><span>{nombre}</span><i aria-hidden="true"><b style={{ width: `${(n / Math.max(1, tope)) * 100}%` }} /></i><strong>{num(n)}</strong></li>)}</ul>
)

// Dispositivos, no personas.
function Llegadas({ filas }) {
  return (
    <section className="ancha">
      <h2>De dónde llegan</h2>
      {filas.length === 0 ? <p className="menor">Todavía no hay visitas contadas.</p> : (
        <table><thead><tr><th scope="col">Llegaron por</th><th scope="col">Nuevos, 7 días</th><th scope="col">Vuelven, 7 días</th><th scope="col">Nuevos, 6 semanas</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.red}><td>{NOMBRE_RED[f.red]}</td><td>{num(f.nuevas)}</td><td>{num(f.vuelven)}</td><td>{num(f.seis)}</td></tr>)}</tbody></table>
      )}
      <p className="menor">Quien escribe la dirección a mano, como desde TikTok, aparece en «Directo».</p>
    </section>
  )
}

// De quienes quisieron contarlo. Las edades van en su orden; lo demás, de más a menos.
function Reparto({ que, son, filas, minimo }) {
  const [titulo, nombres] = SOBRE[que]
  const lista = que === 'edad' ? Object.keys(EDADES).map((v) => ({ v, n: filas.find((f) => f.v === v)?.n ?? 0 })) : filas
  return (
    <section>
      <h2>{titulo}</h2>
      <p className="menor">{son === 1 ? 'Respondió 1 persona.' : `Respondieron ${num(son)} personas.`}{son < minimo && ` Se muestra desde ${minimo}, para no señalar a nadie.`}</p>
      {filas.length > 0 && <Barras tope={Math.max(...lista.map((f) => f.n))} filas={lista.map((f) => [nombres[f.v], f.n])} />}
    </section>
  )
}

// Un gráfico de 30 días. Con dos series, la primera va arriba.
function Dias({ titulo, dias, series, nota }) {
  const [i, setI] = useState(dias.length - 1)
  const total = (d) => series.reduce((n, [k]) => n + d[k], 0)
  const tope = Math.max(4, ...dias.map(total))
  const elegir = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setI(Math.max(0, Math.min(dias.length - 1, Math.floor(((e.clientX - r.left) / r.width) * dias.length))))
  }
  return (
    <section className="ancha">
      <h2>{titulo}</h2>
      <p role="status">{nombreDia(dias[i].dia, i, dias.length)}: {series.length === 1 ? <strong>{num(dias[i][series[0][0]])}</strong> : series.map(([k, nombre], j) => <span key={k}>{j > 0 && ', '}<strong>{num(dias[i][k])}</strong> {nombre.toLowerCase()}</span>)}</p>
      {series.length > 1 && <p className="leyenda">{series.map(([k, nombre, color]) => <span key={k}><i style={{ background: color }} />{nombre}</span>)}</p>}
      <div className="barras" style={{ '--n': dias.length }} onPointerDown={elegir} onPointerMove={elegir} aria-hidden="true">
        <span className="tope">{num(tope)}</span>
        {dias.map((d, j) => <i key={d.dia} data-elegido={j === i || undefined}>{series.filter(([k]) => d[k]).map(([k, , color]) => <b key={k} style={{ height: `${(d[k] / tope) * 100}%`, background: color }} />)}</i>)}
      </div>
      <p className="eje" aria-hidden="true"><span>{corta(dias[0].dia)}</span><span>Hoy</span></p>
      {nota && <p className="menor">{nota}</p>}
      <details><summary>Ver en una tabla</summary>
        <table><thead><tr><th scope="col">Día</th>{series.map(([k, nombre]) => <th key={k} scope="col">{nombre}</th>)}</tr></thead>
          <tbody>{dias.filter(total).reverse().map((d) => <tr key={d.dia}><td>{corta(d.dia)}</td>{series.map(([k]) => <td key={k}>{num(d[k])}</td>)}</tr>)}</tbody></table>
        <p className="menor">Los días que no aparecen están en cero.</p>
      </details>
    </section>
  )
}
