import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { TEMAS, TEMA } from './datos/temas.js'
import { ANIMOS } from './datos/animos.js'
import { LIBROS, LIBRO } from './datos/libros.js'
import { GRUPOS, ESTANTES } from './datos/explorar.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { useCuenta } from './lib/api.js'
import { PLANES } from './datos/planes.js'
import { HISTORIAS } from './datos/historias.js'
import { ESCENAS } from './escenas/lista.js'
import { primerNombre } from './datos/reacciones.js'
import { hash } from './lib/azar.js'
import { pasajeDelDia } from './lib/dia.js'
import { PALETAS } from './lib/paletas.js'
import { nombreRef } from './lib/ref.js'
import { cargarLibro, esRemota, LOCALES, textoDe } from './lib/biblia.js'
import { useGuardado, seguirTema } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { Buscador, Resultados } from './buscar.jsx'
import { Hoja } from './hojas.jsx'
import { Flecha, Invitar, Listo } from './iconos.jsx'
import { EntradaJuego } from './juego.jsx'

const SECCIONES = [['hoy', 'Hoy'], ['temas', 'Temas'], ['libros', 'Libros'], ['lecturas', 'Lecturas']]
const PRUEBAS = ['Juan 3:16', 'Salmos 23', 'paz', 'perdón', 'buen pastor']
const colores = (p) => ({ background: p.campo, color: p.tinta })
const papeles = (p) => ({ '--campo': p.campo, '--tinta': p.tinta, '--hondo': p.hondo })

// El paisaje de la tarjeta de hoy se arma tan ancho como ella: si solo se agrandara, en una pantalla ancha se vería apenas el suelo.
const ANCHOS = [['(min-width: 700px)', 2900], ['(min-width: 520px)', 2000]].map(([q, W]) => [matchMedia(q), W])
const anchoHoy = () => ANCHOS.find(([m]) => m.matches)?.[1] ?? 1240
const alCambiarAncho = (f) => { ANCHOS.forEach(([m]) => m.addEventListener('change', f)); return () => ANCHOS.forEach(([m]) => m.removeEventListener('change', f)) }

const Arte = ({ motivo, p, semilla, W = 420, caja }) => (
  <svg viewBox={caja} preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(motivo, p, hash(semilla), W) }} />
)
// Un recorte angosto de paisaje, para que cada lectura tenga su cara.
const Paisaje = ({ p, semilla }) => (
  <svg viewBox="120 0 180 300" preserveAspectRatio="xMidYMax slice" style={{ background: p.campo }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[hash(semilla) % NOMBRES_MOTIVO.length], p, hash(semilla), 420) }} />
)
const Avance = ({ van, de }) => <i className="avance" style={{ '--va': van / de }} />

// El texto en la versión de la persona. null mientras llega; '' si no se pudo.
function useTexto(ref) {
  const { version } = useGuardado()
  const [texto, setTexto] = useState(null)
  useEffect(() => {
    let vale = true
    setTexto(null)
    textoDe(version, ref).then((t) => vale && setTexto(t), () => vale && setTexto(''))
    return () => { vale = false }
  }, [version, ref])
  return texto
}

export function PantallaExplorar({ seccion, cambiar, busca, buscar, buscando, setBuscando, abrirHoy, abrir, abrirHistoria, abrirPasaje, leerDesde, abrirHoja }) {
  const pantalla = useRef(null)
  // La sección nueva empieza por arriba; si el título ya se había ido, sigue escondido.
  useLayoutEffect(() => {
    const el = pantalla.current
    const tapa = el.querySelector('.tapa')
    // La barra se fija debajo de la hora del teléfono: sin descontar esa franja, tapaba el primer título.
    el.scrollTop = Math.min(el.scrollTop, tapa.previousElementSibling.offsetHeight - (parseFloat(getComputedStyle(tapa).top) || 0))
  }, [seccion])
  const activo = buscando || !!busca
  const cancelar = () => { document.activeElement?.blur(); buscar(''); setBuscando(false) }
  return (
    <main className="pantalla explorar" ref={pantalla}>
      <div className="titular"><h1>Explorar</h1><button className="icono" aria-label="Invitar a un amigo" onClick={() => abrirHoja({ tipo: 'enlace' })}><Invitar /></button></div>
      <div className="tapa">
        <div className="busca" onFocus={(e) => e.target.matches('input') && setBuscando(true)} onKeyDown={(e) => e.key === 'Escape' && cancelar()}>
          <Buscador valor={busca} cambiar={buscar} />
          {activo && <button className="cancelar" onClick={cancelar}>Cancelar</button>}
        </div>
        {!activo && <div className="segmentos" role="group" aria-label="Qué explorar" style={{ '--n': SECCIONES.length, '--va': SECCIONES.findIndex(([id]) => id === seccion) }}>{SECCIONES.map(([id, n]) => <button key={id} aria-pressed={seccion === id} onClick={() => cambiar(id)}>{n}</button>)}</div>}
      </div>
      {busca.trim() ? <Resultados texto={busca} abrirHistoria={abrirHistoria} abrirTema={(id) => abrirHoja({ tipo: 'tema', id })} abrirPasaje={abrirPasaje} leerDesde={leerDesde} />
        : activo ? <section className="pruebas"><h2>Prueba con</h2><div>{PRUEBAS.map((t) => <button key={t} className="pastilla" onClick={() => buscar(t)}>{t}</button>)}</div></section>
          : (
            <div className="seccion">
              {seccion === 'hoy' ? <Hoy abrirHoy={abrirHoy} abrir={abrir} leerDesde={leerDesde} abrirHoja={abrirHoja} />
                : seccion === 'temas' ? <Temas abrirHoja={abrirHoja} />
                  : seccion === 'libros' ? <Libros abrirHoja={abrirHoja} /> : <Lecturas abrirHistoria={abrirHistoria} abrirHoja={abrirHoja} />}
            </div>
          )}
    </main>
  )
}

function Hoy({ abrirHoy, abrir, leerDesde, abrirHoja }) {
  const W = useSyncExternalStore(alCambiarAncho, anchoHoy)
  const { lugar, leyo, planes, capitulos } = useGuardado()
  const { lecturas } = useCuenta()
  const hoy = pasajeDelDia()
  const texto = useTexto(hoy)
  const p = PALETAS[hash(hoy) % PALETAS.length]
  const libro = LIBRO[lugar.libro]
  const aMedias = Object.keys(PLANES).filter((id) => planes[id]?.length && planes[id].length < PLANES[id].dias.length)
  return (
    <>
      <button className="tarjeta-hoy" onClick={() => abrirHoy(hoy)} style={colores(p)}>
        <span><small>Pasaje de hoy</small>{texto !== '' && <strong>{texto}</strong>}<b>{nombreRef(hoy)}</b></span>
        <Arte motivo={NOMBRES_MOTIVO[hash(hoy) % NOMBRES_MOTIVO.length]} p={p} semilla={hoy} W={W} caja={`0 60 ${W} 300`} />
      </button>
      <section><h2>¿Cómo llegas hoy?</h2>
        <div className="animos">{ANIMOS.map(([frase, id]) => <button key={id} style={papeles(PALETAS[TEMA[id].color])} onClick={() => abrir(id)}><i className="color" />{frase}</button>)}</div>
      </section>
      <section><h2>{leyo || aMedias.length || lecturas.length ? 'Sigue donde quedaste' : 'Empieza a leer'}</h2>
        <ul className="seguimos">
          <Sigue nombre={`${libro.nombre} ${lugar.cap}`} detalle="La Biblia en orden" van={leidosDe(libro, capitulos)} de={libro.capitulos} abrir={() => leerDesde(`${lugar.libro}.${lugar.cap}.${lugar.ver}`)} />
          {lecturas.map((l) => <Sigue key={l.id} nombre={PLANES[l.plan].nombre} detalle={`Con ${primerNombre(l.nombre)}, que va por ${l.suyas}`} van={l.mias} de={l.total} abrir={() => abrirHoja({ tipo: 'lectura', id: l.id })} />)}
          {aMedias.map((id) => <Sigue key={id} nombre={PLANES[id].nombre} detalle={PLANES[id].detalle} van={planes[id].length} de={PLANES[id].dias.length} abrir={() => abrirHoja({ tipo: 'leccion', plan: id })} />)}
        </ul>
      </section>
      <EntradaJuego abrir={() => abrirHoja({ tipo: 'juego' })} />
    </>
  )
}
const Sigue = ({ nombre, detalle, van, de, abrir }) => (
  <li><button onClick={abrir}><span><strong>{nombre}</strong><small>{detalle}</small></span>{van > 0 && <><em>{van} de {de}</em><Avance van={van} de={de} /></>}</button></li>
)

function Temas({ abrirHoja }) {
  const { temas } = useGuardado()
  const sigue = TEMAS.filter((t) => temas.includes(t.id)).map((t) => t.nombre)
  return (
    <>
      <p className="entrada">{!sigue.length ? 'Toca uno para ver qué trae. Con los que sigas se arma Para\u00a0ti.' : sigue.length < 4 ? `Sigues ${new Intl.ListFormat('es').format(sigue)}. Con eso se arma Para\u00a0ti.` : `Sigues ${sigue.length} temas. Con ellos se arma Para\u00a0ti.`}</p>
      {GRUPOS.map(([nombre, ids]) => (
        <section key={nombre}><h2>{nombre}</h2>
          <ul className="temas">{ids.map((id) => {
            const t = TEMA[id], p = PALETAS[t.color]
            return (
              <li key={id}><button style={colores(p)} onClick={() => abrirHoja({ tipo: 'tema', id })}>
                <Arte motivo={t.motivo} p={p} semilla={id} caja="0 0 420 360" />
                <strong>{t.nombre}</strong>
                {temas.includes(id) && <span className="sigues" style={{ background: p.tinta, color: p.campo }}><Listo /><span className="solo-lector">Lo sigues</span></span>}
              </button></li>
            )
          })}</ul>
        </section>
      ))}
    </>
  )
}

// Qué trae un tema, antes de abrirlo o de seguirlo.
export function HojaTema({ id, cerrar, abrir }) {
  const { temas } = useGuardado()
  const t = TEMA[id], p = PALETAS[t.color], sigue = temas.includes(id)
  return (
    <Hoja titulo={t.nombre} cerrar={cerrar}>
      <div className="portada" style={colores(p)}><Arte motivo={t.motivo} p={p} semilla={id} W={1240} caja="0 60 1240 300" /><span>{t.refs.length} pasajes</span></div>
      <div className="botones">
        <button className="boton" onClick={() => abrir(id)}>Empezar a deslizar</button>
        <button className="boton claro" aria-pressed={sigue} onClick={() => { seguirTema(id); pronto() }}>{sigue && <Listo />}{sigue ? 'Siguiendo' : 'Seguir'}</button>
      </div>
      <ul className="hallados">{t.refs.slice(0, 3).map((ref) => <Muestra key={ref} refe={ref} abrir={() => abrir(id, ref)} />)}</ul>
    </Hoja>
  )
}
function Muestra({ refe, abrir }) {
  const texto = useTexto(refe)
  return <li><button onClick={abrir}><strong>{nombreRef(refe)}</strong><span>{texto ?? '…'}</span></button></li>
}

const leidosDe = (l, capitulos) => Array.from({ length: l.capitulos }, (_, i) => capitulos[`${l.codigo}.${i + 1}`]).filter(Boolean).length

function Libros({ abrirHoja }) {
  const { capitulos, lugar } = useGuardado()
  const [parte, setParte] = useState(LIBRO[lugar.libro].testamento)
  return (
    <>
      <div className="parte" role="group" aria-label="Qué parte de la Biblia">
        {[['NT', 'Nuevo Testamento'], ['AT', 'Antiguo Testamento']].map(([id, n]) => <button key={id} aria-pressed={parte === id} onClick={() => setParte(id)}>{n}</button>)}
      </div>
      {ESTANTES[parte].map(({ nombre, desde, hasta, color }) => (
        <section key={nombre}><h2>{nombre}</h2>
          <ul className="estante">{LIBROS.slice(LIBROS.indexOf(LIBRO[desde]), LIBROS.indexOf(LIBRO[hasta]) + 1).map((l) => {
            const n = leidosDe(l, capitulos)
            return (
              <li key={l.codigo}><button style={papeles(PALETAS[color])} onClick={() => abrirHoja({ tipo: 'libro', id: l.codigo })} aria-label={n ? `${l.nombre}, ${n} de ${l.capitulos} leídos` : l.nombre}>
                <span className="sello-libro">{l.abrev}</span>{l.nombre.replace(' ', '\u00a0')}{n > 0 && <Avance van={n} de={l.capitulos} />}
              </button></li>
            )
          })}</ul>
        </section>
      ))}
    </>
  )
}

export function HojaLibro({ id, cerrar, leerDesde }) {
  const { capitulos } = useGuardado()
  const [cap, setCap] = useState(null)
  const l = LIBRO[id]
  const caps = Array.from({ length: l.capitulos }, (_, i) => i + 1)
  const leido = (c) => capitulos[`${id}.${c}`]
  const n = leidosDe(l, capitulos)
  const aMedias = n > 0 && n < l.capitulos
  return (
    <Hoja titulo={l.nombre} cerrar={cerrar}>
      {cap ? <Versiculos libro={l} cap={cap} volver={() => setCap(null)} leerDesde={leerDesde} /> : (
        <>
          <p className="menor">{n ? `Leíste ${n} de ${l.capitulos}` : l.capitulos === 1 ? 'Un capítulo' : `${l.capitulos} capítulos`}</p>
          <button className="boton" onClick={() => leerDesde(`${id}.${aMedias ? caps.find((c) => !leido(c)) : 1}.1`)}>{aMedias ? `Seguir en el capítulo ${caps.find((c) => !leido(c))}` : 'Leer desde el principio'}</button>
          <div className="caps">{caps.map((c) => <button key={c} data-leido={leido(c)} aria-label={`Capítulo ${c}${leido(c) ? ', leído' : ''}`} onClick={() => setCap(c)}>{c}</button>)}</div>
        </>
      )}
    </Hoja>
  )
}

// Del capítulo al versículo. Cuántos hay se mira en una Biblia que está en la app, aunque se lea en otra.
function Versiculos({ libro, cap, volver, leerDesde }) {
  const { version } = useGuardado()
  const [cuantos, setCuantos] = useState(0)
  const [error, setError] = useState(false)
  const el = useRef(null)
  useEffect(() => { el.current.closest('.hoja-cuerpo').scrollTop = 0; el.current.querySelector('h3').focus({ preventScroll: true }) }, [])
  useEffect(() => {
    let activo = true
    cargarLibro(esRemota(version) ? LOCALES[0] : version, libro.codigo).then((l) => activo && setCuantos(l[cap - 1].length), () => activo && setError(true))
    return () => { activo = false }
  }, [version, libro, cap])
  const ir = (v) => leerDesde(`${libro.codigo}.${cap}.${v}`)
  return (
    <div className="versiculos" ref={el}>
      <div className="fila"><button className="icono atras" aria-label="Volver a los capítulos" onClick={volver}><Flecha arriba /></button><h3 tabIndex="-1">Capítulo {cap}</h3></div>
      <button className="boton" onClick={() => ir(1)}>Leer desde el principio</button>
      {error ? <p className="menor">No se pudieron cargar los versículos. Revisa tu conexión.</p> : <p className="menor">O elige un versículo:</p>}
      <div className="caps">{Array.from({ length: cuantos }, (_, i) => <button key={i} aria-label={`Versículo ${i + 1}`} onClick={() => ir(i + 1)}>{i + 1}</button>)}</div>
    </div>
  )
}

// Las mismas que se leen de a dos, para hacerlas a solas. Arriba, las que están a medias con un amigo.
function Lecturas({ abrirHistoria, abrirHoja }) {
  const { planes } = useGuardado()
  const { lecturas, yo, chats } = useCuenta()
  const orden = (id) => { const n = planes[id]?.length ?? 0; return n === PLANES[id].dias.length ? 2 : n ? 0 : 1 } // a medias, sin empezar, terminadas
  const conAmigos = yo && chats?.some((c) => c.estado === 'amigos')
  return (
    <>
      {lecturas.length > 0 && (
        <section><h2>Con tus amigos</h2>
          <ul className="lecturas">{lecturas.map((l) => <Plan key={l.id} id={l.plan} van={l.mias} detalle={`Con ${primerNombre(l.nombre)}, que va por ${l.suyas} de ${l.total}`} abrir={() => abrirHoja({ tipo: 'lectura', id: l.id })} />)}</ul>
        </section>
      )}
      <Historias abrir={abrirHistoria} />
      <section><h2>Libros cortos</h2>
        <p className="entrada">Un capítulo por vez, a solas o con un amigo.</p>
        <ul className="lecturas">{Object.keys(PLANES).sort((a, b) => orden(a) - orden(b)).map((id) => <Plan key={id} id={id} van={planes[id]?.length ?? 0} detalle={PLANES[id].detalle} abrir={() => abrirHoja({ tipo: 'leccion', plan: id })} />)}</ul>
      </section>
      <button className="pastilla" onClick={() => abrirHoja({ tipo: conAmigos ? 'leerCon' : 'enlace' })}><Invitar />{conAmigos ? 'Leer con un amigo' : 'Invita a un amigo para leer juntos'}</button>
    </>
  )
}

// Escenas de la Biblia en pocas tarjetas. Primero las que no leyó.
const A_LA_VISTA = 4
function Historias({ abrir }) {
  const { historiasLeidas } = useGuardado()
  const [todas, setTodas] = useState(false)
  const lista = HISTORIAS.map((h) => [h, PALETAS[ESCENAS[h.id].color]]).sort(([a], [b]) => !!historiasLeidas[a.id] - !!historiasLeidas[b.id])
  return (
    <section><h2>Historias</h2>
      <ul className="temas historias">{lista.slice(0, todas ? undefined : A_LA_VISTA).map(([h, p]) => (
        <li key={h.id}><button style={colores(p)} onClick={() => abrir(h.id)}>
          <img src={`${import.meta.env.BASE_URL}historias/${h.id}.webp`} alt="" width="864" height="540" loading="lazy" decoding="async" />
          <strong>{h.titulo}</strong>
          {historiasLeidas[h.id] && <span className="sigues" style={{ background: p.tinta, color: p.campo }}><Listo /><span className="solo-lector">Leída</span></span>}
        </button></li>
      ))}</ul>
      {!todas && <button className="pastilla mas-historias" onClick={() => setTodas(true)}>Ver las {HISTORIAS.length} historias</button>}
    </section>
  )
}

function Plan({ id, van, detalle, abrir }) {
  const plan = PLANES[id], total = plan.dias.length
  return (
    <li><button onClick={abrir}>
      <Paisaje p={PALETAS[hash(id) % PALETAS.length]} semilla={id} />
      <span>
        <strong>{plan.nombre}</strong><small>{detalle}</small>
        <span className="tramos" aria-hidden="true">{plan.dias.map((_, i) => <i key={i} data-hecho={i < van || undefined} />)}</span>
        <em>{van === total ? 'Terminada' : van ? `Vas por ${van} de ${total}` : `${total} capítulos`}</em>
      </span>
    </button></li>
  )
}
