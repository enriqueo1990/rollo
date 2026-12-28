// [código, nombre, abreviatura]
const AT = [
  ['GEN', 'Génesis', 'Gn'], ['EXO', 'Éxodo', 'Éx'], ['LEV', 'Levítico', 'Lv'], ['NUM', 'Números', 'Nm'],
  ['DEU', 'Deuteronomio', 'Dt'], ['JOS', 'Josué', 'Jos'], ['JDG', 'Jueces', 'Jue'], ['RUT', 'Rut', 'Rt'],
  ['1SA', '1 Samuel', '1 S'], ['2SA', '2 Samuel', '2 S'], ['1KI', '1 Reyes', '1 R'], ['2KI', '2 Reyes', '2 R'],
  ['1CH', '1 Crónicas', '1 Cr'], ['2CH', '2 Crónicas', '2 Cr'], ['EZR', 'Esdras', 'Esd'], ['NEH', 'Nehemías', 'Neh'],
  ['EST', 'Ester', 'Est'], ['JOB', 'Job', 'Job'], ['PSA', 'Salmos', 'Sal'], ['PRO', 'Proverbios', 'Pr'],
  ['ECC', 'Eclesiastés', 'Ec'], ['SNG', 'Cantares', 'Cnt'], ['ISA', 'Isaías', 'Is'], ['JER', 'Jeremías', 'Jer'],
  ['LAM', 'Lamentaciones', 'Lm'], ['EZK', 'Ezequiel', 'Ez'], ['DAN', 'Daniel', 'Dn'], ['HOS', 'Oseas', 'Os'],
  ['JOL', 'Joel', 'Jl'], ['AMO', 'Amós', 'Am'], ['OBA', 'Abdías', 'Abd'], ['JON', 'Jonás', 'Jon'],
  ['MIC', 'Miqueas', 'Mi'], ['NAM', 'Nahúm', 'Nah'], ['HAB', 'Habacuc', 'Hab'], ['ZEP', 'Sofonías', 'Sof'],
  ['HAG', 'Hageo', 'Hag'], ['ZEC', 'Zacarías', 'Zac'], ['MAL', 'Malaquías', 'Mal'],
]
const NT = [
  ['MAT', 'Mateo', 'Mt'], ['MRK', 'Marcos', 'Mr'], ['LUK', 'Lucas', 'Lc'], ['JHN', 'Juan', 'Jn'],
  ['ACT', 'Hechos', 'Hch'], ['ROM', 'Romanos', 'Ro'], ['1CO', '1 Corintios', '1 Co'], ['2CO', '2 Corintios', '2 Co'],
  ['GAL', 'Gálatas', 'Gá'], ['EPH', 'Efesios', 'Ef'], ['PHP', 'Filipenses', 'Fil'], ['COL', 'Colosenses', 'Col'],
  ['1TH', '1 Tesalonicenses', '1 Ts'], ['2TH', '2 Tesalonicenses', '2 Ts'], ['1TI', '1 Timoteo', '1 Ti'],
  ['2TI', '2 Timoteo', '2 Ti'], ['TIT', 'Tito', 'Tit'], ['PHM', 'Filemón', 'Flm'], ['HEB', 'Hebreos', 'He'],
  ['JAS', 'Santiago', 'Stg'], ['1PE', '1 Pedro', '1 P'], ['2PE', '2 Pedro', '2 P'], ['1JN', '1 Juan', '1 Jn'],
  ['2JN', '2 Juan', '2 Jn'], ['3JN', '3 Juan', '3 Jn'], ['JUD', 'Judas', 'Jud'], ['REV', 'Apocalipsis', 'Ap'],
]
const CAPITULOS = [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12,
  14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22]

export const LIBROS = [...AT, ...NT].map(([codigo, nombre, abrev], i) => ({
  codigo, nombre, abrev, capitulos: CAPITULOS[i], testamento: i < AT.length ? 'AT' : 'NT',
}))
export const LIBRO = Object.fromEntries(LIBROS.map((l) => [l.codigo, l]))
