// El sistema de diseño, a la vista: los valores se leen de src/estilos/tokens.css y las piezas son las de la app.
// Si algo cambia allá, cambia aquí. Para verlo:  npx vite  y abrir /diseno/sistema.html
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import '@fontsource/alegreya-sans/latin-800.css'
import '../src/estilos.css'
import '../src/rulo-vivo.css'
import './sistema.css'
import tokens from '../src/estilos/tokens.css?raw'
import * as Iconos from '../src/iconos.jsx'
import { Fila, Interruptor, Lista, Seccion, Segmentos } from '../src/sistema.jsx'
import { RuloVivo } from '../src/rulo-vivo.jsx'
import { arte } from '../src/lib/arte.js'
import { NOMBRES_COLOR, PALETAS } from '../src/lib/paletas.js'

// ── Los valores, leídos del archivo ──
const bloque = (selector) => {
  const desde = tokens.indexOf(selector)
  const cuerpo = tokens.slice(desde, tokens.indexOf('\n}', desde))
  return Object.fromEntries([...cuerpo.matchAll(/(--[\w-]+):\s*([^;]+);(?:[ \t]*\/\*\s*([\s\S]*?)\s*\*\/)?/g)].map((m) => [m[1], { valor: m[2], nota: m[3] }]))
}
const marca = bloque(':root {'), claro = bloque(':root, [data-tema=claro] {')

const papeles = (p) => ({ '--campo': p.campo, '--tinta': p.tinta, '--hondo': p.hondo })
const Paisaje = ({ motivo, p, semilla = 3, caja = '0 0 420 360', ancho = 420, ...x }) => (
  <svg viewBox={caja} preserveAspectRatio="xMidYMax slice" aria-hidden="true" {...x} dangerouslySetInnerHTML={{ __html: arte(motivo, p, semilla, ancho) }} />
)

const COLORES = [
  ['Papel', 'Dónde se apoya todo.', ['--fondo', '--superficie', '--suave', '--suave-fuerte', '--linea', '--marco']],
  ['Letra', 'Dos tonos alcanzan: lo que se lee y lo que ayuda.', ['--texto', '--tenue']],
  ['Acción', 'Lo que se puede hacer. Un solo botón lleno por pantalla.', ['--accion', '--accion-fuerte', '--accion-suave', '--sobre-accion']],
  ['Aviso', 'Peligro, corazones, el resaltador y los pedidos de oración.', ['--peligro', '--peligro-suave', '--corazon', '--resaltador', '--aviso', '--oracion']],
]
const PARA_QUE = {
  '--fondo': 'La mesa: el fondo de cada pantalla', '--superficie': 'El papel: tarjetas, campos y grupos', '--suave': 'Relleno de lo secundario', '--suave-fuerte': 'Lo mismo, apretado', '--linea': 'Entre dos filas', '--marco': 'El borde de un campo',
  '--texto': 'Lo que se lee', '--tenue': 'Ayudas y horas', '--accion': 'Botón principal, enlaces, lo elegido', '--accion-fuerte': 'Lo mismo, apretado', '--accion-suave': 'Una marca de fondo', '--sobre-accion': 'La letra encima',
  '--peligro': 'Borrar, bloquear, un error', '--peligro-suave': 'Su fondo', '--corazon': 'Guardado, sin leer', '--resaltador': 'El versículo marcado', '--aviso': 'Una noticia corta', '--oracion': 'Un pedido de oración',
}
const LETRAS = [
  ['--letra-7', 'Dentro del rollo', 'El Señor es mi pastor', 800],
  ['--letra-6', 'Título de una pantalla', 'Explorar', 800],
  ['--letra-5', 'Título de un panel', 'Cuenta y avisos', 800],
  ['--letra-4', 'Secciones', 'Sigue donde quedaste', 800],
  ['--letra-lectura', 'Leer de corrido', 'Deléitate en el Señor. Así él te dará lo que tu corazón anhela.', 500],
  ['--letra-3', 'Texto y botones', 'Conversa con tus amigos sobre lo que leen.', 500],
  ['--letra-2', 'Ayudas', 'Solo para recuperar tu contraseña. Nadie más lo ve', 500],
  ['--letra-1', 'Menú, horas y contadores', 'Mi perfil', 500],
]

function Bloque({ id, titulo, children, ancho }) {
  return <section id={id} className="ds-bloque" data-ancho={ancho || undefined}><h2>{titulo}</h2>{children}</section>
}
function Pieza({ nombre, cuando, children, oscuro = true }) {
  return (
    <article className="ds-pieza">
      <h3>{nombre}</h3>
      <p>{cuando}</p>
      <div className="ds-par">
        <div data-tema="claro" className="ds-mesa">{children('claro')}</div>
        {oscuro && <div data-tema="oscuro" className="ds-mesa">{children('oscuro')}</div>}
      </div>
    </article>
  )
}

function Elegir({ k }) {
  const [v, setV] = useState('frase')
  return <Segmentos titulo="Cómo se lee en Para ti" nombre={`lee-${k}`} valor={v} cambiar={setV} opciones={[['frase', 'Frase por frase', 'La frase va apareciendo de a poco, una parte en cada tarjeta.'], ['verso', 'Versículo entero', 'Cada tarjeta trae un versículo completo.']]} />
}
function Prender({ k }) {
  const [a, setA] = useState(true), [b, setB] = useState(false)
  return (
    <Seccion titulo="En el rollo">
      <Interruptor checked={a} onChange={(e) => setA(e.target.checked)} ayuda="Cada cinco pasajes, una de un catecismo." key={k}>Citas breves</Interruptor>
      <Interruptor checked={b} onChange={(e) => setB(e.target.checked)}>Sonido del festejo</Interruptor>
    </Seccion>
  )
}
function Varias({ k }) {
  const [v, setV] = useState('nbv')
  return <Lista titulo="Versión de la Biblia" nombre={`ver-${k}`} valor={v} cambiar={setV} opciones={[['nbv', 'Nueva Biblia Viva', 'Fácil de leer'], ['rv', 'Reina Valera 1909', 'La clásica']]} />
}
function Mover({ curva, nombre, nota }) {
  const [va, setVa] = useState(false)
  return (
    <button className="ds-curva" onClick={() => setVa(!va)} aria-label={`Probar: ${nombre}`}>
      <strong>{nombre}</strong><small>{nota}</small>
      <span><i style={{ transitionTimingFunction: `var(${curva})` }} data-va={va || undefined} /></span>
    </button>
  )
}

function Sistema() {
  return (
    <>
      <header className="ds-tapa" style={papeles(PALETAS[6])}>
        <div>
          <h1>Papel recortado</h1>
          <p>El sistema de diseño de Rollo Biblia. El color es de la Palabra y de las personas; la interfaz es papel y se calla.</p>
        </div>
        <Paisaje motivo="mar" p={PALETAS[6]} caja="0 60 1400 300" ancho={1400} />
      </header>

      <nav className="ds-indice" aria-label="Secciones">
        {[['reglas', 'Reglas'], ['color', 'Color'], ['paletas', 'Paletas'], ['letra', 'Letra'], ['medidas', 'Medidas'], ['movimiento', 'Movimiento'], ['piezas', 'Piezas'], ['iconos', 'Íconos']].map(([id, n]) => <a key={id} href={`#${id}`}>{n}</a>)}
      </nav>

      <main className="ds-cuerpo">
        <Bloque id="reglas" titulo="Seis reglas que resuelven casi todo">
          <dl className="ds-reglas">
            {[
              ['El color llega con el contenido', 'Un pasaje, un tema, una persona. Un botón o un menú nunca traen color propio para llamar la atención.'],
              ['Un botón lleno por pantalla', 'Es lo que la mayoría viene a hacer. Lo demás es gris suave, una fila o un enlace.'],
              ['Papel sobre la mesa', 'Lo que va junto se agrupa en un papel blanco. Si algo no se toca ni se agrupa, va directo sobre la mesa.'],
              ['Tres pesos de letra', '500 para leer, 700 para lo que se toca o encabeza una fila, 800 solo en títulos. Si todo es fuerte, nada lo es.'],
              ['Nada que se toque mide menos de 44', 'Si se tiene que ver chico, se agranda la zona que recibe el dedo.'],
              ['El movimiento explica', 'De dónde vino un panel, qué quedó elegido. Solo se festeja al terminar un capítulo.'],
            ].map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
          </dl>
        </Bloque>

        <Bloque id="color" titulo="Color de la interfaz">
          <p className="ds-nota">Cada nombre dice para qué sirve, no de qué color es. Por eso el modo oscuro es otra lista de valores y ninguna pantalla cambia su código. Todos los pares de letra y fondo pasan 4,5 a 1.</p>
          <div className="ds-colores">
            {COLORES.map(([grupo, nota, lista]) => (
              <section key={grupo}>
                <h3>{grupo}</h3><p>{nota}</p>
                <ul>{lista.map((v) => (
                  <li key={v}>
                    <i data-tema="claro" style={{ background: `var(${v})` }} /><i data-tema="oscuro" style={{ background: `var(${v})` }} />
                    <span><code>{v}</code>{PARA_QUE[v] ?? claro[v]?.nota}</span>
                  </li>
                ))}</ul>
              </section>
            ))}
          </div>
        </Bloque>

        <Bloque id="paletas" titulo="Las diez paletas del contenido" ancho>
          <p className="ds-nota">Un cielo, un suelo hondo, la tinta y tres recortes. Las usan los pasajes, los temas, los libros y el color que elige cada persona. No se reordenan: el color de cada cuenta se guarda por su lugar en la lista.</p>
          <ul className="ds-paletas">
            {PALETAS.map((p, i) => (
              <li key={i} style={{ ...papeles(p), background: p.campo, color: p.tinta }}>
                <strong>{NOMBRES_COLOR[i]}</strong>
                <Paisaje motivo={['mar', 'camino', 'trigo', 'montes', 'estrellas', 'colinas', 'ovejas', 'lampara', 'lluvia', 'ciudad'][i]} p={p} semilla={i + 2} />
                <span>{['campo', 'hondo', 'a', 'b', 'c'].map((c) => <i key={c} style={{ background: p[c] }} title={`${c} ${p[c]}`} />)}</span>
              </li>
            ))}
          </ul>
        </Bloque>

        <Bloque id="letra" titulo="Letra: Alegreya Sans">
          <p className="ds-nota">Tiene el ojo chico: 18 aquí se lee como 16 en otras. Los números van siempre a la misma altura, para que 3:16 no baile.</p>
          <ul className="ds-letras">
            {LETRAS.map(([v, uso, muestra, peso]) => (
              <li key={v}><span><code>{v}</code>{uso}<small>{marca[v]?.valor}, peso {peso}</small></span><b style={{ fontSize: `var(${v})`, fontWeight: peso }}>{muestra}</b></li>
            ))}
          </ul>
        </Bloque>

        <Bloque id="medidas" titulo="Espacio, esquinas y altura">
          <div className="ds-medidas">
            <section><h3>Espacio, de a 4</h3><ul className="ds-espacios">{['--e1', '--e2', '--e3', '--e4', '--e5', '--e6', '--e8', '--e10'].map((v) => <li key={v}><i style={{ width: `var(${v})` }} /><code>{v}</code>{marca[v].valor}</li>)}</ul></section>
            <section><h3>Esquinas</h3><p>Cuanto más grande el papel, más redonda.</p><ul className="ds-esquinas">{['--r-1', '--r-2', '--r-3', '--r-4', '--r-lleno'].map((v) => <li key={v}><i style={{ borderRadius: `var(${v})` }} /><code>{v}</code><small>{v === '--r-lleno' ? 'botones' : marca[v].nota}</small></li>)}</ul></section>
            <section><h3>Altura</h3><p>Papel apoyado sobre papel: borde corto, casi sin desenfoque. De noche, lo que está más cerca es más claro.</p><ul className="ds-sombras">{[['--sombra-1', 'tarjetas y filas'], ['--sombra-2', 'lo que flota'], ['--sombra-3', 'paneles']].map(([v, n]) => <li key={v} style={{ boxShadow: `var(${v})` }}><code>{v}</code><small>{n}</small></li>)}</ul></section>
          </div>
        </Bloque>

        <Bloque id="movimiento" titulo="Movimiento">
          <p className="ds-nota">Una curva para casi todo, tres tiempos (140, 220 y 320 ms) y nada en bucle mientras se lee. Quien pide menos movimiento en su teléfono recibe el cambio sin el viaje. Tocar para probar.</p>
          <div className="ds-curvas">
            <Mover curva="--curva" nombre="Curva" nota="Lo que entra: rápido y se asienta" />
            <Mover curva="--ida-y-vuelta" nombre="Ida y vuelta" nota="Lo que ya estaba y se muda de lugar" />
            <Mover curva="--rebote" nombre="Rebote" nota="Solo festejos y lo recién elegido" />
          </div>
        </Bloque>

        <Bloque id="piezas" titulo="Piezas">
          <p className="ds-nota">Son las de la app, funcionando, en claro y en oscuro.</p>
          <div className="ds-piezas">
            <Pieza nombre="Botones" cuando="Lleno para lo principal, suave para la alternativa. En un panel ocupan todo el ancho y van al pie.">{() => (
              <><div className="botones"><button className="boton">Leer Juan 3</button><button className="boton claro">Invitar</button></div><div className="botones"><button className="boton" disabled>Crear grupo</button><button className="boton peligro">Borrar</button></div></>
            )}</Pieza>
            <Pieza nombre="Pastillas" cuando="Atajos y acciones chicas que acompañan a otra cosa.">{() => (
              <div className="ds-fila"><button className="pastilla"><Iconos.Invitar />Leer con un amigo</button><button className="pastilla">Salmos 23</button><button className="pastilla" data-hecho>Hecho</button></div>
            )}</Pieza>
            <Pieza nombre="Segmentos" cuando="Elegir una entre dos, tres o cuatro, con nombres cortos. La explicación es la de la elegida.">{(k) => <Elegir k={k} />}</Pieza>
            <Pieza nombre="Grupo de filas" cuando="Lo que lleva a otro lado. La flecha promete otra pantalla; lo grave va en rojo y sin flecha.">{() => (
              <Seccion titulo="Tu cuenta"><Fila ayuda="Sin correo no puedes recuperar tu contraseña">Agregar un correo</Fila><Fila icono={<Iconos.Invitar />}>Invitar a un amigo</Fila><Fila grave>Borrar mi cuenta</Fila></Seccion>
            )}</Pieza>
            <Pieza nombre="Interruptor" cuando="Prende o apaga una sola cosa. Vale en el momento: no hay que guardar.">{(k) => <Prender k={k} />}</Pieza>
            <Pieza nombre="Lista para elegir" cuando="Una de varias, cuando cada una necesita explicarse.">{(k) => <Varias k={k} />}</Pieza>
            <Pieza nombre="Campos" cuando="Etiqueta arriba, ayuda entre las dos. El borde se ve sin gritar y se vuelve del color de la acción al escribir.">{() => (
              <form className="formulario" onSubmit={(e) => e.preventDefault()}><label>Usuario<small>Así te encuentran tus amigos</small><input placeholder="lucia" /></label><p className="error" role="none">Ese usuario ya está en uso. Prueba con otro.</p></form>
            )}</Pieza>
            <Pieza nombre="Cuánto va" cuando="Barra para mucho, tramos para pocos pasos. Siempre con el número al lado.">{() => (
              <ul className="seguimos"><li><button><span><strong>Juan 3</strong><small>La Biblia en orden</small></span><em>2 de 21</em><span className="avance" style={{ '--va': 2 / 21 }} /></button></li><li><button><span><strong>Filipenses</strong><small>Gozo escrito desde la cárcel</small></span><em>2 de 4</em><span className="avance" style={{ '--va': .5 }} /></button></li></ul>
            )}</Pieza>
            <Pieza nombre="Mosaico" cuando="Un tema o una historia. Es de los pocos lugares con color: lo pone el paisaje.">{() => (
              <ul className="temas">{[['Ansiedad', 'ovejas', 6], ['Perdón', 'mar', 0]].map(([n, m, c]) => <li key={n}><button style={{ background: PALETAS[c].campo, color: PALETAS[c].tinta }}><Paisaje motivo={m} p={PALETAS[c]} /><strong>{n}</strong></button></li>)}</ul>
            )}</Pieza>
            <Pieza nombre="Personas y mensajes" cuando="El color de cada uno lo eligió esa persona. El mío va a la derecha, con la punta de mi lado.">{() => (
              <div className="ds-charla"><div className="ds-fila">{[['L', 6], ['B', 1], ['A', 3]].map(([l, c]) => <span key={l} className="retrato" style={{ '--medida': '48px', background: PALETAS[c].campo, color: PALETAS[c].tinta }}>{l}</span>)}</div><div className="globo">¿Leíste el capítulo de hoy?</div><div data-mio style={{ '--mio': PALETAS[1].campo }}><div className="globo">Sí, me quedé en el versículo 4</div></div></div>
            )}</Pieza>
          </div>
        </Bloque>

        <Bloque id="iconos" titulo="Íconos">
          <p className="ds-nota">Trazo de 2,1 sobre una grilla de 24, puntas redondas. Llenos cuando están elegidos.</p>
          <ul className="ds-iconos">{Object.entries(Iconos).map(([n, I]) => <li key={n}><I /><small>{n}</small></li>)}</ul>
        </Bloque>

        <Bloque id="rulo" titulo="Rulo">
          <div className="ds-rulo">
            <RuloVivo gesto="saluda" medida={120} />
            <p>Aparece para dar la bienvenida, acompañar un vacío y festejar. Uno por pantalla y nunca encima del texto bíblico: cuando habla la Palabra, Rulo se corre.</p>
          </div>
        </Bloque>
      </main>
    </>
  )
}

// La página sigue al teléfono, o a quien la muestra si pone data-theme.
const raiz = document.documentElement, noche = matchMedia('(prefers-color-scheme: dark)')
const poner = () => { raiz.dataset.tema = (raiz.dataset.theme ?? (noche.matches ? 'dark' : 'light')) === 'dark' ? 'oscuro' : 'claro' }
poner()
noche.addEventListener('change', poner)
new MutationObserver(poner).observe(raiz, { attributeFilter: ['data-theme'] })
createRoot(document.getElementById('raiz')).render(<Sistema />)
