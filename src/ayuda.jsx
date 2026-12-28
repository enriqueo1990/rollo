import { useState } from 'react'
import { Hoja } from './hojas.jsx'
import { PAISES, REVISADAS, paisProbable } from './datos/ayuda.js'

const Telefono = ({ n }) => <a className="telefono" href={`tel:${n.replace(/ /g, '')}`}>{n}</a>

// Siempre a mano, sin cuenta y sin conexión.
export function HojaAyuda({ cerrar }) {
  const [pais, setPais] = useState(paisProbable)
  const p = PAISES[pais]
  return (
    <Hoja titulo="Necesito ayuda" cerrar={cerrar}>
      <p><strong>Si estás en peligro ahora, tú o alguien más, llama.</strong> No tienes que explicarlo bien. Basta con decir que necesitas ayuda.</p>
      <label className="pais">¿En qué país estás?
        <select value={pais} onChange={(e) => setPais(e.target.value)}>
          <option value="">Otro país</option>
          {Object.entries(PAISES).map(([id, { nombre }]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
      </label>
      {p ? (
        <ul className="lineas">
          <li>{p.emergencia.map((n) => <Telefono key={n} n={n} />)}<span>Emergencias</span></li>
          {p.lineas.map(([n, que]) => <li key={n}><Telefono n={n} /><span>{que}</span></li>)}
        </ul>
      ) : <p>Llama al número de emergencias de tu país. En <a href="https://findahelpline.com/es-419" target="_blank" rel="noopener">findahelpline.com</a> puedes buscar una línea de escucha.</p>}
      <h3>Habla hoy con alguien de confianza</h3>
      <p>Tu mamá o tu papá, un familiar, un profesor, tu pastor. Si la persona que te hace daño es una de ellas, busca a otra. Si no te cree o te pide callar, cuéntaselo a alguien más. Lo que te hicieron no es tu culpa.</p>
      <h3>Si es un amigo quien está mal</h3>
      <p>No tienes que resolverlo. Quédate con él, pregúntale directamente y avísale a un adulto, aunque te haya pedido que no lo cuentes.</p>
      <p className="menor">Nadie en Rollo vigila las conversaciones ni atiende emergencias. Teléfonos revisados en {REVISADAS}.</p>
    </Hoja>
  )
}
