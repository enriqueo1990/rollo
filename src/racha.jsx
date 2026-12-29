import { useGuardado } from './lib/guardado.js'
import { racha, mejor } from './lib/racha.js'
import { Hoja } from './hojas.jsx'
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
