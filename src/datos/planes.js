// Lecturas para hacer de a dos: libros cortos, un capítulo por vez. El servidor solo conoce el id y
// cuántos capítulos tiene (PLANES en servidor/publico/index.php); una prueba cuida que coincidan.
const seguidos = (libro, n) => Array.from({ length: n }, (_, i) => ({ libro, cap: i + 1 }))

export const PLANES = {
  calma: { nombre: 'Salmos para la calma', detalle: 'Para cuando todo pesa', dias: [{ libro: 'PSA', cap: 23 }, { libro: 'PSA', cap: 27 }, { libro: 'PSA', cap: 121 }] },
  jonas: { nombre: 'Jonás', detalle: 'Huir de Dios, y que te busque igual', dias: seguidos('JON', 4) },
  rut: { nombre: 'Rut', detalle: 'Lealtad cuando no queda nada', dias: seguidos('RUT', 4) },
  filipenses: { nombre: 'Filipenses', detalle: 'Gozo escrito desde la cárcel', dias: seguidos('PHP', 4) },
  santiago: { nombre: 'Santiago', detalle: 'Una fe que se nota', dias: seguidos('JAS', 5) },
  juan: { nombre: '1 Juan', detalle: 'Cómo es el amor de Dios', dias: seguidos('1JN', 5) },
}

const PREGUNTAS = ['¿Qué te llamó la atención de Dios?', '¿Qué frase te quedó?', '¿Qué cambia hoy en tu día?']
export const preguntaDe = (dia) => PREGUNTAS[dia % PREGUNTAS.length]
