import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Rollo from './Rollo.jsx'
import { PantallaTemas, PantallaLibros, PantallaGuardados } from './pantallas.jsx'
import { HojaNota, HojaCapitulo, HojaAjustes } from './hojas.jsx'
import { Inicio, Temas, Libro, Corazon, Ajustes, Revelar, Completo, Flecha, Cerrar } from './iconos.jsx'
import { useGuardado, guardar, leer, alternarCorazon } from './lib/guardado.js'
import { crearFuente } from './lib/fuentes.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { VERSIONES } from './lib/biblia.js'
import { PALETAS } from './lib/paletas.js'
import { TEMA } from './datos/temas.js'

const NAV = [
  ['inicio', 'Inicio', Inicio], ['temas', 'Temas', Temas], ['libros', 'Libros', Libro], ['guardados', 'Guardados', Corazon],
]

export default function App() {
  const g = useGuardado()
  const [vista, setVista] = useState('inicio')
  const [origen, setOrigen] = useState({ tipo: 'parati' })
  const [paleta, setPaleta] = useState(PALETAS[0])
  const [hoja, setHoja] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [latido, setLatido] = useState(null)
  const rollo = useRef(null)
  const actual = useRef(null)

  const seguidos = g.temas.join()
  const fuente = useMemo(() => crearFuente(origen, {
    version: g.version, seguidos: seguidos ? seguidos.split(',') : [], primeraVez: !leer().aprendio,
  }), [origen, g.version, seguidos])

  useEffect(() => {
    // Safari toma el color de sus barras del fondo del documento.
    const color = vista === 'inicio' ? paleta.campo : '#ffffff'
    document.querySelector('meta[name=theme-color]').content = color
    document.documentElement.style.background = document.body.style.background = color
  }, [paleta, vista])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2200)
    return () => clearTimeout(t)
  }, [aviso])

  const alCambiar = useCallback((unidad, s, p) => {
    setPaleta(p)
    if (actual.current && (actual.current.unidad !== unidad || actual.current.s !== s)) {
      if (!leer().aprendio) guardar({ aprendio: true })
    }
    actual.current = { unidad, s }
    if (origen.tipo !== 'leer') return
    if (unidad.tipo === 'fin') guardar((e) => ({ capitulos: { ...e.capitulos, [`${unidad.libro}.${unidad.cap}`]: true } }))
    else {
      const { libro, cap, desde } = leerRef(unidad.ref)
      guardar({ lugar: { libro, cap, ver: desde } })
    }
  }, [origen])

  const alCorazon = useCallback((ref, punto) => {
    alternarCorazon(ref, true)
    setLatido({ ...punto, id: Date.now() })
  }, [])

  const acciones = useMemo(() => ({
    corazon: (ref) => alternarCorazon(ref),
    nota: (ref) => setHoja({ tipo: 'nota', ref }),
    contexto: (ref) => setHoja({ tipo: 'capitulo', ref }),
    compartir: async (ref, texto) => {
      const mensaje = `${texto}\n\n${nombreRef(ref)} (${VERSIONES[leer().version].nombre})`
      try {
        if (navigator.share) await navigator.share({ text: mensaje })
        else { await navigator.clipboard.writeText(mensaje); setAviso('Versículo copiado') }
      } catch (e) {
        if (e.name !== 'AbortError') setAviso('No se pudo compartir')
      }
    },
  }), [])

  const abrir = (o) => { setOrigen(o); setVista('inicio'); setHoja(null) }
  const leerDesde = (ref) => {
    const { libro, cap, desde } = leerRef(ref)
    guardar({ lugar: { libro, cap, ver: desde } })
    abrir({ tipo: 'leer', libro, cap, ver: desde })
  }
  // Otra versión, mismo lugar.
  const cambiarVersion = (version) => {
    guardar({ version })
    setOrigen((o) => (o.tipo === 'leer' ? { ...o, ...leer().lugar } : { ...o, ref: actual.current?.unidad.ref }))
  }
  const pestaña = (tipo) => abrir(tipo === 'leer' ? { tipo, ...leer().lugar } : { tipo })
  const enInicio = vista === 'inicio'

  return (
    <div className="app" style={{ '--campo': paleta.campo, '--tinta': paleta.tinta, '--hondo': paleta.hondo }}>
      <main className="escena" inert={!enInicio} aria-hidden={!enInicio}>
        <h1 className="solo-lector">Rollo: desliza la Palabra</h1>
        <Rollo ref={rollo} {...{ fuente, alCambiar, alCorazon, acciones }} modo={g.modo} letra={g.letra} version={g.version} />
        <div className="cabecera">
          <button className="icono" onClick={() => setHoja({ tipo: 'ajustes' })} aria-label="Ajustes"><Ajustes /></button>
          {origen.tipo === 'tema' ? (
            <button className="chapa" onClick={() => pestaña('parati')} aria-label={`Salir de ${TEMA[origen.id].nombre}`}>
              {TEMA[origen.id].nombre}<Cerrar />
            </button>
          ) : (
            <div className="pestañas">
              <button aria-current={origen.tipo === 'parati' || undefined} onClick={() => pestaña('parati')}>Para ti</button>
              <button aria-current={origen.tipo === 'leer' || undefined} onClick={() => pestaña('leer')}>Leer</button>
            </div>
          )}
          <button
            className="icono" onClick={() => {
              const modo = g.modo === 'revelar' ? 'completo' : 'revelar'
              guardar({ modo })
              setAviso(modo === 'revelar' ? 'El versículo se revela al deslizar' : 'Un versículo completo por tarjeta')
            }}
            aria-label={g.modo === 'revelar' ? 'Ver el versículo completo' : 'Revelar el versículo al deslizar'}
          >{g.modo === 'revelar' ? <Revelar /> : <Completo />}</button>
        </div>
        {!g.aprendio && <p className="pista">Desliza hacia arriba</p>}
        <div className="flechas">
          <button onClick={() => rollo.current.ir(-1)} aria-label="Anterior"><Flecha arriba /></button>
          <button onClick={() => rollo.current.ir(1)} aria-label="Siguiente"><Flecha /></button>
        </div>
        {latido && <span key={latido.id} className="latido" style={{ left: latido.x, top: latido.y }} onAnimationEnd={() => setLatido(null)}><Corazon lleno /></span>}
      </main>

      {vista === 'temas' && <PantallaTemas abrir={(id) => abrir({ tipo: 'tema', id })} />}
      {vista === 'libros' && <PantallaLibros leerDesde={leerDesde} />}
      {vista === 'guardados' && <PantallaGuardados acciones={acciones} />}

      <nav className="nav" data-claro={!enInicio || undefined} aria-label="Principal">
        {NAV.map(([id, nombre, Icono]) => (
          <button key={id} aria-current={vista === id ? 'page' : undefined} onClick={() => setVista(id)}>
            <Icono lleno={vista === id && id !== 'libros'} />{nombre}
          </button>
        ))}
      </nav>

      <div className="tostada" role="status">{aviso && <span>{aviso}</span>}</div>

      {hoja?.tipo === 'nota' && <HojaNota key={hoja.ref} refe={hoja.ref} cerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'capitulo' && <HojaCapitulo refe={hoja.ref} cerrar={() => setHoja(null)} leerDesde={leerDesde} />}
      {hoja?.tipo === 'ajustes' && <HojaAjustes cambiarVersion={cambiarVersion} cerrar={() => setHoja(null)} />}
    </div>
  )
}
