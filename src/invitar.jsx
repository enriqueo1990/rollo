import { useEffect, useState } from 'react'
import { Hoja, despedir } from './hojas.jsx'
import { Compartir, Copiar, Imagen } from './iconos.jsx'
import { conImagen } from './compartir.jsx'
import { useCuenta, pedir, refrescar } from './lib/api.js'
import { invitacionDe, codigoDe } from './lib/enlace.js'
import { abrirCodigo, conPase } from './lib/conectar.js'
import { leer } from './lib/guardado.js'
import { paletaDe } from './lib/aspecto.js'
import { Invitacion, Paisaje } from './invitacion.jsx'
import { Retrato } from './perfil.jsx'
import { OfrecerAvisos, Presentarse, useOferta } from './mensajes.jsx'
import { primerNombre } from './datos/reacciones.js'

// Lo que se sabe de alguien a quien se buscó, y qué se puede hacer: invitarlo, aceptarlo o escribirle.
function Encontrado({ persona, estado, nota, otraVez, bloqueado, irAChat }) {
  const [como, setComo] = useState(estado)
  const [otra, setOtra] = useState(otraVez)
  const [mande, setMande] = useState(false)
  const oferta = useOferta(mande)
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const hacer = (accion, datos) => async () => {
    setOcupado(true)
    setError(null)
    try {
      setComo((await pedir(accion, { con: persona.usuario, ...datos })).estado)
      setOtra(false)
      if (accion === 'invitar') setMande(true)
      refrescar()
    } catch (x) { setError(x.message) }
    setOcupado(false)
  }
  if (como === 'recibida' && !bloqueado) return (
    <div role="status">
      <Invitacion grande de={persona.usuario} color={persona.color} cara={<Retrato persona={persona} medida={84} />} titulo={persona.nombre} bajo={`@${persona.usuario} te invita a conectar`} nota={nota}>
        <button className="boton" disabled={ocupado} onClick={hacer('invitar')}>Aceptar</button>
      </Invitacion>
      <p className="menor">Acepta solo si conoces a esta persona.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
  return (
    <div className="encontrado" role="status">
      <Retrato persona={persona} medida={48} />
      <p><strong>{persona.nombre}</strong><span>@{persona.usuario}</span></p>
      {como === 'amigos' || bloqueado ? <button className="boton" onClick={() => irAChat(persona.usuario)}>Abrir el chat</button>
        : como === 'enviada' && <span className="enviada">Enviada</span>}
      <p className="menor">{bloqueado ? 'Bloqueaste a esta persona.' : como === 'amigos' ? 'Ya pueden escribirse.' : como === 'enviada' ? `Le enviaste una invitación. Podrán escribirse cuando te acepte.${otra ? ' Puedes enviársela una vez más.' : ''}` : 'Invita solo a quien conoces.'}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!bloqueado && (como === 'nueva' || (como === 'enviada' && otra)) && <Presentarse key={como} ocupado={ocupado} boton={otra ? 'Enviar otra vez' : 'Invitar'} invitar={(n) => hacer('invitar', { nota: n })()} />}
      {como === 'enviada' && !bloqueado && (
        <div className="botones">
          <button className="boton claro" disabled={ocupado} onClick={hacer('cancelarInvitacion')}>Cancelar invitación</button>
        </div>
      )}
      {como === 'enviada' && <OfrecerAvisos oferta={oferta} nombre={primerNombre(persona.nombre)} />}
    </div>
  )
}

// El código que se muestra dura cinco minutos y se cambia antes, así siempre le queda tiempo a quien lo escanea.
// Sin conexión queda el enlace de siempre.
const CAMBIO = 4 * 60000
function useCodigo(usuario) {
  const [codigo, setCodigo] = useState(null)
  useEffect(() => {
    if (!usuario) return
    let vivo = true
    let t
    let desde = 0
    const traer = async () => {
      clearTimeout(t)
      if (document.hidden || !vivo) return
      if (Date.now() - desde >= CAMBIO) {
        if (Date.now() - desde > CAMBIO + 30000) setCodigo(null) // el teléfono estuvo dormido
        const pedido = Date.now()
        try {
          const r = await pedir('codigo')
          if (!vivo) return
          desde = pedido
          setCodigo(r.codigo)
        } catch { if (vivo && Date.now() - desde > CAMBIO + 30000) setCodigo(null) }
      }
      if (vivo) t = setTimeout(traer, Math.max(15000, desde + CAMBIO - Date.now()))
    }
    const alVolver = () => traer()
    const alCortarse = () => { desde = 0; setCodigo(null) }
    traer()
    document.addEventListener('visibilitychange', alVolver)
    addEventListener('online', alVolver)
    addEventListener('offline', alCortarse)
    return () => {
      vivo = false
      clearTimeout(t)
      document.removeEventListener('visibilitychange', alVolver)
      removeEventListener('online', alVolver)
      removeEventListener('offline', alCortarse)
    }
  }, [usuario])
  return codigo
}

function EnPersona({ yo, irAChat }) {
  const { chats } = useCuenta()
  const codigo = useCodigo(yo?.usuario)
  const semilla = yo?.usuario ?? 'rollo'
  const p = paletaDe(semilla)
  const url = yo && codigo ? codigoDe(yo.usuario, codigo) : invitacionDe(yo?.usuario)
  const [qr, setQr] = useState(null)
  useEffect(() => {
    let vale = true
    import('qrcode-generator').then(({ default: crear }) => {
      if (!vale) return
      const q = crear(0, 'M')
      q.addData(url)
      q.make()
      const n = q.getModuleCount()
      let d = ''
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
      setQr({ n, d })
    }, () => {})
    return () => { vale = false }
  }, [url])
  // Quienes se van conectando mientras lo muestra.
  const amigos = chats?.filter((c) => c.estado === 'amigos')
  const [antes, setAntes] = useState(null)
  if (!antes && amigos) setAntes(new Set(amigos.map((c) => c.usuario)))
  const nuevos = antes ? amigos?.filter((c) => !antes.has(c.usuario)) ?? [] : []
  useEffect(() => {
    if (!codigo) return
    const t = setInterval(refrescar, 5000)
    return () => clearInterval(t)
  }, [codigo])
  return (
    <>
      <h3>¿Lo tienes al lado?</h3>
      <p>Que escanee este código con la cámara de su teléfono. {!yo ? '' : codigo ? 'Quedan conectados enseguida, sin que tengas que aceptar. Cambia cada pocos minutos: muéstralo solo en persona.' : 'Te llegará su invitación.'}</p>
      <div role="status">{nuevos.map((c) => <div key={c.usuario} className="conectado"><Retrato persona={c} medida={40} /><p><strong>{c.nombre}</strong> se conectó contigo</p><button className="enlace" onClick={() => irAChat(c.usuario)}>Escribirle</button></div>)}</div>
      <div className="qr" style={{ background: p.campo, color: p.tinta }}>
        <Paisaje de={yo?.usuario} color={yo?.color} clase="fondo" />
        {yo ? <><Retrato persona={yo} medida={64} /><strong>{yo.nombre}</strong><p>@{yo.usuario}</p></> : <strong>Rollo Biblia</strong>}
        {qr && <svg className="codigo" viewBox={`-3 -3 ${qr.n + 6} ${qr.n + 6}`} role="img" aria-label={yo ? `Código QR de @${yo.usuario}` : 'Código QR de Rollo Biblia'} shapeRendering="crispEdges"><rect x="-3" y="-3" width={qr.n + 6} height={qr.n + 6} fill="#fff" /><path d={qr.d} fill={p.hondo} /></svg>}
      </div>
    </>
  )
}

// Invitar a Rollo. Con cuenta, el enlace trae su invitación y el código los conecta; sin cuenta, llevan a la app.
export function HojaEnlace({ cerrar, avisar, irAChat, crearCuenta }) {
  const { yo } = useCuenta()
  const [error, setError] = useState(null)
  const [hallado, setHallado] = useState(null)
  const buscar = async (e) => {
    e.preventDefault()
    setError(null)
    setHallado(null)
    try { setHallado(await pedir('buscar', { con: new FormData(e.target).get('con') })) } catch (x) { setError(x.message) }
  }
  const url = invitacionDe(yo?.usuario)
  const texto = `Estoy usando Rollo Biblia: deslizas, como en las redes, y cada tarjeta te muestra un poco más del versículo. Es gratis.${yo ? ` Soy @${yo.usuario}.` : ''}`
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
      {yo && <><p>¿Ya tiene Rollo Biblia? Escribe su usuario exacto.</p>
      <form className="buscar" onSubmit={buscar}>
        <input name="con" required maxLength="21" aria-label="Usuario de tu amigo" placeholder="Usuario de tu amigo" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="off" />
        <button className="boton">Buscar</button>
      </form></>}
      {hallado && <Encontrado key={hallado.persona.usuario} {...hallado} irAChat={irAChat} />}
      {error && <p className="error" role="alert">{error}</p>}
      {yo && <h3>¿Todavía no la tiene?</h3>}
      <p>{yo ? 'Mándale tu enlace. Puede leer sin cuenta y, si crea una, te llega su invitación. El enlace no conecta solo: tú decides si aceptar.' : 'Mándale el enlace. Para leer no necesita cuenta.'}</p>
      <div className="botones">
        <a className="boton ancho" href={`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`} target="_blank" rel="noreferrer" onClick={() => setTimeout(cerrar, 300)}>Enviar por WhatsApp</a>
        {!!navigator.share && <button className="boton claro" onClick={compartir}><Compartir />Otra app</button>}
        <button className="boton claro" onClick={copiar}><Copiar />Copiar enlace</button>
        <button className="boton claro ancho" disabled={!afiche} onClick={enviarImagen}><Imagen />Imagen para tu estado o historia</button>
      </div>
      <EnPersona yo={yo} irAChat={irAChat} />
      {!yo && <><h3>¿Quieren escribirse por aquí?</h3><p>Con una cuenta, tu enlace también los conecta.</p><button className="boton claro" onClick={crearCuenta}>Crear mi cuenta</button></>}
    </Hoja>
  )
}

// Quien llegó por el enlace de alguien, ya con cuenta: le envía una invitación, o acepta la que ya tenía.
// Si escaneó el código que esa persona le mostró, quedan conectados con un toque.
export function HojaConectar({ invita, alInvitar, cerrar, avisar, irAChat }) {
  const { chats } = useCuenta()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [vencio, setVencio] = useState(false)
  const [mirando, setMirando] = useState(!!invita.codigo)
  useEffect(() => { abrirCodigo().catch(() => {}).finally(() => setMirando(false)) }, [])
  const { de } = invita
  const directo = conPase(invita) && !vencio
  const chat = chats?.find((c) => c.usuario === de)
  const conectar = async (nota) => {
    setOcupado(true)
    setError(null)
    try {
      if (invita.codigo) await abrirCodigo()
      const { pase } = leer().invita ?? {}
      // Sin el código no quedan conectados al instante: hace falta decir quién es.
      if ((!pase || vencio) && nota === undefined && !chat) { setVencio(true); setOcupado(false); return }
      const { estado, vencido } = await pedir(pase && !vencio ? 'conectar' : 'invitar', { con: de, ...(pase && !vencio ? { pase } : { nota }) })
      if (vencido) { setVencio(true); setOcupado(false); return }
      refrescar()
      if (estado === 'enviada') alInvitar()
      avisar(estado === 'amigos' ? `Ya puedes escribirte con @${de}` : `Le enviaste una invitación a @${de}`)
      despedir(cerrar)
    } catch (x) { setError(x.message); setOcupado(false) }
  }
  const recibida = !directo && !mirando && chat?.estado === 'recibida'
  const ya = chat?.estado === 'amigos' || (chat?.estado === 'enviada' && !directo && !mirando)
  return (
    <Hoja titulo={`@${de}`} cerrar={cerrar}>
      {ya ? (
        <>
          <p>{chat.estado === 'amigos' ? `Tú y @${de} ya pueden escribirse.` : `Ya le enviaste una invitación a @${de}. Podrán escribirse cuando te acepte.`}</p>
          <button className="boton" onClick={() => irAChat(de)}>Abrir el chat</button>
        </>
      ) : recibida ? (
        <>
          {(vencio || invita.vencio) && <p role="status">El código que escaneaste ya venció.</p>}
          <Invitacion grande de={de} color={chat.color} cara={<Retrato persona={chat} medida={84} />} titulo={chat.nombre} bajo={`@${de} te invita a conectar`} nota={chat.nota}>
            <button className="boton" disabled={ocupado} onClick={() => conectar()}>Aceptar</button>
            <button className="boton claro" onClick={cerrar}>Ahora no</button>
          </Invitacion>
          <p className="menor">Acepta solo si conoces a esta persona.</p>
          {error && <p className="error" role="alert">{error}</p>}
        </>
      ) : (
        <>
          {(vencio || invita.vencio) && <p role="status">El código que escaneaste ya venció.</p>}
          <p>¿Quieres conectar con @{de}? {directo || mirando ? 'Podrán escribirse enseguida.' : chat ? 'Ya te envió una invitación: si aceptas, podrán escribirse.' : 'Le llegará una invitación y, cuando te acepte, podrán escribirse.'}</p>
          <p className="menor">Hazlo solo si conoces a esta persona.</p>
          {error && <p className="error" role="alert">{error}</p>}
          {directo || mirando || chat
            ? <div className="botones"><button className="boton" disabled={ocupado || mirando} onClick={() => conectar()}>{chat && !directo && !mirando ? 'Aceptar' : 'Conectar'}</button><button className="boton claro" onClick={cerrar}>Ahora no</button></div>
            : <Presentarse invitar={conectar} ocupado={ocupado}><button type="button" className="boton claro" onClick={cerrar}>Ahora no</button></Presentarse>}
        </>
      )}
    </Hoja>
  )
}
