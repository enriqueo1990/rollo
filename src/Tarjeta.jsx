import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SUBE_A } from './lib/sonido.js'
import { Rulo } from './rulo.jsx'
import { RuloVivo } from './rulo-vivo.jsx'
import { Lampara, Semana } from './lampara.jsx'
import { racha } from './lib/racha.js'
import { arte } from './lib/arte.js'
import { LIBRO } from './datos/libros.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { VERSIONES } from './lib/biblia.js'
import { useGuardado } from './lib/guardado.js'
import { useCuenta } from './lib/api.js'
import { Reaccionar } from './reaccionar.jsx'
import { nombrar, primerNombre } from './datos/reacciones.js'
import { fechaDe, pasajeDelDia } from './lib/dia.js'
import { preguntaDe } from './datos/pregunta.js'
import { ANIMOS } from './datos/animos.js'
import { HISTORIA, otraHistoria } from './datos/historias.js'
import { saltito } from './lib/movimiento.js'
import { Corazon, Nota, Libro, Compartir, Abre } from './iconos.jsx'

const cuerpos = new Map()

// El cuerpo de letra más grande con el que el versículo entero cabe en su sitio.
function ajustar(el, clave, W, letra) {
  if (!cuerpos.has(clave)) {
    let px = Math.round(Math.min(W * 0.112, 66) * letra)
    el.style.fontSize = `${px}px`
    while (px > 14 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
      px -= px > 30 ? 2 : 1
      el.style.fontSize = `${px}px`
    }
    cuerpos.set(clave, px)
  }
  el.style.fontSize = `${cuerpos.get(clave)}px`
}

function Tarjeta({ clave, k, s, unidad, modo, letra, version, tam, unidaPrevia, unidaSiguiente, enEscena, escenaPrevia, escenaSiguiente, paleta, motivo, semilla, registrar, acciones }) {
  const el = useRef(null)
  const fijo = useRef(null)
  const texto = useRef(null)
  const { W, H } = tam

  useLayoutEffect(() => {
    if (texto.current) ajustar(texto.current, `${unidad.uid}|${W}|${H}|${letra}|${enEscena}`, W, letra)
  }, [unidad, W, H, letra, enEscena])

  useLayoutEffect(() => {
    registrar(clave, {
      k, unidaPrevia, unidaSiguiente, enEscena, escenaPrevia, escenaSiguiente, el: el.current, fijo: fijo.current, arte: el.current.querySelector('.arte'),
      nuevas: unidaPrevia ? [...el.current.querySelectorAll('[data-nueva]')] : [],
    })
    return () => registrar(clave)
  }, [clave, k, unidaPrevia, unidaSiguiente, enEscena, escenaPrevia, escenaSiguiente, registrar, modo])

  const alto = Math.round(H * 0.42)
  const ancho = Math.round((W / alto) * 360)

  return (
    <article
      ref={el} className="tarjeta" data-escena={enEscena ? '' : undefined} inert={k !== 0} aria-hidden={k !== 0}
      style={{ '--campo': paleta.campo, '--tinta': paleta.tinta, '--hondo': paleta.hondo, '--a': paleta.a, '--b': paleta.b, '--dibujo': enEscena ? `${enEscena}px` : undefined }}
    >
      {!enEscena && <svg
        className="arte" viewBox={`0 0 ${ancho} 360`} style={{ height: alto }} preserveAspectRatio="none" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: arte(motivo, paleta, semilla, ancho) }}
      />}
      <div ref={fijo} className="fijo" style={{ height: H }}>
        {unidad.texto
          ? <Verso {...{ unidad, s, modo, version, texto, acciones }} vista={{ paleta, motivo, semilla }} />
          : <Pausa {...{ unidad, acciones }} />}
      </div>
    </article>
  )
}

function Verso({ unidad, s, modo, version, texto, acciones, vista }) {
  const { corazones, notas } = useGuardado()
  const { ref, frases } = unidad
  const cita = unidad.tipo === 'cita'
  const tope = modo === 'revelar' ? s : frases.length - 1
  const amado = !!corazones[ref]
  // El pasaje de hoy, también si se lo mandó un amigo por el chat para preguntarle.
  const delDia = !cita && (unidad.deHoy || unidad.de) && !unidad.invita && ref === pasajeDelDia()
  return (
    <>
      {modo === 'revelar' && frases.length > 1 && (
        <div className="tramos" role="img" aria-label={`Parte ${s + 1} de ${frases.length}`}>
          {frases.map((_, i) => <i key={i} data-hecho={i <= s || undefined} />)}
        </div>
      )}
      <header className="autor">
        {!cita && <span className="sello" aria-hidden="true">{LIBRO[leerRef(ref).libro].abrev}</span>}
        <span>
          <strong>{cita ? unidad.autor : nombreRef(ref)}</strong>
          <small>{cita ? unidad.detalle : <Version {...{ version }} abrir={() => acciones.versiones(ref)} />}</small>
          {unidad.deHoy && <small className="de">Pasaje de hoy, el mismo para todos</small>}
          {unidad.amigo && <small className="de">Historia de {primerNombre(unidad.amigo.nombre)}{unidad.amigo.frase && `: «${unidad.amigo.frase}»`}</small>}
          {unidad.sigue && <small className="de">Sigues leyendo {LIBRO[leerRef(ref).libro].nombre}</small>}
          {unidad.fecha && !unidad.deHoy && <small className="de">{unidad.fecha}</small>}
          {unidad.historia && <small className="de">{unidad.historia}</small>}
          {unidad.ora && <small className="de">{unidad.ora}</small>}
          {unidad.recuerdo && <small className="de">{unidad.recuerdo}</small>}
          {unidad.de && <small className="de">Te lo envía {unidad.de}</small>}
          {unidad.invita && <small className="de">{unidad.suelta ? 'Te invita' : 'Te lo comparte'} @{unidad.invita}</small>}
        </span>
      </header>
      <p ref={texto} className="verso" data-cita={cita || undefined} lang="es">
        {frases.map((f, i) => (
          <span key={i} data-pregunta={(i === 0 && !!unidad.pregunta) || undefined} className={i > tope ? 'oculta' : undefined}>
            {f.map((w, j) => <span key={j} data-nueva={i === s && modo === 'revelar' ? '' : undefined}>{w} </span>)}
          </span>
        ))}
      </p>
      <div className="acciones">
        <button onClick={(e) => { if (!amado) saltito(e.currentTarget.firstElementChild); acciones.corazon(ref, vista) }} aria-pressed={amado} aria-label="Guardar"><Corazon lleno={amado} /></button>
        {!cita && <button onClick={() => acciones.nota(ref)} aria-label="Escribir una nota"><Nota lleno={!!notas[ref]} /></button>}
        {!cita && <button onClick={() => acciones.contexto(ref)} aria-label="Ver el capítulo"><Libro /></button>}
        <button onClick={() => acciones.compartir(ref, unidad.texto, vista)} aria-label="Compartir"><Compartir /></button>
      </div>
      {unidad.amigo && <Reaccionar amigo={unidad.amigo} responder={() => acciones.historia(unidad.amigo.usuario, unidad.amigo.t)} />}
      {unidad.responde && !delDia && <button className="conectar" onClick={() => acciones.frase(unidad.responde, modo === 'revelar' ? frases[s].join(' ') : '')}>{modo === 'revelar' ? 'Responder a esta frase' : `Responder a ${unidad.responde.nombre}`}</button>}
      {delDia && tope === frases.length - 1 && <BotonEco abrir={acciones.eco} />}
      {unidad.ora && tope === frases.length - 1 && <button className="conectar" onClick={() => acciones.nota(ref)}>{notas[ref] ? 'Ver mi oración' : 'Orar con mis palabras'}</button>}
      {unidad.invita && <button className="conectar" onClick={acciones.conectar}>Conectar con @{unidad.invita}</button>}
    </>
  )
}

// En el pasaje de hoy, cuando ya se leyó entero.
function BotonEco({ abrir }) {
  const { eco } = useCuenta()
  const { mio, quienes = [] } = eco?.dia === fechaDe() ? eco : {}
  return (
    <button className="conectar eco" onClick={abrir}>
      {mio ? (quienes.length ? 'Ver qué respondieron' : 'Ver tu respuesta') : preguntaDe(pasajeDelDia())}
      {quienes.length > 0 && <small>{nombrar(quienes)} {quienes.length > 1 ? 'respondieron' : 'respondió'}</small>}
    </button>
  )
}

// El nombre abre las demás versiones; el dueño de los derechos lleva a su página.
function Version({ version, abrir }) {
  const { nombre, rotulo, enlace } = VERSIONES[version]
  const [sigla, dueño] = rotulo?.split(' © ') ?? [nombre]
  return <><button className="version" aria-label={`${nombre}. Ver en otras versiones`} onClick={abrir}>{sigla}<Abre /></button>{dueño && <a href={enlace} target="_blank" rel="noreferrer">© {dueño}</a>}</>
}

// Papelitos que caen una vez. Cada uno con su lugar, color y giro, siempre los mismos.
const COLORES = ['#ffc64a', '#ff7a59', '#5ad1b0', '#7aa8ff', '#fff', '#f48fb1']
function Confeti({ n }) {
  return (
    <span className="confeti" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 61) % 100, b = (i * 37) % 10
        return <i key={i} style={{ left: `${a}%`, background: COLORES[i % COLORES.length], width: 7 + (b % 3) * 3, height: 10 + (b % 4) * 3, borderRadius: b % 3 ? 2 : '50%', '--x': `${(b - 4.5) * 9}px`, '--g': `${(b + 2) * 130}deg`, animationDelay: `${(i % 9) * 0.07}s`, animationDuration: `${1.9 + (b % 5) * 0.28}s` }} />
      })}
    </span>
  )
}

// El número sube delante de los ojos: muestra el de ayer y salta al de hoy.
function Cuenta({ n, t, sube }) {
  const [visto, setVisto] = useState(n)
  useEffect(() => {
    if (!sube || n < 1) { setVisto(n); return }
    setVisto(n - 1)
    const r = setTimeout(() => setVisto(n), Math.max(0, t + SUBE_A * 1000 - Date.now()))
    return () => clearTimeout(r)
  }, [n, t, sube])
  return <b key={visto} data-subio={visto === n && sube || undefined}>{visto}</b>
}

function Pausa({ unidad, acciones }) {
  const { juntos, dias, festejo, capitulos, rachas, historiasLeidas, invita } = useGuardado()
  if (unidad.tipo === 'version') {
    return (
      <div className="pausa elegir-version">
        <h2>¿Cómo prefieres leerla?</h2>
        <p>Después puedes cambiarla tocando su nombre.</p>
        {unidad.muestras.map((m) => <button key={m.id} className="muestra" onClick={() => acciones.version(m.id)}><strong>{m.nombre}</strong><span>{m.texto}</span></button>)}
      </div>
    )
  }
  if (unidad.tipo === 'animo') {
    return (
      <div className="pausa">
        <Rulo medida={96} />
        <h2>¿Cómo llegas hoy?</h2>
        <ul>{ANIMOS.map(([t, id]) => <li key={t}><button className="ficha" onClick={() => acciones.tema(id)}>{t}</button></li>)}</ul>
        <p>O sigue deslizando.</p>
      </div>
    )
  }
  if (unidad.tipo === 'historia') {
    return (
      <div className="pausa">
        <p>{unidad.invita ? `@${unidad.invita} te comparte una historia` : 'Una historia de la Biblia'}</p>
        <h2>{unidad.titulo}</h2>
        <p>{unidad.intro}</p>
        <div className="botones">
          <button className="boton" onClick={() => acciones.saltar(1)}>Empezar</button>
          {!unidad.sola && <button className="enlace" onClick={() => acciones.saltar(unidad.de + 1)}>Ahora no</button>}
          {!unidad.invita && <button className="enlace" onClick={() => acciones.compartirHistoria(unidad.id)}>Compartir</button>}
        </div>
      </div>
    )
  }
  if (unidad.tipo === 'finHistoria') {
    const { titulo, partes } = HISTORIA[unidad.id]
    return (
      <div className="pausa">
        <p>Fin de la historia</p>
        <h2>{titulo}</h2>
        <div className="botones">
          <button className="boton" onClick={() => acciones.contar(otraHistoria(unidad.id, historiasLeidas))}>Otra historia</button>
          <button className="enlace" onClick={() => acciones.compartirHistoria(unidad.id)}>Compartir</button>
          {unidad.invita && invita?.de === unidad.invita && <button className="enlace" onClick={acciones.conectar}>Conectar con @{unidad.invita}</button>}
          <button className="enlace" onClick={() => acciones.contexto(partes[0])}>Ver el capítulo</button>
        </div>
      </div>
    )
  }
  if (unidad.tipo === 'memoria') {
    return (
      <div className="pausa repaso">
        <h2>¿Cómo seguía?</h2>
        <p>Guardaste {nombreRef(unidad.refe)}.</p>
        <p className="texto" lang="es">
          {unidad.palabras.map((w, i) => <span key={i}>{w.antes}{w.paso > 1 ? w.medio : <><i aria-hidden="true">{w.medio}</i><span className="solo-lector">palabra escondida</span></>}{w.despues} </span>)}
        </p>
        <button className="boton" onClick={() => acciones.memoria(unidad.refe, unidad.textoEntero)}>Aprenderlo de memoria</button>
      </div>
    )
  }
  if (unidad.tipo === 'fin') {
    const leidos = Object.keys(capitulos).length
    const r = racha(dias), f = festejo?.c === `${unidad.libro}.${unidad.cap}` ? festejo : null
    const deDos = juntos && (unidad.dia !== undefined || (juntos.libro === unidad.libro && juntos.cap === unidad.cap)) && juntos
    return (
      <div className="pausa festejo" data-sube={f?.subio || undefined} data-meta={f?.meta || undefined}>
        {rachas && f && (f.subio || f.meta) && <Confeti key={f.t} n={f.meta ? 44 : 20} />}
        <div className="festeja">{rachas && <span className="rayos" />}<RuloVivo gesto="celebra" medida={132} /></div>
        <h2>{f?.entero ? `Terminaste todo ${LIBRO[unidad.libro].nombre}` : `Terminaste ${LIBRO[unidad.libro].nombre} ${unidad.cap}`}</h2>
        {rachas && <>
        <dl className="logros">
          <div data-racha><dd><Lampara encendida={r.n > 0} medida={30} /><Cuenta n={r.n} t={f?.t} sube={f?.subio} /></dd><dt>{r.n === 1 ? 'día seguido' : 'días seguidos'}</dt></div>
          <div><dd><Cuenta n={leidos} t={f?.t} sube={f?.nuevo} /></dd><dt>{leidos === 1 ? 'capítulo leído' : 'capítulos leídos'}</dt></div>
        </dl>
        <Semana dias={dias} />
        </>}
        <p>{f?.volvio ? 'Volviste. Eso es lo que cuenta.' : 'Háblalo con Dios un minuto, con tus palabras.'}</p>
        {deDos?.solo ? <button className="boton" onClick={() => acciones.leccion(deDos.plan)}>Seguir con {deDos.nombre}</button>
          : deDos ? <button className="boton" onClick={() => acciones.lectura(deDos.id)}>Contarle a {deDos.nombre}</button>
          : <button className="boton" onClick={() => acciones.nota(`${unidad.libro}.${unidad.cap}.1`)}>Escribir una nota</button>}
      </div>
    )
  }
  return <Elegir {...{ unidad, acciones }} />
}

// Elegir uno: queda guardado, se lee entero y se puede compartir. De a uno; «Elegir otro» deshace.
function Elegir({ unidad, acciones }) {
  const { corazones } = useGuardado()
  const { chats } = useCuenta()
  const [ref, setRef] = useState(null)
  const [nuevo, setNuevo] = useState(false) // lo guardó esta elección, no estaba de antes
  const [subida, setSubida] = useState(false)
  if (ref) {
    const elegirOtro = () => { if (nuevo && corazones[ref]) acciones.corazon(ref); setRef(null); setSubida(false) }
    return (
      <div className="pausa elegido">
        <h2>{nombreRef(ref)}</h2>
        <p className="texto" lang="es">{unidad.textos[ref]}</p>
        <p role="status">{corazones[ref] ? 'Lo guardaste en Mi perfil.' : 'Ya no está guardado.'}</p>
        <div className="botones">
          {chats?.some((c) => c.estado === 'amigos') && <button className="boton" disabled={subida} onClick={async () => { setSubida(true); if (!await acciones.subir(ref)) setSubida(false) }}>{subida ? 'En tu historia' : 'Agregar a mi historia'}</button>}
          <button className="boton" onClick={() => acciones.compartir(ref, unidad.textos[ref])}>Compartir</button>
        </div>
        <div><button className="enlace" onClick={() => acciones.memoria(ref, unidad.textos[ref])}>Aprenderlo de memoria</button> <button className="enlace" onClick={elegirOtro}>Elegir otro</button></div>
      </div>
    )
  }
  const elegir = (r) => { setNuevo(!corazones[r]); if (!corazones[r]) acciones.corazon(r); setRef(r) }
  return (
    <div className="pausa">
      <h2>¿Con cuál te quedas?</h2>
      <p>Pasaron {unidad.refs.length} pasajes. Toca uno para leerlo de nuevo y guardarlo.</p>
      <ul>
        {unidad.refs.map((r) => (
          <li key={r}>
            <button className="ficha" onClick={() => elegir(r)}>{nombreRef(r)}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default memo(Tarjeta)
