import { useGuardado, guardar } from './lib/guardado.js'
import { Rulo } from './rulo.jsx'
import { racha, mejor } from './lib/racha.js'
import { Hoja, despedir } from './hojas.jsx'
import { Lampara, Semana } from './lampara.jsx'

export function HojaRacha({ cerrar, leer }) {
  const { dias, capitulos } = useGuardado()
  const r = racha(dias)
  const total = Object.keys(dias).length
  return (
    <Hoja titulo="Tu lámpara" cerrar={cerrar}>
      <div className="racha-grande" data-encendida={r.n > 0 || undefined}>
        <Lampara encendida={r.n > 0} medida={96} />
        <p><b>{r.n}</b>{r.n === 1 ? 'día seguido' : 'días seguidos'}</p>
      </div>
      <Semana dias={dias} />
      <p role="status">{r.n === 0 ? (total ? 'Se apagó, pero lo leído queda. Termina un capítulo y vuelve a encenderla.' : 'Termina un capítulo y se enciende.') : r.hoy ? 'Hoy ya leíste. Hasta mañana.' : 'Termina un capítulo hoy y sigue encendida.'}</p>
      <dl className="cuentas">
        <div><dt>Días leídos</dt><dd>{total}</dd></div>
        <div><dt>Capítulos</dt><dd>{Object.keys(capitulos).length}</dd></div>
        <div><dt>Mejor racha</dt><dd>{mejor(dias)}</dd></div>
      </dl>
      {!r.hoy && <button className="boton" onClick={leer}>Leer ahora</button>}
      <p className="menor">Cuenta los días en que terminas un capítulo. Si un día no puedes, la lámpara te espera: se perdona uno por semana. Solo la ves tú.</p>
    </Hoja>
  )
}

// Se muestra una sola vez, después del primer festejo.
export function HojaRachaNueva({ cerrar }) {
  return (
    <Hoja titulo="Esta es tu racha" cerrar={cerrar}>
      <div className="con-rulo-hoja"><Rulo medida={64} /><p>Cada día que terminas un capítulo, suma. Si un día no puedes, se perdona uno por semana. Solo la ves tú.</p></div>
      <p>Si prefieres leer sin rachas, apágalas cuando quieras en Ajustes.</p>
      <div className="botones">
        <button className="boton" onClick={() => despedir(cerrar)}>Me gusta, seguir</button>
        <button className="boton claro" onClick={() => { guardar({ rachas: false }); despedir(cerrar) }}>Leer sin rachas</button>
      </div>
    </Hoja>
  )
}
