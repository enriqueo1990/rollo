// Abre una foto del teléfono, recortada al centro. No sale del dispositivo, y al redibujarla pierde los
// datos ocultos, como la ubicación.
export async function abrirFoto(archivo, W, H) {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (W - img.naturalWidth * k) / 2, (H - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
    return c
  } catch { throw new Error('No se pudo abrir esa imagen. Prueba con otra') } finally { URL.revokeObjectURL(url) }
}
