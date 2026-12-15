import { useEffect, useRef } from 'react'
import { getImageBlob } from '../model/imageStore'
import type {
  BuiltInSceneId,
  MysteryZoomImageSource,
  MysteryZoomMode,
} from '../model/types'

type SceneRenderId = BuiltInSceneId | 'neutral'

// Crisp Neo-brutalist classroom illustrations drawn directly to an offscreen canvas
// so Mystery Zoom works 100% offline with authentic zoom-out & pixelation steps (zero yellow).
export function drawBuiltInScene(
  ctx: CanvasRenderingContext2D,
  sceneId: SceneRenderId,
  w: number,
  h: number,
): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (sceneId === 'neutral') {
    // Neutral geometric classroom mystery pattern used when an uploaded Blob is missing
    ctx.fillStyle = '#F7F5EE'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#CBD5E1'
    ctx.lineWidth = 2
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    // Cobalt & Teal geometric shapes with bold ink outlines
    ctx.lineWidth = 6
    ctx.strokeStyle = '#111111'
    ctx.fillStyle = '#2563EB'
    ctx.beginPath()
    ctx.arc(w * 0.35, h * 0.45, 72, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#0D9488'
    ctx.beginPath()
    ctx.moveTo(w * 0.56, h * 0.72)
    ctx.lineTo(w * 0.72, h * 0.25)
    ctx.lineTo(w * 0.86, h * 0.72)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#7C3AED'
    ctx.fillRect(w * 0.14, h * 0.58, 96, 96)
    ctx.strokeRect(w * 0.14, h * 0.58, 96, 96)

    ctx.fillStyle = '#111111'
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.5, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#60A5FA'
    ctx.font = 'bold 42px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', w * 0.5, h * 0.5 + 2)
  } else if (sceneId === 'volcano') {
    ctx.fillStyle = '#DBEAFE'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 4
    const puffs = [
      [w * 0.5, h * 0.16, 48],
      [w * 0.41, h * 0.19, 34],
      [w * 0.59, h * 0.19, 36],
      [w * 0.46, h * 0.11, 30],
      [w * 0.56, h * 0.12, 28],
    ]
    puffs.forEach(([x, y, r]) => {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    })
    ctx.fillStyle = '#16A34A'
    ctx.fillRect(0, h * 0.74, w, h * 0.26)
    ctx.fillStyle = '#334155'
    ctx.fillRect(0, h * 0.84, w, h * 0.16)
    ctx.fillStyle = '#475569'
    ctx.beginPath()
    ctx.moveTo(w * 0.16, h * 0.84)
    ctx.lineTo(w * 0.43, h * 0.34)
    ctx.lineTo(w * 0.57, h * 0.34)
    ctx.lineTo(w * 0.84, h * 0.84)
    ctx.closePath()
    ctx.fill()
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.fillStyle = '#E11D48'
    ctx.beginPath()
    ctx.ellipse(w * 0.5, h * 0.9, w * 0.18, h * 0.1, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#DC2626'
    ctx.beginPath()
    ctx.moveTo(w * 0.46, h * 0.86)
    ctx.lineTo(w * 0.47, h * 0.32)
    ctx.lineTo(w * 0.53, h * 0.32)
    ctx.lineTo(w * 0.54, h * 0.86)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#F43F5E'
    ctx.beginPath()
    ctx.moveTo(w * 0.43, h * 0.34)
    ctx.quadraticCurveTo(w * 0.39, h * 0.48, w * 0.32, h * 0.56)
    ctx.lineTo(w * 0.37, h * 0.56)
    ctx.quadraticCurveTo(w * 0.43, h * 0.45, w * 0.47, h * 0.36)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(w * 0.57, h * 0.34)
    ctx.quadraticCurveTo(w * 0.62, h * 0.46, w * 0.68, h * 0.58)
    ctx.lineTo(w * 0.63, h * 0.59)
    ctx.quadraticCurveTo(w * 0.57, h * 0.47, w * 0.53, h * 0.36)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#E11D48'
    ctx.lineWidth = 6
    const sparks = [
      [w * 0.48, h * 0.32, w * 0.35, h * 0.22],
      [w * 0.5, h * 0.32, w * 0.5, h * 0.17],
      [w * 0.52, h * 0.32, w * 0.65, h * 0.22],
    ]
    sparks.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      ctx.fillStyle = '#111111'
      ctx.beginPath()
      ctx.arc(x2, y2, 7, 0, Math.PI * 2)
      ctx.fill()
    })
  } else if (sceneId === 'water-cycle') {
    ctx.fillStyle = '#EFF6FF'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#F43F5E'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.84, h * 0.2, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#0D9488'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.78)
    ctx.lineTo(w * 0.22, h * 0.36)
    ctx.lineTo(w * 0.45, h * 0.78)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.moveTo(w * 0.145, h * 0.5)
    ctx.lineTo(w * 0.22, h * 0.36)
    ctx.lineTo(w * 0.295, h * 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2563EB'
    ctx.fillRect(0, h * 0.74, w, h * 0.26)
    ctx.strokeRect(-4, h * 0.74, w + 8, h * 0.28)
    ctx.strokeStyle = '#93C5FD'
    ctx.lineWidth = 5
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(w * (0.48 + i * 0.12), h * 0.84)
      ctx.quadraticCurveTo(w * (0.51 + i * 0.12), h * 0.8, w * (0.54 + i * 0.12), h * 0.84)
      ctx.stroke()
    }
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.24, h * 0.2, 34, 0, Math.PI * 2)
    ctx.arc(w * 0.33, h * 0.17, 42, 0, Math.PI * 2)
    ctx.arc(w * 0.43, h * 0.2, 32, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2563EB'
    for (let i = 0; i < 5; i++) {
      const rx = w * (0.2 + i * 0.06)
      const ry = h * (0.31 + (i % 2) * 0.06)
      ctx.beginPath()
      ctx.ellipse(rx, ry, 5, 11, 0.2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = '#7C3AED'
    ctx.lineWidth = 6
    for (let i = 0; i < 3; i++) {
      const ex = w * (0.62 + i * 0.1)
      ctx.beginPath()
      ctx.moveTo(ex, h * 0.69)
      ctx.quadraticCurveTo(ex - 14, h * 0.57, ex + 10, h * 0.46)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(ex - 2, h * 0.47)
      ctx.lineTo(ex + 10, h * 0.46)
      ctx.lineTo(ex + 14, h * 0.56)
      ctx.stroke()
    }
  } else if (sceneId === 'solar-system') {
    ctx.fillStyle = '#0F172A'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#FFFFFF'
    const stars = [
      [0.1, 0.15], [0.22, 0.82], [0.35, 0.12], [0.72, 0.18], [0.88, 0.78],
      [0.9, 0.26], [0.14, 0.55], [0.64, 0.88], [0.48, 0.1], [0.8, 0.42],
    ]
    stars.forEach(([sx, sy]) => {
      ctx.beginPath()
      ctx.arc(w * sx, h * sy, 3.5, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 3
    ;[110, 175, 250].forEach((r) => {
      ctx.beginPath()
      ctx.ellipse(w * 0.5, h * 0.52, r * 1.35, r * 0.62, -0.1, 0, Math.PI * 2)
      ctx.stroke()
    })
    ctx.fillStyle = '#F43F5E'
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.52, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2563EB'
    ctx.beginPath()
    ctx.arc(w * 0.27, h * 0.44, 28, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#16A34A'
    ctx.beginPath()
    ctx.arc(w * 0.26, h * 0.42, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#7C3AED'
    ctx.beginPath()
    ctx.arc(w * 0.76, h * 0.58, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#60A5FA'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.ellipse(w * 0.76, h * 0.58, 66, 18, -0.3, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#F7F5EE'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#CBD5E1'
    ctx.lineWidth = 2
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    const cx = w * 0.5
    const cy = h * 0.5
    const radius = Math.min(w, h) * 0.38
    const slices = 8
    const colors = [
      '#2563EB', '#2563EB', '#2563EB', '#2563EB',
      '#FFFFFF', '#FFFFFF', '#0D9488', '#7C3AED',
    ]
    for (let i = 0; i < slices; i++) {
      const a0 = (i * Math.PI * 2) / slices - Math.PI / 2
      const a1 = ((i + 1) * Math.PI * 2) / slices - Math.PI / 2
      const pop = i === 6 ? 16 : 0
      const ox = Math.cos((a0 + a1) / 2) * pop
      const oy = Math.sin((a0 + a1) / 2) * pop
      ctx.fillStyle = colors[i]
      ctx.strokeStyle = '#111111'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(cx + ox, cy + oy)
      ctx.arc(cx + ox, cy + oy, radius, a0, a1)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.fillStyle = '#111111'
    ctx.beginPath()
    ctx.arc(cx, cy, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 28px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('1/2', cx, cy + 2)
  }

  ctx.restore()
}

export function renderMysteryZoomFrame(
  targetCtx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  options: {
    zoomMode: MysteryZoomMode
    focalX: number
    focalY: number
    stepIndex: number
    totalSteps: number
    revealed: boolean
  },
): void {
  const W = sourceCanvas.width
  const H = sourceCanvas.height
  const { zoomMode, focalX, focalY, stepIndex, totalSteps, revealed } = options

  const clampedSteps = Math.max(2, totalSteps)
  const ratio = revealed ? 1 : Math.min(1, Math.max(0, stepIndex / clampedSteps))

  const zoomScale =
    revealed || zoomMode === 'pixelate' ? 1 : 1 + (1 - ratio) * 4.2

  const pixelCols =
    revealed || zoomMode === 'zoom'
      ? W
      : Math.round(14 + Math.pow(ratio, 1.55) * 150)

  const cropW = W / zoomScale
  const cropH = H / zoomScale
  const fx = (focalX / 100) * W
  const fy = (focalY / 100) * H
  const sx = Math.max(0, Math.min(W - cropW, fx - cropW / 2))
  const sy = Math.max(0, Math.min(H - cropH, fy - cropH / 2))

  targetCtx.clearRect(0, 0, W, H)

  if (pixelCols < W) {
    const pxW = Math.max(8, pixelCols)
    const pxH = Math.max(5, Math.round((pxW * H) / W))
    const tiny = document.createElement('canvas')
    tiny.width = pxW
    tiny.height = pxH
    const tctx = tiny.getContext('2d')
    if (tctx) {
      tctx.imageSmoothingEnabled = true
      tctx.drawImage(sourceCanvas, sx, sy, cropW, cropH, 0, 0, pxW, pxH)
      targetCtx.imageSmoothingEnabled = false
      targetCtx.drawImage(tiny, 0, 0, pxW, pxH, 0, 0, W, H)
      return
    }
  }

  targetCtx.imageSmoothingEnabled = true
  targetCtx.drawImage(sourceCanvas, sx, sy, cropW, cropH, 0, 0, W, H)
}

interface MysteryZoomCanvasProps {
  image: MysteryZoomImageSource
  previewBlob?: Blob | null
  zoomMode: MysteryZoomMode
  focalX: number
  focalY: number
  stepIndex: number
  totalSteps: number
  revealed: boolean
  interactiveFocal?: boolean
  onPickFocal?: (x: number, y: number) => void
  onMissingChange?: (missing: boolean) => void
  className?: string
  heightClass?: string
}

export function MysteryZoomCanvas({
  image,
  previewBlob,
  zoomMode,
  focalX,
  focalY,
  stepIndex,
  totalSteps,
  revealed,
  interactiveFocal = false,
  onPickFocal,
  onMissingChange,
  className = '',
  heightClass = 'h-72 sm:h-80',
}: MysteryZoomCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageId = image.kind === 'upload' ? image.imageId : null
  const sceneId = image.kind === 'scene' ? image.sceneId : null

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 640
    const H = 400
    canvas.width = W
    canvas.height = H

    const src = document.createElement('canvas')
    src.width = W
    src.height = H
    const sctx = src.getContext('2d')
    if (!sctx) return

    const renderFrame = () => {
      if (cancelled) return
      renderMysteryZoomFrame(ctx, src, {
        zoomMode,
        focalX,
        focalY,
        stepIndex,
        totalSteps,
        revealed,
      })
    }

    const drawBlobToSource = (blob: Blob) => {
      objectUrl = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => {
        if (cancelled) return
        sctx.fillStyle = '#111111'
        sctx.fillRect(0, 0, W, H)
        // Contain-fit so Reveal always displays 100% of the uploaded image uncropped.
        const iw = img.naturalWidth || img.width || W
        const ih = img.naturalHeight || img.height || H
        const scale = Math.min(W / iw, H / ih)
        const dw = iw * scale
        const dh = ih * scale
        sctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
        onMissingChange?.(false)
        renderFrame()
      }
      img.onerror = () => {
        if (cancelled) return
        onMissingChange?.(true)
        drawBuiltInScene(sctx, 'neutral', W, H)
        renderFrame()
      }
      img.src = objectUrl
    }

    if (previewBlob) {
      drawBlobToSource(previewBlob)
    } else if (imageId) {
      void getImageBlob(imageId).then((blob) => {
        if (cancelled) return
        if (!blob) {
          onMissingChange?.(true)
          drawBuiltInScene(sctx, 'neutral', W, H)
          renderFrame()
          return
        }
        drawBlobToSource(blob)
      })
    } else {
      onMissingChange?.(false)
      drawBuiltInScene(sctx, sceneId ?? 'neutral', W, H)
      renderFrame()
    }

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [
    imageId,
    sceneId,
    previewBlob,
    zoomMode,
    focalX,
    focalY,
    stepIndex,
    totalSteps,
    revealed,
    onMissingChange,
  ])

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!interactiveFocal || !onPickFocal) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      onPickFocal(50, 50)
      return
    }
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    onPickFocal(Math.max(5, Math.min(95, x)), Math.max(5, Math.min(95, y)))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!interactiveFocal || !onPickFocal) return
    const step = 5
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      onPickFocal(Math.max(5, focalX - step), focalY)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      onPickFocal(Math.min(95, focalX + step), focalY)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      onPickFocal(focalX, Math.max(5, focalY - step))
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      onPickFocal(focalX, Math.min(95, focalY + step))
    }
  }

  const canvasEl = (
    <canvas
      ref={canvasRef}
      aria-label={
        revealed
          ? 'Full revealed mystery image'
          : `Mystery Zoom clue step ${stepIndex + 1} of ${totalSteps}`
      }
      className="h-full w-full object-contain"
    />
  )

  if (interactiveFocal) {
    return (
      <button
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-label={`Focal point picker (${focalX}%, ${focalY}%) — click or use arrow keys to move`}
        className={`relative block w-full cursor-crosshair overflow-hidden rounded-lg border-[3px] border-[#111111] bg-[#111111] p-0 shadow-[4px_4px_0_#111111] ${heightClass} ${className}`}
      >
        {canvasEl}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${focalX}%`, top: `${focalY}%` }}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#2563EB]/85 shadow-[0_0_0_2px_#111111]">
            <span className="h-2 w-2 rounded-full bg-white" />
          </span>
        </span>
      </button>
    )
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border-[3px] border-[#111111] bg-[#111111] shadow-[4px_4px_0_#111111] ${heightClass} ${className}`}
    >
      {canvasEl}
    </div>
  )
}
