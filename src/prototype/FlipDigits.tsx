import { Flame } from 'lucide-react'
import type { TimerZone } from './timerData'

interface FlipDigitsProps {
  minutes: string
  seconds: string
  zone: TimerZone
  prefix?: string
  size?: 'lg' | 'xl' | 'hero'
  showLabels?: boolean
}

// Large neo-brutalist flip-digit cards inspired directly by design references 1.webp & 2.webp:
// Crisp white rounded cards, thick #111111 border, hard offset shadow, subtle center split line,
// bold tabular JetBrains Mono numerals, and high-contrast colon + unit labels.
export function FlipDigits({
  minutes,
  seconds,
  zone,
  prefix,
  size = 'xl',
  showLabels = true,
}: FlipDigitsProps) {
  const digitBoxClasses =
    size === 'hero'
      ? 'h-36 w-24 sm:h-48 sm:w-32 lg:h-56 lg:w-40 text-7xl sm:text-8xl lg:text-[7.5rem]'
      : size === 'xl'
        ? 'h-28 w-20 sm:h-40 sm:w-28 lg:h-44 lg:w-32 text-6xl sm:text-7xl lg:text-8xl'
        : 'h-24 w-16 sm:h-32 sm:w-24 text-5xl sm:text-6xl'

  const colonClasses =
    size === 'hero'
      ? 'text-6xl sm:text-8xl lg:text-9xl px-1 sm:px-2'
      : size === 'xl'
        ? 'text-5xl sm:text-7xl px-1'
        : 'text-4xl sm:text-5xl px-0.5'

  const accentBg =
    zone === 'zero' || zone === 'danger'
      ? 'bg-[#DC2626]'
      : zone === 'warn'
        ? 'bg-[#EA580C]'
        : 'bg-[#2563EB]'

  const cardBg =
    zone === 'zero'
      ? 'bg-[#FEF2F2] text-[#DC2626]'
      : zone === 'danger'
        ? 'bg-white text-[#DC2626]'
        : 'bg-white text-[#111111]'

  const colonColor =
    zone === 'zero' || zone === 'danger'
      ? 'text-[#DC2626]'
      : zone === 'warn'
        ? 'text-[#EA580C]'
        : 'text-[#E11D48]'

  const renderPair = (digits: string, unitLabel: string) => (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-2 sm:gap-3">
        {digits.split('').map((ch, idx) => (
          <div
            key={`${unitLabel}-${idx}`}
            className={`relative flex items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#111111] shadow-[5px_5px_0_#111111] select-none ${digitBoxClasses} ${cardBg}`}
          >
            {/* Corner color-block stamp (approved Design System #4 accent) */}
            <span
              aria-hidden="true"
              className={`absolute top-0 right-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#111111] ${accentBg}`}
            />
            {/* Split-flap hinge divider */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[2px] -translate-y-1/2 bg-[#111111]/15"
            />
            <span
              key={ch}
              className="font-mono-num animate-flip-flap relative z-0 leading-none font-extrabold tracking-tight"
            >
              {ch}
            </span>
          </div>
        ))}
      </div>
      {showLabels && (
        <span
          className={`text-xs font-bold tracking-[0.2em] uppercase sm:text-sm ${
            zone === 'zero' || zone === 'danger'
              ? 'text-[#DC2626]'
              : 'text-[#E11D48]'
          }`}
        >
          {unitLabel}
        </span>
      )}
    </div>
  )

  return (
    <div
      className="flex items-start justify-center gap-1 sm:gap-2"
      aria-label={`${prefix ?? ''}${minutes} minutes ${seconds} seconds`}
    >
      {prefix && (
        <span
          className={`font-mono-num self-center pb-6 font-extrabold ${colonClasses} ${colonColor}`}
        >
          {prefix}
        </span>
      )}
      {renderPair(minutes, 'Minutes')}
      <span
        aria-hidden="true"
        className={`font-mono-num self-center pb-6 leading-none font-extrabold select-none ${colonClasses} ${colonColor}`}
      >
        :
      </span>
      {renderPair(seconds, 'Seconds')}
    </div>
  )
}

interface FuseBarProps {
  progress: number // 1 (full) -> 0 (empty)
  zone: TimerZone
  running: boolean
  height?: 'md' | 'lg'
  showScaleTicks?: boolean
}

// Draining neo-brutalist fuse bar:
// Uses compositor transform scaleX() for smooth 60fps draining + redundant hatch cue + burning spark tip.
export function FuseBar({
  progress,
  zone,
  running,
  height = 'lg',
  showScaleTicks = true,
}: FuseBarProps) {
  const clamped = Math.max(0, Math.min(1, progress))
  const pct = Math.round(clamped * 100)

  const fillStyle =
    zone === 'zero' || zone === 'danger'
      ? 'bg-[#DC2626] bg-danger-hatch'
      : zone === 'warn'
        ? 'bg-[#EA580C] bg-warn-hatch'
        : 'bg-[#2563EB]'

  const trackHeight = height === 'lg' ? 'h-8 sm:h-9' : 'h-5'

  return (
    <div className="w-full">
      <div
        role="progressbar"
        aria-label="Time remaining"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`relative w-full overflow-visible rounded-lg border-[3px] border-[#111111] bg-[#F7F5EE] shadow-[4px_4px_0_#111111] ${trackHeight}`}
      >
        {/* Clipped fill container */}
        <div className="relative h-full w-full overflow-hidden rounded-[5px]">
          <div
            className={`h-full w-full origin-left ${fillStyle}`}
            style={{ transform: `scaleX(${clamped})` }}
          />
          {showScaleTicks && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex justify-between px-[25%]"
            >
              <span className="h-full w-[2px] bg-[#111111]/20" />
              <span className="h-full w-[2px] bg-[#111111]/20" />
              <span className="h-full w-[2px] bg-[#111111]/20" />
            </div>
          )}
        </div>

        {/* Burning spark tip positioned at the draining edge */}
        {clamped > 0.01 && (
          <span
            aria-hidden="true"
            style={{ left: `${clamped * 100}%` }}
            className={`pointer-events-none absolute top-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#111111] shadow-[2px_2px_0_#111111] ${
              running ? 'animate-spark-bob' : '-translate-x-1/2 -translate-y-1/2'
            } ${
              zone === 'danger'
                ? 'bg-[#DC2626] text-white'
                : zone === 'warn'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-[#111111] text-[#60A5FA]'
            }`}
          >
            <Flame className="h-5 w-5 fill-current" />
          </span>
        )}
      </div>
    </div>
  )
}
