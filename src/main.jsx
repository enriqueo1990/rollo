import { createRoot } from 'react-dom/client'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import '@fontsource/alegreya-sans/latin-800.css'
import './estilos.css'
import { iniciarActualizacion } from './lib/actualizar.js'
import App from './App.jsx'
import { Falla } from './falla.jsx'
import { leer } from './lib/guardado.js'
import { ponerTema } from './lib/tema.js'

iniciarActualizacion()
ponerTema(leer().tema) // antes de dibujar nada, para que no cambie de color a la vista

// Solo existe en iOS, y es true al abrirla desde la pantalla de inicio.
if (navigator.standalone) document.documentElement.classList.add('instalada')

// El cuerpo de letra se mide sobre la fuente real, así que se la espera (con límite).
const fuentes = Promise.all([500, 700, 800].map((p) => document.fonts.load(`${p} 20px "Alegreya Sans"`)))
Promise.race([fuentes, new Promise((r) => setTimeout(r, 1500))]).catch(() => {})
  .then(() => createRoot(document.getElementById('raiz')).render(<Falla><App /></Falla>))
