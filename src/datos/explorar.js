// Cómo se ordena Explorar. Una prueba cuida que no falte ni se repita ningún tema ni libro.
export const GRUPOS = [
  ['Cuando algo pesa', ['ansiedad', 'sufrimiento', 'perdon', 'tentacion']],
  ['Lo que Dios hizo por ti', ['evangelio', 'gracia', 'identidad', 'esperanza']],
  ['Para cada día', ['oracion', 'palabra', 'gozo', 'sabiduria', 'familia', 'iglesia']],
]
// Cada estante va de un libro a otro. color: su lugar en PALETAS.
export const ESTANTES = {
  NT: [
    { nombre: 'Evangelios y Hechos', desde: 'MAT', hasta: 'ACT', color: 1 },
    { nombre: 'Cartas de Pablo', desde: 'ROM', hasta: 'PHM', color: 6 },
    { nombre: 'Otras cartas y Apocalipsis', desde: 'HEB', hasta: 'REV', color: 3 },
  ],
  AT: [
    { nombre: 'La Ley', desde: 'GEN', hasta: 'DEU', color: 2 },
    { nombre: 'Historia', desde: 'JOS', hasta: 'EST', color: 5 },
    { nombre: 'Poesía y sabiduría', desde: 'JOB', hasta: 'SNG', color: 9 },
    { nombre: 'Profetas', desde: 'ISA', hasta: 'MAL', color: 0 },
  ],
}
