import { useEffect, useMemo, useRef, useState } from 'react'
import { Cerrar } from './iconos.jsx'
import { arte } from './lib/arte.js'
import { CAPAS, marcar } from './lib/capas.js'
import { EMOJIS, MAXIMO, ORDEN_STICKERS, PALABRAS, STICKERS, deTexto, aTexto, dibujarAdorno, idEmoji, idPalabra, idSticker, ladoDe, queEs, svgDe } from './lib/adornos.js'
import { paletasDe } from './lib/aspecto.js'
import { leer } from './lib/guardado.js'
import { FORMATOS, dibujarLamina, rotulos } from './lib/lamina.js'
import { abrirFoto } from './lib/foto.js'

const SECCIONES = [['stickers', 'Stickers'], ['emojis', 'Emojis'], ['palabras', 'Palabras'], ['color', 'Color'], ['paisaje', 'Paisaje'], ['foto', 'Foto']]
const { W, H } = FORMATOS.historia
const entre = (n, a, b) => Math.min(b, Math.max(a, n))
const NOMBRES = { vid: 'Uvas', lampara: 'Lámpara' }
const COLORES = ['Azul', 'Vino', 'Amarillo', 'Oliva', 'Noche', 'Durazno', 'Cielo', 'Violeta', 'Bosque', 'Lila']

// Cada sticker es la misma imagen que después va en la tarjeta.
const hechas = new Map()
function useAdorno(id) {
  const [d, setD] = useState(() => hechas.get(id))
  useEffect(() => {
    if (d) return
    let activo = true
    dibujarAdorno(id, 360).then((c) => {
      const x = { url: c.toDataURL(), parte: c.width / 360 }
      hechas.set(id, x)
      if (activo) setD(x)
    }, () => {})
    return () => { activo = false }
  }, [id])
  return d
}

function Pegado({ a, elegido, elegir, tecla }) {
  const d = useAdorno(a.id)
  return (
    <button className="pegado" data-k={a.k} data-elegido={elegido || undefined} aria-label={`${queEs(a.id).nombre}, pegado`} aria-pressed={elegido} onFocus={elegir} onKeyDown={tecla}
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
  const [e, setE] = useState(() => ({ paleta: vista.paleta, motivo: vista.motivo, semilla: vista.semilla, foto: vista.foto, adornos: conClave(vista.adornos ?? []) }))
  const [antes, setAntes] = useState([])
  const [elegido, setElegido] = useState(null)
  const [seccion, setSeccion] = useState('stickers')
  const [saliendo, setSaliendo] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [fondo, setFondo] = useState(null)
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
    dibujarLamina({ texto, ...rotulos(refe, leer().version), paleta, motivo, semilla, foto, marca: false }, 'historia', 0.6).then((b) => {
      if (!activo) return
      url = URL.createObjectURL(b)
      setFondo(url)
    }, () => activo && setAviso('No se pudo dibujar la tarjeta. Prueba con otro paisaje'))
    return () => { activo = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 2000) }
  }, [refe, texto, paleta, motivo, semilla, foto])

  const recordar = () => { const x = vivo.current; setAntes((l) => [...l.slice(-40), x]); setSaliendo(false); setAviso(null) }
  const cambiar = (c) => { recordar(); setE((x) => ({ ...x, ...c })) }
  const deshacer = () => { setE(antes.at(-1)); setAntes((l) => l.slice(0, -1)); setElegido(null) }
  const tocarUno = (k, f) => setE((x) => ({ ...x, adornos: x.adornos.map((a) => (a.k === k ? { ...a, ...f(a) } : a)) }))
  const ajustar = (f) => { recordar(); tocarUno(elegido, f) }
  const agregar = (id) => {
    if (e.adornos.length >= MAXIMO) { setAviso(`Entran hasta ${MAXIMO}. Quita uno para pegar otro.`); return }
    const k = ++cuenta.current
    const n = e.adornos.length
    recordar()
    setE((x) => ({ ...x, adornos: [...x.adornos, { k, id, x: [0.5, 0.26, 0.74][n % 3], y: [0.6, 0.7, 0.66, 0.8][n % 4], t: 9, g: [0, -10, 10][n % 3] }] }))
    setElegido(k)
  }
  const quitar = () => { cambiar({ adornos: e.adornos.filter((a) => a.k !== elegido) }); setElegido(null) }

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
    const nuevo = { x: entre(s.a.x + (m1.x - m0.x) / r.width, 0, 1), y: entre(s.a.y + (m1.y - m0.y) / r.height, 0, 1) }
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
    if (paso) { ev.preventDefault(); ajustar((a) => ({ x: entre(a.x + paso[0], 0, 1), y: entre(a.y + paso[1], 0, 1) })) }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); quitar() }
  }

  const elegirFoto = async (ev) => {
    const [f] = ev.target.files
    ev.target.value = ''
    if (!f) return
    try { cambiar({ foto: await abrirFoto(f, W, H) }) } catch (x) { setAviso(x.message) }
  }
  const salir = () => { if (antes.length) setSaliendo(true); else cerrar() }
  const terminar = () => listo({ paleta, motivo, semilla, foto, adornos: deTexto(aTexto(e.adornos)) })
  const paletas = paletasDe(refe)
  const miniaturas = useMemo(() => seccion === 'paisaje' && Object.keys(CAPAS).map((m) => [m, arte(m, paleta, marcar(7), 420)]), [seccion, paleta])
  const uno = elegido !== null && e.adornos.some((a) => a.k === elegido)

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
          {e.adornos.map((a) => <Pegado key={a.k} a={a} elegido={a.k === elegido} elegir={() => setElegido(a.k)} tecla={tecla} />)}
        </div>
      </div>
      <footer>
        <div className="mando" role="status">
          {aviso ? <span>{aviso}</span>
              : uno ? (
                <>
                  <button aria-label="Más chico" onClick={() => ajustar((a) => ({ t: entre(a.t - 3, 0, 35) }))}>−</button>
                  <button aria-label="Más grande" onClick={() => ajustar((a) => ({ t: entre(a.t + 3, 0, 35) }))}>+</button>
                  <button aria-label="Girar a la izquierda" onClick={() => ajustar((a) => ({ g: a.g - 10 }))}>↺</button>
                  <button aria-label="Girar a la derecha" onClick={() => ajustar((a) => ({ g: a.g + 10 }))}>↻</button>
                  <button onClick={quitar}>Quitar</button>
                </>
              ) : <span>{e.adornos.length ? 'Mueve con un dedo. Con dos, agranda y gira.' : 'Toca un sticker para pegarlo.'}</span>}
        </div>
        <div className="solapas" role="group" aria-label="Qué agregar">{SECCIONES.map(([id, n]) => <button key={id} aria-pressed={seccion === id} onClick={(ev) => { setSeccion(id); ev.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }) }}>{n}</button>)}</div>
        <div className="tira" data-que={seccion} key={seccion}>
          {seccion === 'stickers' && ORDEN_STICKERS.map((i) => <button key={i} aria-label={`Pegar ${STICKERS[i][0]}`} onClick={() => agregar(idSticker(i))} dangerouslySetInnerHTML={{ __html: svgDe(STICKERS[i][1]) }} />)}
          {seccion === 'emojis' && EMOJIS.map((m, i) => <button key={m} aria-label={`Pegar ${m}`} onClick={() => agregar(idEmoji(i))}>{m}</button>)}
          {seccion === 'palabras' && PALABRAS.map(([t, c], i) => <button key={t} style={{ background: c }} aria-label={`Pegar ${t}`} onClick={() => agregar(idPalabra(i))}>{t}</button>)}
          {seccion === 'color' && paletas.map((p, i) => <button key={i} aria-label={`Color ${paletas.length === COLORES.length ? COLORES[i] : i + 1}`} aria-pressed={p === paleta} style={{ background: `linear-gradient(${p.campo} 58%, ${p.a} 58% 80%, ${p.hondo} 80%)` }} onClick={() => cambiar({ paleta: p, foto: undefined })} />)}
          {seccion === 'paisaje' && miniaturas.map(([m, svg]) => (
            <button key={m} aria-label={`Paisaje: ${NOMBRES[m] ?? m}`} aria-pressed={m === motivo && !foto} style={{ background: paleta.campo }} onClick={() => cambiar({ motivo: m, semilla: marcar(Math.floor(Math.random() * 2 ** 32)), foto: undefined })}>
              <svg viewBox="0 0 420 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
            </button>
          ))}
          {seccion === 'foto' && (
            <div className="con-foto">
              <button className="boton claro" onClick={() => archivo.current.click()}>{foto ? 'Cambiar foto' : 'Elegir una foto'}</button>
              {foto && <button className="enlace" onClick={() => cambiar({ foto: undefined })}>Quitarla</button>}
              <p>Se queda en tu teléfono. Con foto se comparte fuera de Rollo Biblia; para tu historia, usa un paisaje.</p>
            </div>
          )}
        </div>
        <input ref={archivo} type="file" accept="image/*" hidden onChange={elegirFoto} aria-label="Elegir foto de fondo" />
      </footer>
    {saliendo && (
        <div className="opciones" onClick={(ev) => ev.target === ev.currentTarget && setSaliendo(false)}>
          <div role="alertdialog" aria-label="¿Salir sin guardar?">
            <p>¿Salir sin guardar? Se pierde lo que cambiaste en la tarjeta.</p>
            <button className="peligro" autoFocus onClick={cerrar}>Salir sin guardar</button>
            <button onClick={() => setSaliendo(false)}>Seguir editando</button>
          </div>
        </div>
      )}
    </dialog>
  )
}
