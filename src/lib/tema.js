// Claro u oscuro. Los colores de cada uno están en estilos/tokens.css; aquí solo se dice cuál va.
const noche = matchMedia('(prefers-color-scheme: dark)')
const cual = (tema) => (tema === 'oscuro' || (tema === 'auto' && noche.matches) ? 'oscuro' : 'claro')

export function ponerTema(tema) {
  document.documentElement.dataset.tema = cual(tema)
}

// En automático, si el teléfono cambia de modo, la app también.
export function seguirTelefono(alCambiar) {
  noche.addEventListener('change', alCambiar)
  return () => noche.removeEventListener('change', alCambiar)
}

export const fondoDelTema = () => getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim()
