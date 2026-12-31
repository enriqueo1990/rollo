import { useEffect, useRef, useState } from 'react'
import { sonar } from './lib/sonido.js'
import { aceptarTerminos } from './lib/api.js'
import { useGuardado, guardar, guardarNota, leer } from './lib/guardado.js'
import { pronto } from './lib/sincronia.js'
import { VERSIONES, cargarCapitulo, esRemota, textoDe, unir } from './lib/biblia.js'
import { LIBRO } from './datos/libros.js'
import { leerRef, nombreRef } from './lib/ref.js'
import { Cerrar, Flecha, Invitar } from './iconos.jsx'
import { Fila, Interruptor, Lista, Seccion, Segmentos } from './sistema.jsx'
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
// Con `atras`, lo que se ve es un paso adentro de otro: la flecha vuelve, la X cierra todo.
export function Hoja({ titulo, cerrar, atras, children }) {
  const el = useRef(null)
  const antes = useRef(titulo)
  useEffect(() => {
    const d = el.current
    d.showModal()
    d.querySelector('h2').focus()
    if (performance.now() - cerro > 120) velo(d).ir(0, 1, 260)
    return () => { cerro = performance.now() }
  }, [])
  // Cambió de paso sin cerrarse: se empieza a leer desde arriba.
  useEffect(() => {
    if (antes.current === titulo) return
    antes.current = titulo
    el.current.querySelector('.hoja-cuerpo').scrollTop = 0
    el.current.querySelector('h2').focus()
  }, [titulo])
  useBajar(el)
  const salir = () => irseHoja(el.current)
  return (
    <dialog ref={el} className="hoja" aria-label={titulo} onClose={cerrar} onCancel={(e) => { if (e.target === el.current) { e.preventDefault(); salir() } }}
      onClick={(e) => e.target === el.current && salir()}>
      <div className="hoja-cuerpo">
        <header>{atras && <button className="icono atras" aria-label="Volver" onClick={atras}><Flecha arriba /></button>}<h2 tabIndex="-1">{titulo}</h2><button className="icono" aria-label="Cerrar" onClick={salir}><Cerrar /></button></header>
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
          <details>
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
  const pagina = (p) => ({ href: `${import.meta.env.BASE_URL}${p}.html`, target: '_blank', rel: 'noopener' })
  return (
    <Seccion titulo="Rollo Biblia">
      <Fila href="mailto:hola@rollobiblia.com" ayuda="hola@rollobiblia.com">Escríbenos</Fila>
      <Fila {...pagina('terminos')}>Términos de uso</Fila>
      <Fila {...pagina('privacidad')}>Aviso de privacidad</Fila>
    </Seccion>
  )
}

const FRASE = 'La frase va apareciendo de a poco, una parte en cada tarjeta.'
export function HojaAjustes({ cerrar, seguirAqui, invitar }) {
  const g = useGuardado()
  return (
    <Hoja titulo="Ajustes" cerrar={cerrar}>
      <Segmentos titulo="Apariencia" nombre="tema" valor={g.tema} cambiar={(tema) => guardar({ tema })}
        opciones={[['auto', 'Automática'], ['claro', 'Clara'], ['oscuro', 'Oscura']]} />
      <Segmentos titulo="Tamaño de letra" nombre="letra" valor={g.letra} cambiar={(letra) => guardar({ letra })}
        opciones={[[0.8, 'Normal'], [1, 'Grande'], [1.2, 'Muy grande']]}>
        <p className="muestra-letra" aria-hidden="true" style={{ fontSize: `calc(var(--letra-7) * ${g.letra * 0.82})` }}>Sea la luz</p>
      </Segmentos>
      <Segmentos titulo="Cómo se lee en Para ti" nombre="modo" valor={g.modo} cambiar={(modo) => guardar({ modo })} opciones={[
        ['revelar', 'Frase por frase', FRASE],
        ['completo', 'Versículo entero', 'Cada tarjeta trae un versículo completo.'],
      ]} />
      <Segmentos titulo="Cómo se lee un libro" nombre="modoLeer" valor={g.modoLeer} cambiar={(modoLeer) => guardar({ modoLeer })} opciones={[
        ['revelar', 'Frase por frase', `${FRASE} Más despacio.`],
        ['completo', 'Versículo entero', 'Cada tarjeta trae un versículo completo. Va mejor para leer capítulos.'],
      ]} />
      <div className="ajuste">
        {Object.keys(VERSIONES).length > 1 && <Lista titulo="Versión de la Biblia" nombre="version" valor={g.version} cambiar={(version) => seguirAqui({ version })}
          opciones={Object.entries(VERSIONES).map(([id, v]) => [id, v.nombre, v.nota])} />}
        <Credito version={g.version} />
      </div>
      <Seccion titulo="En el rollo">
        <Interruptor checked={g.citas} onChange={(e) => seguirAqui({ citas: e.target.checked })} ayuda="Cada cinco pasajes, una de un catecismo o de un autor cristiano clásico.">Citas breves</Interruptor>
        <Interruptor checked={g.musica} onChange={(e) => guardar({ musica: e.target.checked })} ayuda="Suave, de fondo, para leerlas en voz alta. También se silencia desde la historia.">Música en las historias</Interruptor>
        <Interruptor checked={g.rachas} onChange={(e) => guardar({ rachas: e.target.checked })} ayuda="Cuenta tus días seguidos y festeja al terminar un capítulo. Si la apagas, lo que lees se sigue guardando.">Racha</Interruptor>
        {g.rachas && <Interruptor checked={g.sonido} onChange={(e) => { guardar({ sonido: e.target.checked }); if (e.target.checked) sonar('racha') }} ayuda="Al prenderlo, suena para que lo escuches.">Sonido del festejo</Interruptor>}
      </Seccion>
      <div className="grupo"><Fila icono={<Invitar />} onClick={invitar} ayuda="Con su usuario, un enlace o tu código QR">Invitar a un amigo</Fila></div>
      <Contacto />
    </Hoja>
  )
}
