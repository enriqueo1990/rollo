import { useLayoutEffect } from 'react'

// iOS no achica la página cuando sale el teclado: la empuja hacia arriba, y el encabezado se pierde.
// Mientras está abierto, la pantalla ocupa justo lo que queda a la vista.
const MINIMO = 120 // menos que esto son las barras del navegador, no un teclado

export const medidas = (alto, vista) => (alto - vista.height > MINIMO && Math.abs((vista.scale ?? 1) - 1) < .01
  ? { alto: Math.round(vista.height), corre: Math.max(0, Math.round(vista.pageTop)) } : null)

export function useTeclado(pantalla) {
  useLayoutEffect(() => {
    const vista = window.visualViewport
    const el = pantalla.current
    if (!vista || !el) return
    const medir = () => {
      const m = medidas(document.documentElement.clientHeight, vista)
      el.toggleAttribute('data-teclado', !!m)
      el.style.setProperty('--alto', m ? `${m.alto}px` : '')
      el.style.setProperty('--corre', m ? `${m.corre}px` : '')
    }
    medir()
    vista.addEventListener('resize', medir)
    vista.addEventListener('scroll', medir)
    window.addEventListener('scroll', medir)
    return () => {
      vista.removeEventListener('resize', medir)
      vista.removeEventListener('scroll', medir)
      window.removeEventListener('scroll', medir)
    }
  }, [pantalla])
}

// Tocar un botón le saca el foco al texto y cierra el teclado. Con esto el botón anda igual y el teclado se queda.
export const sinSoltar = (e) => e.preventDefault()
