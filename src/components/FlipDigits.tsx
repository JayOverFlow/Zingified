import { Flame } from 'lucide-react'
import type { TimerZone } from '../model/timer'

interface FlipDigitsProps {
  minutes: string
  seconds: string
  zone: TimerZone
  size?: 'lg' | 'hero'
}

export function FlipDigits({
  minutes,
  seconds,
  zone,
  size = 'hero',
}: FlipDigitsProps) {
  const digitBoxClasses =
    size === 'hero'
      ? 'h-32 w-22 sm:h-44 sm:w-30 lg:h-52 lg:w-36 text-6xl sm:text-8xl lg:text-[7rem]'
      : 'h-24 w-16 sm:h-32 sm:w-24 text-5xl sm:text-6xl'

  const colonClasses =
    size === 'hero'
      ? 'text-5xl sm:text-7xl lg:text-8xl px-1 sm:px-2'
      : 'text-4xl sm:text-5xl px-0.5'

  const accentBg =
    zone === 'zero' || zone === 'danger'
      ? 'bg-[#DC2626]'
      : zone === 'warn'
        ? 'bg-[#C2410C]'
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
        ? 'text-[#C2410C]'
        : 'text-[#2563EB]'

  const renderPair = (digits: string, unitLabel: string) => (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-2 sm:gap-3" aria-hidden="true">
        {digits.split('').map((ch, idx) => (
          <div
            key={`${unitLabel}-${idx}`}
            className={`relative flex items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#111111] shadow-[5px_5px_0_#111111] select-none ${digitBoxClasses} ${cardBg}`}
          >
            <span
              className={`absolute top-0 right-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#111111] ${accentBg}`}
            />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[2px] -translate-y-1/2 bg-[#111111]/15" />
            <span
              key={ch}
              className="font-mono-num animate-flip-flap relative z-0 leading-none font-extrabold tracking-tight"
            >
              {ch}
            </span>
          </div>
        ))}
      </div>
      <span
        className={`text-xs font-bold tracking-[0.2em] uppercase sm:text-sm ${colonColor}`}
      >
        {unitLabel}
      </span>
    </div>
  )

  return (
    <div
      className="flex items-start justify-center gap-1 sm:gap-2"
      aria-label={`${minutes} minutes ${seconds} seconds`}
    >
      <span className="sr-only">
        {minutes}:{seconds}
      </span>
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
  progress: number
  zone: TimerZone
  running: boolean
}

export function FuseBar({ progress, zone, running }: FuseBarProps) {
  const clamped = Math.max(0, Math.min(1, progress))
  const pct = Math.round(clamped * 100)

  const fillStyle =
    zone === 'zero' || zone === 'danger'
      ? 'bg-[#DC2626] bg-danger-hatch'
      : zone === 'warn'
        ? 'bg-[#C2410C] bg-warn-hatch'
        : 'bg-[#2563EB]'

  return (
    <div className="w-full">
      <div
        role="progressbar"
        aria-label="Time remaining"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative h-8 w-full overflow-visible rounded-lg border-[3px] border-[#111111] bg-[#F7F5EE] shadow-[4px_4px_0_#111111] sm:h-9"
      >
        <div className="relative h-full w-full overflow-hidden rounded-[5px]">
          <div
            data-testid="fuse-fill"
            className={`h-full w-full origin-left ${fillStyle}`}
            style={{ transform: `scaleX(${clamped})` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex justify-between px-[25%]"
          >
            <span className="h-full w-[2px] bg-[#111111]/20" />
            <span className="h-full w-[2px] bg-[#111111]/20" />
            <span className="h-full w-[2px] bg-[#111111]/20" />
          </div>
        </div>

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
                  ? 'bg-[#C2410C] text-white'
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
