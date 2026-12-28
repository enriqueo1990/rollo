import { useEffect, useState } from 'react'
import { Hoja } from './hojas.jsx'
import { Compartir, Copiar } from './iconos.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { invitacionDe } from './lib/enlace.js'
import { aReceta, aspectoDe } from './lib/aspecto.js'
import { leer } from './lib/guardado.js'
import { tituloDe } from './lib/ref.js'
import { PRIMERO } from './datos/temas.js'

// Tu enlace y tu QR, para sumar a alguien que tienes enfrente o en otro chat.
export function HojaEnlace({ cerrar, avisar }) {
  const { yo } = useCuenta()
  const url = invitacionDe(yo.usuario)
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
      await navigator.share({ text: `Leamos la Biblia juntos en Rollo. Soy @${yo.usuario}:`, url })
      cerrar()
    } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo. Prueba con Copiar enlace') }
  }
  const copiar = () => navigator.clipboard.writeText(url).then(() => { avisar('Enlace copiado'); cerrar() }, () => avisar('No se pudo copiar'))
  return (
    <Hoja titulo="Suma a un amigo" cerrar={cerrar}>
      <div className="qr">
        {qr && <svg viewBox={`-3 -3 ${qr.n + 6} ${qr.n + 6}`} role="img" aria-label={`Código QR de @${yo.usuario}`} shapeRendering="crispEdges"><rect x="-3" y="-3" width={qr.n + 6} height={qr.n + 6} fill="#fff" /><path d={qr.d} fill="#0c3a63" /></svg>}
        <p className="usuario">@{yo.usuario}</p>
      </div>
      <p>Que lo escanee con la cámara de su teléfono, o envíale el enlace. Te llega su solicitud y tú decides si aceptar.</p>
      <div className="botones">
        {!!navigator.share && <button className="boton" onClick={compartir}><Compartir />Enviar enlace</button>}
        <button className="boton claro" onClick={copiar}><Copiar />Copiar enlace</button>
      </div>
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
      cerrar()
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
