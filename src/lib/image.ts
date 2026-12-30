const MAX_SIDE = 1400

/** Reduce la foto en el navegador: una imagen de celular pesa varios MB y aquí se guarda localmente. */
export async function downscaleImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No pudimos leer esa imagen. Prueba con un archivo JPG, PNG o WebP.')
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  // JPEG no tiene transparencia: sin este fondo, un PNG recortado saldría sobre negro.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}
