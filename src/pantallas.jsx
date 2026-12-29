import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { TEMAS } from './datos/temas.js'
import { LIBROS } from './datos/libros.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { useCuenta } from './lib/api.js'
import { PLANES } from './datos/planes.js'
import { primerNombre } from './datos/reacciones.js'
import { hash } from './lib/azar.js'
import { pasajeDelDia } from './lib/dia.js'
import { PALETAS } from './lib/paletas.js'
import { nombreRef } from './lib/ref.js'
import { cargarLibro, esRemota, LOCALES } from './lib/biblia.js'
import { useGuardado, seguirTema } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { Buscador, Resultados } from './buscar.jsx'
import { Flecha, Invitar } from './iconos.jsx'
import { EntradaJuego } from './juego.jsx'

const SECCIONES = [['temas', 'Temas'], ['libros', 'Libros'], ['lecturas', 'Lecturas']]

// El paisaje de la tarjeta de hoy se arma tan ancho como ella. Si solo se agrandara, en una pantalla ancha el suelo taparía el título.
const ANCHOS = [['(min-width: 700px)', 2900], ['(min-width: 520px)', 2000]].map(([q, W]) => [matchMedia(q), W])
const anchoHoy = () => ANCHOS.find(([m]) => m.matches)?.[1] ?? 1240
const alCambiarAncho = (f) => { ANCHOS.forEach(([m]) => m.addEventListener('change', f)); return () => ANCHOS.forEach(([m]) => m.removeEventListener('change', f)) }

export function PantallaExplorar({ seccion, cambiar, busca, buscar, abrirHoy, abrir, abrirPasaje, leerDesde, abrirHoja }) {
  const W = useSyncExternalStore(alCambiarAncho, anchoHoy)
  const hoy = pasajeDelDia()
  const p = PALETAS[hash(hoy) % PALETAS.length]
  return (
    <main className="pantalla">
      <div className="titular"><h1>Explorar</h1><button className="icono" aria-label="Invitar a un amigo" onClick={() => abrirHoja({ tipo: 'enlace' })}><Invitar /></button></div>
      <Buscador valor={busca} cambiar={buscar} />
      {busca.trim() ? <Resultados texto={busca} abrirTema={abrir} abrirPasaje={abrirPasaje} leerDesde={leerDesde} /> : <>
      <button className="tarjeta-hoy" onClick={() => abrirHoy(hoy)} style={{ background: p.campo, color: p.tinta }}>
        <svg viewBox={`0 -90 ${W} 450`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[hash(hoy) % NOMBRES_MOTIVO.length], p, hash(hoy), W) }} />
        <span>Pasaje de hoy</span><strong>{nombreRef(hoy)}</strong>
      </button>
      <EntradaJuego abrir={() => abrirHoja({ tipo: 'juego' })} />
      <div className="secciones" style={{ '--va': SECCIONES.findIndex(([id]) => id === seccion) }}>{SECCIONES.map(([id, n]) => <button key={id} aria-pressed={seccion === id} onClick={() => cambiar(id)}>{n}</button>)}</div>
      <div className="seccion">{seccion === 'temas' ? <Temas abrir={abrir} /> : seccion === 'libros' ? <Libros leerDesde={leerDesde} /> : <Lecturas abrirHoja={abrirHoja} />}</div>
      </>}
    </main>
  )
}

// Las mismas que se leen de a dos, para hacerlas a solas. Arriba, las que están a medias con un amigo.
function Lecturas({ abrirHoja }) {
  const { planes } = useGuardado()
  const { lecturas } = useCuenta()
  return (
    <>
      {lecturas.length > 0 && (
        <section><h2>Con tus amigos</h2>
          <ul className="planes">{lecturas.map((l) => <Plan key={l.id} id={l.plan} van={l.mias} detalle={`Con ${primerNombre(l.nombre)}, que va por ${l.suyas} de ${l.total}`} abrir={() => abrirHoja({ tipo: 'lectura', id: l.id })} />)}</ul>
        </section>
      )}
      <section><h2>{lecturas.length ? 'A tu ritmo' : 'Lee un libro corto'}</h2>
        <ul className="planes">{Object.entries(PLANES).map(([id, x]) => <Plan key={id} id={id} van={planes[id]?.length ?? 0} detalle={x.detalle} abrir={() => abrirHoja({ tipo: 'leccion', plan: id })} />)}</ul>
        <p className="menor">Para leer uno con un amigo, abre su chat y toca el botón +.</p>
      </section>
    </>
  )
}

function Plan({ id, van, detalle, abrir }) {
  const plan = PLANES[id]
  const p = PALETAS[hash(id) % PALETAS.length]
  return (
    <li><button onClick={abrir} style={{ background: p.campo, color: p.tinta }}>
      <strong>{plan.nombre}</strong><span>{detalle}</span>
      <em>{van ? `Vas por ${van} de ${plan.dias.length}` : `${plan.dias.length} capítulos`}</em>
    </button></li>
  )
}

function Temas({ abrir }) {
  const { temas } = useGuardado()
  const seguir = (id) => { seguirTema(id); pronto() }
  return (
    <>
      <p className="entrada">{temas.length ? 'Para ti se arma con los temas que sigues.' : 'Sigue los que te interesan y Para ti se armará con ellos.'}</p>
      <ul className="temas">
        {TEMAS.map((t) => {
          const p = PALETAS[t.color]
          const sigue = temas.includes(t.id)
          return (
            <li key={t.id} style={{ background: p.campo, color: p.tinta }}>
              <svg viewBox="0 -70 420 430" preserveAspectRatio="xMidYMax meet" aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: arte(t.motivo, p, hash(t.id), 420) }} />
              <button className="tema" onClick={() => abrir(t.id)}>{t.nombre}</button>
              <button className="seguir" aria-pressed={sigue} aria-label={`${sigue ? 'Dejar de seguir' : 'Seguir'} ${t.nombre}`}
                style={sigue ? { background: p.hondo, color: '#fff' } : { background: p.tinta, color: p.campo }}
                onClick={() => seguir(t.id)}>{sigue ? 'Siguiendo' : 'Seguir'}</button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Libros({ leerDesde }) {
  const { capitulos, lugar } = useGuardado()
  const [abierto, setAbierto] = useState(null)
  const [cap, setCap] = useState(null)
  const leidos = (l) => Array.from({ length: l.capitulos }, (_, i) => capitulos[`${l.codigo}.${i + 1}`]).filter(Boolean).length
  return (
    <>
      <button className="boton" onClick={() => leerDesde(`${lugar.libro}.${lugar.cap}.${lugar.ver}`)}>
        Seguir en {nombreRef(`${lugar.libro}.${lugar.cap}.${lugar.ver}`)}
      </button>
      {[['NT', 'Nuevo Testamento'], ['AT', 'Antiguo Testamento']].map(([id, nombre]) => (
        <section key={id}>
          <h2>{nombre}</h2>
          <ul className="libros">
            {LIBROS.filter((l) => l.testamento === id).map((l) => {
              const n = leidos(l)
              const esta = abierto === l.codigo
              return (
                <li key={l.codigo}>
                  <button className="libro" aria-expanded={esta} onClick={() => { setAbierto(esta ? null : l.codigo); setCap(null) }}>
                    <span>{l.nombre}</span>
                    <small>{n ? `${n} de ${l.capitulos}` : l.capitulos}</small>
                  </button>
                  {esta && cap && <Versiculos key={cap} libro={l} cap={cap} volver={() => setCap(null)} leerDesde={leerDesde} />}
                  {esta && !cap && (
                    <div className="caps">
                      {Array.from({ length: l.capitulos }, (_, i) => (
                        <button key={i} data-leido={capitulos[`${l.codigo}.${i + 1}`]} aria-label={`Capítulo ${i + 1}${capitulos[`${l.codigo}.${i + 1}`] ? ', leído' : ''}`}
                          onClick={() => setCap(i + 1)}>{i + 1}</button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}

// Del capítulo al versículo. Cuántos hay se mira en una Biblia que está en la app, aunque se lea en otra.
function Versiculos({ libro, cap, volver, leerDesde }) {
  const { version } = useGuardado()
  const [cuantos, setCuantos] = useState(0)
  const [error, setError] = useState(false)
  const el = useRef(null)
  useEffect(() => { el.current.scrollIntoView({ block: 'nearest' }) }, [cuantos])
  useEffect(() => {
    let activo = true
    cargarLibro(esRemota(version) ? LOCALES[0] : version, libro.codigo).then((l) => activo && setCuantos(l[cap - 1].length), () => activo && setError(true))
    return () => { activo = false }
  }, [version, libro, cap])
  const ir = (v) => leerDesde(`${libro.codigo}.${cap}.${v}`)
  return (
    <div className="versiculos" ref={el}>
      <div className="fila"><button className="icono atras" aria-label="Volver a los capítulos" onClick={volver}><Flecha arriba /></button><h3>{libro.nombre} {cap}</h3></div>
      <button className="boton" onClick={() => ir(1)}>Leer desde el principio</button>
      {error ? <p className="menor">No se pudieron cargar los versículos. Revisa tu conexión.</p> : <p className="menor">O elige un versículo:</p>}
      <div className="caps">{Array.from({ length: cuantos }, (_, i) => <button key={i} aria-label={`Versículo ${i + 1}`} onClick={() => ir(i + 1)}>{i + 1}</button>)}</div>
    </div>
  )
}
