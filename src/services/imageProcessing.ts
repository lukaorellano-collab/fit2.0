const blobFromCanvas = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo procesar la imagen')), type, quality))

async function render(file: Blob, maxSide: number, quality: number) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  canvas.getContext('2d', { alpha: false })!.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return { blob: await blobFromCanvas(canvas, 'image/webp', quality), width, height }
}

export async function procesarFoto(file: Blob) {
  const principal = await render(file, 1800, 0.82)
  const miniatura = await render(file, 420, 0.72)
  return { imagen: principal.blob, thumbnail: miniatura.blob, width: principal.width, height: principal.height, sizeBytes: principal.blob.size, mimeType: principal.blob.type }
}
