import { useEffect, useMemo, useState } from 'react'
import { Hoja } from './hojas.jsx'
import { EnviarAmigo } from './mensajes.jsx'
import { Imagen, Texto, Copiar, Bajar } from './iconos.jsx'
import { FORMATOS, dibujarLamina } from './lib/lamina.js'
import { CITA } from './datos/citas.js'
import { LIBRO } from './datos/libros.js'
import { VERSIONES } from './lib/biblia.js'
import { leer } from './lib/guardado.js'
import { leerRef, nombreRef } from './lib/ref.js'

export function HojaCompartir({ refe, texto, vista, irAMensajes, avisar, cerrar }) {
  const [formato, setFormato] = useState('historia')
  const [lamina, setLamina] = useState(null)
  const [fallo, setFallo] = useState(false)
  const cita = CITA[refe]
  const pregunta = cita?.pregunta
  const titulo = cita?.autor ?? nombreRef(refe)
  const subtitulo = cita?.detalle ?? VERSIONES[leer().version].nombre
  const sello = cita ? null : LIBRO[leerRef(refe).libro].abrev
  const mensaje = `${pregunta ? `${pregunta}\n` : ''}${texto}\n\n${titulo} (${subtitulo})`
  const nombre = `${titulo.replace(/[:. ]+/g, '-')}.png`

  // La imagen se prepara antes del toque: iOS solo deja compartir justo al tocar.
  useEffect(() => {
    let activo = true
    let url
    setLamina(null)
    setFallo(false)
    dibujarLamina({ pregunta, texto, titulo, subtitulo, sello, ...vista }, formato).then((blob) => {
      if (!activo) return
      url = URL.createObjectURL(blob)
      setLamina({ url, archivo: new File([blob], nombre, { type: 'image/png' }) })
    }, () => activo && setFallo(true))
    return () => { activo = false; if (url) URL.revokeObjectURL(url) }
  }, [formato, refe, texto, vista, pregunta, titulo, subtitulo, sello, nombre])

  const puede = useMemo(() => {
    const prueba = new File([''], 'a.png', { type: 'image/png' })
    return { imagen: !!navigator.canShare?.({ files: [prueba] }), texto: !!navigator.share, copiar: !!window.ClipboardItem && !!navigator.clipboard?.write }
  }, [])

  const hacer = (accion, listo) => async () => {
    try {
      await accion()
      if (listo) avisar(listo)
      cerrar()
    } catch (e) {
      if (e.name !== 'AbortError') { avisar('No se pudo. Prueba con otra opción'); cerrar() }
    }
  }
  const descargar = () => {
    const a = document.createElement('a')
    a.href = lamina.url
    a.download = nombre
    a.click()
  }

  return (
    <Hoja titulo="Compartir" cerrar={cerrar}>
      <EnviarAmigo {...{ refe, irAMensajes, avisar, cerrar }} />
      <h3>Fuera de Rollo</h3>
      <div className="vista">
        {lamina ? <img src={lamina.url} alt={`${titulo}: ${texto}`} /> : <p>{fallo ? 'No se pudo crear la imagen. Puedes compartir el texto.' : 'Preparando la imagen'}</p>}
      </div>
      <div className="formatos" role="radiogroup" aria-label="Formato de la imagen">
        {Object.entries(FORMATOS).map(([id, f]) => (
          <label key={id}><input type="radio" name="formato" checked={formato === id} onChange={() => setFormato(id)} /><span>{f.nombre}</span></label>
        ))}
      </div>
      <div className="salidas">
        {puede.imagen && <button className="principal" disabled={!lamina} onClick={hacer(() => navigator.share({ files: [lamina.archivo] }))}><Imagen />Compartir imagen</button>}
        {puede.texto && <button className={puede.imagen ? undefined : 'principal'} onClick={hacer(() => navigator.share({ text: mensaje }))}><Texto />Compartir texto</button>}
        <button disabled={!lamina} onClick={hacer(descargar, 'Imagen descargada')}><Bajar />Descargar imagen</button>
        {puede.copiar && <button disabled={!lamina} onClick={hacer(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': lamina.archivo })]), 'Imagen copiada')}><Copiar />Copiar imagen</button>}
        <button onClick={hacer(() => navigator.clipboard.writeText(mensaje), 'Texto copiado')}><Copiar />Copiar texto</button>
        <button onClick={hacer(() => navigator.clipboard.writeText(`${location.origin}${location.pathname}#p=${refe}`), 'Enlace copiado')}><Copiar />Copiar enlace</button>
      </div>
    </Hoja>
  )
}
