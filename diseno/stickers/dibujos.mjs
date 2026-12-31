// Los 33 stickers. Cada uno con su clave, su nombre, el color del borde [claro, sombra] y su dibujo.
// Rulo es la de la app (rulo-marca.mjs); el humor va en el disfraz, el objeto y la frase. Si algo no se ve a 64 px, sobra.
import { HOY } from './dibujos-hoy.mjs'
import { BIBLIA } from './dibujos-biblia.mjs'
import { DIARIO } from './dibujos-diario.mjs'

export const STICKERS = [...HOY, ...BIBLIA, ...DIARIO]
