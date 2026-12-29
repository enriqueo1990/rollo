// campo: el papel de fondo; tinta: el texto sobre él; a, b, c: recortes; hondo: suelo y navegación.
// El color de cada cuenta se guarda por su lugar en esta lista: se puede agregar al final, no reordenar.
export const PALETAS = [
  { campo: '#0b5673', tinta: '#f0fafa', a: '#1f9cba', b: '#ffc64a', c: '#8fdde0', hondo: '#062c3d' },
  { campo: '#8f1c3e', tinta: '#ffeef0', a: '#dc3f66', b: '#f9b233', c: '#f7a8b8', hondo: '#480a1d' },
  { campo: '#f7c948', tinta: '#2e1c00', a: '#e88b0c', b: '#c8421e', c: '#fff1b0', hondo: '#5c2c05' },
  { campo: '#cbdc9f', tinta: '#1b290d', a: '#6d9138', b: '#e8623c', c: '#f3f8df', hondo: '#29421a' },
  { campo: '#211f5c', tinta: '#eeedff', a: '#5551c9', b: '#fadb6a', c: '#a6a3f5', hondo: '#100e33' },
  { campo: '#ffb59f', tinta: '#3f0f20', a: '#ee5f78', b: '#7a2a63', c: '#ffe4bd', hondo: '#431238' },
  { campo: '#a8dbf7', tinta: '#08263f', a: '#3b8fd4', b: '#f7b52c', c: '#ffffff', hondo: '#0c3a63' },
  { campo: '#5d2b89', tinta: '#f9efff', a: '#a75fda', b: '#f4b942', c: '#dcb2f5', hondo: '#2d104a' },
  { campo: '#0f5240', tinta: '#e6fbf1', a: '#2eaa80', b: '#f5d556', c: '#98e0bf', hondo: '#062a20' },
  { campo: '#e3d5fb', tinta: '#281453', a: '#9a78e6', b: '#ef6fae', c: '#ffffff', hondo: '#371c70' },
]
export const NOMBRES_COLOR = ['Petróleo', 'Granate', 'Amarillo', 'Verde claro', 'Azul noche', 'Durazno', 'Celeste', 'Violeta', 'Verde', 'Lila']

// El color que eligió cada quien, anotado al llegar del servidor. Así todas las pantallas muestran el mismo.
const elegidos = new Map()
export function anotarColores(x) {
  if (!x || typeof x !== 'object') return
  if (typeof x.usuario === 'string' && 'color' in x) { if (PALETAS[x.color]) elegidos.set(x.usuario, x.color); else elegidos.delete(x.usuario) }
  Object.values(x).forEach(anotarColores)
}
export const colorElegido = (usuario) => elegidos.get(usuario)
