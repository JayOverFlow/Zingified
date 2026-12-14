import { useEffect, useRef } from 'react'
import { ListOrdered, Scale, Smile, ZoomIn } from 'lucide-react'
import {
  FORMAT_META_BY_ID,
  type BuiltInSceneId,
  type HookDraft,
  type HookFormat,
} from './hooksData'

export const BUILT_IN_SCENES: {
  id: BuiltInSceneId
  label: string
  hint: string
}[] = [
  { id: 'volcano', label: 'Erupting Volcano', hint: 'Cross-section magma & lava' },
  { id: 'water-cycle', label: 'Water Cycle', hint: 'Ocean, clouds, rain & peaks' },
  { id: 'solar-system', label: 'Solar System', hint: 'Orbits, Saturn rings & Earth' },
  { id: 'fraction-pizza', label: 'Fraction Wheel', hint: 'Sliced geometric pie chart' },
]

export const EMOJI_BANK: string[] = [
  '☀️', '💧', '💨', '🌿', '🍬', '🌍', '🍎', '⬇️',
  '🌋', '🧲', '⚡', '🔬', '🧬', '🪐', '🚀', '🏛️',
  '🗣️', '🗳️', '⚖️', '📜', '🧭', '🗺️', '🍕', '➗',
  '📐', '🎵', '📖', '✍️', '⏳', '🧠', '🦋', '🌊',
]

export function FormatIcon({
  format,
  className = 'h-4 w-4',
}: {
  format: HookFormat
  className?: string
}) {
  switch (format) {
    case 'mystery-zoom':
      return <ZoomIn className={className} aria-hidden="true" />
    case 'emoji-rebus':
      return <Smile className={className} aria-hidden="true" />
    case 'clue-drop':
      return <ListOrdered className={className} aria-hidden="true" />
    case 'odd-wyr':
      return <Scale className={className} aria-hidden="true" />
  }
}

export function FormatBadge({
  format,
  compact = false,
}: {
  format: HookFormat
  compact?: boolean
}) {
  const meta = FORMAT_META_BY_ID[format]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] px-2 py-0.5 text-xs font-bold tracking-wide uppercase"
      style={{ backgroundColor: meta.accentBg, color: meta.accentText }}
    >
      <FormatIcon format={format} className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  )
}

// Crisp Neo-brutalist classroom illustrations drawn directly to an offscreen canvas
// so Mystery Zoom works 100% offline with authentic zoom-out & pixelation steps.
function drawBuiltInScene(
  ctx: CanvasRenderingContext2D,
  sceneId: BuiltInSceneId,
  w: number,
  h: number,
) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (sceneId === 'volcano') {
    // Sky
    ctx.fillStyle = '#DBEAFE'
    ctx.fillRect(0, 0, w, h)
    // Radial cloud puffs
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
    // Ground strata
    ctx.fillStyle = '#16A34A'
    ctx.fillRect(0, h * 0.74, w, h * 0.26)
    ctx.fillStyle = '#334155'
    ctx.fillRect(0, h * 0.84, w, h * 0.16)
    // Volcano cone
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
    // Glowing magma chamber & conduit (crimson / rose / orange-red, no yellow)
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
    // Lava splashes & streams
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
    // Eruption arcs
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
    // Cobalt Sun orb in top-right (high-contrast rose/orange-red accent, no yellow)
    ctx.fillStyle = '#F43F5E'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.84, h * 0.2, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Mountains on left
    ctx.fillStyle = '#0D9488'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.78)
    ctx.lineTo(w * 0.22, h * 0.36)
    ctx.lineTo(w * 0.45, h * 0.78)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Snow cap
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.moveTo(w * 0.145, h * 0.5)
    ctx.lineTo(w * 0.22, h * 0.36)
    ctx.lineTo(w * 0.295, h * 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Ocean on right
    ctx.fillStyle = '#2563EB'
    ctx.fillRect(0, h * 0.74, w, h * 0.26)
    ctx.strokeRect(-4, h * 0.74, w + 8, h * 0.28)
    // Wave lines
    ctx.strokeStyle = '#93C5FD'
    ctx.lineWidth = 5
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(w * (0.48 + i * 0.12), h * 0.84)
      ctx.quadraticCurveTo(w * (0.51 + i * 0.12), h * 0.8, w * (0.54 + i * 0.12), h * 0.84)
      ctx.stroke()
    }
    // Rain cloud
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.24, h * 0.2, 34, 0, Math.PI * 2)
    ctx.arc(w * 0.33, h * 0.17, 42, 0, Math.PI * 2)
    ctx.arc(w * 0.43, h * 0.2, 32, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Raindrops
    ctx.fillStyle = '#2563EB'
    for (let i = 0; i < 5; i++) {
      const rx = w * (0.2 + i * 0.06)
      const ry = h * (0.31 + (i % 2) * 0.06)
      ctx.beginPath()
      ctx.ellipse(rx, ry, 5, 11, 0.2, 0, Math.PI * 2)
      ctx.fill()
    }
    // Rising evaporation wavy arrows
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
    // Stars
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
    // Orbits
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 3
    ;[110, 175, 250].forEach((r) => {
      ctx.beginPath()
      ctx.ellipse(w * 0.5, h * 0.52, r * 1.35, r * 0.62, -0.1, 0, Math.PI * 2)
      ctx.stroke()
    })
    // Central Star (vivid coral/rose, no yellow)
    ctx.fillStyle = '#F43F5E'
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.52, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Earth
    ctx.fillStyle = '#2563EB'
    ctx.beginPath()
    ctx.arc(w * 0.27, h * 0.44, 28, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#16A34A'
    ctx.beginPath()
    ctx.arc(w * 0.26, h * 0.42, 11, 0, Math.PI * 2)
    ctx.fill()
    // Ringed planet (Saturn)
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
    // Fraction Pizza / Pie Wheel
    ctx.fillStyle = '#F7F5EE'
    ctx.fillRect(0, 0, w, h)
    // Grid background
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
    // Bold 4/8 = 1/2 center badge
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

interface MysteryZoomCanvasProps {
  sceneId: BuiltInSceneId
  customImageDataUrl?: string
  zoomMode: 'both' | 'zoom' | 'pixelate'
  focalX: number
  focalY: number
  stepIndex: number // 0..totalSteps-1
  totalSteps: number
  revealed: boolean
  interactiveFocal?: boolean
  onPickFocal?: (x: number, y: number) => void
  className?: string
  heightClass?: string
}

export function MysteryZoomCanvas({
  sceneId,
  customImageDataUrl,
  zoomMode,
  focalX,
  focalY,
  stepIndex,
  totalSteps,
  revealed,
  interactiveFocal = false,
  onPickFocal,
  className = '',
  heightClass = 'h-72 sm:h-80',
}: MysteryZoomCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 640
    const H = 400
    canvas.width = W
    canvas.height = H

    // Prepare crisp source buffer
    const src = document.createElement('canvas')
    src.width = W
    src.height = H
    const sctx = src.getContext('2d')
    if (!sctx) return

    const renderFromSource = () => {
      // Progress 0 (hardest) -> 1 (clear)
      const clampedSteps = Math.max(2, totalSteps)
      const ratio = revealed
        ? 1
        : Math.min(1, Math.max(0, stepIndex / clampedSteps))

      // Zoom scale: 5.2x -> 1.0x
      const zoomScale =
        revealed || zoomMode === 'pixelate'
          ? 1
          : 1 + (1 - ratio) * 4.2

      // Pixel grid width: 14px -> full 640px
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

      ctx.clearRect(0, 0, W, H)

      if (pixelCols < W) {
        const pxW = Math.max(8, pixelCols)
        const pxH = Math.max(5, Math.round((pxW * H) / W))
        const tiny = document.createElement('canvas')
        tiny.width = pxW
        tiny.height = pxH
        const tctx = tiny.getContext('2d')
        if (tctx) {
          tctx.imageSmoothingEnabled = true
          tctx.drawImage(src, sx, sy, cropW, cropH, 0, 0, pxW, pxH)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(tiny, 0, 0, pxW, pxH, 0, 0, W, H)
        }
      } else {
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(src, sx, sy, cropW, cropH, 0, 0, W, H)
      }
    }

    if (customImageDataUrl) {
      const img = new Image()
      img.onload = () => {
        sctx.fillStyle = '#111111'
        sctx.fillRect(0, 0, W, H)
        // Cover-fit into 640x400
        const scale = Math.max(W / img.width, H / img.height)
        const dw = img.width * scale
        const dh = img.height * scale
        sctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
        renderFromSource()
      }
      img.src = customImageDataUrl
    } else {
      drawBuiltInScene(sctx, sceneId, W, H)
      renderFromSource()
    }
  }, [sceneId, customImageDataUrl, zoomMode, focalX, focalY, stepIndex, totalSteps, revealed])

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactiveFocal || !onPickFocal) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    onPickFocal(Math.max(5, Math.min(95, x)), Math.max(5, Math.min(95, y)))
  }

  return (
    <div
      onClick={handleClick}
      className={`relative w-full overflow-hidden rounded-lg border-[3px] border-[#111111] bg-[#111111] shadow-[4px_4px_0_#111111] ${heightClass} ${
        interactiveFocal ? 'cursor-crosshair' : ''
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-label={
          revealed
            ? 'Full revealed mystery image'
            : `Mystery Zoom clue step ${stepIndex + 1} of ${totalSteps}`
        }
        className="h-full w-full object-cover"
      />
      {interactiveFocal && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${focalX}%`, top: `${focalY}%` }}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#2563EB]/80 shadow-[0_0_0_2px_#111111]">
            <div className="h-2 w-2 rounded-full bg-white" />
          </div>
        </div>
      )}
    </div>
  )
}

const CONFETTI_PARTICLES = [
  { tx: '-160px', ty: '-120px', rot: '-210deg', color: '#2563EB', size: 12 },
  { tx: '-110px', ty: '-160px', rot: '180deg', color: '#60A5FA', size: 10 },
  { tx: '-60px', ty: '-140px', rot: '-140deg', color: '#16A34A', size: 13 },
  { tx: '0px', ty: '-170px', rot: '260deg', color: '#7C3AED', size: 11 },
  { tx: '65px', ty: '-145px', rot: '190deg', color: '#E11D48', size: 12 },
  { tx: '125px', ty: '-155px', rot: '-230deg', color: '#0D9488', size: 10 },
  { tx: '170px', ty: '-110px', rot: '220deg', color: '#2563EB', size: 13 },
  { tx: '-140px', ty: '-55px', rot: '150deg', color: '#111111', size: 9 },
  { tx: '145px', ty: '-50px', rot: '-170deg', color: '#111111', size: 9 },
  { tx: '-85px', ty: '-95px', rot: '290deg', color: '#E11D48', size: 11 },
  { tx: '95px', ty: '-90px', rot: '-260deg', color: '#60A5FA', size: 11 },
  { tx: '-25px', ty: '-115px', rot: '120deg', color: '#0D9488', size: 12 },
]

export function ConfettiBurst({ burstKey }: { burstKey: number }) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2">
        {CONFETTI_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="confetti-piece absolute rounded-xs border-2 border-[#111111]"
            style={
              {
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
}

export function createStarterDraft(format: HookFormat): HookDraft {
  switch (format) {
    case 'clue-drop':
      return {
        format: 'clue-drop',
        subject: 'Science',
        teaserLabel: 'Quick Science Clues',
        lessonTitle: 'Gravity & Orbits',
        revealSubtext:
          'How mass and distance keep planets, moons, and satellites in motion.',
        clues: [
          'You cannot see it, smell it, or hold it — yet it touches everything.',
          'It pulls an apple down and keeps the Moon from flying away.',
          'The bigger an object’s mass, the stronger its invisible tug.',
          'Astronauts look like they are floating, even though it is still pulling them!',
        ],
      }
    case 'mystery-zoom':
      return {
        format: 'mystery-zoom',
        subject: 'Science',
        teaserLabel: 'Space Zoom Mystery',
        lessonTitle: 'The Solar System',
        revealSubtext:
          'Comparing inner rocky planets and outer gas giants orbiting our Sun.',
        sceneId: 'solar-system',
        zoomMode: 'both',
        focalX: 76,
        focalY: 58,
        steps: 4,
      }
    case 'emoji-rebus':
      return {
        format: 'emoji-rebus',
        subject: 'Science',
        teaserLabel: 'Physics Emoji Teaser',
        lessonTitle: 'Electricity & Circuits',
        revealSubtext:
          'Building closed loops that carry energy from a battery to a bulb.',
        emojis: ['🔋', '⚡', '〰️', '💡'],
        revealMode: 'one-by-one',
        hint: 'Break the loop anywhere and the light goes out!',
      }
    case 'odd-wyr':
      return {
        format: 'odd-wyr',
        subject: 'Math',
        teaserLabel: 'Shape Debate Warm-Up',
        lessonTitle: 'Polygons & Curved Shapes',
        revealSubtext:
          'Sorting shapes by straight sides, angles, and symmetry.',
        subMode: 'odd-one-out',
        prompt: 'Which shape does NOT belong?',
        options: ['Triangle', 'Square', 'Circle', 'Hexagon'],
        oddIndex: 2,
        whyNote: 'A circle has zero straight sides — the other three are polygons!',
      }
  }
}
