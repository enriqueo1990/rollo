import { useEffect, useRef, useState } from 'react'
import { Hoja, despedir } from './hojas.jsx'
import { RuloVivo } from './rulo-vivo.jsx'
import { useCuenta, editarPerfil, urlFoto, fijar, perfilDe } from './lib/api.js'
import { Captura } from './captura.jsx'
import { sePuedeInstalar } from './lib/instalacion.js'
import { aReceta } from './lib/aspecto.js'
import { Fila } from './sistema.jsx'
import { useGuardado, guardar as guardarLocal } from './lib/guardado.js'
import { Recorte } from './recorte.jsx'
import { Lampara, textoRacha } from './lampara.jsx'
import { racha } from './lib/racha.js'
import { textoDe } from './lib/biblia.js'
import { tituloDe } from './lib/ref.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { burbujaDe, colorDe, deReceta, paletaDe } from './lib/aspecto.js'
import { primerNombre } from './datos/reacciones.js'
import { hash } from './lib/azar.js'
import { NOMBRES_COLOR, PALETAS } from './lib/paletas.js'
import { CITA, esCita } from './datos/citas.js'
import { Corazon, Nota, Libro, Compartir, Perfil, Tuerca, Mas, Panel, Sigue } from './iconos.jsx'

const BIO = 140
const MAX_FIJADOS = 3

// La foto, o la inicial sobre un color que siempre es el mismo para esa persona.
export function Retrato({ persona, medida = 48 }) {
  const p = paletaDe(persona?.usuario, persona?.color)
  return (
    <span className="retrato" aria-hidden="true" style={{ '--medida': `${medida}px`, background: p.campo, color: p.tinta }}>
      {persona?.foto ? <img src={urlFoto(persona.foto)} alt="" crossOrigin="anonymous" /> : persona?.nombre ? [...persona.nombre][0].toUpperCase() : <Perfil lleno />}
    </span>
  )
}

// La portada: la foto que eligió, o su color y un paisaje que siempre es el mismo.
function Papel({ persona }) {
  const usuario = persona?.usuario
  const p = paletaDe(usuario, persona?.color)
  if (persona?.portada) return <img className="papel" src={persona.portada.startsWith('data:') ? persona.portada : urlFoto(persona.portada)} alt="" crossOrigin="anonymous" style={{ background: p.campo }} />
  const n = hash(usuario ?? '')
  return <svg className="papel" viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ background: p.campo }} dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[n % NOMBRES_MOTIVO.length], p, n, 780) }} />
}

// Una copia de las notas para guardar donde cada uno quiera.
async function guardarNotas(notas) {
  const texto = Object.entries(notas).map(([r, n]) => `${tituloDe(r)}\n${n}`).join('\n\n')
  const archivo = new File([texto], 'notas-rollo.txt', { type: 'text/plain' })
  if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo] }).catch(() => {}); return }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(archivo)
  a.download = archivo.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export function PantallaPerfil({ abrirHoja, irAMensajes }) {
  const { yo, chats } = useCuenta()
  const amigos = chats?.filter((c) => c.estado === 'amigos') ?? []
  const { dueño, notas, notasCuenta, sobreNo, dias, capitulos, rachas } = useGuardado()
  const r = racha(dias), leidos = Object.keys(capitulos).length
  return (
    <main className="pantalla con-papel">
      <Papel persona={yo} />
      {yo && <div className="esquina">{yo.admin && <button className="icono" aria-label="Panel de administración" onClick={() => { location.hash = 'admin' }}><Panel /></button>}<button className="icono" aria-label="Cuenta y avisos" onClick={() => abrirHoja({ tipo: 'cuenta' })}><Tuerca /></button></div>}
      <header className="perfil">
        {yo ? <button className="mi-foto" aria-label="Cambiar mi foto y mi perfil" onClick={() => abrirHoja({ tipo: 'perfil' })}><Retrato persona={yo} medida={96} /></button> : <Retrato persona={yo} medida={96} />}
        <h1>{yo?.nombre ?? 'Mi perfil'}</h1>
        {yo && <p className="usuario">@{yo.usuario}</p>}
        {yo ? yo.bio && <p className="bio">{yo.bio}</p>
          : <p className="bio">Con una cuenta tienes tu perfil, lees con tus amigos y ves lo que guardas en todos tus dispositivos.</p>}
        <div className="botones">
          {yo ? <button className="boton claro" onClick={() => abrirHoja({ tipo: 'perfil' })}>Editar perfil</button>
            : <button className="boton" onClick={irAMensajes}>Crear cuenta o entrar</button>}
          <button className="boton claro" onClick={() => abrirHoja({ tipo: 'enlace' })}>Invitar</button>
        </div>
      </header>
      {rachas && (r.n > 0 || leidos > 0) && (
        <button className="mi-racha" onClick={() => abrirHoja({ tipo: 'racha' })}>
          <Lampara encendida={r.n > 0} medida={34} />
          <span><b>{r.n > 0 ? textoRacha(r.n) : 'Lámpara apagada'}</b><small>{leidos === 1 ? '1 capítulo leído' : `${leidos} capítulos leídos`}. Solo lo ves tú.</small></span>
          <Sigue />
        </button>
      )}
      {yo && (
        <section className="fijados seccion-perfil">
          <h2>Mis versículos</h2>
          {yo.fijados?.length ? <Fijados lista={yo.fijados} abrir={(ref) => abrirHoja({ tipo: 'guardado', ref })} elegir={() => abrirHoja({ tipo: 'elegir' })} /> : (
            <button className="fijar" onClick={() => abrirHoja({ tipo: 'elegir' })}>
              <span className="abanico" aria-hidden="true">{[1, 0, 2].map((i) => <i key={i} style={{ '--campo': PALETAS[i].campo, '--hondo': PALETAS[i].hondo }} />)}</span>
              <span><strong>Elige hasta tres para tu perfil</strong><small>Los que dicen algo de ti. Los ven tus amigos.</small></span>
              <Sigue />
            </button>
          )}
        </section>
      )}
      {amigos.length > 0 && (
        <section className="mis-amigos seccion-perfil">
          <h2>Amigos</h2>
          <ul className="caras">
            {amigos.map((c) => <li key={c.usuario}><button onClick={() => abrirHoja({ tipo: 'persona', persona: c })} aria-label={`Ver el perfil de ${c.nombre}`}><Retrato persona={c} medida={58} /><span>{primerNombre(c.nombre)}</span></button></li>)}
          </ul>
        </section>
      )}
      {yo && yo.sobre === null && !sobreNo && (
        <section className="invita-sobre">
          <p><strong>¿Nos cuentas un poco de ti?</strong> País, edad y género. Es opcional y no aparece en tu perfil.</p>
          <div><button className="boton claro" onClick={() => abrirHoja({ tipo: 'sobre' })}>Contar</button><button className="enlace" onClick={() => guardarLocal({ sobreNo: true })}>Ahora no</button></div>
        </section>
      )}
      <div className="titulo-lista"><h2>Guardados</h2>{yo && <button aria-label={yo.abierto ? 'Los ven tus amigos. Cambiar' : 'Solo los ves tú. Cambiar'} onClick={() => abrirHoja({ tipo: 'cuenta' })}>{yo.abierto ? 'Los ven tus amigos' : 'Solo los ves tú'}</button>}</div>
      <Guardados key={dueño} abrirHoja={abrirHoja} />
      {(Object.keys(notas).length > 0 || sePuedeInstalar()) && (
        <div className="grupo pie-perfil">
          {Object.keys(notas).length > 0 && <>
            {yo && !notasCuenta && <Fila onClick={() => abrirHoja({ tipo: 'cuenta' })} ayuda="Ahora viven solo en este dispositivo.">Llevar mis notas a mi cuenta</Fila>}
            <Fila onClick={() => guardarNotas(notas)} ayuda="Un archivo de texto para guardar donde quieras.">Copiar mis notas</Fila>
          </>}
          {sePuedeInstalar() && <Fila onClick={() => abrirHoja({ tipo: 'instalar' })}>Poner Rollo Biblia en mi pantalla de inicio</Fila>}
        </div>
      )}
    </main>
  )
}

// Hasta tres, los que dicen algo de quien los elige. Los ven sus amigos.
function Fijados({ lista, abrir, elegir }) {
  return (
    <ul>
      {lista.map((f) => <li key={f.ref}><Captura refe={f.ref} receta={f.vista} abrir={() => abrir(f.ref, f.vista)} /></li>)}
      {elegir && Array.from({ length: MAX_FIJADOS - lista.length }, (_, i) => <li key={i}><button className="hueco" aria-label="Elegir un versículo para mi perfil" onClick={elegir}><Mas /></button></li>)}
    </ul>
  )
}

// Un espacio vacío del perfil se llena con algo ya guardado.
export function HojaElegir({ cerrar, avisar }) {
  const { yo } = useCuenta()
  const { corazones, notas, version } = useGuardado()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const fijados = yo?.fijados ?? []
  const refs = [...new Set([...Object.keys(corazones).sort((a, b) => corazones[b] - corazones[a]), ...Object.keys(notas)])].filter((r) => (!esCita(r) || CITA[r]) && !fijados.some((f) => f.ref === r))
  const poner = async (ref, vista) => {
    if (ocupado) return
    setOcupado(true)
    setError(null)
    try { await fijar([...fijados, { ref, vista: aReceta(ref, vista, vista.version ?? version) }]); avisar('Ya está en tu perfil'); despedir(cerrar) } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <Hoja titulo="Elige un versículo" cerrar={cerrar}>
      {error && <p className="error" role="alert">{error}</p>}
      {refs.length ? <ul className="cuadricula">{refs.map((r) => <Ficha key={r} refe={r} abrir={(vista) => poner(r, vista)} />)}</ul>
        : <p>Primero guarda alguno: toca el corazón de un versículo mientras deslizas y aparecerá aquí.</p>}
    </Hoja>
  )
}

function Guardados({ abrirHoja }) {
  const { corazones, notas } = useGuardado()
  // Quitar un corazón por error no hace desaparecer la tarjeta; lo que llega de otro dispositivo se suma.
  const actuales = [...new Set([...Object.keys(corazones).sort((a, b) => corazones[b] - corazones[a]), ...Object.keys(notas)])].filter((r) => !esCita(r) || CITA[r])
  const [vistas, setVistas] = useState(actuales)
  const nuevas = actuales.filter((r) => !vistas.includes(r))
  if (nuevas.length) setVistas([...nuevas, ...vistas])
  if (!vistas.length) return <div className="con-rulo-vivo"><RuloVivo gesto="lee" medida={76} /><p className="entrada">Toca dos veces un versículo mientras deslizas y lo encontrarás aquí, junto con tus notas.</p></div>
  return (
    <ul className="cuadricula">
      {vistas.map((r) => <Ficha key={r} refe={r} abrir={() => abrirHoja({ tipo: 'guardado', ref: r })} />)}
    </ul>
  )
}

function useTexto(refe) {
  const { version } = useGuardado()
  const [texto, setTexto] = useState(CITA[refe]?.texto ?? '')
  useEffect(() => {
    let activo = true
    if (!CITA[refe]) textoDe(version, refe).then((t) => activo && setTexto(t), () => activo && setTexto('No se pudo cargar el texto.'))
    return () => { activo = false }
  }, [version, refe])
  return texto
}

function Ficha({ refe, abrir }) {
  const { corazones, notas, vistas } = useGuardado()
  const texto = useTexto(refe)
  const vista = deReceta(refe, vistas[refe], texto)
  const { paleta: p, motivo, semilla, adornos } = vista
  if (adornos?.length) return <li className="armada" data-suelta={!corazones[refe] && !notas[refe] || undefined}><Captura refe={refe} receta={vistas[refe]} abrir={() => abrir(vista)} />{notas[refe] && <i role="img" aria-label="Con nota" style={{ background: p.hondo }}><Nota lleno /></i>}</li>
  return (
    <li data-suelta={!corazones[refe] && !notas[refe] || undefined}>
      <button onClick={() => abrir(vista)} data-cita={!!CITA[refe] || undefined} style={{ background: p.campo, color: p.tinta }}>
        <strong>{tituloDe(refe)}</strong>
        <span>{CITA[refe]?.pregunta ?? texto}</span>
        <svg viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(motivo, p, semilla, 780) }} />
        {notas[refe] && <i role="img" aria-label="Con nota" style={{ background: p.hondo }}><Nota lleno /></i>}
      </button>
    </li>
  )
}

// Lo que guardó un amigo: el versículo con su paisaje de siempre, sin notas ni adornos de quien lo guardó.
function FichaAjena({ refe, abrir }) {
  const texto = useTexto(refe)
  const vista = deReceta(refe, undefined, texto)
  const { paleta: p, motivo, semilla } = vista
  return (
    <li>
      <button onClick={() => abrir(refe, null)} data-cita={!!CITA[refe] || undefined} style={{ background: p.campo, color: p.tinta }}>
        <strong>{tituloDe(refe)}</strong>
        <span>{CITA[refe]?.pregunta ?? texto}</span>
        <svg viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(motivo, p, semilla, 780) }} />
      </button>
    </li>
  )
}

// Una tarjeta guardada, abierta desde la cuadrícula.
export function HojaGuardado({ refe, acciones, leer, ver, cerrar }) {
  const { corazones, notas, vistas } = useGuardado()
  const texto = useTexto(refe)
  const cita = CITA[refe]
  const vista = deReceta(refe, vistas[refe], texto)
  const amado = !!corazones[refe]
  const { yo } = useCuenta()
  const { version } = useGuardado()
  const [error, setError] = useState(null)
  const fijados = yo?.fijados ?? []
  const fijo = fijados.some((f) => f.ref === refe)
  const alternarFijo = async () => {
    setError(null)
    if (!fijo && fijados.length >= MAX_FIJADOS) { setError('Ya tienes tres. Quita uno de tu perfil para poner este.'); return }
    try { await fijar(fijo ? fijados.filter((f) => f.ref !== refe) : [...fijados, { ref: refe, vista: aReceta(refe, vista, version) }]) } catch (x) { setError(x.message) }
  }
  return (
    <Hoja titulo={tituloDe(refe)} cerrar={cerrar}>
      {cita && <p className="menor">{cita.detalle}{cita.fuente && `. ${cita.fuente}`}</p>}
      {cita?.pregunta && <p className="cita">{cita.pregunta}</p>}
      {vista.adornos ? <div className="previa"><Captura refe={refe} receta={vistas[refe]} formato="historia" abrir={ver} /></div> : <p className={cita ? 'texto-cita' : 'cita'}>{texto}</p>}
      {notas[refe] && <p className="mi-nota">{notas[refe]}</p>}
      <div className="acciones-guardado">
        <button aria-pressed={amado} aria-label={amado ? 'Quitar de guardados' : 'Guardar'} onClick={() => acciones.corazon(refe, vista)}><Corazon lleno={amado} />{amado ? 'Guardado' : 'Guardar'}</button>
        {!cita && <button aria-label={notas[refe] ? 'Editar nota' : 'Escribir una nota'} onClick={() => acciones.nota(refe)}><Nota lleno={!!notas[refe]} />Nota</button>}
        {!cita && <button aria-label="Ver capítulo" onClick={() => acciones.contexto(refe)}><Libro />Capítulo</button>}
        <button onClick={() => acciones.compartir(refe, texto, vista, true)}><Compartir />Compartir</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="botones">
        <button className="boton ancho" onClick={leer}>Leer deslizando</button>
        {!cita && <button className="boton claro" disabled={!texto} onClick={() => acciones.memoria(refe, texto, vista)}>Aprender de memoria</button>}
        {yo && <button className="boton claro" onClick={alternarFijo}>{fijo ? 'Quitar de mi perfil' : 'Poner en mi perfil'}</button>}
      </div>
    </Hoja>
  )
}

export function HojaPersona({ persona, cerrar, abrirPasaje, abrirHoja, irAChat }) {
  const { chats } = useCuenta()
  const chat = chats?.find((c) => c.usuario === persona.usuario)
  const amigo = chat?.estado === 'amigos'
  // Lo que se sabía de la persona se muestra enseguida; su perfil al día llega después.
  const [perfil, setPerfil] = useState(null)
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    if (!amigo) return
    let activo = true
    perfilDe(persona.usuario).then((p) => activo && setPerfil(p), () => activo && setFallo(true))
    return () => { activo = false }
  }, [amigo, persona.usuario])
  const quien = primerNombre(persona.nombre)
  const guardados = perfil?.guardados?.filter((r) => !esCita(r) || CITA[r])
  persona = perfil?.persona ?? persona
  return (
    <Hoja titulo={persona.nombre} cerrar={cerrar}>
      <div className="persona con-papel"><Papel persona={persona} />{amigo && chat.historias?.length ? <button className="con-historia" aria-label={`Ver la historia de ${quien}`} onClick={() => abrirHoja({ tipo: 'hoy', usuario: persona.usuario })}><Retrato persona={persona} medida={112} /></button> : <Retrato persona={persona} medida={112} />}<p className="usuario">@{persona.usuario}</p>{persona.bio && <p className="bio">{persona.bio}</p>}</div>
      {amigo && (
        <div className="botones">
          <button className="boton" onClick={() => irAChat(persona.usuario)}>Escribirle</button>
          <button className="boton claro" onClick={() => abrirHoja({ tipo: 'planes', con: persona.usuario, nombre: persona.nombre })}>Leer juntos</button>
        </div>
      )}
      {persona.fijados?.length > 0 && <section className="fijados"><h3>Sus versículos</h3><Fijados lista={persona.fijados} abrir={abrirPasaje} /></section>}
      {amigo && (
        <section className="de-amigo" aria-busy={!perfil && !fallo}>
          <h3>Guardados{guardados?.length ? <span className="cuantos">{guardados.length}</span> : ''}</h3>
          {fallo ? <p className="menor">No se pudieron cargar. Revisa tu conexión y vuelve a abrir su perfil.</p>
            : !perfil ? <ul className="cuadricula siluetas" aria-hidden="true">{[0, 1, 2].map((i) => <li key={i} />)}</ul>
            : !guardados ? <p className="menor">{quien} prefiere no mostrar lo que guarda.</p>
            : !guardados.length ? <p className="menor">{quien} todavía no guardó ningún versículo.</p>
            : <ul className="cuadricula">{guardados.map((r) => <FichaAjena key={r} refe={r} abrir={abrirPasaje} />)}</ul>}
        </section>
      )}
    </Hoja>
  )
}

// Recorta al centro y achica en el dispositivo. Al redibujarla se pierden los datos ocultos, como la ubicación.
// Lo que se sube: medida final y cuánto puede pesar como texto.
const MEDIDAS = {
  foto: { ancho: 480, alto: 480, redondo: true, tope: 160000 },
  portada: { ancho: 1080, alto: 468, tope: 400000 },
}

export function HojaPerfil({ cerrar, avisar }) {
  const { yo } = useCuenta()
  const [nombre, setNombre] = useState(yo.nombre)
  const [bio, setBio] = useState(yo.bio ?? '')
  const [foto, setFoto] = useState(undefined) // undefined: sin cambios; null: quitar; texto: nueva
  const [portada, setPortada] = useState(undefined)
  const [color, setColor] = useState(() => colorDe(yo.usuario))
  const [recorte, setRecorte] = useState(null) // { cual, archivo }
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const archivo = useRef(null)
  const cual = useRef('foto')
  const hay = foto === undefined ? !!yo.foto : !!foto
  const hayPortada = portada === undefined ? !!yo.portada : !!portada
  const buscar = (c) => { cual.current = c; archivo.current.click() }

  const elegir = (e) => {
    const [f] = e.target.files
    e.target.value = ''
    if (!f) return
    setError(null)
    setRecorte({ cual: cual.current, archivo: f })
  }
  const guardar = async (e) => {
    e.preventDefault()
    setOcupado(true)
    setError(null)
    try {
      await editarPerfil({ nombre, bio, ...(color !== colorDe(yo.usuario) && { color }), ...(foto !== undefined && { foto: foto?.split(',')[1] ?? null }), ...(portada !== undefined && { portada: portada?.split(',')[1] ?? null }) })
      avisar('Perfil guardado')
      despedir(cerrar)
    } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <Hoja titulo={!recorte ? 'Editar perfil' : recorte.cual === 'foto' ? 'Acomoda tu foto' : 'Acomoda tu portada'} cerrar={cerrar}>
      {recorte && <Recorte {...MEDIDAS[recorte.cual]} archivo={recorte.archivo} cancelar={() => setRecorte(null)}
        listo={(d) => { (recorte.cual === 'foto' ? setFoto : setPortada)(d); setRecorte(null) }} />}
      <form className="formulario" onSubmit={guardar} hidden={!!recorte}>
        <div className="cambiar-portada">
          <Papel persona={{ ...yo, color, portada: portada === undefined ? yo.portada : portada }} />
          <button type="button" className="boton claro" onClick={() => buscar('portada')}>{hayPortada ? 'Cambiar portada' : 'Agregar portada'}</button>
        </div>
        {hayPortada && <button type="button" className="enlace" onClick={() => setPortada(null)}>Volver al paisaje</button>}
        <div className="cambiar-foto">
          {foto ? <span className="retrato" style={{ '--medida': '92px' }}><img src={foto} alt="Tu foto nueva" /></span> : <Retrato persona={{ ...yo, color, foto: foto === null ? null : yo.foto }} medida={92} />}
          <div>
            <button type="button" className="boton claro" onClick={() => buscar('foto')}>{hay ? 'Cambiar foto' : 'Agregar foto'}</button>
            {hay && <button type="button" className="enlace" onClick={() => setFoto(null)}>Quitar foto</button>}
          </div>
          <input ref={archivo} type="file" accept="image/*" hidden onChange={elegir} aria-label="Elegir foto" />
        </div>
        <fieldset className="colores">
          <legend>Tu color</legend>
          <div>{PALETAS.map((p, i) => <label key={i} style={{ background: p.campo, color: p.tinta }}><input type="radio" name="color" aria-label={NOMBRES_COLOR[i]} checked={color === i} onChange={() => setColor(i)} /></label>)}</div>
          <p className="globo" style={{ background: burbujaDe(yo.usuario, color) }}>Así se ven tus mensajes</p>
        </fieldset>
        <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength="40" autoComplete="name" /></label>
        <label>Bio<small>La ven solo las personas que aceptaste, igual que tu foto y tu portada. No pongas tu teléfono ni tu dirección</small><textarea rows="3" maxLength={BIO} value={bio} onChange={(e) => setBio(e.target.value)} aria-describedby="cuenta-bio" /></label>
        <p id="cuenta-bio" className="menor">{bio.length} de {BIO} letras</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="al-pie"><button className="boton" disabled={ocupado}>Guardar</button></div>
      </form>
    </Hoja>
  )
}
