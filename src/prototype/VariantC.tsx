import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Check,
  Flag,
  Layers,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Timer as TimerIcon,
  Trash2,
  Watch,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { FlipDigits } from './FlipDigits'
import { NativeDialog } from './NativeDialog'
import { playTimerSound } from './sound'
import {
  CORE_PRESETS,
  formatElapsedParts,
  formatShortDuration,
  formatTimeParts,
  type TimerContext,
} from './timerData'

type VariantCMode = 'countdown' | 'routine' | 'stopwatch'

// Variant C — "Routine Sequencer & Projector Marquee"
// Edge-to-edge poster stage with full-width marquee progress bar and broadcast transport console.
// Tests 3 major scope questions:
// 1. Multi-phase Classroom Routines (Think -> Pair -> Share / Station Rotation)
// 2. Count-Up Stopwatch mode with Lap markers
// 3. Cross-Tool Floating Mini-Timer preview (how Timer stays visible when switching Tools)
export function VariantC({ ctx }: { ctx: TimerContext }) {
  const {
    slot,
    status,
    remainingMs,
    overtimeMs,
    zone,
    progress,
    shakeKey,
    muted,
    fastPreview,
    projectorFocus,
    activeRoutine,
    activePhaseIndex,
    actions,
  } = ctx

  const [mode, setMode] = useState<VariantCMode>('routine')
  const [showMiniPreview, setShowMiniPreview] = useState(false)
  const [editRoutineOpen, setEditRoutineOpen] = useState(false)
  const [newPhaseLabel, setNewPhaseLabel] = useState('')
  const [newPhaseSecs, setNewPhaseSecs] = useState(120)

  // Local Stopwatch state (testing whether Stopwatch belongs inside Timer)
  const [swRunning, setSwRunning] = useState(false)
  const [swMs, setSwMs] = useState(0)
  const [laps, setLaps] = useState<number[]>([])
  const lastFrameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!swRunning) {
      lastFrameRef.current = null
      return
    }
    let rafId = 0
    const tick = (now: number) => {
      if (lastFrameRef.current != null) {
        const dt = (now - lastFrameRef.current) * (fastPreview ? 10 : 1)
        setSwMs((prev) => prev + dt)
      }
      lastFrameRef.current = now
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [swRunning, fastPreview])

  const isRunning = status === 'running'
  const isAlarm = status === 'alarm'
  const isOvertime = status === 'overtime'
  const displayParts = isOvertime
    ? formatTimeParts(overtimeMs)
    : formatTimeParts(remainingMs)
  const swParts = formatElapsedParts(swMs)

  const currentPhase = activeRoutine.phases[activePhaseIndex] ?? activeRoutine.phases[0]

  const marqueeFill =
    zone === 'zero' || zone === 'danger'
      ? 'bg-[#DC2626] bg-danger-hatch'
      : zone === 'warn'
        ? 'bg-[#EA580C] bg-warn-hatch'
        : 'bg-[#2563EB]'

  const switchMode = (nextMode: VariantCMode) => {
    setMode(nextMode)
    if (nextMode === 'routine') {
      actions.loadRoutinePhase(0, false)
    } else if (nextMode === 'countdown') {
      actions.setDuration(slot.durationSec)
    }
  }

  const handleAddPhase = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPhaseLabel.trim()) return
    actions.addRoutinePhase(newPhaseLabel.trim(), Math.max(15, newPhaseSecs))
    setNewPhaseLabel('')
  }

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant C · Routine Sequencer & Projector Marquee"
      headerExtra={
        <button
          type="button"
          onClick={() => setShowMiniPreview((v) => !v)}
          aria-pressed={showMiniPreview}
          title="Preview how a running Timer stays pinned when Teacher opens another Tool"
          className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
            showMiniPreview
              ? 'bg-[#111111] text-[#60A5FA]'
              : 'bg-white text-[#111111]'
          }`}
        >
          <PictureInPicture2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mini-Timer Pill</span>
        </button>
      }
    >
      <div className="flex flex-1 flex-col gap-5">
        {/* Band 1: Mode Switcher + Context Bar */}
        {!projectorFocus && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[3px] border-[#111111] bg-white px-4 py-3 shadow-[4px_4px_0_#111111]">
            <div
              role="group"
              aria-label="Timer mode"
              className="inline-flex rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-1"
            >
              {(
                [
                  { id: 'countdown', label: 'Single Countdown', icon: TimerIcon },
                  { id: 'routine', label: 'Phase Routine', icon: Layers },
                  { id: 'stopwatch', label: 'Stopwatch', icon: Watch },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon
                const active = mode === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchMode(tab.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3.5 text-xs font-bold uppercase ${
                      active
                        ? 'border-2 border-[#111111] bg-[#111111] text-[#60A5FA]'
                        : 'text-[#111111] hover:bg-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            {mode === 'countdown' && (
              <div className="flex flex-wrap items-center gap-2">
                {CORE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => actions.setDuration(p.seconds, p.label)}
                    className={`min-h-10 rounded-md border-2 border-[#111111] px-3 font-mono-num text-xs font-bold ${
                      slot.durationSec === p.seconds
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {mode === 'routine' && (
              <div className="flex flex-wrap items-center gap-2">
                {slot.routines.map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => actions.setActiveRoutine(rt.id)}
                    aria-pressed={rt.id === activeRoutine.id}
                    className={`min-h-10 rounded-md border-2 border-[#111111] px-3 text-xs font-bold ${
                      rt.id === activeRoutine.id
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    {rt.name} ({rt.phases.length})
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setEditRoutineOpen(true)}
                  className="min-h-10 rounded-md border-2 border-dashed border-[#111111] bg-white px-3 text-xs font-bold hover:bg-[#EFF6FF]"
                >
                  Edit Phases
                </button>
              </div>
            )}

            {mode === 'stopwatch' && (
              <span className="font-mono-num text-xs font-bold text-neutral-600">
                Count-up stopwatch · {laps.length} lap{laps.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
        )}

        {/* Band 2: Full-Bleed Projector Marquee Stage */}
        <section
          key={shakeKey}
          aria-label="Projector marquee stage"
          className={`relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#111111] shadow-[8px_8px_0_#111111] ${
            shakeKey > 0 && (isAlarm || isOvertime) ? 'animate-stage-shake' : ''
          } ${
            mode !== 'stopwatch' && (isAlarm || isOvertime)
              ? 'bg-[#FEF2F2]'
              : 'bg-white'
          }`}
        >
          {/* Full-width edge-to-edge top draining marquee bar */}
          {mode !== 'stopwatch' ? (
            <div
              role="progressbar"
              aria-label="Stage progress"
              aria-valuenow={Math.round(progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-6 w-full border-b-[3px] border-[#111111] bg-[#F7F5EE]"
            >
              <div
                className={`h-full w-full origin-left ${marqueeFill}`}
                style={{ transform: `scaleX(${isOvertime ? 0 : progress})` }}
              />
            </div>
          ) : (
            <div className="h-6 w-full border-b-[3px] border-[#111111] bg-[#111111]" />
          )}

          {/* Phase Stepper Track (Routine mode only) */}
          {mode === 'routine' && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] bg-[#F7F5EE] px-5 py-3">
              <ol className="flex flex-wrap items-center gap-2">
                {activeRoutine.phases.map((phase, idx) => {
                  const done = idx < activePhaseIndex
                  const current = idx === activePhaseIndex
                  return (
                    <li key={phase.id}>
                      <button
                        type="button"
                        onClick={() => actions.loadRoutinePhase(idx, false)}
                        className={`inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-[#111111] px-3 text-xs font-bold ${
                          current
                            ? 'bg-[#111111] text-[#60A5FA] shadow-[3px_3px_0_#2563EB]'
                            : done
                              ? 'bg-[#F0FDF4] text-[#16A34A]'
                              : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        <span className="font-mono-num">
                          {done ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            `${idx + 1}.`
                          )}
                        </span>
                        <span>{phase.label}</span>
                        <span className="font-mono-num opacity-75">
                          {formatShortDuration(phase.seconds)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>

              <button
                type="button"
                role="switch"
                aria-checked={activeRoutine.autoAdvance}
                onClick={actions.toggleRoutineAutoAdvance}
                className="inline-flex min-h-9 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold"
              >
                <span>Auto-advance phases:</span>
                <span
                  className={
                    activeRoutine.autoAdvance
                      ? 'text-[#16A34A]'
                      : 'text-neutral-500'
                  }
                >
                  {activeRoutine.autoAdvance ? 'ON' : 'MANUAL'}
                </span>
              </button>
            </div>
          )}

          {/* Stage Center: Massive Flip Digits or Stopwatch */}
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
            {mode === 'routine' && currentPhase && (
              <div className="mb-5 flex items-center gap-2.5">
                <span
                  className="inline-block h-4 w-4 rounded-sm border-2 border-[#111111]"
                  style={{ backgroundColor: currentPhase.accent }}
                  aria-hidden="true"
                />
                <h2 className="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
                  Phase {activePhaseIndex + 1}/{activeRoutine.phases.length}:{' '}
                  {currentPhase.label}
                </h2>
              </div>
            )}

            {mode === 'stopwatch' ? (
              <div className="flex flex-col items-center gap-6">
                <div className="flex items-end gap-2">
                  <FlipDigits
                    minutes={swParts.minutes}
                    seconds={swParts.seconds}
                    zone="normal"
                    size="hero"
                  />
                  <span className="font-mono-num mb-8 rounded-lg border-[3px] border-[#111111] bg-[#EFF6FF] px-3 py-2 text-3xl font-extrabold text-[#2563EB] shadow-[4px_4px_0_#111111]">
                    .{swParts.tenths}
                  </span>
                </div>

                {laps.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {laps.map((lapMs, i) => {
                      const lp = formatElapsedParts(lapMs)
                      return (
                        <span
                          key={i}
                          className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1 font-mono-num text-xs font-bold"
                        >
                          Lap {i + 1}: {lp.minutes}:{lp.seconds}.{lp.tenths}
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : (
              <>
                <FlipDigits
                  minutes={displayParts.minutes}
                  seconds={displayParts.seconds}
                  zone={zone}
                  prefix={isOvertime ? '+' : undefined}
                  size="hero"
                />
                {isAlarm && (
                  <p className="animate-alarm-pop mt-6 rounded-lg border-[3px] border-[#111111] bg-[#DC2626] px-5 py-2 text-lg font-extrabold tracking-wider text-white uppercase shadow-[4px_4px_0_#111111]">
                    Time&apos;s Up!
                    {mode === 'routine' &&
                    activePhaseIndex < activeRoutine.phases.length - 1
                      ? ' — Press Next Phase to continue'
                      : ''}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Band 3: Integrated Broadcast Transport Console */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white">
            {mode === 'stopwatch' ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playTimerSound(swRunning ? 'pause' : 'start', muted)
                    setSwRunning((r) => !r)
                  }}
                  className="tactile-press inline-flex min-h-12 min-w-[156px] items-center justify-center gap-2 rounded-lg border-2 border-white bg-[#2563EB] px-5 text-base font-bold text-white shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  {swRunning ? (
                    <>
                      <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>{swMs > 0 ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTimerSound('tap', muted)
                    setLaps((prev) => [...prev, swMs])
                  }}
                  disabled={swMs === 0}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border-2 border-white/40 bg-neutral-800 px-4 text-sm font-bold text-white hover:bg-neutral-700 disabled:opacity-40"
                >
                  <Flag className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                  <span>Mark Lap</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTimerSound('reset', muted)
                    setSwRunning(false)
                    setSwMs(0)
                    setLaps([])
                  }}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border-2 border-white/40 bg-neutral-800 px-4 text-sm font-bold text-white hover:bg-neutral-700"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={isAlarm ? actions.dismissAlarm : actions.startOrPause}
                  className={`tactile-press inline-flex min-h-12 min-w-[172px] items-center justify-center gap-2 rounded-lg border-2 border-white px-5 text-base font-bold shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                    isAlarm
                      ? 'bg-[#DC2626] text-white'
                      : isRunning
                        ? 'bg-neutral-800 text-[#60A5FA]'
                        : 'bg-[#2563EB] text-white'
                  }`}
                >
                  {isAlarm ? (
                    <>
                      <Bell className="h-5 w-5" aria-hidden="true" />
                      <span>Dismiss</span>
                    </>
                  ) : isRunning ? (
                    <>
                      <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>Pause (Space)</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>Start (Space)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={actions.reset}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border-2 border-white/40 bg-neutral-800 px-4 text-sm font-bold text-white hover:bg-neutral-700"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset (R)</span>
                </button>

                <button
                  type="button"
                  onClick={() => actions.adjustTime(60)}
                  className="inline-flex min-h-12 items-center gap-1 rounded-lg border-2 border-white/40 bg-neutral-800 px-3.5 font-mono-num text-sm font-bold text-[#60A5FA] hover:bg-neutral-700"
                >
                  +1m
                </button>

                {mode === 'routine' && (
                  <button
                    type="button"
                    onClick={actions.nextRoutinePhase}
                    disabled={activePhaseIndex >= activeRoutine.phases.length - 1}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border-2 border-[#60A5FA] bg-neutral-900 px-4 text-sm font-bold text-[#60A5FA] hover:bg-neutral-800 disabled:opacity-40"
                  >
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                    <span>Next Phase</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => actions.previewAlarm()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-white/30 px-3 text-xs font-bold text-neutral-300 hover:bg-neutral-800 hover:text-white"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Test Alarm ({slot.alarmSound})</span>
            </button>
          </div>
        </section>
      </div>

      {/* Optional Cross-Tool Floating Mini-Timer Pill Preview */}
      {showMiniPreview && (
        <aside
          aria-label="Cross-Tool Mini-Timer preview"
          className="fixed top-22 right-6 z-40 flex items-center gap-3 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-4 py-2.5 text-white shadow-[5px_5px_0_#2563EB]"
        >
          <span
            className={`h-3 w-3 rounded-full ${
              isAlarm || zone === 'danger'
                ? 'bg-[#DC2626]'
                : isRunning
                  ? 'bg-[#16A34A]'
                  : 'bg-[#60A5FA]'
            }`}
            aria-hidden="true"
          />
          <div>
            <p className="text-[10px] font-bold tracking-wider text-[#60A5FA] uppercase">
              Pinned on other Tools
            </p>
            <p className="font-mono-num text-xl font-extrabold leading-tight">
              {mode === 'stopwatch'
                ? `${swParts.minutes}:${swParts.seconds}`
                : `${displayParts.minutes}:${displayParts.seconds}`}
            </p>
          </div>
          <button
            type="button"
            onClick={actions.startOrPause}
            aria-label={isRunning ? 'Pause mini-timer' : 'Start mini-timer'}
            className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-white bg-[#2563EB] text-white"
          >
            {isRunning ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowMiniPreview(false)}
            aria-label="Close mini-timer preview"
            className="text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </aside>
      )}

      {/* Routine Phase Editor Dialog */}
      <NativeDialog
        open={editRoutineOpen}
        onClose={() => setEditRoutineOpen(false)}
        labelledBy="edit-routine-heading"
      >
        <div className="w-[min(92vw,480px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 shadow-[6px_6px_0_#111111]">
          <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
            <h2
              id="edit-routine-heading"
              className="text-lg font-extrabold uppercase"
            >
              Edit Phases · {activeRoutine.name}
            </h2>
            <button
              type="button"
              onClick={() => setEditRoutineOpen(false)}
              aria-label="Close routine editor"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-4 space-y-2">
            {activeRoutine.phases.map((phase, idx) => (
              <li
                key={phase.id}
                className="flex items-center justify-between rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-sm font-bold"
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono-num text-xs text-neutral-500">
                    {idx + 1}.
                  </span>
                  <span>{phase.label}</span>
                  <span className="rounded border border-[#111111] bg-white px-1.5 py-0.5 font-mono-num text-xs">
                    {formatShortDuration(phase.seconds)}
                  </span>
                </span>
                {activeRoutine.phases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => actions.removeRoutinePhase(phase.id)}
                    aria-label={`Remove phase ${phase.label}`}
                    className="rounded border border-[#111111] bg-white p-1 text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleAddPhase}
            className="mt-4 flex items-center gap-2 border-t-2 border-dashed border-neutral-300 pt-4"
          >
            <label htmlFor="phase-name" className="sr-only">
              Phase name
            </label>
            <input
              id="phase-name"
              type="text"
              value={newPhaseLabel}
              onChange={(e) => setNewPhaseLabel(e.target.value)}
              placeholder="New phase (e.g. Debrief)"
              className="min-h-11 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
            />
            <label htmlFor="phase-secs" className="sr-only">
              Phase seconds
            </label>
            <input
              id="phase-secs"
              type="number"
              min={15}
              max={1800}
              step={15}
              value={newPhaseSecs}
              onChange={(e) =>
                setNewPhaseSecs(Math.max(15, Number(e.target.value) || 60))
              }
              className="font-mono-num min-h-11 w-20 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 text-center text-sm font-extrabold"
            />
            <button
              type="submit"
              className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </NativeDialog>
    </AppShell>
  )
}
