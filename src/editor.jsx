import { useEffect, useMemo, useRef, useState } from 'react'
import { Cerrar } from './iconos.jsx'
import { arte } from './lib/arte.js'
import { CAPAS, marcar } from './lib/capas.js'
import { COLORES_FRASE, EMOJIS, LARGO_FRASE, MAXIMO, MAX_FRASES, ORDEN_STICKERS, PALABRAS, STICKERS, claveDe, deTexto, aTexto, idFrase, limpiarFrase, dibujarAdorno, idEmoji, idPalabra, idSticker, ladoDe, queEs, svgDe } from './lib/adornos.js'
import { paletasDe } from './lib/aspecto.js'
import { leer } from './lib/guardado.js'
import { usarSticker } from './lib/usados.js'
import { PorUso } from './sticker.jsx'
import { FORMATOS, dibujarLamina, rotulos } from './lib/lamina.js'
import { abrirFoto } from './lib/foto.js'

const SECCIONES = [['stickers', 'Stickers'], ['emojis', 'Emojis'], ['palabras', 'Palabras'], ['color', 'Color'], ['paisaje', 'Paisaje'], ['foto', 'Foto']]
const { W, H } = FORMATOS.historia
const entre = (n, a, b) => Math.min(b, Math.max(a, n))
// El centro de un sticker no pasa de aquí: siempre queda a la vista y se puede volver a tomar.
const ORILLA = { x: [0.07, 0.93], y: [0.04, 0.955] }
const dentro = (x, y) => ({ x: entre(x, ...ORILLA.x), y: entre(y, ...ORILLA.y) })
const AYUDA = { color: 'Elige un color para la tarjeta.', paisaje: 'Toca un paisaje. Si lo tocas otra vez, cambia el dibujo.', foto: '' }
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1)
const NOMBRES = { vid: 'Uvas', lampara: 'Lámpara' }
const COLORES = ['Azul', 'Vino', 'Amarillo', 'Oliva', 'Noche', 'Durazno', 'Cielo', 'Violeta', 'Bosque', 'Lila']

// Cada sticker es la misma imagen que después va en la tarjeta.
const hechas = new Map()
function useAdorno(id, frases) {
  // Un texto propio se reconoce por lo que dice y su color, no por su lugar.
  const clave = id[0] === 't' ? `t:${frases[id[1]]}` : id
  const [d, setD] = useState(() => hechas.get(clave))
  useEffect(() => {
    if (d) return
    let activo = true
    dibujarAdorno(id, 360, frases).then((c) => {
      const x = { url: c.toDataURL(), parte: c.width / 360 }
      hechas.set(clave, x)
      if (activo) setD(x)
    }, () => {})
    return () => { activo = false }
  }, [id])
  return d
}

function Pegado({ a, frases, elegido, elegir, tecla }) {
  const d = useAdorno(a.id, frases)
  return (
    <button className="pegado" data-k={a.k} data-elegido={elegido || undefined} aria-label={`${queEs(a.id, frases).nombre}, pegado`} aria-pressed={elegido} onFocus={elegir} onKeyDown={tecla}
      style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${((d?.parte ?? 1) * ladoDe(a.t) * 100) / W}%`, transform: `translate(-50%, -50%) rotate(${a.g}deg)` }}>
      {d && <img src={d.url} alt="" draggable="false" />}
    </button>
  )
}

export function Editor({ refe, texto, vista, cerrar, listo }) {
  const el = useRef(null)
  const hoja = useRef(null)
  const cuenta = useRef(0)
  const conClave = (l) => l.map((a) => ({ ...a, k: ++cuenta.current }))
  const [e, setE] = useState(() => ({ paleta: vista.paleta, motivo: vista.motivo, semilla: vista.semilla, foto: vista.foto, frases: vista.frases ?? [], adornos: conClave(vista.adornos ?? []) }))
  const [escribe, setEscribe] = useState(null) // el texto propio que se está escribiendo: { hay, color }
  const campo = useRef(null) // el campo va suelto: si React le repone el valor, algunos teclados mandan el cursor al principio
  const [antes, setAntes] = useState([])
  const [elegido, setElegido] = useState(null)
  const [seccion, setSeccion] = useState('stickers')
  const [saliendo, setSaliendo] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [fondo, setFondo] = useState(null)
  const finTexto = useRef(0.5)
  const archivo = useRef(null)
  const dedos = useRef(new Map())
  const gesto = useRef(null)
  const vivo = useRef(e)
  vivo.current = e

  useEffect(() => { el.current.showModal() }, [])
  // El fondo con el texto; los stickers van encima, sueltos.
  const { paleta, motivo, semilla, foto } = e
  useEffect(() => {
    let activo = true
    let url
    dibujarLamina({ texto, ...rotulos(refe, leer().version), paleta, motivo, semilla, foto, marca: false, alMedir: (y) => { finTexto.current = y } }, 'historia', 0.6).then((b) => {
      if (!activo) return
      url = URL.createObjectURL(b)
      setFondo(url)
    }, () => activo && setAviso('No se pudo dibujar la tarjeta. Prueba con otro paisaje'))
    return () => { activo = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 2000) }
  }, [refe, texto, paleta, motivo, semilla, foto])

  // Los avisos se van solos: no tapan los botones del sticker elegido.
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 2600); return () => clearTimeout(t) }, [aviso])

  const recordar = () => { const x = vivo.current; setAntes((l) => [...l.slice(-40), x]); setSaliendo(false); setAviso(null) }
  const cambiar = (c) => { recordar(); setE((x) => ({ ...x, ...c })) }
  const deshacer = () => { setE(antes.at(-1)); setAntes((l) => l.slice(0, -1)); setElegido(null); setAviso(null) }
  const tocarUno = (k, f) => setE((x) => ({ ...x, adornos: x.adornos.map((a) => (a.k === k ? { ...a, ...f(a) } : a)) }))
  const ajustar = (f) => { recordar(); tocarUno(elegido, f) }
  const agregar = (id, frases = e.frases) => {
    if (e.adornos.length >= MAXIMO) { setAviso(`Entran hasta ${MAXIMO}. Quita uno para pegar otro.`); return }
    const k = ++cuenta.current
    const n = e.adornos.length
    recordar()
    // Cae debajo del texto, y Rulo un poco más grande: así se le ve la cara.
    const base = entre(finTexto.current + 0.1, 0.6, 0.78)
    const q = queEs(id, frases)
    if (q.clave) usarSticker(q.clave)
    // Un texto largo entra más chico, para no salirse de la tarjeta.
    const t = q.nombre.startsWith('Rulo: ') ? 15 : q.propia ? ([...q.nombre].length > 14 ? 5 : 9) : 11
    setE((x) => ({ ...x, frases, adornos: [...x.adornos, { k, id, x: q.propia ? 0.5 : [0.5, 0.26, 0.74][n % 3], y: base + [0, 0.1, 0.05, 0.14][n % 4], t, g: q.propia ? 0 : [0, -10, 10][n % 3] }] }))
    setElegido(k)
  }
  const quitar = () => { const quedan = e.adornos.filter((a) => a.k !== elegido); cambiar({ adornos: quedan }); setElegido(quedan.at(-1)?.k ?? null) }
  // Los textos propios que ya no están pegados dejan su lugar.
  const enUso = e.frases.map((_, i) => e.adornos.some((a) => a.id === idFrase(i)))
  const pegarTexto = (ev) => {
    ev.preventDefault()
    const texto = limpiarFrase(campo.current.value)
    if (!texto) return
    const libre = [0, 1].find((i) => !enUso[i])
    if (libre === undefined || libre >= MAX_FRASES) { setAviso(`Entran hasta ${MAX_FRASES} textos tuyos. Quita uno para escribir otro.`); setEscribe(null); return }
    const frases = [...e.frases]
    frases[libre] = [escribe.color, texto]
    for (let i = 0; i < libre; i++) frases[i] ??= [0, '']
    setEscribe(null)
    agregar(idFrase(libre), frases)
  }
  // Lo que quedó tapado se alcanza mandando atrás lo que lo tapa.
  const atras = () => cambiar({ adornos: [...e.adornos.filter((a) => a.k === elegido), ...e.adornos.filter((a) => a.k !== elegido)] })

  // Un dedo mueve; con dos se agranda y se gira, aunque el segundo caiga fuera del sticker.
  const empezar = (k) => {
    const a = vivo.current.adornos.find((x) => x.k === k)
    const [p, q] = [...dedos.current.values()]
    gesto.current = a && { k, a, p, q, d: q && Math.hypot(q.x - p.x, q.y - p.y), giro: q && Math.atan2(q.y - p.y, q.x - p.x), guardo: gesto.current?.guardo }
  }
  const abajo = (ev) => {
    if (ev.button || dedos.current.size > 1) return
    const suyo = ev.target.closest('[data-k]')
    const k = dedos.current.size ? gesto.current?.k ?? elegido : suyo ? +suyo.dataset.k : null
    dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    hoja.current.setPointerCapture(ev.pointerId)
    setElegido(k)
    if (dedos.current.size === 1) gesto.current = null
    if (k !== null) empezar(k)
  }
  const mover = (ev) => {
    if (!dedos.current.has(ev.pointerId)) return
    dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    const s = gesto.current
    if (!s) return
    const [p, q] = [...dedos.current.values()]
    if (!s.guardo) {
      if (!q && Math.hypot(p.x - s.p.x, p.y - s.p.y) < 4) return
      s.guardo = true
      recordar()
      // Lo que se mueve pasa al frente.
      setE((x) => ({ ...x, adornos: [...x.adornos.filter((a) => a.k !== s.k), ...x.adornos.filter((a) => a.k === s.k)] }))
    }
    const r = hoja.current.getBoundingClientRect()
    const medio = (a, b) => (b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a)
    const [m0, m1] = [medio(s.p, s.q), medio(p, s.q && q)]
    const nuevo = dentro(s.a.x + (m1.x - m0.x) / r.width, s.a.y + (m1.y - m0.y) / r.height)
    if (s.q && q) {
      nuevo.t = entre((ladoDe(s.a.t) * Math.hypot(q.x - p.x, q.y - p.y) / Math.max(20, s.d) - 90) / 16, 0, 35)
      nuevo.g = s.a.g + ((Math.atan2(q.y - p.y, q.x - p.x) - s.giro) * 180) / Math.PI
    }
    tocarUno(s.k, () => nuevo)
  }
  const arriba = (ev) => {
    if (!dedos.current.delete(ev.pointerId)) return
    if (dedos.current.size && gesto.current) empezar(gesto.current.k)
    else gesto.current = null
  }
  const tecla = (ev) => {
    const paso = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.012], ArrowDown: [0, 0.012] }[ev.key]
    if (paso) { ev.preventDefault(); ajustar((a) => dentro(a.x + paso[0], a.y + paso[1])) }
    if (ev.key === '+' || ev.key === '-') { ev.preventDefault(); ajustar((a) => ({ t: entre(a.t + (ev.key === '+' ? 3 : -3), 0, 35) })) }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); quitar() }
  }

  const elegirFoto = async (ev) => {
    const [f] = ev.target.files
    ev.target.value = ''
    if (!f) return
    try { cambiar({ foto: await abrirFoto(f, W, H) }) } catch (x) { setAviso(x.message) }
  }
  const salir = () => { if (antes.length) setSaliendo(true); else cerrar() }
  const terminar = () => {
    // Solo viajan los textos que siguen pegados, numerados de nuevo.
    const lugar = enUso.map((si, i) => (si ? enUso.slice(0, i).filter(Boolean).length : -1))
    const frases = e.frases.filter((_, i) => enUso[i])
    const adornos = e.adornos.map((a) => (a.id[0] === 't' ? { ...a, id: idFrase(lugar[a.id[1]]) } : a))
    listo({ paleta, motivo, semilla, foto, adornos: deTexto(aTexto(adornos), frases), ...(frases.length && { frases }) })
  }
  const paletas = paletasDe(refe)
  const miniaturas = useMemo(() => seccion === 'paisaje' && Object.keys(CAPAS).map((m) => [m, arte(m, paleta, marcar(7), 420)]), [seccion, paleta])
  const uno = e.adornos.find((a) => a.k === elegido)

  return (
    <dialog ref={el} className="historia editor" aria-label="Personalizar la tarjeta" onCancel={(ev) => { ev.preventDefault(); salir() }}
      style={{ '--hondo': paleta.hondo }}>
      <header>
        <button className="icono" aria-label="Salir sin guardar" onClick={salir}><Cerrar /></button>
        <button className="enlace" disabled={!antes.length} onClick={deshacer}>Deshacer</button>
        <button className="boton" onClick={terminar}>Listo</button>
      </header>
      <div className="mesa">
        <div ref={hoja} className="lienzo" style={{ background: paleta.campo }} onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba} onPointerCancel={arriba} onContextMenu={(ev) => ev.preventDefault()}>
          {fondo && <img className="base" src={fondo} alt={texto} draggable="false" />}
          {e.adornos.map((a) => <Pegado key={a.k} a={a} frases={e.frases} elegido={a.k === elegido} elegir={() => setElegido(a.k)} tecla={tecla} />)}
          {/* Lo que la imagen lleva escrito al salir de la app, para no pegarle nada encima. */}
          <span className="marca-al-salir" aria-hidden="true">rollobiblia.com</span>
        </div>
      </div>
      <footer>
        <div className="mando" role="status">
          {aviso ? <span>{aviso}</span>
              : uno ? (
                <>
                  <button aria-label="Más chico" disabled={uno.t <= 0} onClick={() => ajustar((a) => ({ t: entre(a.t - 3, 0, 35) }))}>−</button>
                  <button aria-label="Más grande" disabled={uno.t >= 35} onClick={() => ajustar((a) => ({ t: entre(a.t + 3, 0, 35) }))}>+</button>
                  <button aria-label="Girar a la izquierda" onClick={() => ajustar((a) => ({ g: a.g - 15 }))}>↺</button>
                  <button aria-label="Girar a la derecha" onClick={() => ajustar((a) => ({ g: a.g + 15 }))}>↻</button>
                  {e.adornos.length > 1 && <button aria-label="Mandar atrás de los demás" disabled={e.adornos[0].k === elegido} onClick={atras}>Atrás</button>}
                  <button onClick={quitar}>Quitar</button>
                </>
              ) : <span>{AYUDA[seccion] ?? (e.adornos.length ? 'Mueve con un dedo. Con dos, agranda y gira.' : 'Toca uno para pegarlo en la tarjeta.')}</span>}
        </div>
        <div className="solapas" role="group" aria-label="Qué agregar">{SECCIONES.map(([id, n]) => <button key={id} aria-pressed={seccion === id} onClick={(ev) => { setSeccion(id); ev.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }) }}>{n}</button>)}</div>
        <div className="tira" data-que={seccion} key={seccion}>
          {seccion === 'stickers' && <PorUso lista={ORDEN_STICKERS} claveDe={claveDe}>{(i) => <button key={i} aria-label={`Pegar ${STICKERS[i][0]}`} onClick={() => agregar(idSticker(i))} {...(STICKERS[i][2] ? { children: <img src={STICKERS[i][2]} alt="" draggable="false" /> } : { dangerouslySetInnerHTML: { __html: svgDe(STICKERS[i][1]) } })} />}</PorUso>}
          {seccion === 'emojis' && EMOJIS.map((m, i) => <button key={m} aria-label={`Pegar ${m}`} onClick={() => agregar(idEmoji(i))}>{m}</button>)}
          {seccion === 'palabras' && <button className="propia" onClick={() => setEscribe({ hay: false, color: 1 })}>+ Escribe la tuya</button>}
          {seccion === 'palabras' && PALABRAS.map(([t, c], i) => <button key={t} style={{ background: c }} aria-label={`Pegar ${t}`} onClick={() => agregar(idPalabra(i))}>{t}</button>)}
          {seccion === 'color' && paletas.map((p, i) => <button key={i} aria-label={`Color ${paletas.length === COLORES.length ? COLORES[i] : i + 1}`} aria-pressed={p === paleta} style={{ background: `linear-gradient(${p.campo} 58%, ${p.a} 58% 80%, ${p.hondo} 80%)` }} onClick={() => cambiar({ paleta: p, foto: undefined })} />)}
          {seccion === 'paisaje' && miniaturas.map(([m, svg]) => (
            <button key={m} aria-label={`Paisaje: ${NOMBRES[m] ?? mayuscula(m)}`} aria-pressed={m === motivo && !foto} style={{ background: paleta.campo }} onClick={() => cambiar({ motivo: m, semilla: marcar(Math.floor(Math.random() * 2 ** 32)), foto: undefined })}>
              <svg viewBox="0 0 420 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
            </button>
          ))}
          {seccion === 'foto' && (
            <div className="con-foto">
              <button className="boton claro" onClick={() => archivo.current.click()}>{foto ? 'Cambiar foto' : 'Elegir una foto'}</button>
              {foto && <button className="enlace" onClick={() => cambiar({ foto: undefined })}>Quitarla</button>}
              <p>La foto se queda en tu teléfono. Con foto, la tarjeta solo se comparte fuera de la app.</p>
            </div>
          )}
        </div>
        <input ref={archivo} type="file" accept="image/*" hidden onChange={elegirFoto} aria-label="Elegir foto de fondo" />
      </footer>
    {escribe && (
        <div className="tres-puntos" onClick={(ev) => ev.target === ev.currentTarget && setEscribe(null)}>
          <form className="tu-texto" onSubmit={pegarTexto}>
            <label htmlFor="tu-texto">Tu texto</label>
            <input id="tu-texto" ref={campo} autoFocus autoComplete="off" enterKeyHint="done" maxLength={LARGO_FRASE} placeholder="Para Cami, con cariño" onInput={(ev) => { const hay = !!limpiarFrase(ev.target.value); if (hay !== escribe.hay) setEscribe({ ...escribe, hay }) }}
              style={{ background: COLORES_FRASE[escribe.color] }} />
            <div className="tintas" role="radiogroup" aria-label="Color">
              {COLORES_FRASE.map((c, i) => <button type="button" key={c} role="radio" aria-checked={i === escribe.color} aria-label={['Rojo', 'Azul', 'Verde', 'Lila', 'Naranja', 'Noche'][i]} style={{ background: c }} onClick={() => setEscribe({ ...escribe, color: i })} />)}
            </div>
            <p>Hasta {LARGO_FRASE} letras. Lo ve quien reciba la tarjeta.</p>
            <div className="botones"><button type="button" onClick={() => setEscribe(null)}>Cancelar</button><button className="pegar" disabled={!escribe.hay}>Pegar</button></div>
          </form>
        </div>
      )}
    {saliendo && (
        <div className="tres-puntos" onClick={(ev) => ev.target === ev.currentTarget && setSaliendo(false)}>
          <div role="alertdialog" aria-label="¿Salir sin guardar?">
            <p>¿Salir sin guardar? Se pierde lo que cambiaste en la tarjeta.</p>
            <button className="peligro" onClick={cerrar}>Salir sin guardar</button>
            <button autoFocus onClick={() => setSaliendo(false)}>Seguir editando</button>
          </div>
        </div>
      )}
    </dialog>
  )
}
