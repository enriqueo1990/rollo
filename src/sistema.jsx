// Las piezas del sistema de diseño que llevan algo de lógica. Las que son solo una clase (.boton, .pastilla,
// .grupo…) están en estilos/piezas.css. Todas juntas se ven en /diseno/sistema.html, y cuándo va cada una en diseno/SISTEMA.md.
import { Sigue } from './iconos.jsx'

// Filas que van juntas, con su título arriba y, si hace falta, una aclaración debajo.
export function Seccion({ titulo, nota, children }) {
  return (
    <section className="ajuste">
      {titulo && <h3>{titulo}</h3>}
      <div className="grupo">{children}</div>
      {nota && <p className="menor">{nota}</p>}
    </section>
  )
}

// Una fila que lleva a otro lado. Con `href`, a otra página.
export function Fila({ icono, ayuda, grave, children, ...p }) {
  const E = p.href ? 'a' : 'button'
  return <E className="renglon" data-grave={grave || undefined} {...p}>{icono}<span>{children}{ayuda && <small>{ayuda}</small>}</span>{!grave && <Sigue />}</E>
}

// Prende o apaga una sola cosa. Vale en el momento: no hay que guardar.
export function Interruptor({ ayuda, children, ...p }) {
  return <label className="renglon"><span>{children}{ayuda && <small>{ayuda}</small>}</span><input type="checkbox" role="switch" {...p} /></label>
}

// Elegir una entre dos o tres, con nombres cortos. La explicación es la de la elegida.
// opciones: [valor, nombre, explicación?]
export function Segmentos({ titulo, nombre, valor, opciones, cambiar, children }) {
  const i = opciones.findIndex(([v]) => v === valor)
  return (
    <fieldset className="ajuste">
      <legend>{titulo}</legend>
      <div className="segmentos" style={{ '--n': opciones.length, '--va': Math.max(0, i) }}>
        {opciones.map(([v, texto]) => <label key={v}><input type="radio" name={nombre} checked={v === valor} onChange={() => cambiar(v)} />{texto}</label>)}
      </div>
      {children}
      {opciones[i]?.[2] && <p className="menor">{opciones[i][2]}</p>}
    </fieldset>
  )
}

// Elegir una de varias, cuando cada una necesita explicarse.
export function Lista({ titulo, nombre, valor, opciones, cambiar }) {
  return (
    <fieldset className="ajuste">
      <legend>{titulo}</legend>
      <div className="grupo">
        {opciones.map(([v, texto, ayuda]) => (
          <label key={v} className="renglon"><span>{texto}{ayuda && <small>{ayuda}</small>}</span><input type="radio" name={nombre} checked={v === valor} onChange={() => cambiar(v)} /></label>
        ))}
      </div>
    </fieldset>
  )
}
