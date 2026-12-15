export const MAX_IMAGE_UPLOAD_BYTES = 25 * 1024 * 1024 // 25 MB
export const MAX_IMAGE_LONG_EDGE_PX = 1920
export const IMAGE_ENCODE_QUALITY = 0.82

export function validateImageFile(file: File): string | null {
  const looksLikeImage = file.type
    ? file.type.startsWith('image/')
    : /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name)

  if (!looksLikeImage) {
    return 'Unsupported file type — please upload an image file (PNG, JPG, WebP, or GIF).'
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return 'Image exceeds the 25 MB limit — please choose a smaller image.'
  }

  if (file.size === 0) {
    return 'Selected image file is empty.'
  }

  return null
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxLongEdge = MAX_IMAGE_LONG_EDGE_PX,
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width))
  const safeH = Math.max(1, Math.round(height))
  const longEdge = Math.max(safeW, safeH)
  if (longEdge <= maxLongEdge) {
    return { width: safeW, height: safeH }
  }
  const scale = maxLongEdge / longEdge
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  }
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not decode that image file.'))
    }
    img.src = objectUrl
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

/**
 * Validates, decodes (frame 1 for animated GIFs), downscales to <=1920px long edge,
 * and encodes as WebP q=0.82 with JPEG fallback.
 */
export async function processUploadedImage(file: File): Promise<Blob> {
  const validationError = validateImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const img = await loadImageFromFile(file)
  const rawW = img.naturalWidth || img.width
  const rawH = img.naturalHeight || img.height
  if (!rawW || !rawH) {
    throw new Error('Could not read image dimensions.')
  }

  const { width, height } = computeScaledDimensions(rawW, rawH)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  // Drawing an animated GIF <img> once to canvas captures frame 1 cleanly.
  ctx.drawImage(img, 0, 0, width, height)

  const webpBlob = await canvasToBlob(canvas, 'image/webp', IMAGE_ENCODE_QUALITY)
  if (webpBlob && webpBlob.type === 'image/webp') {
    return webpBlob
  }

  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', IMAGE_ENCODE_QUALITY)
  if (jpegBlob) {
    return jpegBlob
  }

  throw new Error('Failed to encode image.')
}
