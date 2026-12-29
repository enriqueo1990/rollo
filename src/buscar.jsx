import { useEffect, useMemo, useState } from 'react'
import { LIBROS, LIBRO } from './datos/libros.js'
import { cargarLibro, cargarVersos, cortar, cortarVersos, esRemota, unir, VERSIONES } from './lib/biblia.js'
import { buscarTexto, historiasDe, leerCita, llano, marcar, temasDe } from './lib/buscar.js'
import { useGuardado } from './lib/guardado.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { Buscar, Cerrar } from './iconos.jsx'
import { RuloVivo } from './rulo-vivo.jsx'

const DE_A = 30

// La primera búsqueda por palabras baja los libros que falten; después anda sin conexión.
let todo = null
function cargarTodo(version) {
  if (todo?.version === version) return todo.promesa
  const promesa = Promise.allSettled(LIBROS.map((l) => cargarLibro(version, l.codigo))).then((r) => {
    const libros = {}, llanos = {}
    r.forEach((x, i) => {
      if (x.status !== 'fulfilled') return
      libros[LIBROS[i].codigo] = x.value
      llanos[LIBROS[i].codigo] = x.value.map((c) => c.map((v) => v && llano(v)))
    })
    const faltan = r.filter((x) => x.status !== 'fulfilled').length
    if (faltan) todo = null // la próxima vez se intenta con los que faltaron
    return { libros, llanos, faltan }
  })
  todo = { version, promesa }
  return promesa
}

export function Buscador({ valor, cambiar }) {
  return (
    <div className="buscador" role="search">
      <Buscar />
      <input type="search" value={valor} onChange={(e) => cambiar(e.target.value)} placeholder="Una palabra, un tema o Juan 3:16" aria-label="Buscar en la Biblia" enterKeyHint="search" autoCorrect="off" maxLength="80"
        onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }} />
      {valor && <button className="icono" aria-label="Borrar la búsqueda" onClick={(e) => { cambiar(''); e.currentTarget.parentNode.querySelector('input').focus() }}><Cerrar /></button>}
    </div>
  )
}

export function Resultados({ texto, abrirTema, abrirHistoria, abrirPasaje, leerDesde }) {
  const { version } = useGuardado()
  const consulta = texto.trim()
  const cita = useMemo(() => leerCita(consulta), [consulta])
  const temas = useMemo(() => temasDe(consulta), [consulta])
  const historias = useMemo(() => historiasDe(consulta), [consulta])
  const [verso, setVerso] = useState(null)
  const [hallado, setHallado] = useState(null)
  const [cuantos, setCuantos] = useState(DE_A)
  const [intento, setIntento] = useState(0)
  const donde = esRemota(version) ? 'nbv' : version // buscar palabras necesita toda la Biblia en el dispositivo
  const porPalabra = !cita?.cap && llano(consulta).replace(/[^a-z0-9]/g, '').length > 2

  useEffect(() => {
    setVerso(null)
    if (!cita?.desde) return
    let vale = true
    cargarVersos(version, cita.libro, cita.cap).then((versos) => {
      const hay = versos.length
      if (!vale) return
      if (cita.desde > hay) { setVerso({ no: hay }); return }
      const pedido = [cita.desde, Math.min(cita.hasta ?? cita.desde, hay)]
      const unidos = unir(versos, ...pedido)
      const [desde, hasta] = unidos[1] - unidos[0] <= 5 ? unidos : pedido
      const ref = `${cita.libro}.${cita.cap}.${desde}${hasta > desde ? `-${hasta}` : ''}`
      setVerso({ ref, texto: cortarVersos(versos, leerRef(ref)) })
    }, () => vale && setVerso({ error: true }))
    return () => { vale = false }
  }, [cita, version, intento])

  useEffect(() => {
    setCuantos(DE_A)
    if (!porPalabra) { setHallado(null); return }
    let vale = true
    const t = setTimeout(async () => {
      const { libros, llanos, faltan } = await cargarTodo(donde)
      if (vale) setHallado({ consulta, libros, faltan, refs: buscarTexto(llanos, consulta) })
    }, 250)
    return () => { vale = false; clearTimeout(t) }
  }, [consulta, porPalabra, version, intento])

  const otraVez = <button className="enlace" onClick={() => setIntento((n) => n + 1)}>Probar otra vez</button>
  const n = hallado?.refs.length
  return (
    <div className="resultados">
      {(cita || temas.length > 0 || historias.length > 0) && (
        <ul className="atajos">
          {cita && <li><button onClick={() => leerDesde(`${cita.libro}.${cita.cap ?? 1}.1`)}>Leer {LIBRO[cita.libro].nombre}{cita.cap ? ` ${cita.cap}` : ''}</button></li>}
          {temas.map((t) => <li key={t.id}><button onClick={() => abrirTema(t.id)}>Tema: {t.nombre}</button></li>)}
          {historias.map((h) => <li key={h.id}><button onClick={() => abrirHistoria(h.id)}>Historia: {h.titulo}</button></li>)}
        </ul>
      )}
      {verso?.ref && <ul className="hallados"><li><button onClick={() => abrirPasaje(verso.ref)}><strong>{nombreRef(verso.ref)}</strong><span>{verso.texto}</span></button></li></ul>}
      {verso?.no && <p className="entrada">{LIBRO[cita.libro].nombre} {cita.cap} tiene {verso.no} versículos.</p>}
      {verso?.error && <div className="con-rulo-vivo"><RuloVivo gesto="triste" medida={64} /><p className="entrada">No se pudo cargar ese pasaje. Revisa tu conexión. {otraVez}</p></div>}
      {porPalabra && (
        <>
          <div className={hallado && !n ? 'con-rulo-vivo' : undefined}>
          {hallado && !n && <RuloVivo gesto={hallado.faltan === LIBROS.length ? 'triste' : 'picara'} medida={64} />}
          <p className="entrada" role="status">
            {!hallado ? 'Buscando en toda la Biblia…'
              : hallado.faltan === LIBROS.length ? 'No se pudo buscar. Revisa tu conexión.'
                : n ? `${n} ${n === 1 ? 'versículo' : 'versículos'} con «${hallado.consulta}»`
                  : `Ningún versículo dice «${hallado.consulta}». ${version === 'rv1909' ? 'La Reina Valera 1909 usa palabras antiguas: prueba' : 'Prueba'} con otra parecida.`}
            {hallado?.faltan > 0 && hallado.faltan < LIBROS.length && ` Faltó buscar en ${hallado.faltan} libros que no se pudieron bajar.`}
            {hallado?.faltan > 0 && <> {otraVez}</>}
            {donde !== version && n > 0 && `. Las palabras se buscan en la ${VERSIONES[donde].nombre}; al abrir uno, lo lees en tu versión.`}
          </p>
          </div>
          {n > 0 && (
            <ul className="hallados">
              {hallado.refs.slice(0, cuantos).map((ref) => (
                <li key={ref}><button onClick={() => abrirPasaje(ref)}>
                  <strong>{nombreRef(ref)}</strong>
                  <span>{marcar(cortar(hallado.libros[leerRef(ref).libro], leerRef(ref)), hallado.consulta).map(([t, si], i) => (si ? <mark key={i}>{t}</mark> : t))}</span>
                </button></li>
              ))}
            </ul>
          )}
          {n > cuantos && <button className="boton claro" onClick={() => setCuantos((c) => c + DE_A)}>Ver más</button>}
        </>
      )}
    </div>
  )
}
