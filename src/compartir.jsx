import { useEffect, useMemo, useState } from 'react'
import { Hoja, despedir } from './hojas.jsx'
import { EnviarAmigo } from './mensajes.jsx'
import { Brillo, Imagen, Texto, Copiar, Bajar, Compartir } from './iconos.jsx'
import { FORMATOS, dibujarLamina, rotulos } from './lib/lamina.js'
import { leer } from './lib/guardado.js'
import { cuenta } from './lib/api.js'
import { enlaceA } from './lib/enlace.js'

// En iPhone, sumarle texto a una imagen hace que algunas apps manden solo una de las dos cosas:
// ahí va la imagen sola, que ya lleva la dirección escrita.
const esApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent)
export function conImagen(archivo, text) {
  const todo = { files: [archivo], text }
  return !esApple && navigator.canShare(todo) ? todo : { files: [archivo] }
}

export function HojaCompartir({ refe, texto, vista, personalizar, sinFoto, irAMensajes, invitar, aHistoria, avisar, cerrar }) {
  const [formato, setFormato] = useState('historia')
  const [lamina, setLamina] = useState(null)
  const [fallo, setFallo] = useState(false)
  const { pregunta, titulo, subtitulo, sello } = rotulos(refe, leer().version)
  const mensaje = `${pregunta ? `${pregunta}\n` : ''}${texto}\n\n${titulo} (${subtitulo})`
  const enlace = enlaceA(refe, leer().version, cuenta().yo?.usuario)
  const conEnlace = `${mensaje}\n\nLéelo deslizando: ${enlace}`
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
      despedir(cerrar)
    } catch (e) {
      if (e.name !== 'AbortError') { avisar('No se pudo. Prueba con otra opción'); despedir(cerrar) }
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
      <div className="vista">
        {lamina ? <img src={lamina.url} alt={`${titulo}: ${texto}`} /> : <p>{fallo ? 'No se pudo crear la imagen. Puedes compartir el texto.' : 'Preparando la imagen'}</p>}
      </div>
      <button className="boton claro personalizar" onClick={personalizar}><Brillo />{vista.adornos?.length || vista.foto ? 'Seguir personalizando' : 'Personalizar con stickers'}</button>
      {vista.foto ? <p className="menor">Con tu foto puedes compartirla fuera de Rollo Biblia. A tu historia y a tus amigos les llega con un paisaje. <button className="enlace" onClick={sinFoto}>Usar un paisaje</button></p>
        : <EnviarAmigo {...{ refe, vista, irAMensajes, invitar, aHistoria, avisar, cerrar }} />}
      <h3>Fuera de Rollo Biblia</h3>
      <div className="salidas">
        {puede.imagen && <button className="principal" disabled={!lamina} onClick={hacer(() => navigator.share(conImagen(lamina.archivo, `${titulo}: ${enlace}`)))}><Imagen />Compartir imagen</button>}
        {puede.texto && <button className={puede.imagen ? undefined : 'principal'} onClick={hacer(() => navigator.share({ text: `${titulo}. Léelo deslizando:`, url: enlace }))}><Compartir />Compartir enlace</button>}
        {!puede.texto && <button className={puede.imagen ? undefined : 'principal'} onClick={hacer(() => navigator.clipboard.writeText(enlace), 'Enlace copiado')}><Copiar />Copiar enlace</button>}
        {!puede.imagen && <button disabled={!lamina} onClick={hacer(descargar, 'Imagen descargada')}><Bajar />Descargar imagen</button>}
      </div>
      <details>
        <summary>Más opciones</summary>
        <div className="formatos" role="radiogroup" aria-label="Formato de la imagen">
          {Object.entries(FORMATOS).map(([id, f]) => (
            <label key={id}><input type="radio" name="formato" checked={formato === id} onChange={() => setFormato(id)} /><span>{f.nombre}</span></label>
          ))}
        </div>
        <div className="salidas">
          {puede.texto && <button onClick={hacer(() => navigator.share({ text: conEnlace }))}><Texto />Compartir texto</button>}
          <button onClick={hacer(() => navigator.clipboard.writeText(conEnlace), 'Texto copiado')}><Copiar />Copiar texto</button>
          {puede.texto && <button onClick={hacer(() => navigator.clipboard.writeText(enlace), 'Enlace copiado')}><Copiar />Copiar enlace</button>}
          {puede.imagen && <button disabled={!lamina} onClick={hacer(descargar, 'Imagen descargada')}><Bajar />Descargar imagen</button>}
          {puede.copiar && <button disabled={!lamina} onClick={hacer(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': lamina.archivo })]), 'Imagen copiada')}><Copiar />Copiar imagen</button>}
        </div>
      </details>
    </Hoja>
  )
}
