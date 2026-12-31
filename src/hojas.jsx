import { useEffect, useRef, useState } from 'react'
import { sonar } from './lib/sonido.js'
import { aceptarTerminos } from './lib/api.js'
import { useGuardado, guardar, guardarNota, leer } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { VERSIONES, cargarCapitulo, esRemota, textoDe, unir } from './lib/biblia.js'
import { LIBRO } from './datos/libros.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { Cerrar, Invitar } from './iconos.jsx'
import { useBajar } from './lib/bajar.js'
import { CURVA, quieto, velo } from './lib/movimiento.js'

// Se va por donde vino. Al terminar cierra el diálogo, y es su onClose el que avisa.
function irseHoja(d) {
  if (d.dataset.sale !== undefined) return
  if (quieto()) return d.close()
  d.dataset.sale = ''
  const ancha = matchMedia('(min-width: 700px)').matches
  d.animate([{ transform: 'none', opacity: 1 }, ancha ? { transform: 'translateY(24px)', opacity: 0 } : { transform: 'translateY(100%)', opacity: 1 }], { duration: 190, easing: CURVA, fill: 'forwards' }).onfinish = () => { if (d.isConnected) d.close() }
}

// Para cerrar desde un botón de adentro («Guardar», «Enviar») con la misma salida que la X.
export function despedir(cerrar) {
  const d = [...document.querySelectorAll('dialog.hoja[open]')].at(-1)
  if (d) irseHoja(d)
  else cerrar()
}

let cerro = -Infinity // cuándo se fue el último panel: si uno lleva a otro, el fondo no parpadea
export function Hoja({ titulo, cerrar, children }) {
  const el = useRef(null)
  useEffect(() => {
    const d = el.current
    d.showModal()
    d.querySelector('h2').focus()
    if (performance.now() - cerro > 120) velo(d).ir(0, 1, 260)
    return () => { cerro = performance.now() }
  }, [])
  useBajar(el)
  const salir = () => irseHoja(el.current)
  return (
    <dialog ref={el} className="hoja" aria-label={titulo} onClose={cerrar} onCancel={(e) => { if (e.target === el.current) { e.preventDefault(); salir() } }}
      onClick={(e) => e.target === el.current && salir()}>
      <div className="hoja-cuerpo">
        <header><h2 tabIndex="-1">{titulo}</h2><button className="icono" aria-label="Cerrar" onClick={salir}><Cerrar /></button></header>
        {children}
      </div>
    </dialog>
  )
}

// La forma de lo que viene, mientras carga. Tarda un instante en verse: si llega enseguida, no parpadea.
const FORMAS = { lineas: ['92%', '100%', '64%'], partes: ['100%', '100%', '100%'], filas: ['100%', '100%', '100%', '100%'], chats: ['46%', '62%', '38%', '54%'], globos: ['58%', '44%', '66%', '36%'] }
export function Espera({ forma = 'lineas' }) {
  const E = forma === 'globos' ? 'li' : 'div'
  return (
    <E className="espera" data-forma={forma} role="status">
      <span className="solo-lector">Cargando</span>
      {FORMAS[forma].map((ancho, i) => <i key={i} style={{ '--ancho': ancho }} />)}
    </E>
  )
}

export function HojaNota({ refe, cerrar }) {
  const { notas, version, notasCuenta } = useGuardado()
  const [desdeN] = useState(() => leer().notasN[refe])
  const [valor, setValor] = useState(notas[refe] ?? '')
  const [texto, setTexto] = useState('')
  useEffect(() => { textoDe(version, refe).then(setTexto, () => {}) }, [version, refe])
  const listo = () => {
    if (valor.trim() !== (notas[refe] ?? '')) { guardarNota(refe, valor.trim(), desdeN); pronto() }
    despedir(cerrar)
  }
  return (
    <Hoja titulo={nombreRef(refe)} cerrar={cerrar}>
      <p className="cita">{texto}</p>
      <label htmlFor="nota">¿Qué te dice este pasaje?</label>
      <textarea id="nota" rows="5" maxLength="10000" value={valor} onChange={(e) => setValor(e.target.value)} />
      <button className="boton" onClick={listo}>Guardar nota</button>
      <p className="menor">{notasCuenta ? 'Se guarda en tu cuenta. Tus amigos no la ven.' : 'Tus notas se quedan en este dispositivo.'}</p>
    </Hoja>
  )
}

export function HojaCapitulo({ refe, cerrar, leerDesde }) {
  const { version } = useGuardado()
  const { libro, cap, desde, hasta } = leerRef(refe)
  const [datos, setDatos] = useState(null)
  const marca = useRef(null)
  useEffect(() => {
    cargarCapitulo(version, libro, cap).then(setDatos, () => setDatos({ versos: [], error: true }))
  }, [version, libro, cap])
  useEffect(() => { marca.current?.scrollIntoView({ block: 'center' }) }, [datos])
  return (
    <Hoja titulo={`${LIBRO[libro].nombre} ${cap}`} cerrar={cerrar}>
      <div className="capitulo" tabIndex="0">
        {datos?.error && <p>No se pudo cargar el capítulo. Revisa tu conexión y vuelve a abrirlo.</p>}
        {datos?.titulo && <p className="menor">{datos.titulo}</p>}
        {datos?.versos.map((t, i) => {
          if (!t) return null
          const [, fin] = unir(datos.versos, i + 1)
          return (
            <p key={i} ref={i + 1 <= desde && fin >= desde ? marca : undefined} data-marca={(fin >= desde && i + 1 <= hasta) || undefined}>
              <sup>{i + 1}{fin > i + 1 && `-${fin}`}</sup> {t}
            </p>
          )
        })}
        {Object.keys(datos?.notas ?? {}).length > 0 && (
          <details className="notas-pie">
            <summary>Notas de la traducción</summary>
            {Object.entries(datos.notas).map(([v, l]) => <p key={v} className="menor"><sup>{v}</sup> {l.join(' ')}</p>)}
          </details>
        )}
        {esRemota(version) && !!datos?.versos.length && <Credito version={version} />}
      </div>
      <button className="boton" onClick={() => leerDesde(refe)}>Seguir leyendo desde aquí</button>
    </Hoja>
  )
}

function Credito({ version }) {
  const { credito, rotulo, enlace, sitio, reserva, licencia, remota } = VERSIONES[version]
  if (!remota && !credito) return null
  return remota
    ? <p className="menor">{credito || rotulo} <a href={enlace} target="_blank" rel="noreferrer">{sitio ?? new URL(enlace).hostname.replace('www.', '')}</a>. {reserva && `${reserva} `}Texto provisto por <a href="https://api.bible" target="_blank" rel="noreferrer">API.Bible</a>.</p>
    : <p className="menor">{credito} <a href={licencia} target="_blank" rel="noreferrer">Licencia CC BY-SA 4.0</a>. Original gratis en biblica.com y open.bible.</p>
}

function Opciones({ titulo, nombre, valor, opciones, cambiar }) {
  return (
    <fieldset>
      <legend>{titulo}</legend>
      {opciones.map(([v, texto, nota]) => (
        <label key={v} className="opcion">
          <input type="radio" name={nombre} checked={valor === v} onChange={() => cambiar(v)} />
          <span>{texto}{nota && <small>{nota}</small>}</span>
        </label>
      ))}
    </fieldset>
  )
}

// Para quien creó su cuenta antes de estos términos. Si la cierra, vuelve la próxima vez que abra la app.
export function HojaTerminos({ cerrar }) {
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const aceptar = async () => {
    setOcupado(true)
    setError(null)
    try { await aceptarTerminos(); despedir(cerrar) } catch (x) { setError(x.message); setOcupado(false) }
  }
  return (
    <Hoja titulo="Rollo Biblia ahora tiene términos de uso" cerrar={cerrar}>
      <p>Son las reglas para cuidarnos cuando nos escribimos. En pocas palabras:</p>
      <ul className="puntos">
        <li>Para tener cuenta hay que tener 13 años o más.</li>
        <li>No se permite insultar, acosar ni enviar nada sexual.</li>
        <li>Puedes bloquear o denunciar a quien lo haga, y podemos cerrar su cuenta.</li>
      </ul>
      <p>Lee los <a href={`${import.meta.env.BASE_URL}terminos.html`} target="_blank" rel="noopener">términos de uso</a> y el <a href={`${import.meta.env.BASE_URL}privacidad.html`} target="_blank" rel="noopener">aviso de privacidad</a>.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="botones"><button className="boton" disabled={ocupado} onClick={aceptar}>Aceptar</button><button className="boton claro" onClick={cerrar}>Ahora no</button></div>
    </Hoja>
  )
}

// Cómo llegar a quien administra Rollo, con o sin cuenta.
export function Contacto() {
  const pagina = (p) => `${import.meta.env.BASE_URL}${p}.html`
  return (
    <section className="cuenta">
      <h3>Contacto</h3>
      <p>¿Una duda o un problema? Escríbenos a <a href="mailto:hola@rollobiblia.com">hola@rollobiblia.com</a>.</p>
      <p className="menor">Lee los <a href={pagina('terminos')} target="_blank" rel="noopener">términos de uso</a> y el <a href={pagina('privacidad')} target="_blank" rel="noopener">aviso de privacidad</a>.</p>
    </section>
  )
}

export function HojaAjustes({ cerrar, seguirAqui, invitar }) {
  const g = useGuardado()
  return (
    <Hoja titulo="Ajustes" cerrar={cerrar}>
      <Opciones titulo="En Para ti" nombre="modo" valor={g.modo} cambiar={(modo) => guardar({ modo })} opciones={[
        ['revelar', 'Revelar el versículo', 'Cambia la tarjeta y aparece la siguiente frase.'],
        ['completo', 'Un versículo por tarjeta', 'Cada deslizamiento trae uno nuevo, entero.'],
      ]} />
      <Opciones titulo="Al leer un libro" nombre="modoLeer" valor={g.modoLeer} cambiar={(modoLeer) => guardar({ modoLeer })} opciones={[
        ['completo', 'Un versículo por tarjeta', 'Para leer capítulos enteros.'],
        ['revelar', 'Revelar cada versículo', 'Frase por frase, más despacio.'],
      ]} />
      <Opciones titulo="Rachas" nombre="rachas" valor={g.rachas} cambiar={(rachas) => guardar({ rachas })} opciones={[
        [true, 'Mostrar mi racha', 'Festejo al terminar un capítulo y cuenta de días seguidos.'],
        [false, 'Leer sin rachas', 'Sin festejo ni números. Lo que lees se sigue guardando.'],
      ]} />
      {g.rachas && <Opciones titulo="Sonido del festejo" nombre="sonido" valor={g.sonido} cambiar={(sonido) => guardar({ sonido })} opciones={[
        [true, 'Con sonido'],
        [false, 'En silencio'],
      ]} />}
      {g.rachas && g.sonido && <button className="enlace" onClick={() => sonar('racha')}>Escuchar cómo suena</button>}
      {Object.keys(VERSIONES).length > 1 && <Opciones titulo="Versión de la Biblia" nombre="version" valor={g.version} cambiar={(version) => seguirAqui({ version })}
        opciones={Object.entries(VERSIONES).map(([id, v]) => [id, v.nombre, v.nota])} />}
      <Credito version={g.version} />
      <Opciones titulo="Citas" nombre="citas" valor={g.citas} cambiar={(citas) => seguirAqui({ citas })} opciones={[
        [true, 'Biblia y citas breves', 'Cada cinco pasajes, una de un catecismo o de un autor cristiano clásico.'],
        [false, 'Solo Biblia'],
      ]} />
      <Opciones titulo="Tamaño de letra" nombre="letra" valor={g.letra} cambiar={(letra) => guardar({ letra })}
        opciones={[[0.8, 'Normal'], [1, 'Grande'], [1.2, 'Muy grande']]} />
      <button className="boton claro" onClick={invitar}><Invitar />Invitar a un amigo</button>
      <Contacto />
    </Hoja>
  )
}
