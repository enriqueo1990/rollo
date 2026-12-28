import { useEffect, useState } from 'react'
import { TEMAS } from './datos/temas.js'
import { LIBROS } from './datos/libros.js'
import { arte } from './lib/arte.js'
import { hash } from './lib/azar.js'
import { PALETAS } from './lib/paletas.js'
import { textoDe } from './lib/biblia.js'
import { nombreRef } from './lib/ref.js'
import { CITA, esCita } from './datos/citas.js'
import { useCuenta } from './lib/api.js'
import { useGuardado, guardar } from './lib/guardado.js'
import { aspectoDe } from './lib/aspecto.js'
import { Corazon, Nota, Libro, Compartir } from './iconos.jsx'

export function PantallaTemas({ abrir }) {
  const { temas } = useGuardado()
  const seguir = (id) => guardar({ temas: temas.includes(id) ? temas.filter((t) => t !== id) : [...temas, id] })
  return (
    <main className="pantalla">
      <h1>Temas</h1>
      <p className="entrada">{temas.length ? 'Para ti se arma con los temas que sigues.' : 'Sigue los que te interesan y Para ti se armará con ellos.'}</p>
      <ul className="temas">
        {TEMAS.map((t) => {
          const p = PALETAS[t.color]
          const sigue = temas.includes(t.id)
          return (
            <li key={t.id} style={{ background: p.campo, color: p.tinta }}>
              <svg viewBox="0 0 420 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: arte(t.motivo, p, hash(t.id), 420) }} />
              <button className="tema" onClick={() => abrir(t.id)}>{t.nombre}</button>
              <button className="seguir" aria-pressed={sigue} aria-label={`${sigue ? 'Dejar de seguir' : 'Seguir'} ${t.nombre}`}
                style={sigue ? { background: p.hondo, color: '#fff' } : { background: p.tinta, color: p.campo }}
                onClick={() => seguir(t.id)}>{sigue ? 'Siguiendo' : 'Seguir'}</button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

export function PantallaLibros({ leerDesde }) {
  const { capitulos, lugar } = useGuardado()
  const [abierto, setAbierto] = useState(null)
  const leidos = (l) => Array.from({ length: l.capitulos }, (_, i) => capitulos[`${l.codigo}.${i + 1}`]).filter(Boolean).length
  return (
    <main className="pantalla">
      <h1>Libros</h1>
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
                  <button className="libro" aria-expanded={esta} onClick={() => setAbierto(esta ? null : l.codigo)}>
                    <span>{l.nombre}</span>
                    <small>{n ? `${n} de ${l.capitulos}` : l.capitulos}</small>
                  </button>
                  {esta && (
                    <div className="caps">
                      {Array.from({ length: l.capitulos }, (_, i) => (
                        <button key={i} data-leido={capitulos[`${l.codigo}.${i + 1}`]} aria-label={`Capítulo ${i + 1}${capitulos[`${l.codigo}.${i + 1}`] ? ', leído' : ''}`}
                          onClick={() => leerDesde(`${l.codigo}.${i + 1}.1`)}>{i + 1}</button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}

function Guardado({ refe, acciones }) {
  const { version, notas, corazones } = useGuardado()
  const cita = CITA[refe]
  const [texto, setTexto] = useState(cita?.texto ?? '')
  useEffect(() => {
    if (!cita) textoDe(version, refe).then(setTexto, () => setTexto('No se pudo cargar el texto.'))
  }, [version, refe, cita])
  const vista = aspectoDe(refe, texto)
  const p = vista.paleta
  return (
    <li data-cita={!!cita || undefined} style={{ background: p.campo, color: p.tinta }}>
      <h2>{cita?.autor ?? nombreRef(refe)}</h2>
      {cita && <p className="menor">{cita.detalle}</p>}
      {cita?.pregunta && <p><strong>{cita.pregunta}</strong></p>}
      <p>{texto}</p>
      {notas[refe] && <p className="mi-nota" style={{ borderColor: p.a }}>{notas[refe]}</p>}
      <div className="fila">
        <button className="icono" aria-pressed={!!corazones[refe]} aria-label={corazones[refe] ? 'Quitar de guardados' : 'Guardar'} onClick={() => acciones.corazon(refe)}><Corazon lleno={!!corazones[refe]} /></button>
        {!cita && <button className="icono" aria-label="Editar nota" onClick={() => acciones.nota(refe)}><Nota lleno={!!notas[refe]} /></button>}
        {!cita && <button className="icono" aria-label="Ver capítulo" onClick={() => acciones.contexto(refe)}><Libro /></button>}
        <button className="icono" aria-label="Compartir" onClick={() => acciones.compartir(refe, texto, vista)}><Compartir /></button>
      </div>
    </li>
  )
}

export function PantallaPerfil({ acciones, abrirCuenta }) {
  const { yo } = useCuenta()
  const { corazones, notas } = useGuardado()
  // Se fija al entrar: quitar un corazón por error no hace desaparecer la tarjeta.
  const [refs] = useState(() => [...new Set([...Object.keys(corazones).sort((a, b) => corazones[b] - corazones[a]), ...Object.keys(notas)])].filter((r) => !esCita(r) || CITA[r]))
  return (
    <main className="pantalla">
      <h1>{yo?.nombre ?? 'Mi perfil'}</h1>
      <div className="datos">
        <p>{yo ? `@${yo.usuario}` : 'Con una cuenta puedes enviar pasajes a tus amigos. Lo que guardas queda en este dispositivo.'}</p>
        <button className="enlace" onClick={abrirCuenta}>{yo ? 'Mi cuenta y avisos' : 'Crear cuenta o entrar'}</button>
      </div>
      <h2>Guardados</h2>
      {refs.length
        ? <ul className="guardados">{refs.map((r) => <Guardado key={r} refe={r} acciones={acciones} />)}</ul>
        : <p className="entrada">Toca dos veces un versículo mientras deslizas y lo encontrarás aquí, junto con tus notas.</p>}
    </main>
  )
}
