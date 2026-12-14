import { useEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../sound'
import type { Student } from '../pickerData'
import { firstName, type SkinStageProps } from './types'

// High-contrast Neo-brutalist wheel slices (zero yellow!)
const SLICE_PALETTE = [
  { fill: '#2563EB', ink: '#FFFFFF' }, // Electric Cobalt
  { fill: '#FFFFFF', ink: '#111111' }, // Crisp Paper White
  { fill: '#16A34A', ink: '#FFFFFF' }, // Emerald Green
  { fill: '#F7F5EE', ink: '#111111' }, // Warm Paper
  { fill: '#7C3AED', ink: '#FFFFFF' }, // Electric Violet
  { fill: '#EA580C', ink: '#FFFFFF' }, // Burnt Orange
  { fill: '#0D9488', ink: '#FFFFFF' }, // Crisp Teal
  { fill: '#E11D48', ink: '#FFFFFF' }, // Hot Rose
]

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`
}

// Skin 2: Spin Wheel — SVG Neo-brutalist prize wheel with decelerating peg ticks & flapper bounce.
export function SpinWheelSkin({
  eligible,
  remaining,
  winner,
  phase,
  muted,
  instant,
  onTrigger,
  onRevealComplete,
}: SkinStageProps) {
  // Display remaining pool (up to 14 slices) so the class sees exactly who is still up!
  // Always ensure winner is included if revealed/running.
  const slices = useMemo<Student[]>(() => {
    const base = remaining.length > 0 ? [...remaining] : [...eligible]
    if (winner && !base.some((s) => s.id === winner.id)) {
      base.unshift(winner)
    }
    return base.slice(0, 14)
  }, [eligible, remaining, winner])

  const [rotation, setRotation] = useState(0)
  const [flapperTilt, setFlapperTilt] = useState(0)
  const rotRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const completedRef = useRef(false)

  useEffect(() => {
    if (phase !== 'running' || !winner || slices.length === 0) return

    completedRef.current = false
    const sliceAngle = 360 / slices.length
    const winnerIndex = Math.max(
      0,
      slices.findIndex((s) => s.id === winner.id),
    )

    // Pointer sits at 12 o'clock (0 deg). Center of slice i is at i * sliceAngle + sliceAngle/2.
    // Rotating the wheel clockwise by R places original angle theta at (theta + R) mod 360.
    // We want winnerCenter + targetR === 0 (mod 360), with a small natural off-center jitter inside the slice.
    const winnerCenter = winnerIndex * sliceAngle + sliceAngle / 2
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.45
    const desiredMod = (360 - ((winnerCenter + jitter) % 360) + 360) % 360

    const startRot = rotRef.current
    const currentMod = ((startRot % 360) + 360) % 360
    const deltaToAlign = (desiredMod - currentMod + 360) % 360

    if (instant) {
      const target = startRot + deltaToAlign
      rotRef.current = target
      setRotation(target)
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playSound('reveal', muted)
          onRevealComplete()
        }
      }, 220)
      return () => window.clearTimeout(t)
    }

    const extraSpins = 5 * 360
    const totalDelta = extraSpins + deltaToAlign
    const duration = 3400
    const startTime = performance.now()
    let lastPegIndex = Math.floor(startRot / sliceAngle)

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      // Quartic ease-out for crisp long suspense deceleration
      const eased = 1 - Math.pow(1 - t, 4)
      const current = startRot + totalDelta * eased
      rotRef.current = current
      setRotation(current)

      const pegIndex = Math.floor(current / sliceAngle)
      if (pegIndex !== lastPegIndex) {
        lastPegIndex = pegIndex
        playSound('tick', muted, pegIndex % 5)
        setFlapperTilt(-24)
        window.setTimeout(() => setFlapperTilt(0), 70)
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else if (!completedRef.current) {
        completedRef.current = true
        setFlapperTilt(0)
        playSound('reveal', muted)
        onRevealComplete()
      }
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [phase, winner, slices, muted, instant, onRevealComplete])

  const isRunning = phase === 'running'
  const count = Math.max(1, slices.length)
  const sliceAngle = 360 / count

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative flex flex-col items-center">
        {/* Top 12-o'clock Flapper Pointer */}
        <div
          aria-hidden="true"
          className="relative z-20 -mb-5 transition-transform duration-75"
          style={{
            transformOrigin: '50% 15%',
            transform: `rotate(${flapperTilt}deg)`,
          }}
        >
          <svg width="46" height="50" viewBox="0 0 46 50" fill="none">
            <path
              d="M23 46L6 10C4.5 6.8 6.8 3 10.4 3H35.6C39.2 3 41.5 6.8 40 10L23 46Z"
              fill="#DC2626"
              stroke="#111111"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="23" cy="14" r="5" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          </svg>
        </div>

        {/* Wheel SVG */}
        <div className="relative rounded-full border-[5px] border-[#111111] bg-[#111111] p-1.5 shadow-[8px_8px_0_#111111]">
          <svg
            viewBox="0 0 420 420"
            className="h-[320px] w-[320px] sm:h-[390px] sm:w-[390px]"
            role="img"
            aria-label={`Spin wheel showing ${slices.length} eligible Students`}
          >
            <g transform={`rotate(${rotation} 210 210)`}>
              {slices.length === 1 ? (
                <>
                  <circle
                    cx="210"
                    cy="210"
                    r="198"
                    fill="#2563EB"
                    stroke="#111111"
                    strokeWidth="4"
                  />
                  <text
                    x="210"
                    y="120"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="24"
                    fontWeight="800"
                    fontFamily="Space Grotesk, sans-serif"
                  >
                    {firstName(slices[0])}
                  </text>
                </>
              ) : (
                slices.map((student, i) => {
                  const startA = i * sliceAngle
                  const endA = (i + 1) * sliceAngle
                  const midA = startA + sliceAngle / 2
                  const palette = SLICE_PALETTE[i % SLICE_PALETTE.length]
                  const pegPos = polarToCartesian(210, 210, 190, startA)
                  const labelRadius = count > 10 ? 128 : 122
                  const labelPos = polarToCartesian(210, 210, labelRadius, midA)

                  return (
                    <g key={student.id}>
                      <path
                        d={describeSlice(210, 210, 198, startA, endA)}
                        fill={palette.fill}
                        stroke="#111111"
                        strokeWidth="3.5"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill={palette.ink}
                        fontSize={count > 10 ? 14 : 17}
                        fontWeight="800"
                        fontFamily="Space Grotesk, sans-serif"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midA - 90} ${labelPos.x} ${labelPos.y})`}
                      >
                        {firstName(student)}
                      </text>
                      {/* Rim peg */}
                      <circle
                        cx={pegPos.x}
                        cy={pegPos.y}
                        r="4.5"
                        fill="#111111"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    </g>
                  )
                })
              )}
            </g>
          </svg>

          {/* Center Tactile SPIN Hub Button */}
          <button
            type="button"
            onClick={onTrigger}
            disabled={isRunning || eligible.length === 0}
            className="tactile-press absolute top-1/2 left-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[4px] border-[#111111] bg-[#111111] text-white shadow-[0_0_0_5px_#FFFFFF] hover:bg-[#2563EB] active:scale-95 disabled:opacity-75"
          >
            <span className="font-mono-num text-lg font-extrabold tracking-wider uppercase">
              {isRunning ? '···' : 'SPIN'}
            </span>
            <span className="font-mono-num text-[10px] font-bold text-[#60A5FA]">
              SPACE
            </span>
          </button>
        </div>

        <p className="mt-4 font-mono-num text-xs font-bold text-neutral-600">
          Showing {slices.length} unpicked Student{slices.length === 1 ? '' : 's'} on the wheel
        </p>
      </div>
    </div>
  )
}
