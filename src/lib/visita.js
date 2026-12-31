// Cuenta desde qué red llega la gente. Al servidor va solo «una visita, por esta red»: sin cuenta y sin número de dispositivo.
// Cada dispositivo cuenta una vez por día; por dónde llegó la primera vez queda anotado en él.
const CLAVE = 'rollo-visita'
export const REDES = ['ig', 'fb', 'tt', 'enlace', 'otra', 'directo']

// En los perfiles el enlace lleva ?r=ig, ?r=fb o ?r=tt. Sin eso, dice algo la página de la que viene.
export function redDe({ search = '', hash = '' }, viene = '') {
  const r = new URLSearchParams(search).get('r')
  if (REDES.includes(r)) return r
  if (/^#(p|de)=/.test(hash)) return 'enlace' // un pasaje o una invitación que mandó alguien
  let sitio = ''
  try { sitio = new URL(viene).hostname } catch { /* no viene de ninguna */ }
  if (/(^|\.)instagram\.com$/.test(sitio)) return 'ig'
  if (/(^|\.)(facebook|fb)\.com$/.test(sitio)) return 'fb' // también l. y lm.facebook.com, por donde pasan sus enlaces
  if (/(^|\.)tiktok\.com$/.test(sitio)) return 'tt'
  return sitio && !/(^|\.)rollobiblia\.com$/.test(sitio) ? 'otra' : 'directo'
}

// Qué hay que contar hoy, o null si este dispositivo ya contó.
export function visitaDe(antes, red, dia, yaUsaba) {
  if (antes?.dia === dia) return null
  return { red: antes?.red ?? red, vuelve: !!antes || yaUsaba, dia }
}

export async function contarVisita(url, red, yaUsaba, caja, ahora = new Date()) {
  try {
    const dia = `${ahora.getFullYear()}-${ahora.getMonth() + 1}-${ahora.getDate()}`
    let antes = null
    try { antes = JSON.parse(caja.getItem(CLAVE)) } catch { /* se empieza de nuevo */ }
    const v = visitaDe(antes, red, dia, yaUsaba)
    if (!v) return
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ accion: 'visita', red: v.red, vuelve: v.vuelve }) })
    if (r.ok) caja.setItem(CLAVE, JSON.stringify({ red: v.red, dia }))
  } catch { /* sin conexión o sin dónde anotar: no se cuenta */ }
}
