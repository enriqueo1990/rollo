import { hash } from './azar.js'

// Quiénes ven lo que todavía está a prueba. El repositorio es público: en vez del usuario va su huella,
// que sale de: node -e "import('./src/lib/azar.js').then((m) => console.log(m.hash('usuario')))"
// Solo decide qué se muestra; no sirve para proteger nada. Para abrirlo a todos, se borra este archivo.
export const PRUEBAN = [2876517076, 3615077003]
export const prueba = (usuario, lista = PRUEBAN) => !!usuario && lista.includes(hash(usuario.toLowerCase()))
export const conJuego = (yo) => !!import.meta.env?.DEV || prueba(yo?.usuario)
