import { useEffect, useState } from 'react'
import { CITA } from './datos/citas.js'
import { textoDe, VERSIONES } from './lib/biblia.js'
import { deReceta } from './lib/aspecto.js'
import { dibujarLamina, rotulos } from './lib/lamina.js'
import { useGuardado } from './lib/guardado.js'
import { tituloDe } from './lib/ref.js'

// La tarjeta tal como la veía quien la envió, dibujada aquí con su receta.
const dibujos = new Map()
function dibujo(refe, receta, propia) {
  const enviada = receta?.split('.')[3]
  const version = Object.hasOwn(VERSIONES, enviada ?? '') ? enviada : propia
  const clave = `${refe}|${receta ?? version}`
  if (!dibujos.has(clave)) {
    const p = (async () => {
      const texto = CITA[refe]?.texto ?? await textoDe(version, refe)
      if (!texto) throw new Error('Sin texto')
      const blob = await dibujarLamina({ texto, ...rotulos(refe, version), ...deReceta(refe, receta, texto) }, 'publicacion')
      return { texto, url: URL.createObjectURL(blob) }
    })()
    p.catch(() => dibujos.delete(clave))
    dibujos.set(clave, p)
  }
  return dibujos.get(clave)
}

export function Captura({ refe, receta, abrir }) {
  const { version } = useGuardado()
  const [d, setD] = useState(null)
  useEffect(() => {
    let activo = true
    dibujo(refe, receta, version).then((x) => activo && setD(x), () => activo && setD({ fallo: true }))
    return () => { activo = false }
  }, [refe, receta, version])
  return (
    <button className="captura" onClick={(e) => abrir(refe, e)}>
      {d?.url ? <img src={d.url} alt={`${tituloDe(refe)}: ${d.texto}`} draggable="false" /> : <span>{tituloDe(refe)}</span>}
    </button>
  )
}
