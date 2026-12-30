// El QR que alguien muestra en persona trae un código que dura minutos. Se cambia enseguida por un pase propio,
// que alcanza para crear la cuenta con calma.
import { pedir } from './api.js'
import { guardar, leer } from './guardado.js'

export const conPase = (invita) => !!invita?.pase && invita.vence > Date.now()

let enCurso = null
export function abrirCodigo() {
  const { de, codigo } = leer().invita ?? {}
  if (!codigo) return Promise.resolve()
  return (enCurso ??= pedir('abrirCodigo', { con: de, codigo }).then(({ pase, dura }) => {
    guardar(({ invita: i }) => (i?.codigo === codigo ? { invita: { ...i, codigo: undefined, ...(pase ? { pase, vence: Date.now() + dura * 1000 } : { vencio: true }) } } : {}))
  }).finally(() => { enCurso = null }))
}
