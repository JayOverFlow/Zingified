import { useId } from 'react'
import { Minus, Plus, Timer } from 'lucide-react'
import { playGroupSound } from '../../model/groupsSound'
import {
  MAX_SUSPENSE_DURATION_SEC,
  MIN_SUSPENSE_DURATION_SEC,
  SUSPENSE_DURATION_PRESETS,
} from '../../model/picker'
import type { GroupRevealModeId, GroupTeam, Student } from '../../model/types'

export interface GroupDealAnimationState {
  phase: 'running' | 'celebrating'
  total: number
  step: number
  progress: number
  revealedIds: string[]
  lockedIds: string[]
  dealOrder?: { studentId: string; teamIndex: number }[]
}

export interface GroupStageCommonProps {
  teams: GroupTeam[]
  eligible: Student[]
  studentById: Map<string, Student>
  lockedByTeam: Record<string, string>
  layoutPreview: { count: number; sizes: number[] }
  durationSec: number
  projectorFocus: boolean
  onSkip: () => void
}

export interface ResponsivePillScale {
  avatarSize: number
  pillClass: string
  nameClass: string
}

/**
 * Shared 4-tier responsive badge sizing used by Boat Sinking and Plinko Drop.
 */
export function getResponsivePillScale(
  count: number,
  projectorFocus: boolean,
): ResponsivePillScale {
  if (projectorFocus && count <= 16) {
    return {
      avatarSize: 30,
      pillClass: 'gap-2 border-2 py-1 pr-3 pl-1 shadow-[3px_3px_0_#111111]',
      nameClass: 'max-w-[140px] text-base font-extrabold',
    }
  }
  if (count <= 14) {
    return {
      avatarSize: 26,
      pillClass: 'gap-1.5 border-2 py-1 pr-2.5 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[122px] text-sm font-extrabold',
    }
  }
  if (count <= 24) {
    return {
      avatarSize: 22,
      pillClass: 'gap-1.5 border-2 py-0.5 pr-2 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[106px] text-[13px] font-extrabold',
    }
  }
  return {
    avatarSize: 20,
    pillClass: 'gap-1 border-2 py-0.5 pr-2 pl-0.5 shadow-[1px_1px_0_#111111]',
    nameClass: 'max-w-[90px] text-xs leading-tight font-extrabold',
  }
}

export interface ChoreographyRunOptions {
  durationSec: number
  celebrateMs: number
  endThresholds: number[]
  minChimeGapMs?: number
  soundStride?: number
  mutedRef: { current: boolean }
  rafRef: { current: number | null }
  timersRef: { current: number[] }
  onProgress: (progress: number, landedCount: number) => void
  onCelebrate: () => void
  onComplete: () => void
}

/**
 * Shared rAF choreography loop driving progress, landing chimes, and celebrate hold.
 */
export function runGroupChoreography({
  durationSec,
  celebrateMs,
  endThresholds,
  minChimeGapMs = 0,
  soundStride = 1,
  mutedRef,
  rafRef,
  timersRef,
  onProgress,
  onCelebrate,
  onComplete,
}: ChoreographyRunOptions): void {
  if (endThresholds.length === 0) {
    onCelebrate()
    playGroupSound('complete', mutedRef.current)
    const doneTid = window.setTimeout(onComplete, celebrateMs)
    timersRef.current.push(doneTid)
    return
  }

  const totalMs = durationSec * 1000
  const activeMs = Math.max(900, totalMs - celebrateMs)
  playGroupSound('riffle', mutedRef.current)

  const startTime = performance.now()
  let landedCount = 0
  let lastChimeAt = 0

  const tick = (now: number) => {
    const progress = Math.min(1, (now - startTime) / activeMs)

    while (
      landedCount < endThresholds.length &&
      progress >= endThresholds[landedCount]
    ) {
      const isFinal = landedCount === endThresholds.length - 1
      const strideOk =
        soundStride <= 1 || isFinal || landedCount % soundStride === 0
      const gapOk = minChimeGapMs <= 0 || now - lastChimeAt >= minChimeGapMs
      if (strideOk && gapOk) {
        playGroupSound('deal', mutedRef.current, landedCount)
        lastChimeAt = now
      }
      landedCount += 1
    }

    if (progress < 1) {
      onProgress(progress, landedCount)
      rafRef.current = window.requestAnimationFrame(tick)
      return
    }

    rafRef.current = null
    onCelebrate()
    playGroupSound('complete', mutedRef.current)

    const doneTid = window.setTimeout(onComplete, celebrateMs)
    timersRef.current.push(doneTid)
  }

  rafRef.current = window.requestAnimationFrame(tick)
}

export function GroupModeThumb({ mode }: { mode: GroupRevealModeId }) {
  switch (mode) {
    case 'card-deal':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="22"
            y="22"
            width="42"
            height="58"
            rx="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(-11 43 51)"
          />
          <rect
            x="116"
            y="22"
            width="42"
            height="58"
            rx="7"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(11 137 51)"
          />
          <rect
            x="66"
            y="14"
            width="48"
            height="68"
            rx="8"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="4"
          />
          <circle
            cx="90"
            cy="40"
            r="10"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="76"
            y="56"
            width="28"
            height="7"
            rx="3"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="2"
          />
          <path
            d="M18 86 H162"
            stroke="#111111"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
        </svg>
      )
    case 'boat-sinking':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="160"
            height="80"
            rx="10"
            fill="#EFF6FF"
            stroke="#111111"
            strokeWidth="3.5"
          />
          <path
            d="M24 58 H78 L70 72 H32 Z"
            fill="#0D9488"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M102 58 H156 L148 72 H110 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle
            cx="42"
            cy="48"
            r="7"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="60"
            cy="48"
            r="7"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="120"
            cy="48"
            r="7"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="138"
            cy="48"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <path
            d="M12 72 Q 30 62, 48 72 T 84 72 T 120 72 T 156 72 L168 72 L168 88 L12 88 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
          />
          <rect x="52" y="18" width="76" height="16" rx="4" fill="#111111" />
          <text
            x="90"
            y="29"
            textAnchor="middle"
            fontSize="9"
            fontWeight="800"
            fill="#60A5FA"
          >
            ALL ABOARD!
          </text>
        </svg>
      )
    case 'plinko-drop':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="20"
            y="8"
            width="140"
            height="84"
            rx="10"
            fill="#F5F3FF"
            stroke="#111111"
            strokeWidth="3.5"
          />
          {[
            [52, 26],
            [76, 26],
            [100, 26],
            [124, 26],
            [40, 42],
            [64, 42],
            [88, 42],
            [112, 42],
            [136, 42],
            [52, 58],
            [76, 58],
            [100, 58],
            [124, 58],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#111111" />
          ))}
          <circle
            cx="88"
            cy="20"
            r="7"
            fill="#E11D48"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="64"
            cy="50"
            r="7"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="112"
            cy="50"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="26"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="71"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="116"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
        </svg>
      )
  }
}

export function AnimationDurationControl({
  seconds,
  onChange,
}: {
  seconds: number
  onChange: (nextSec: number) => void
}) {
  const sliderId = useId()
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#111111] uppercase">
          <Timer className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          Animation Duration
        </span>
        <span className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
          {seconds}s
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUSPENSE_DURATION_PRESETS.map((preset) => {
          const active = seconds === preset.seconds
          return (
            <button
              key={preset.seconds}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(preset.seconds)}
              className={`tactile-press inline-flex min-h-11 items-center justify-center rounded-md border-2 border-[#111111] px-2.5 font-mono-num text-xs font-extrabold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                active
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              {preset.label} {preset.seconds}s
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease animation duration"
          disabled={seconds <= MIN_SUSPENSE_DURATION_SEC}
          onClick={() => onChange(seconds - 1)}
          className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>

        <label htmlFor={sliderId} className="sr-only">
          Animation Duration (seconds)
        </label>
        <input
          id={sliderId}
          type="range"
          min={MIN_SUSPENSE_DURATION_SEC}
          max={MAX_SUSPENSE_DURATION_SEC}
          step={1}
          value={seconds}
          onChange={(e) => onChange(Number(e.target.value))}
          className="min-h-11 flex-1 cursor-pointer accent-[#2563EB]"
        />

        <button
          type="button"
          aria-label="Increase animation duration"
          disabled={seconds >= MAX_SUSPENSE_DURATION_SEC}
          onClick={() => onChange(seconds + 1)}
          className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
