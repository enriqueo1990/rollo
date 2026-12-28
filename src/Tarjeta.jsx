import { memo, useLayoutEffect, useRef } from 'react'
import { arte } from './lib/arte.js'
import { LIBRO } from './datos/libros.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { VERSIONES } from './lib/biblia.js'
import { useGuardado } from './lib/guardado.js'
import { Reaccionar } from './reaccionar.jsx'
import { primerNombre } from './datos/reacciones.js'
import { ANIMOS } from './datos/animos.js'
import { Corazon, Nota, Libro, Compartir } from './iconos.jsx'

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

function Tarjeta({ clave, k, s, unidad, modo, letra, version, tam, unidaPrevia, unidaSiguiente, paleta, motivo, semilla, registrar, acciones }) {
  const el = useRef(null)
  const fijo = useRef(null)
  const texto = useRef(null)
  const { W, H } = tam

  useLayoutEffect(() => {
    if (texto.current) ajustar(texto.current, `${unidad.uid}|${W}|${H}|${letra}`, W, letra)
  }, [unidad, W, H, letra])

  useLayoutEffect(() => {
    registrar(clave, {
      k, unidaPrevia, unidaSiguiente, el: el.current, fijo: fijo.current,
      nuevas: unidaPrevia ? [...el.current.querySelectorAll('[data-nueva]')] : [],
    })
    return () => registrar(clave)
  }, [clave, k, unidaPrevia, unidaSiguiente, registrar, modo])

  const alto = Math.round(H * 0.42)
  const ancho = Math.round((W / alto) * 360)

  return (
    <article
      ref={el} className="tarjeta" inert={k !== 0} aria-hidden={k !== 0}
      style={{ '--campo': paleta.campo, '--tinta': paleta.tinta, '--hondo': paleta.hondo, '--a': paleta.a, '--b': paleta.b }}
    >
      <svg
        className="arte" viewBox={`0 0 ${ancho} 360`} style={{ height: alto }} preserveAspectRatio="none" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: arte(motivo, paleta, semilla, ancho) }}
      />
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
          <small>{cita ? unidad.detalle : VERSIONES[version].nombre}</small>
          {unidad.deHoy && <small className="de">Pasaje de hoy, el mismo para todos</small>}
          {unidad.amigo && <small className="de">A {primerNombre(unidad.amigo.nombre)} le quedó este hoy</small>}
          {unidad.sigue && <small className="de">Sigues leyendo {LIBRO[leerRef(ref).libro].nombre}</small>}
          {unidad.recuerdo && <small className="de">{unidad.recuerdo}</small>}
          {unidad.de && <small className="de">Te lo envía {unidad.de}</small>}
          {unidad.invita && <small className="de">Te lo comparte @{unidad.invita}</small>}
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
        <button onClick={() => acciones.corazon(ref, vista)} aria-pressed={amado} aria-label="Guardar"><Corazon lleno={amado} /></button>
        {!cita && <button onClick={() => acciones.nota(ref)} aria-label="Escribir una nota"><Nota lleno={!!notas[ref]} /></button>}
        {!cita && <button onClick={() => acciones.contexto(ref)} aria-label="Ver el capítulo"><Libro /></button>}
        <button onClick={() => acciones.compartir(ref, unidad.texto, vista)} aria-label="Compartir"><Compartir /></button>
      </div>
      {unidad.amigo && <Reaccionar amigo={unidad.amigo} responder={() => acciones.historia(unidad.amigo.usuario)} />}
      {unidad.responde && <button className="conectar" onClick={() => acciones.frase(unidad.responde, modo === 'revelar' ? frases[s].join(' ') : '')}>{modo === 'revelar' ? 'Responder a esta frase' : `Responder a ${unidad.responde.nombre}`}</button>}
      {unidad.invita && s === frases.length - 1 && <button className="conectar" onClick={acciones.conectar}>Conectar con @{unidad.invita}</button>}
    </>
  )
}

function Pausa({ unidad, acciones }) {
  const { corazones, juntos } = useGuardado()
  if (unidad.tipo === 'version') {
    return (
      <div className="pausa">
        <h2>¿Cómo prefieres leerla?</h2>
        {unidad.muestras.map((m) => <button key={m.id} className="muestra" onClick={() => acciones.version(m.id)}><strong>{m.nombre}</strong><span>{m.texto}</span></button>)}
        <p>Puedes cambiarla cuando quieras en Ajustes.</p>
      </div>
    )
  }
  if (unidad.tipo === 'animo') {
    return (
      <div className="pausa">
        <h2>¿Cómo llegas hoy?</h2>
        <ul>{ANIMOS.map(([t, id]) => <li key={t}><button className="ficha" onClick={() => acciones.tema(id)}>{t}</button></li>)}</ul>
        <p>O sigue deslizando.</p>
      </div>
    )
  }
  if (unidad.tipo === 'fin') {
    const deDos = juntos?.libro === unidad.libro && juntos.cap === unidad.cap && juntos
    return (
      <div className="pausa">
        <h2>Terminaste {LIBRO[unidad.libro].nombre} {unidad.cap}</h2>
        <p>Háblalo con Dios un minuto, con tus palabras.</p>
        {deDos?.solo ? <button className="boton" onClick={() => acciones.leccion(deDos.plan)}>Seguir con {deDos.nombre}</button>
          : deDos ? <button className="boton" onClick={() => acciones.lectura(deDos.id)}>Contarle a {deDos.nombre}</button>
          : <button className="boton" onClick={() => acciones.nota(`${unidad.libro}.${unidad.cap}.1`)}>Escribir una nota</button>}
      </div>
    )
  }
  return (
    <div className="pausa">
      <h2>¿Con cuál te quedas?</h2>
      <p>Pasaron {unidad.refs.length} pasajes. Elige uno para llevarte hoy.</p>
      <ul>
        {unidad.refs.map((r) => (
          <li key={r}>
            <button className="ficha" aria-pressed={!!corazones[r]} onClick={() => acciones.corazon(r)}>{nombreRef(r)}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default memo(Tarjeta)
