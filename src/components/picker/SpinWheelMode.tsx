import { useEffect, useMemo, useRef, useState } from 'react'
import { clampSuspenseDuration } from '../../model/picker'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

// Zero-yellow Electric Cobalt neo-brutalist slice palette.
const SLICE_PALETTE = [
  { fill: '#2563EB', ink: '#FFFFFF' }, // Electric Cobalt
  { fill: '#FFFFFF', ink: '#111111' }, // Crisp White
  { fill: '#16A34A', ink: '#FFFFFF' }, // Emerald Green
  { fill: '#F7F5EE', ink: '#111111' }, // Warm Paper
  { fill: '#7C3AED', ink: '#FFFFFF' }, // Electric Violet
  { fill: '#EA580C', ink: '#FFFFFF' }, // Burnt Orange
  { fill: '#0D9488', ink: '#FFFFFF' }, // Crisp Teal
  { fill: '#E11D48', ink: '#FFFFFF' }, // Hot Rose
] as const

const WHEEL_CENTER = 240
const WHEEL_RADIUS = 198
const MARQUEE_BULB_COUNT = 24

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

function buildFullWheelSlices(
  remaining: Student[],
  eligible: Student[],
  winner: Student | null,
  includeWinner: boolean,
): Student[] {
  const base = remaining.length > 0 ? [...remaining] : [...eligible]
  if (includeWinner && winner && !base.some((s) => s.id === winner.id)) {
    base.unshift(winner)
  }
  return base
}

function getSliceColor(index: number, total: number) {
  let idx = index % SLICE_PALETTE.length
  // Avoid adjacent identical colors across the 0 / N-1 seam
  if (index === total - 1 && total > 1 && idx === 0) {
    idx = (index - 1) % SLICE_PALETTE.length === 1 ? 2 : 1
  }
  return SLICE_PALETTE[idx]
}

function formatSliceLabel(student: Student, count: number): string {
  const name = firstName(student)
  const maxLen = count <= 12 ? 12 : count <= 22 ? 10 : count <= 32 ? 8 : 7
  return name.length > maxLen ? `${name.slice(0, maxLen - 1)}…` : name
}

function computeSliceFontSize(count: number, maxSize = 17, minSize = 8.5): number {
  if (count <= 8) return maxSize
  const chord = 2 * 145 * Math.sin(Math.PI / count)
  return Math.max(minSize, Math.min(maxSize, Math.floor(chord * 0.36 * 2) / 2))
}

function getActiveSliceIndex(rotation: number, count: number): number {
  if (count <= 1) return 0
  const sliceAngle = 360 / count
  const localAngle = (((-rotation) % 360) + 360) % 360
  return Math.floor(localAngle / sliceAngle) % count
}

export function SpinWheelMode({
  eligible,
  remaining,
  winner,
  phase,
  muted,
  reducedMotion,
  suspenseDurationSec,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const liveSlices = useMemo(
    () => buildFullWheelSlices(remaining, eligible, winner, phase !== 'idle'),
    [remaining, eligible, winner, phase],
  )
  const [lockedSlices, setLockedSlices] = useState<Student[] | null>(null)
  const slices = phase === 'idle' ? liveSlices : (lockedSlices ?? liveSlices)

  const [rotation, setRotation] = useState(0)
  const [flapperTilt, setFlapperTilt] = useState(0)
  const [bulbPhase, setBulbPhase] = useState(0)

  const rotRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec

  const isRunning = phase === 'running'

  useEffect(() => {
    if (phase === 'idle') {
      setLockedSlices(null)
      setFlapperTilt(0)
      return
    }
    if (phase !== 'running' || !winner) return

    const activeSlices = buildFullWheelSlices(remaining, eligible, winner, true)
    setLockedSlices(activeSlices)
    if (activeSlices.length === 0) return

    completedRef.current = false
    const sliceAngle = 360 / activeSlices.length
    const winnerIndex = Math.max(
      0,
      activeSlices.findIndex((s) => s.id === winner.id),
    )

    const winnerCenter = winnerIndex * sliceAngle + sliceAngle / 2
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.42
    const desiredMod = (360 - ((winnerCenter + jitter) % 360) + 360) % 360

    const startRot = rotRef.current
    const currentMod = ((startRot % 360) + 360) % 360
    const deltaToAlign = (desiredMod - currentMod + 360) % 360

    if (reducedMotion) {
      const target = startRot + deltaToAlign
      rotRef.current = target
      setRotation(target)
      setFlapperTilt(0)
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    const clampedSec = clampSuspenseDuration(suspenseDurationSecRef.current)
    const duration = clampedSec * 1000 - 100
    const extraSpins = Math.max(3, Math.round(clampedSec * 1.4)) * 360
    const totalDelta = extraSpins + deltaToAlign
    const startTime = performance.now()
    let lastPegStep = Math.floor(startRot / sliceAngle)
    let flapperTimer: number | null = null

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      const current = startRot + totalDelta * eased
      rotRef.current = current
      setRotation(current)

      const pegStep = Math.floor(current / sliceAngle)
      if (pegStep !== lastPegStep) {
        lastPegStep = pegStep
        playPickerSound('tick', mutedRef.current, Math.abs(pegStep) % 5)
        setFlapperTilt(-22)
        if (flapperTimer !== null) window.clearTimeout(flapperTimer)
        flapperTimer = window.setTimeout(() => setFlapperTilt(0), 65)
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else if (!completedRef.current) {
        completedRef.current = true
        setFlapperTilt(0)
        playPickerSound('reveal', mutedRef.current)
        onRevealCompleteRef.current()
      }
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (flapperTimer !== null) window.clearTimeout(flapperTimer)
    }
    // Only restart spin when a new pick enters 'running' or reducedMotion flips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, winner, reducedMotion])

  // Gentle alternating marquee bulbs (<= 2 Hz, static under reduced motion)
  useEffect(() => {
    if (!isRunning || reducedMotion) return
    const id = window.setInterval(() => setBulbPhase((p) => (p + 1) % 2), 460)
    return () => window.clearInterval(id)
  }, [isRunning, reducedMotion])

  const bulbs = useMemo(
    () =>
      Array.from({ length: MARQUEE_BULB_COUNT }, (_, idx) => ({
        idx,
        ...polarToCartesian(
          WHEEL_CENTER,
          WHEEL_CENTER,
          218,
          idx * (360 / MARQUEE_BULB_COUNT),
        ),
      })),
    [],
  )

  const count = Math.max(1, slices.length)
  const sliceAngle = 360 / count
  const fontSize = computeSliceFontSize(count, 17, 8.5)
  const strokeW = count > 28 ? 1.5 : count > 16 ? 2.2 : 3.2
  const activeIndex = getActiveSliceIndex(rotation, slices.length)
  const activeStudent = slices[activeIndex] ?? null

  return (
    <div className="flex flex-col items-center justify-center py-1">
      {/* Overhead Live Pointer Marquee (fixed width so it never resizes while spinning) */}
      <div className="mb-3 flex w-[340px] items-center justify-between gap-2.5 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-3.5 py-2 text-white shadow-[4px_4px_0_#2563EB] sm:w-[440px] sm:gap-3 sm:px-4 lg:w-[470px]">
        <span className="inline-flex w-[122px] shrink-0 items-center gap-1.5 font-mono-num text-[11px] font-extrabold tracking-wider text-[#60A5FA] uppercase">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#60A5FA]"
            aria-hidden="true"
          />
          {isRunning ? 'Spinning' : 'Under Pointer'}
        </span>
        {activeStudent && (
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border-2 border-[#60A5FA]/40 bg-white/10 px-2.5 py-0.5">
            <DoodleAvatar
              avatar={activeStudent.avatar}
              size={22}
              className="shrink-0 rounded-full border border-[#111111] bg-white"
            />
            <span className="truncate text-base font-extrabold tracking-tight text-white">
              {activeStudent.name}
            </span>
          </div>
        )}
        <span className="shrink-0 rounded bg-[#2563EB] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
          #{activeIndex + 1}/{slices.length}
        </span>
      </div>

      {/* Wheel + 12-o'clock Flapper + Pedestal */}
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="relative z-20 -mb-7 transition-transform duration-75"
          style={{
            transformOrigin: '50% 18%',
            transform: `rotate(${flapperTilt}deg)`,
          }}
        >
          <svg width="52" height="56" viewBox="0 0 52 56" fill="none">
            <path
              d="M26 52L7 12C5.4 8.4 8 4 12 4H40C44 4 46.6 8.4 45 12L26 52Z"
              fill="#DC2626"
              stroke="#111111"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle
              cx="26"
              cy="16"
              r="6"
              fill="#FFFFFF"
              stroke="#111111"
              strokeWidth="3"
            />
          </svg>
        </div>

        <div className="relative z-10 rounded-full shadow-[8px_8px_0_#111111]">
          <svg
            viewBox="0 0 480 480"
            className="h-[340px] w-[340px] sm:h-[440px] sm:w-[440px] lg:h-[470px] lg:w-[470px]"
            role="img"
            aria-label={`Spin wheel showing ${slices.length} unpicked Student${slices.length === 1 ? '' : 's'}`}
          >
            {/* Outer Game Show Bezel */}
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r="234"
              fill="#111111"
              stroke="#111111"
              strokeWidth="6"
            />
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r="204"
              fill="#2563EB"
              stroke="#FFFFFF"
              strokeWidth="3"
            />

            {/* 24 Alternating Electric Cobalt & White Marquee Bulbs */}
            {bulbs.map((b) => {
              const lit = (b.idx + bulbPhase) % 2 === 0
              return (
                <circle
                  key={b.idx}
                  cx={b.x}
                  cy={b.y}
                  r={lit ? 6.2 : 4.8}
                  fill={lit ? '#FFFFFF' : '#60A5FA'}
                  stroke={lit ? '#2563EB' : '#1E3A8A'}
                  strokeWidth="2"
                />
              )
            })}

            {/* Rotating Slices */}
            <g transform={`rotate(${rotation} ${WHEEL_CENTER} ${WHEEL_CENTER})`}>
              {slices.length === 1 ? (
                <>
                  <circle
                    cx={WHEEL_CENTER}
                    cy={WHEEL_CENTER}
                    r={WHEEL_RADIUS}
                    fill="#2563EB"
                    stroke="#111111"
                    strokeWidth="4"
                  />
                  <text
                    x={WHEEL_CENTER}
                    y="128"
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
                  const palette = getSliceColor(i, slices.length)
                  const pegPos = polarToCartesian(WHEEL_CENTER, WHEEL_CENTER, 192, startA)
                  const labelPos = polarToCartesian(WHEEL_CENTER, WHEEL_CENTER, 180, midA)

                  return (
                    <g key={student.id}>
                      <path
                        d={describeSlice(WHEEL_CENTER, WHEEL_CENTER, WHEEL_RADIUS, startA, endA)}
                        fill={palette.fill}
                        stroke="#111111"
                        strokeWidth={strokeW}
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill={palette.ink}
                        fontSize={fontSize}
                        fontWeight="800"
                        fontFamily="Space Grotesk, sans-serif"
                        textAnchor="end"
                        dominantBaseline="middle"
                        transform={`rotate(${midA - 90} ${labelPos.x} ${labelPos.y})`}
                      >
                        {formatSliceLabel(student, count)}
                      </text>
                      <circle
                        cx={pegPos.x}
                        cy={pegPos.y}
                        r={count > 24 ? 2.6 : 4.2}
                        fill="#FFFFFF"
                        stroke="#111111"
                        strokeWidth={count > 24 ? 1.2 : 2}
                      />
                    </g>
                  )
                })
              )}
            </g>
          </svg>

          {/* Center Tactile SPIN Hub */}
          <button
            type="button"
            data-picker-trigger="true"
            onClick={onTrigger}
            disabled={isRunning || eligible.length === 0}
            aria-label={isRunning ? 'Spinning wheel' : 'Spin Wheel'}
            className="tactile-press absolute top-1/2 left-1/2 flex h-24 w-24 min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[4px] border-[#111111] bg-[#111111] text-white shadow-[0_0_0_5px_#FFFFFF] hover:bg-[#2563EB] active:scale-95 disabled:opacity-75"
          >
            <span className="font-mono-num text-lg font-extrabold tracking-wider uppercase">
              {isRunning ? '···' : 'SPIN'}
            </span>
            <span className="font-mono-num text-[10px] font-bold text-[#60A5FA]">
              SPACE
            </span>
          </button>
        </div>

        {/* Neo-Brutalist Game-Show Pedestal Stand */}
        <div aria-hidden="true" className="-mt-5 flex flex-col items-center">
          <div className="h-6 w-36 border-x-[4px] border-[#111111] bg-[#111111]" />
          <div className="flex items-center gap-3 rounded-xl border-[3px] border-[#111111] bg-[#2563EB] px-6 py-2 text-white shadow-[4px_4px_0_#111111]">
            <span className="font-mono-num text-xs font-extrabold tracking-wide uppercase">
              {slices.length} Eligible Student{slices.length === 1 ? '' : 's'}
            </span>
            <span className="h-3.5 w-[2px] bg-white/40" />
            <span className="font-mono-num text-xs font-bold text-[#EFF6FF]">
              {clampSuspenseDuration(suspenseDurationSec)}s Spin
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
