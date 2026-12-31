// Prototipo del chat con más espacio, al lado del de hoy. Usa los estilos y dibujos reales de la app.
// Para verlo:  npx vite  y abrir /diseno/chat-espacio.html
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import '@fontsource/alegreya-sans/latin-800.css'
import '../src/estilos.css'
import '../src/rulo-vivo.css'
import './chat-espacio.css'
import { DIBUJO } from '../src/lib/rulo-vivo.js'
import { cabeza } from '../src/lib/oveja.js'
import { PALETAS } from '../src/lib/paletas.js'
import { dibujarLamina, rotulos } from '../src/lib/lamina.js'
import { STICKERS } from '../src/datos/stickers.js'

const $ = (s, r = document) => r.querySelector(s)
const limpio = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const svg = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I = {
  atras: svg('<path d="m15 5-7 7 7 7"/>'),
  puntos: svg('<g fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g>'),
  mas: svg('<path d="M12 5v14M5 12h14"/>'),
  enviar: svg('<path d="M20.5 3.5 3.5 10.2l7 3.3 3.3 7 6.7-17Zm0 0-10 10"/>'),
  corazon: svg('<path fill="currentColor" d="M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.5 2.7c0 6.2-8.5 11.1-8.5 11.1Z"/>'),
  libro: svg('<path d="M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.9 2-1.6 5-2.1 8.5-1.9V4.7C17 4.5 14 5 12 6.5Zm0 0v13.7"/>'),
  inicio: svg('<path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z"/>'),
  explorar: svg('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>'),
  mensaje: svg('<path fill="currentColor" d="M4 5h16v11.5h-8.5L7 20.5v-4H4V5Z"/>'),
  perfil: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.6-4.2 3.8-6.5 8-6.5s7.4 2.3 8 6.5H4Z"/>'),
}
const rulo = (m) => `<svg class="rulo" viewBox="160 225 704 690" width="${m}" height="${Math.round(m * 690 / 704)}" aria-hidden="true">${cabeza({ ojos: 'feliz', rubor: true })}</svg>`
const sticker = (g, m = 132) => `<svg class="rulo-vivo sticker rv-${g}" viewBox="26 -14 348 452" width="${m}" height="${Math.round(m * 452 / 348)}" role="img" aria-label="Sticker de Rulo: ${Object.fromEntries(STICKERS)[g]}">${DIBUJO}</svg>`
const retrato = (m, l = 'R', p = PALETAS[4]) => `<span class="retrato" style="--medida:${m}px;background:${p.campo};color:${p.tinta}">${l}</span>`

const ROMANOS = { ref: 'ROM.5.3-5', version: 'nbv', paleta: PALETAS[1], motivo: 'mar', texto: 'Y también nos gozamos de las aflicciones, porque nos enseñan a tener paciencia; y la paciencia nos ayuda a superar las pruebas, y así nuestra esperanza se fortalece. Y esa esperanza nunca nos defrauda, pues Dios llenó nuestros corazones de su amor por medio del Espíritu Santo que él mismo nos dio.' }
const JUAN = { ref: 'JHN.6.35', version: 'rv1909', paleta: PALETAS[4], motivo: 'montes', texto: 'Y Jesús les dijo: Yo soy el pan de vida: el que a mí viene, nunca tendrá hambre; y el que en mí cree, no tendrá sed jamás.' }

const mensajes = [
  { hora: 'ayer, 22:41' },
  { tarjeta: JUAN },
  { texto: 'Cheto, ayuda a memorizar', amor: true },
  { mio: true, texto: 'La idea es como algo social para leer la Biblia. Haciendo scrolling.' },
  { mio: true, texto: 'Como si fuera una red social.' },
  { texto: 'Está muy bueno! 👌' },
  { hora: '11:14' },
  { mio: true, historia: ROMANOS, reaccion: '❤️' },
  { hora: '14:28' },
  { texto: '¿Se puede leer en otra versión?' },
  { mio: true, texto: 'Podes cambiar la versión de Biblia en ajustes!' },
  { mio: true, sticker: 'animo' },
]

const caja = (t, historia) => `<div class="captura${historia ? ' historia-chica' : ''}" style="background:${t.paleta.campo}" data-lamina="${t === ROMANOS ? 'ROMANOS' : 'JUAN'}" data-formato="${historia ? 'historia' : 'publicacion'}"></div>`
const amor = (m) => (m.amor ? `<span class="amor" role="img" aria-label="Corazón">${I.corazon}</span>` : '')

function globoHoy(m) {
  const t = m.tarjeta ?? m.historia
  return `<div class="globo"${m.sticker ? ` data-sticker="${m.sticker}"` : ''}${t ? ' data-captura' : ''}${m.historia ? ' data-hoy' : ''}>${m.historia ? '<span class="pedido de-hoy">A su historia</span>' : ''}${t ? caja(t) : ''}${m.sticker ? sticker(m.sticker) : ''}${m.reaccion ? `<p class="reaccion">${m.reaccion}</p>` : ''}${m.texto ? `<p>${limpio(m.texto)}</p>` : ''}${amor(m)}</div>`
}
function globoNuevo(m) {
  if (m.historia) return `<div class="suelto"><small>Respondiste a su historia</small><div class="cita-historia">${caja(m.historia, true)}</div><p class="reaccion">${m.reaccion}</p></div>`
  if (m.tarjeta) return `<div class="suelto">${caja(m.tarjeta)}</div>`
  if (m.sticker) return `<div class="suelto">${sticker(m.sticker, 112)}</div>`
  return `<div class="globo"><p>${limpio(m.texto)}</p>${amor(m)}</div>`
}

const nav = `<nav class="nav" data-claro aria-label="Secciones">${[['inicio', 'Inicio'], ['explorar', 'Explorar'], ['mensaje', 'Mensajes'], ['perfil', 'Mi perfil']].map(([i, n]) => `<button${i === 'mensaje' ? ' aria-current="page"' : ''}>${I[i]}<span>${n}</span></button>`).join('')}</nav>`

const urls = new Map()
async function pintar(raiz) {
  for (const c of raiz.querySelectorAll('[data-lamina]:empty')) {
    const t = { ROMANOS, JUAN }[c.dataset.lamina], f = c.dataset.formato, clave = t.ref + f
    if (!urls.has(clave)) urls.set(clave, dibujarLamina({ texto: t.texto, ...rotulos(t.ref, t.version), paleta: t.paleta, motivo: t.motivo, semilla: 7, marca: false }, f, 0.6).then((b) => URL.createObjectURL(b)))
    urls.get(clave).then((u) => { c.innerHTML = `<img src="${u}" alt="${limpio(t.texto)}" draggable="false">` })
  }
}

for (const figura of document.querySelectorAll('figure')) {
  const nuevo = figura.dataset.version === 'nuevo'
  const tel = $('.tel', figura), propios = mensajes.map((m) => ({ ...m }))
  const boton = `<button type="button" class="icono suave con-rulo-boton" data-a="stickers" aria-label="Stickers de Rulo">${rulo(34)}</button><button class="icono" data-enviar hidden aria-label="Enviar mensaje">${I.enviar}</button>`
  const mas = `<button type="button" class="icono${nuevo ? '' : ' suave'}" data-a="mas" aria-label="Leer juntos o pedir oración">${I.mas}</button>`
  const campo = '<textarea rows="1" aria-label="Mensaje" placeholder="Mensaje"></textarea>'
  tel.innerHTML = `<div class="app">
    <main class="pantalla lista"><h1>Mensajes</h1><ul class="chats">
      <li><button data-a="abrir">${retrato(48)}<strong>Rafael</strong><span>Tú: sticker de Rulo</span><time>14:28</time></button></li></ul></main>
    <main class="pantalla chat" style="--mio:#0c3a63">
      <header><button class="icono" data-a="volver" aria-label="Volver a Mensajes">${I.atras}</button>${retrato(nuevo ? 36 : 40)}<h1>Rafael<small>@rafael</small></h1><button class="icono" aria-label="Más opciones">${I.puntos}</button></header>
      <ul class="hilo" aria-live="polite"></ul>
      <form>${nuevo ? `<div class="caja">${mas}${campo}${boton}</div>` : mas + campo + boton}</form>
    </main>${nav}</div>
    <button class="velo" data-a="cerrar" aria-label="Cerrar" hidden></button><section class="panel" hidden></section>`
  const hilo = $('.hilo', tel), texto = $('textarea', tel), form = $('form', tel), chat = $('.chat', tel), panel = $('.panel', tel), velo = $('.velo', tel)

  const dibujar = (llega) => {
    hilo.innerHTML = propios.map((m, i) => {
      if (m.hora) return `<li class="hora">${m.hora}</li>`
      const a = propios[i - 1], d = propios[i + 1]
      const abre = !a || a.hora || !a.mio !== !m.mio, cierra = !d || d.hora || !d.mio !== !m.mio
      return `<li data-i="${i}"${m.mio ? ' data-mio' : ''}${abre ? ' data-abre' : ''}${m.amor ? ' data-amor' : ''}${llega && !d ? ' data-llega' : ''}>${nuevo && !m.mio && cierra ? retrato(28) : ''}${(nuevo ? globoNuevo : globoHoy)(m)}</li>`
    }).join('')
    pintar(hilo)
  }
  const alFinal = () => { hilo.scrollTop = hilo.scrollHeight }
  const mandar = (m) => { propios.push({ mio: true, ...m }); dibujar(true); alFinal() }
  const cerrar = () => { panel.hidden = velo.hidden = true }
  const abrir = (html) => { panel.innerHTML = html; panel.hidden = velo.hidden = false }
  const alEscribir = () => {
    const hay = !!texto.value.trim()
    $('[data-a=stickers]', form).hidden = hay
    $('[data-enviar]', form).hidden = !hay
  }
  texto.addEventListener('input', alEscribir)
  texto.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); form.requestSubmit() } })
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = texto.value.trim(); if (!t) return; texto.value = ''; alEscribir(); mandar({ texto: t }) })
  hilo.addEventListener('dblclick', (e) => {
    const i = e.target.closest('li')?.dataset.i, m = propios[i]
    if (!m?.texto) return
    m.amor = !m.amor
    const y = hilo.scrollTop
    dibujar(); hilo.scrollTop = y
  })
  tel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a], [data-gesto]')
    if (!b) return
    if (b.dataset.gesto) { cerrar(); return mandar({ sticker: b.dataset.gesto }) }
    ;({
      volver: () => { chat.hidden = true },
      abrir: () => { chat.hidden = false; alFinal() },
      cerrar,
      stickers: () => abrir(`<h2>Stickers de Rulo</h2><ul class="stickers">${STICKERS.map(([g, n]) => `<li><button data-gesto="${g}">${sticker(g, 92)}<span>${n}</span></button></li>`).join('')}</ul>`),
      mas: () => abrir(`<h2>Con Rafael</h2><button class="opcion" data-a="cerrar">${I.libro} Leer juntos</button><button class="opcion" data-a="cerrar"><span aria-hidden="true">🙏</span> Pedir oración</button>`),
    })[b.dataset.a]()
  })

  // Lo que mide la caja de texto es lo que la conversación deja libre abajo.
  const ojo = new ResizeObserver(() => {
    const pegado = hilo.scrollHeight - hilo.scrollTop - hilo.clientHeight < 60
    if (nuevo) hilo.style.setProperty('--pie', `${form.offsetHeight}px`)
    if (pegado) alFinal()
  })
  ojo.observe(form)
  ojo.observe(hilo)
  dibujar()
  document.fonts.ready.then(() => { alFinal(); medir(figura) })
}

// Alto que queda para leer, medido en la pantalla y no estimado.
function medir(f) {
  const z = Number(getComputedStyle(f).zoom) || 1
  const alto = ($('.chat > form textarea', f).getBoundingClientRect().top - $('.chat > header h1', f).getBoundingClientRect().bottom) / (f.currentCSSZoom ? z : 1)
  $('figcaption span', f).textContent = alto > 0 ? `${Math.round(alto)} puntos para leer` : ''
}
const ajustar = () => {
  const z = Math.min(1, (innerWidth - 90) / 822, (innerHeight - 84) / 900)
  document.documentElement.style.setProperty('--zoom', z.toFixed(3))
  document.querySelectorAll('figure').forEach(medir)
}
addEventListener('resize', ajustar)
ajustar()

const elegir = (v) => {
  for (const f of document.querySelectorAll('figure')) f.toggleAttribute('data-fuera', f.dataset.version !== v)
  for (const k of ['hoy', 'nuevo']) $(`#ver-${k}`).setAttribute('aria-pressed', k === v)
  document.querySelectorAll('.hilo').forEach((h) => { h.scrollTop = h.scrollHeight })
}
for (const k of ['hoy', 'nuevo']) $(`#ver-${k}`).addEventListener('click', () => elegir(k))
elegir('nuevo')
