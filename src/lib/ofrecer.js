// Cuándo ofrecer los avisos: al entrar, y al mandar la primera invitación o el primer mensaje.
// Se anota por cuenta en cada dispositivo: { n: cuántas veces, t: la última, no: cuándo dijo «Ahora no», envio: ya se ofreció al mandar algo }.
export const DOS_SEMANAS = 14 * 864e5
export const MAXIMO = 3

export function conviene(o, momento, ahora) {
  if (!o) return true
  if (o.n >= MAXIMO || ahora - (o.no ?? -Infinity) < DOS_SEMANAS) return false
  return momento === 'envio' ? !o.envio : ahora - o.t >= DOS_SEMANAS
}
export const ofrecido = (o, momento, ahora) => ({ ...o, n: (o?.n ?? 0) + 1, t: ahora, ...(momento === 'envio' && { envio: true }) })
