// Dibujados como recortes: formas llenas o de trazo grueso, sin detalle fino.
const Svg = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
)
const relleno = (l) => (l ? 'currentColor' : 'none')

export const Corazon = ({ lleno, ...p }) => <Svg {...p}><path fill={relleno(lleno)} d="M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.5 2.7c0 6.2-8.5 11.1-8.5 11.1Z" /></Svg>
export const Brillo = () => <Svg><path fill="currentColor" d="m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm8.5-1 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" strokeWidth="1" /></Svg>
export const Buscar = () => <Svg><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></Svg>
export const Nota = ({ lleno }) => <Svg><path fill={relleno(lleno)} d="M4 20l1.2-4.6L16.4 4.2a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20Z" /></Svg>
export const Libro = () => <Svg><path d="M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.9 2-1.6 5-2.1 8.5-1.9V4.7C17 4.5 14 5 12 6.5Zm0 0v13.7" /></Svg>
export const Compartir = () => <Svg><path d="M20.5 3.5 3.5 10.2l7 3.3 3.3 7 6.7-17Zm0 0-10 10" /></Svg>
export const Inicio = ({ lleno }) => <Svg><path fill={relleno(lleno)} d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" /></Svg>
export const Temas = ({ lleno }) => <Svg><path fill={relleno(lleno)} d="M4 4h7v9H4zM15 4h5v5h-5zM15 13h5v7h-5zM4 17h7v3H4z" /></Svg>
export const Ajustes = () => <Svg><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></Svg>
export const Cerrar = () => <Svg><path d="m6 6 12 12M18 6 6 18" /></Svg>
export const Revelar = () => <Svg><path d="M4 6h16M4 12h9" /><path d="M4 18h3M11 18h.01M16 18h.01M18 12h.01" /></Svg>
export const Completo = () => <Svg><path d="M4 6h16M4 12h16M4 18h11" /></Svg>
export const Flecha = ({ arriba }) => <Svg><path d={arriba ? 'm5 15 7-7 7 7' : 'm5 9 7 7 7-7'} /></Svg>
export const Abre = () => <Svg><path d="m7 10 5 5 5-5" /></Svg>
export const Invitar = () => <Svg><circle cx="10" cy="8" r="4" /><path d="M3 20c.6-4 3.3-6 7-6 1.7 0 3.2.4 4.4 1.3M18.5 14.5v6M15.5 17.5h6" /></Svg>
export const Grupo = () => <Svg><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 19.5c.5-3.7 3-5.5 6.5-5.5s6 1.8 6.5 5.5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M18 14.6c2 .8 3.2 2.4 3.5 4.9" /></Svg>
export const Panel = () => <Svg><path d="M5 20v-7M12 20V4M19 20v-11" /></Svg>
export const Imagen = () => <Svg><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><circle cx="9" cy="9.5" r="1.8" /><path d="m4 17.5 5-4 3.5 2.5 4-4 4 4" /></Svg>
export const Texto = () => <Svg><path d="M4 6.5V5h16v1.5M12 5v14M9 19h6" /></Svg>
export const Copiar = () => <Svg><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 5.5v-.5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h.5" /></Svg>
export const Bajar = () => <Svg><path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15" /></Svg>
export const Responder = () => <Svg><path d="M9.5 6 4 11.5 9.5 17M4.5 11.5H14a6 6 0 0 1 6 6V19" /></Svg>
export const Explorar = ({ lleno }) => <Svg><circle cx="12" cy="12" r="9" fill={relleno(lleno)} /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill={lleno ? 'var(--fondo-icono)' : 'none'} stroke={lleno ? 'none' : undefined} /></Svg>
export const Lapiz = () => <Svg><path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8.5 18.5 4 20Z" /></Svg>
export const Sigue = () => <Svg width="18" height="18" strokeWidth="2.6"><path d="m9 5 7 7-7 7" /></Svg>
export const Tuerca = () => <Svg><path d="M10.3 3.5h3.4l.5 2.6 1.5.9 2.5-.9 1.7 3-2 1.7v1.8l2 1.7-1.7 3-2.5-.9-1.5.9-.5 2.6h-3.4l-.5-2.6-1.5-.9-2.5.9-1.7-3 2-1.7v-1.8l-2-1.7 1.7-3 2.5.9 1.5-.9.5-2.6Z" /><circle cx="12" cy="11.7" r="2.7" /></Svg>
export const Marcador = ({ lleno }) => <Svg><path fill={relleno(lleno)} d="M6.5 4h11v16.5L12 16.2l-5.5 4.3Z" /></Svg>
export const Puntos = () => <Svg><circle cx="5" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="19" cy="12" r="1.6" fill="currentColor" /></Svg>
export const Listo = () => <Svg width="18" height="18" strokeWidth="3.2"><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
export const Callado = () => <Svg width="16" height="16"><path d="M6 16.5V11a6 6 0 0 1 9.5-4.9M18 10.5v6M4 16.5h12.5M10 20h4M4 4l16 16" /></Svg>
export const Musica = ({ callada }) => <Svg><path d={callada ? 'M9 17V9.5M9 5.2 19 3v10.5M4 4l16 16' : 'M9 17.5V5.2L19 3v12.3'} /><ellipse cx="6.3" cy="17.5" rx="2.7" ry="2.3" />{!callada && <ellipse cx="16.3" cy="15.3" rx="2.7" ry="2.3" />}</Svg>
export const Mas = () => <Svg><path d="M12 5v14M5 12h14" /></Svg>
export const Perfil = ({ lleno }) => <Svg><circle cx="12" cy="8" r="4" fill={relleno(lleno)} /><path fill={relleno(lleno)} d="M4 20.5c.6-4.2 3.8-6.5 8-6.5s7.4 2.3 8 6.5H4Z" /></Svg>
export const Mensaje = ({ lleno }) => <Svg><path fill={relleno(lleno)} d="M4 5h16v11.5h-8.5L7 20.5v-4H4V5Z" /></Svg>
