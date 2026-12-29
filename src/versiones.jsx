import { useEffect, useState } from 'react'
import { Hoja, Espera } from './hojas.jsx'
import { VERSIONES, textoDe } from './lib/biblia.js'
import { useGuardado } from './lib/guardado.js'
import { nombreRef } from './lib/ref.js'

// El mismo pasaje en cada versión, y cambiar a otra sin perder el lugar.
export function HojaVersiones({ refe, elegir, cerrar }) {
  const { version } = useGuardado()
  const [actual] = useState(version)
  const [textos, setTextos] = useState({})
  const [vez, setVez] = useState(0)
  const ids = [actual, ...Object.keys(VERSIONES).filter((v) => v !== actual)]
  useEffect(() => {
    let activo = true
    for (const v of ids) {
      if (textos[v]?.t) continue
      textoDe(v, refe).then((t) => ({ t }), (e) => ({ falta: /^Sin texto/.test(e.message) ? 'Esta versión no incluye este versículo en el texto.' : null }))
        .then((r) => activo && setTextos((x) => ({ ...x, [v]: r })))
    }
    return () => { activo = false }
  }, [refe, vez])
  const fallo = ids.some((v) => textos[v] && !textos[v].t && !textos[v].falta)
  return (
    <Hoja titulo={nombreRef(refe)} cerrar={cerrar}>
      <ul className="versiones" tabIndex="0">
        {ids.map((v) => {
          const { nombre, rotulo, enlace } = VERSIONES[v]
          const { t, falta } = textos[v] ?? {}
          return (
            <li key={v} data-actual={v === actual || undefined}>
              <h3>{nombre}</h3>
              {textos[v] ? <p lang="es" className={t ? undefined : 'menor'}>{t ?? falta ?? 'No se pudo cargar.'}</p> : <Espera />}
              {t && enlace && <p className="menor"><a href={enlace} target="_blank" rel="noreferrer">{rotulo}</a></p>}
              {v === actual ? <p className="menor">Es la que estás leyendo.</p> : t && <button className="enlace" onClick={() => elegir(v)}>Leer en esta versión</button>}
            </li>
          )
        })}
      </ul>
      {fallo && <button className="boton claro" onClick={() => { setTextos((x) => Object.fromEntries(Object.entries(x).filter(([, r]) => r.t || r.falta))); setVez(vez + 1) }}>Volver a intentar</button>}
    </Hoja>
  )
}
