// Lo que queda en el navegador lo comparten todas las pestañas abiertas. Cada una recuerda lo último que leyó o
// escribió: así sabe si otra lo cambió, y lo toma antes de guardar encima.
export function crearDisco(clave, alCambiar) {
  let ultimo = null
  // Lo que hay ahora, si cambió desde la última vez; si no, null.
  const nuevo = () => {
    try {
      const texto = localStorage.getItem(clave)
      if (texto === null || texto === ultimo) return null
      const valor = JSON.parse(texto)
      ultimo = texto
      return valor
    } catch { return null } // almacenamiento bloqueado o dañado
  }
  const escribir = (valor) => {
    const texto = JSON.stringify(valor)
    try { localStorage.setItem(clave, texto); ultimo = texto } catch { /* sin espacio: vive en memoria */ }
  }
  globalThis.addEventListener?.('storage', (e) => { if (e.key === clave) alCambiar() })
  // Una pestaña dormida puede perderse el aviso.
  globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden) alCambiar() })
  return { nuevo, escribir }
}
