import { useCallback, useEffect, useRef } from 'react'
import { BellOff, Pause, Play, X } from 'lucide-react'
import { formatTimeParts, type GlobalTimerState } from '../model/timer'

interface MiniTimerPillProps {
  timer: GlobalTimerState
  onOpenTimer: () => void
}

export function MiniTimerPill({ timer, onOpenTimer }: MiniTimerPillProps) {
  const pillRef = useRef<HTMLElement>(null)
  const { showMiniPill, status, remainingMs, zone, progress, activePrompt } = timer

  const promoteTopLayer = useCallback(() => {
    const el = pillRef.current
    if (!el || typeof el.showPopover !== 'function') return
    try {
      if (el.matches(':popover-open')) {
        el.hidePopover()
      }
    } catch {
      // Ignore if :popover-open selector is unsupported
    }
    try {
      el.showPopover()
    } catch {
      // Ignore if popover API is unsupported in test DOM
    }
  }, [])

  useEffect(() => {
    if (!showMiniPill) return
    promoteTopLayer()

    // Re-promote above newly opened <dialog open> overlays in the HTML top layer
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (
          m.type === 'attributes' &&
          m.target instanceof HTMLDialogElement &&
          m.target.hasAttribute('open')
        ) {
          promoteTopLayer()
          break
        }
      }
    })
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    })
    return () => observer.disconnect()
  }, [showMiniPill, status, promoteTopLayer])

  if (!showMiniPill) return null

  const isRunning = status === 'running'
  const isAlarm = status === 'alarm'
  const displayParts = formatTimeParts(remainingMs)

  const miniFillColor =
    isAlarm || zone === 'danger'
      ? 'bg-[#DC2626]'
      : zone === 'warn'
        ? 'bg-[#C2410C]'
        : 'bg-[#60A5FA]'

  return (
    <aside
      ref={pillRef}
      popover="manual"
      role="region"
      aria-label="Mini-Timer"
      className="fixed top-auto right-5 bottom-28 left-auto z-[90] m-0 w-[min(320px,calc(100vw-2rem))] border-0 bg-transparent p-0"
    >
      <div
        className={`overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#111111] text-white ${
          isAlarm || zone === 'danger'
            ? 'shadow-[5px_5px_0_#DC2626]'
            : 'shadow-[5px_5px_0_#2563EB]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-2">
          <button
            type="button"
            onClick={onOpenTimer}
            aria-label={`Open Timer (${displayParts.minutes}:${displayParts.seconds})`}
            className="min-w-0 flex-1 rounded text-left hover:opacity-90"
          >
            <div className="flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  isAlarm || zone === 'danger'
                    ? 'bg-[#DC2626]'
                    : zone === 'warn'
                      ? 'bg-[#C2410C]'
                      : isRunning
                        ? 'bg-[#16A34A]'
                        : 'bg-[#60A5FA]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate text-[10px] font-bold tracking-wider text-[#60A5FA] uppercase">
                {isAlarm
                  ? "Time's Up!"
                  : status === 'paused'
                    ? 'Paused · Timer'
                    : 'Timer'}
              </span>
            </div>
            <p className="font-mono-num mt-0.5 text-2xl leading-none font-extrabold">
              {displayParts.minutes}:{displayParts.seconds}
            </p>
            {activePrompt && (
              <p className="mt-1 truncate text-[11px] font-medium text-neutral-300">
                {activePrompt}
              </p>
            )}
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {isAlarm ? (
              <button
                type="button"
                onClick={timer.dismissAlarm}
                aria-label="Dismiss alarm"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-white bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              >
                <BellOff className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={timer.startOrPause}
                aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-white bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              >
                {isRunning ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => timer.adjustTime(60)}
              aria-label="Add 1 minute"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-white/35 bg-neutral-800 px-2.5 font-mono-num text-xs font-bold text-[#60A5FA] hover:bg-neutral-700"
            >
              +1m
            </button>

            {status === 'paused' && (
              <button
                type="button"
                onClick={timer.hidePausedMiniPill}
                aria-label="Hide mini-timer"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="h-2 w-full bg-neutral-800">
          <div
            data-testid="mini-fuse-fill"
            className={`h-full w-full origin-left ${miniFillColor}`}
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>
    </aside>
  )
}
