import { useEffect, useState } from 'react'
import { Hoja, despedir } from './hojas.jsx'
import { Compartir, Copiar, Imagen } from './iconos.jsx'
import { conImagen } from './compartir.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { invitacionDe } from './lib/enlace.js'
import { aReceta, aspectoDe, paletaDe } from './lib/aspecto.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { hash } from './lib/azar.js'
import { Retrato } from './perfil.jsx'
import { leer } from './lib/guardado.js'
import { tituloDe } from './lib/ref.js'
import { PRIMERO } from './datos/temas.js'

// Invitar a Rollo. Con cuenta, el enlace y el código además los conectan; sin cuenta, llevan a la app.
export function HojaEnlace({ cerrar, avisar, irAChat, crearCuenta }) {
  const { yo } = useCuenta()
  const semilla = yo?.usuario ?? 'rollo'
  const p = paletaDe(semilla)
  const n = hash(semilla)
  const [error, setError] = useState(null)
  const buscar = async (e) => {
    e.preventDefault()
    setError(null)
    try { irAChat((await pedir('buscar', { con: new FormData(e.target).get('con') })).persona.usuario) } catch (x) { setError(x.message) }
  }
  const url = invitacionDe(yo?.usuario)
  const texto = `Estoy usando Rollo Biblia: deslizas, como en las redes, y cada tarjeta te muestra un poco más del versículo. Es gratis.${yo ? ` Soy @${yo.usuario}.` : ''}`
  const [qr, setQr] = useState(null)
  useEffect(() => {
    import('qrcode-generator').then(({ default: crear }) => {
      const q = crear(0, 'M')
      q.addData(url)
      q.make()
      const n = q.getModuleCount()
      let d = ''
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
      setQr({ n, d })
    }, () => {})
  }, [url])
  const compartir = async () => {
    try {
      await navigator.share({ text: texto, url })
      despedir(cerrar)
    } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo. Prueba con Copiar enlace') }
  }
  const copiar = () => navigator.clipboard.writeText(url).then(() => { avisar('Enlace copiado'); despedir(cerrar) }, () => avisar('No se pudo copiar'))
  // Se baja antes del toque: iOS solo deja compartir justo al tocar. Lleva un código sin usuario, porque un estado lo ve cualquiera.
  const [afiche, setAfiche] = useState(null)
  useEffect(() => {
    fetch('./invitacion.jpg').then((r) => { if (!r.ok) throw new Error(); return r.blob() }).then((b) => setAfiche(new File([b], 'rollo.jpg', { type: 'image/jpeg' })), () => {})
  }, [])
  const enviarImagen = async () => {
    try {
      if (navigator.canShare?.({ files: [afiche] })) await navigator.share(conImagen(afiche, invitacionDe()))
      else {
        const a = document.createElement('a')
        a.href = './invitacion.jpg'
        a.download = 'rollo.jpg'
        a.click()
        avisar('Imagen descargada')
      }
      despedir(cerrar)
    } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo. Prueba con Copiar enlace') }
  }
  return (
    <Hoja titulo="Invita a un amigo" cerrar={cerrar}>
      <p>{yo ? 'Mándale tu enlace. Puede leer sin cuenta y, si crea una, te llega su solicitud y tú decides si aceptar.' : 'Mándale el enlace. Para leer no necesita cuenta.'}</p>
      <div className="botones">
        <a className="boton ancho" href={`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`} target="_blank" rel="noreferrer" onClick={() => setTimeout(cerrar, 300)}>Enviar por WhatsApp</a>
        {!!navigator.share && <button className="boton claro" onClick={compartir}><Compartir />Otra app</button>}
        <button className="boton claro" onClick={copiar}><Copiar />Copiar enlace</button>
        <button className="boton claro ancho" disabled={!afiche} onClick={enviarImagen}><Imagen />Imagen para tu estado o historia</button>
      </div>
      <h3>¿Lo tienes al lado?</h3>
      <p>Que escanee este código con la cámara de su teléfono.</p>
      <div className="qr" style={{ background: p.campo, color: p.tinta }}>
        <svg className="fondo" viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[n % NOMBRES_MOTIVO.length], p, n, 780) }} />
        {yo ? <><Retrato persona={yo} medida={64} /><strong>{yo.nombre}</strong><p>@{yo.usuario}</p></> : <strong>Rollo Biblia</strong>}
        {qr && <svg className="codigo" viewBox={`-3 -3 ${qr.n + 6} ${qr.n + 6}`} role="img" aria-label={yo ? `Código QR de @${yo.usuario}` : 'Código QR de Rollo Biblia'} shapeRendering="crispEdges"><rect x="-3" y="-3" width={qr.n + 6} height={qr.n + 6} fill="#fff" /><path d={qr.d} fill={p.hondo} /></svg>}
      </div>
      {!yo && <><h3>¿Quieren escribirse por aquí?</h3><p>Con una cuenta, tu enlace también los conecta.</p><button className="boton claro" onClick={crearCuenta}>Crear mi cuenta</button></>}
      {yo && <><h3>¿Ya sabes su usuario?</h3>
      <form className="buscar" onSubmit={buscar}>
        <input name="con" required maxLength="21" aria-label="Usuario de tu amigo" placeholder="Usuario de tu amigo" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" />
        <button className="boton">Buscar</button>
      </form></>}
      {error && <p className="error" role="alert">{error}</p>}
    </Hoja>
  )
}

// Quien llegó por el enlace de alguien, ya con cuenta: le devuelve un pasaje y queda esperando que lo acepte.
export function HojaConectar({ invita, cerrar, avisar, irAChat }) {
  const { chats } = useCuenta()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const { de, ref = PRIMERO } = invita
  const chat = chats?.find((c) => c.usuario === de)
  const conectar = async () => {
    setOcupado(true)
    setError(null)
    try {
      if (chat?.estado === 'recibida') await pedir('aceptar', { con: de })
      else await pedir('enviar', { con: de, ref, texto: '', vista: aReceta(ref, aspectoDe(ref, ''), leer().version) })
      refrescar()
      avisar(chat?.estado === 'recibida' ? `Ya puedes escribirte con @${de}` : `@${de} recibió tu solicitud`)
      despedir(cerrar)
    } catch (x) { setError(x.message); setOcupado(false) }
  }
  const ya = chat?.estado === 'amigos' || chat?.estado === 'enviada'
  return (
    <Hoja titulo={`@${de}`} cerrar={cerrar}>
      {ya ? (
        <>
          <p>{chat.estado === 'amigos' ? `Tú y @${de} ya pueden escribirse.` : `Tu pasaje ya le llegó a @${de}. Podrán escribirse cuando te acepte.`}</p>
          <button className="boton" onClick={() => irAChat(de)}>Abrir el chat</button>
        </>
      ) : (
        <>
          <p>¿Quieres conectar con @{de}? {chat ? 'Ya te envió un pasaje: si aceptas, podrán escribirse.' : <>Le llegará {tituloDe(ref)} de tu parte y, cuando te acepte, podrán escribirse.</>}</p>
          <p className="menor">Hazlo solo si conoces a esta persona.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="botones"><button className="boton" disabled={ocupado} onClick={conectar}>Conectar</button><button className="boton claro" onClick={cerrar}>Ahora no</button></div>
        </>
      )}
    </Hoja>
  )
}
