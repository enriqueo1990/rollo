import { useEffect, useRef, useState } from 'react'
import { crear, paso, pasos } from './lib/juego.js'
import { crearDibujo, PAISAJES } from './lib/juego-dibujo.js'
import { cabeza, C, N } from './lib/oveja.js'
import { cargarVersos, esRemota, LOCALES, rotuloDe, textoDe } from './lib/biblia.js'
import { trozos } from './lib/trozos.js'
import { nombreRef } from './lib/ref.js'
import { useGuardado, guardar, leer } from './lib/guardado.js'
import { quieto } from './lib/movimiento.js'
import { nota, sonar, toque } from './lib/sonido.js'
import { Cerrar } from './iconos.jsx'
import './juego.css'

// Camino a casa: Rulo cruza el Salmo 23 y cada rollo que recoge trae la frase que sigue.
// Las reglas están en lib/juego.js y el dibujo en lib/juego-dibujo.js; aquí van los toques, el texto y los carteles.
const BUSCA = 'LUK.15.5'
const numero = (n) => n.toLocaleString('es')
const cuentaPasos = (n) => `${numero(n)} ${n === 1 ? 'paso' : 'pasos'}`

// El salmo en la versión de la persona. Si es de las que necesitan conexión y no llega, en la que está en la app.
async function traer(version) {
  const de = async (v) => {
    const [versos, busca] = await Promise.all([cargarVersos(v, 'PSA', 23), textoDe(v, BUSCA)])
    return { version: v, versos: versos.slice(0, 6).map((x) => (x ? trozos(x).map((p) => p.join(' ')) : [])), busca: busca.replace(/[;:,.]$/, '') }
  }
  if (!esRemota(version)) return de(version)
  const tarde = new Promise((_, no) => setTimeout(no, 4000))
  return Promise.race([de(version), tarde]).catch(() => de(LOCALES[0]))
}

const Pausa = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.4" height="14" rx="1.6" /><rect x="13.6" y="5" width="4.4" height="14" rx="1.6" /></svg>
const Rueda = () => <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-3-6.5M16.5 12a4.5 4.5 0 1 1-4.5-4.5c1.7 0 2.6 1.2 2.6 2.6" /><path d="M20.8 2.500v4h-4" strokeLinejoin="round" /></svg>
const Cayado = () => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M8 21.500V8a4.5 4.5 0 1 1 9 0v1.5" /></svg>

export function HojaJuego({ cerrar, leerSalmo, invitar }) {
  const { version, juego, sonido } = useGuardado()
  const [salmo, setSalmo] = useState(null)
  const [falla, setFalla] = useState(false)
  // fase: inicio, corre, pausa, cayo o llego.
  const [ver, setVer] = useState({ fase: 'inicio', verso: 0, frase: 0, vuelta: 0 })
  const [cayado, setCayado] = useState(false)
  const [aviso, setAviso] = useState(null)
  const dialogo = useRef(null), lienzo = useRef(null), marca = useRef(null)
  const r = useRef({ e: null, antes: 0, abajo: false, sostiene: false, salto: false, y0: null }).current
  const vivo = useRef(null)
  vivo.current = { ver, salmo }

  useEffect(() => {
    let activo = true
    setFalla(false)
    traer(version).then((s) => activo && setSalmo(s), () => activo && setFalla(true))
    return () => { activo = false }
  }, [version])

  // El motor: un solo ciclo de cuadros mientras el juego está abierto.
  useEffect(() => {
    dialogo.current.showModal()
    dialogo.current.querySelector('h2').focus() // si no, el navegador enfoca la X y el iPhone la resalta
    const d = crearDibujo(lienzo.current, { quieto: quieto() })
    r.dibujo = d
    let reloj, antes = 0, resto = 0
    const medir = () => { r.ancho = d.medir().ancho; if (r.e) { r.e.ancho = r.ancho; d.cuadro(r.e, 0) } }
    // Antes de empezar, Rulo pasea.
    r.e = crear({ frases: [9, 9, 9, 9, 9, 9], semilla: 1 })
    r.e.v = 130
    medir()
    const cuadro = (ahora) => {
      reloj = requestAnimationFrame(cuadro)
      const dt = Math.min(0.05, (ahora - (antes || ahora)) / 1000)
      antes = ahora
      const { fase } = vivo.current.ver, { e } = r
      if (fase === 'pausa') return
      if (fase === 'inicio') { e.x += 130 * dt; d.cuadro(e, dt); return }
      // Pasos siempre iguales: se juega lo mismo en una pantalla de 60 o de 120.
      for (resto += dt; resto >= 1 / 120; resto -= 1 / 120) {
        if (r.salto) r.baja = false
        paso(e, 1 / 120, { salto: r.salto, sostiene: r.sostiene, abajo: r.abajo || r.baja })
        r.salto = false
        // Un toque corto en Rodar puede empezar y terminar entre dos cuadros: vale igual, y en el aire espera a pisar.
        if (!e.y) r.baja = false
      }
      for (const ev of e.eventos.splice(0)) { d.evento(ev, e); suceso(ev, e) }
      d.cuadro(e, dt)
      if (marca.current && e.fase !== 'cae') marca.current.textContent = numero(r.antes + pasos(e))
    }
    reloj = requestAnimationFrame(cuadro)
    const mira = new ResizeObserver(medir)
    mira.observe(lienzo.current)
    const irse = () => { if (document.hidden) pausar() }
    document.addEventListener('visibilitychange', irse)
    return () => { cancelAnimationFrame(reloj); clearTimeout(r.espera); mira.disconnect(); document.removeEventListener('visibilitychange', irse) }
  }, [])

  // Las barras del teléfono acompañan el color del cielo.
  useEffect(() => {
    const m = document.querySelector('meta[name=theme-color]'), html = document.documentElement.style, body = document.body.style
    const era = [m.content, html.background, body.background]
    return () => { [m.content, html.background, body.background] = era }
  }, [])
  const paisaje = PAISAJES[ver.verso]
  useEffect(() => {
    document.querySelector('meta[name=theme-color]').content = paisaje.cielo
    document.documentElement.style.background = document.body.style.background = paisaje.cielo
  }, [paisaje])

  function suceso(ev, e) {
    const suena = leer().sonido
    if (ev === 'salto' || ev === 'vuelta') { if (suena) toque(ev === 'vuelta' ? 1.35 : 1) }
    else if (ev === 'frase') { const n = e.frases.slice(0, e.verso).reduce((a, b) => a + b, 0) + e.frase; if (suena) nota(n); navigator.vibrate?.(12); setVer((v) => ({ ...v, frase: e.frase })) }
    else if (ev === 'verso') { if (suena && e.fase !== 'llega') setTimeout(() => sonar('capitulo'), 220) }
    else if (ev === 'paisaje') setVer((v) => ({ ...v, verso: e.verso, frase: 0 }))
    else if (ev === 'cayado') { setCayado(true); if (suena) nota(8); setAviso('Tienes el cayado: si tropiezas, te levanta') }
    else if (ev === 'rescate') { setCayado(false); setAviso(null); if (suena) sonar('capitulo'); navigator.vibrate?.(30) }
    else if (ev === 'cae' || ev === 'llego') {
      const total = r.antes + pasos(e), { juego: j } = leer(), llego = ev === 'llego'
      r.marca = { total, nueva: total > j.mejor && j.mejor > 0 }
      guardar(({ juego: j }) => ({ juego: { mejor: Math.max(j.mejor, total), llego: j.llego + (llego ? 1 : 0) } }))
      if (suena) llego ? sonar('meta') : toque(0.4)
      navigator.vibrate?.(llego ? [20, 60, 20, 60, 40] : 45)
      setCayado(false)
      setAviso(null)
      // El cartel espera a que el cayado lo levante; así tampoco lo cierra el toque que venía de jugar.
      r.espera = setTimeout(() => setVer((v) => ({ ...v, fase: llego ? 'llego' : 'cayo' })), llego ? 1500 : 1700)
    }
  }
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 3600)
    return () => clearTimeout(t)
  }, [aviso])

  const empezar = ({ verso = 0, vuelta = 0, sigue = false } = {}) => {
    const frases = salmo.versos.map((v) => v.length), viejo = r.e
    r.antes = sigue ? r.antes + pasos(viejo) : 0
    r.e = crear({ frases, verso, vuelta, ancho: r.ancho, siguen: sigue && viejo.siguen })
    Object.assign(r, { salto: false, sostiene: false, abajo: false, baja: false })
    r.dibujo.limpiar()
    setVer({ fase: 'corre', verso, frase: 0, vuelta })
    dialogo.current.focus()
  }
  function pausar() { if (vivo.current.ver.fase === 'corre' && ['corre', 'llega'].includes(r.e.fase)) setVer((v) => ({ ...v, fase: 'pausa' })) }
  const seguir = () => { Object.assign(r, { salto: false, sostiene: false, abajo: false, baja: false }); setVer((v) => ({ ...v, fase: 'corre' })); dialogo.current.focus() }
  const salir = () => dialogo.current.close()

  const jugando = ver.fase === 'corre'
  const tecla = (ev, baja) => {
    if (!jugando || ev.ctrlKey || ev.metaKey || ev.altKey) return
    if ([' ', 'ArrowUp', 'w', 'W'].includes(ev.key)) { ev.preventDefault(); if (baja && !ev.repeat) r.salto = true; r.sostiene = baja }
    else if (['ArrowDown', 's', 'S'].includes(ev.key)) { ev.preventDefault(); r.abajo = baja; if (baja && !ev.repeat) r.baja = true }
    else if (baja && (ev.key === 'p' || ev.key === 'P')) pausar()
  }
  const dedo = {
    onPointerDown: (ev) => { if (!jugando || ev.button || ev.target.closest('button')) return; r.salto = r.sostiene = true; r.y0 = ev.clientY; r.dedo = ev.pointerId },
    // Deslizar hacia abajo también rueda.
    onPointerMove: (ev) => { if (ev.pointerId === r.dedo && ev.clientY - r.y0 > 28) { if (!r.abajo) r.baja = true; r.abajo = true; r.sostiene = false } },
    onPointerUp: (ev) => { if (ev.pointerId === r.dedo) { r.dedo = null; r.sostiene = r.abajo = false } },
    onPointerCancel: (ev) => { if (ev.pointerId === r.dedo) { r.dedo = null; r.sostiene = r.abajo = false } },
  }
  const soltarRueda = () => { r.abajo = false }

  const frases = salmo?.versos[ver.verso] ?? []
  const largo = frases.join(' ').length
  const enseña = jugando && !juego.llego && !ver.vuelta && !ver.frase
  const pista = aviso ?? (!enseña ? null
    : ver.verso === 0 ? (conTeclas ? 'Salta con la barra espaciadora' : 'Toca para saltar')
      : ver.verso === 1 ? (conTeclas ? 'Otra vez en el aire, y salta más alto' : 'Toca otra vez en el aire y salta más alto')
        : ver.verso === 2 ? (conTeclas ? 'Rueda bajo las ramas con la flecha abajo' : 'Bajo las ramas se pasa rodando') : null)

  return (
    <dialog ref={dialogo} className="juego" tabIndex="-1" aria-label="Camino a casa, un juego con el Salmo 23" data-fase={ver.fase} style={{ '--tinta': paisaje.tinta, '--cielo': paisaje.cielo, '--hondo': paisaje.suelo, '--borde': paisaje.borde }}
      onClose={(ev) => { if (ev.target === dialogo.current) cerrar() }} onCancel={(ev) => { if (jugando) { ev.preventDefault(); pausar() } }}
      onKeyDown={(ev) => tecla(ev, true)} onKeyUp={(ev) => tecla(ev, false)} onContextMenu={(ev) => ev.preventDefault()} {...dedo}>
      <canvas ref={lienzo} aria-hidden="true" />
      <div className="juego-arriba">
        <div className="juego-barra">
          <button className="icono" aria-label="Salir del juego" onClick={salir}><Cerrar /></button>
          <div className="tramos" role="img" aria-label={`Versículo ${ver.verso + 1} de 6`}>{PAISAJES.map((_, i) => <i key={i} style={{ '--va': ver.fase === 'llego' || i < ver.verso ? 1 : i > ver.verso || !frases.length ? 0 : ver.frase / frases.length }} />)}</div>
          {jugando ? <button className="icono" aria-label="Pausa" onClick={pausar}><Pausa /></button> : <span />}
        </div>

        {(jugando || ver.fase === 'pausa') && (
          <div className="juego-cita"><strong>{nombreRef(`PSA.23.${ver.verso + 1}`)}</strong><small>{salmo && rotuloDe(salmo.version)}</small><b><span ref={marca}>0</span> pasos</b></div>
        )}
        {jugando && (
          <p key={ver.verso} className="juego-verso" style={{ '--letra': largo < 60 ? 1 : largo < 95 ? 0.86 : largo < 130 ? 0.74 : 0.68 }} aria-live="polite">
            {frases.map((f, i) => <span key={i} data-falta={i >= ver.frase || undefined}>{i < ver.frase ? f : <span aria-hidden="true">{f}</span>}{' '}</span>)}
          </p>
        )}

        {ver.fase === 'inicio' && (
          <Cartel titulo="Camino a casa" listo={!!salmo}>
            <p>Rulo cruza el Salmo 23. Cada rollo que recoge trae la frase que sigue.</p>
            {falla ? <p>No se pudo cargar el salmo. Revisa tu conexión y vuelve a entrar.</p> : <button className="boton" disabled={!salmo} onClick={() => empezar()}>Empezar</button>}
            {invitar && <button className="boton segundo" onClick={invitar}>Invitar a un amigo</button>}
            {juego.mejor > 0 && <p className="juego-marca">Tu mejor camino: {cuentaPasos(juego.mejor)}</p>}
          </Cartel>
        )}
        {ver.fase === 'pausa' && (
          <Cartel titulo="Pausa">
            <button className="boton" onClick={seguir}>Seguir</button>
            <button className="boton segundo" aria-pressed={sonido} onClick={() => guardar({ sonido: !sonido })}>{sonido ? 'Apagar los sonidos' : 'Prender los sonidos'}</button>
          </Cartel>
        )}
        {ver.fase === 'cayo' && (
          <Cartel titulo="El pastor lo encontró">
            <blockquote>«{salmo.busca}».<cite>{nombreRef(BUSCA)}</cite></blockquote>
            <p className="juego-marca">{cuentaPasos(r.marca.total)}{r.marca.nueva ? ', tu mejor camino' : juego.mejor > r.marca.total ? `. El mejor, ${numero(juego.mejor)}` : ''}</p>
            <button className="boton" onClick={() => empezar({ verso: ver.verso })}>{ver.verso ? `Seguir desde el versículo ${ver.verso + 1}` : 'Otra vez'}</button>
            {ver.verso > 0 && <button className="boton segundo" onClick={() => empezar()}>Desde el principio</button>}
          </Cartel>
        )}
        {ver.fase === 'llego' && (
          <Cartel titulo="¡En casa!">
            <p>Rulo cruzó el salmo entero.</p>
            <p className="juego-marca">{cuentaPasos(r.marca.total)}{r.marca.nueva ? ', tu mejor camino' : ''}</p>
            <button className="boton" onClick={() => empezar({ vuelta: ver.vuelta + 1, sigue: true })}>Otra vuelta, más rápido</button>
            <button className="boton segundo" onClick={leerSalmo}>Leer el Salmo 23</button>
            {invitar && <button className="boton segundo" onClick={invitar}>Invitar a un amigo</button>}
          </Cartel>
        )}
      </div>

      {jugando && (
        <div className="juego-abajo">
          <button className="juego-rueda" onPointerDown={(ev) => { ev.currentTarget.setPointerCapture?.(ev.pointerId); r.abajo = r.baja = true }} onPointerUp={soltarRueda} onPointerCancel={soltarRueda} onLostPointerCapture={soltarRueda} data-llama={(enseña && ver.verso === 2) || undefined}><Rueda />Rodar</button>
          <p role="status">{pista && <span key={pista}>{pista}</span>}</p>
          {cayado && <span className="juego-cayado" role="img" aria-label="Tienes el cayado"><Cayado /></span>}
        </div>
      )}
    </dialog>
  )
}

// Con teclado, el foco va al botón principal: Intro alcanza para seguir. Con el dedo va al título, que no se resalta.
const conTeclas = matchMedia('(hover: hover) and (pointer: fine)').matches
function Cartel({ titulo, listo = true, children }) {
  const el = useRef(null)
  useEffect(() => { ((conTeclas && el.current.querySelector('.boton:not(:disabled)')) || el.current.querySelector('h2')).focus({ focusVisible: false }) }, [listo])
  return <div ref={el} className="juego-cartel"><h2 tabIndex="-1">{titulo}</h2>{children}</div>
}

// La entrada en Explorar: Rulo de noche, con la casa encendida al fondo.
const P = PAISAJES[3]
// En pantallas anchas se ve más hacia la izquierda: el paisaje se repite para ese lado.
const seguido = (d) => [-800, -400, 0].map((x) => `<g transform="translate(${x})">${d}</g>`).join('')
// Las estrellas esquivan el texto; las de la izquierda salen solo donde sobra lugar.
const ESTRELLAS = `<g fill="${P.tinta}">${[[292, 22], [320, 13], [372, 32], [262, 52], [336, 50]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.6 : 2.4}"/>`).join('')}</g>`
const PORTADA = `<g class="lejanas" transform="translate(-400)">${ESTRELLAS}</g>${ESTRELLAS}`
  + seguido(`<path d="M-1 132V72L38 88 74 96 118 66 160 92 204 70 250 98 300 72 344 88 400 72V132Z" fill="${P.lejos}"/>`)
  + `<g fill="${P.sol}"><circle cx="352" cy="88" r="42" opacity=".2"/><circle cx="352" cy="88" r="28" opacity=".28"/></g>`
  + seguido(`<path d="M-1 132V98Q60 88 130 106T270 104 400 98V132Z" fill="${P.medio}"/>`)
  + `<g><rect x="330" y="78" width="44" height="28" rx="2" fill="#fff6e3"/><rect x="325" y="73" width="54" height="7" rx="2" fill="#c8421e"/><path d="M344 106V93a8 8 0 0 1 16 0v13Z" fill="#ffc64a"/></g>`
  + `<path d="M-800 118H400V140H-800Z" fill="${P.suelo}"/><path d="M-800 116H400V120H-800Z" fill="${P.borde}"/>`
  + `<g transform="translate(262 117) scale(.86)"><g stroke="${N}" stroke-width="5.5" stroke-linecap="round"><path d="M-12-16-21-4M-6-16-10-3M8-16 15-3M13-16 24-6"/></g><g fill="${C}"><circle cx="-24" cy="-32" r="6"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${(Math.cos(i * 0.628) * 17 - 1).toFixed(1)}" cy="${(-27 + Math.sin(i * 0.628) * 10).toFixed(1)}" r="8.5"/>`).join('')}<circle cx="-1" cy="-28" r="14"/></g><g transform="translate(-5 -63) scale(.0625) translate(-160 -225)">${cabeza({ ojos: 'feliz', rubor: true })}</g></g>`
export function EntradaJuego({ abrir }) {
  const { juego } = useGuardado()
  return (
    <button className="tarjeta-juego" onClick={abrir} style={{ background: P.cielo, color: P.tinta }}>
      <svg viewBox="-440 0 840 132" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PORTADA }} />
      <span>{juego.mejor ? `Tu mejor camino: ${cuentaPasos(juego.mejor)}` : 'Un juego con el Salmo 23'}</span><strong>Camino a casa</strong>
    </button>
  )
}
