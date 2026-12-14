import { useState } from 'react'
import {
  Bell,
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { FlipDigits, FuseBar } from './FlipDigits'
import { NativeDialog } from './NativeDialog'
import type { AlarmStyle } from './sound'
import {
  CORE_PRESETS,
  formatShortDuration,
  formatTimeParts,
  type TimerContext,
} from './timerData'

// Variant A — "Big Countdown Stage" (Starting Concept, Pure Centerpiece)
// Single monumental stage card inspired directly by design references 1.webp & 2.webp:
// huge split-flap flip digits, draining fuse bar with spark, 1/3/5/10m preset chips + custom dialog,
// inline activity prompt, and bounded screen-shake TIME'S UP takeover.
export function VariantA({ ctx }: { ctx: TimerContext }) {
  const {
    slot,
    status,
    remainingMs,
    overtimeMs,
    zone,
    progress,
    shakeKey,
    projectorFocus,
    actions,
  } = ctx

  const [editingLabel, setEditingLabel] = useState(false)
  const [labelDraft, setLabelDraft] = useState(slot.activityLabel)
  const [customOpen, setCustomOpen] = useState(false)
  const [customMin, setCustomMin] = useState(2)
  const [customSec, setCustomSec] = useState(30)

  const isRunning = status === 'running'
  const isAlarm = status === 'alarm'
  const isOvertime = status === 'overtime'
  const displayParts = isOvertime
    ? formatTimeParts(overtimeMs)
    : formatTimeParts(remainingMs)

  const statusPill =
    isAlarm
      ? { text: "TIME'S UP!", cls: 'bg-[#DC2626] text-white' }
      : isOvertime
        ? { text: 'OVERTIME', cls: 'bg-[#DC2626] text-white' }
        : zone === 'danger' && isRunning
          ? { text: 'FINAL 10s', cls: 'bg-[#DC2626] text-white' }
          : zone === 'warn' && isRunning
            ? { text: 'WRAPPING UP', cls: 'bg-[#EA580C] text-white' }
            : isRunning
              ? { text: 'RUNNING', cls: 'bg-[#16A34A] text-white' }
              : status === 'paused'
                ? { text: 'PAUSED', cls: 'bg-[#111111] text-[#60A5FA]' }
                : { text: 'READY', cls: 'bg-[#EFF6FF] text-[#2563EB]' }

  const commitLabel = () => {
    actions.setActivityLabel(labelDraft.trim())
    setEditingLabel(false)
  }

  const applyCustomDuration = (e: React.FormEvent) => {
    e.preventDefault()
    const total = Math.max(5, Math.min(5999, customMin * 60 + customSec))
    actions.setDuration(total, 'Custom time')
    setCustomOpen(false)
  }

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant A · Big Countdown Stage"
      headerExtra={
        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Timer Settings</span>
        </button>
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-6">
        {/* Monumental Countdown Stage Card */}
        <section
          key={shakeKey}
          aria-label="Countdown stage"
          className={`relative overflow-hidden rounded-2xl border-[3px] border-[#111111] p-6 shadow-[8px_8px_0_#111111] sm:p-10 ${
            shakeKey > 0 && (isAlarm || isOvertime) ? 'animate-stage-shake' : ''
          } ${
            isAlarm || isOvertime
              ? 'bg-[#FEF2F2]'
              : 'bg-white'
          }`}
        >
          {/* Corner color-block stamp */}
          <span
            aria-hidden="true"
            className={`absolute top-0 right-0 h-8 w-8 border-b-[3px] border-l-[3px] border-[#111111] ${
              zone === 'zero' || zone === 'danger'
                ? 'bg-[#DC2626]'
                : zone === 'warn'
                  ? 'bg-[#EA580C]'
                  : 'bg-[#2563EB]'
            }`}
          />

          {/* Stage Top Row: Activity Prompt + Live Status Stamp */}
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            {editingLabel ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  commitLabel()
                }}
                className="flex flex-1 items-center gap-2"
              >
                <label htmlFor="variant-a-activity" className="sr-only">
                  Activity label
                </label>
                <input
                  id="variant-a-activity"
                  type="text"
                  autoFocus
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  placeholder="Optional activity prompt (e.g. Exit Ticket)"
                  maxLength={60}
                  className="min-h-11 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-base font-bold text-[#111111]"
                />
                <button
                  type="submit"
                  className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLabelDraft(slot.activityLabel)
                    setEditingLabel(false)
                  }}
                  aria-label="Cancel label edit"
                  className="inline-flex min-h-11 items-center rounded-md border-2 border-[#111111] bg-white px-2.5 text-sm font-bold"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLabelDraft(slot.activityLabel)
                  setEditingLabel(true)
                }}
                className="group inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-dashed border-neutral-400 px-3 py-1.5 text-left text-lg font-bold text-[#111111] hover:border-[#111111] hover:bg-[#F7F5EE] sm:text-xl"
              >
                <span>
                  {slot.activityLabel || 'Add activity prompt for class...'}
                </span>
                <Edit3
                  className="h-4 w-4 shrink-0 text-neutral-500 group-hover:text-[#2563EB]"
                  aria-hidden="true"
                />
              </button>
            )}

            <span
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={`rounded-md border-2 border-[#111111] px-3 py-1 font-mono-num text-xs font-extrabold tracking-wider uppercase shadow-[2px_2px_0_#111111] ${statusPill.cls}`}
            >
              {statusPill.text}
            </span>
          </div>

          {/* Centerpiece: Flip Digits */}
          <div className="my-8 sm:my-10">
            <FlipDigits
              minutes={displayParts.minutes}
              seconds={displayParts.seconds}
              zone={zone}
              prefix={isOvertime ? '+' : undefined}
              size={projectorFocus ? 'hero' : 'hero'}
            />
          </div>

          {/* Draining Fuse Bar */}
          <div className="mx-auto max-w-2xl">
            <FuseBar
              progress={isOvertime ? 0 : progress}
              zone={zone}
              running={isRunning}
              height="lg"
            />
          </div>

          {/* Zero Alarm Takeover Bar OR Primary Transport Controls */}
          {isAlarm ? (
            <div className="animate-alarm-pop mt-8 flex flex-col items-center gap-4 rounded-xl border-[3px] border-[#111111] bg-[#111111] p-5 text-white shadow-[5px_5px_0_#DC2626] sm:flex-row sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-white bg-[#DC2626] text-white">
                  <Bell className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xl font-extrabold tracking-tight uppercase">
                    Time&apos;s Up!
                  </p>
                  <p className="text-sm text-neutral-300">
                    {formatShortDuration(slot.durationSec)} countdown finished.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => actions.previewAlarm()}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-neutral-800 px-3.5 text-sm font-bold text-white hover:bg-neutral-700"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>Ring Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.adjustTime(60)}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>+1 min Extra</span>
                </button>
                <button
                  type="button"
                  onClick={actions.reset}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset (R)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={actions.startOrPause}
                className={`tactile-press inline-flex min-h-14 min-w-[200px] items-center justify-center gap-2.5 rounded-lg border-[3px] border-[#111111] px-7 text-xl font-bold shadow-[5px_5px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none ${
                  isRunning
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-6 w-6 fill-current" aria-hidden="true" />
                    <span>{status === 'paused' ? 'Resume' : 'Start'}</span>
                  </>
                )}
                <kbd className="ml-1 rounded border border-current/40 px-1.5 py-0.5 font-mono-num text-xs">
                  Space
                </kbd>
              </button>

              <button
                type="button"
                onClick={actions.reset}
                className="tactile-press inline-flex min-h-14 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-white px-5 text-base font-bold text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                <span>Reset</span>
                <kbd className="rounded border border-[#111111]/40 px-1.5 py-0.5 font-mono-num text-xs">
                  R
                </kbd>
              </button>

              <div className="flex items-center gap-2 pl-1">
                <button
                  type="button"
                  onClick={() => actions.adjustTime(-30)}
                  className="tactile-press min-h-12 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 font-mono-num text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  -30s
                </button>
                <button
                  type="button"
                  onClick={() => actions.adjustTime(30)}
                  className="tactile-press min-h-12 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 font-mono-num text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  +30s
                </button>
                <button
                  type="button"
                  onClick={() => actions.adjustTime(60)}
                  className="tactile-press min-h-12 rounded-lg border-2 border-[#111111] bg-[#EFF6FF] px-3.5 font-mono-num text-sm font-bold text-[#2563EB] shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  +1m
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Preset Chips Row */}
        {!projectorFocus && (
          <section
            aria-label="Duration presets"
            className="flex flex-wrap items-center justify-center gap-3"
          >
            {CORE_PRESETS.map((preset) => {
              const selected = slot.durationSec === preset.seconds
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => actions.setDuration(preset.seconds, preset.label)}
                  aria-pressed={selected}
                  className={`tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] px-5 text-base font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                    selected
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                  }`}
                >
                  <span className="font-mono-num">{preset.label}</span>
                  {preset.hotkey && (
                    <kbd className="rounded border border-current/35 px-1.5 py-0.5 font-mono-num text-[11px] opacity-80">
                      {preset.hotkey}
                    </kbd>
                  )}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setCustomMin(Math.floor(slot.durationSec / 60))
                setCustomSec(slot.durationSec % 60)
                setCustomOpen(true)
              }}
              className="tactile-press inline-flex min-h-12 items-center gap-1.5 rounded-lg border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold text-[#111111] hover:bg-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Custom</span>
            </button>
          </section>
        )}

        {/* Compact Keyboard Legend */}
        <p className="text-center font-mono-num text-xs font-semibold text-neutral-600">
          Shortcuts: <strong className="text-[#111111]">Space</strong> Start/Pause ·{' '}
          <strong className="text-[#111111]">R</strong> Reset ·{' '}
          <strong className="text-[#111111]">1 / 3 / 5 / 0</strong> Presets ·{' '}
          <strong className="text-[#111111]">+ / -</strong> +1m / -30s ·{' '}
          <strong className="text-[#111111]">F</strong> Projector ·{' '}
          <strong className="text-[#111111]">M</strong> Mute
        </p>
      </div>

      {/* Custom Duration & Settings Native Dialog */}
      <NativeDialog
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        labelledBy="custom-timer-heading"
      >
        <div className="w-[min(92vw,440px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 shadow-[6px_6px_0_#111111]">
          <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
            <h2
              id="custom-timer-heading"
              className="text-xl font-bold tracking-tight uppercase"
            >
              Custom Time &amp; Alarm
            </h2>
            <button
              type="button"
              onClick={() => setCustomOpen(false)}
              aria-label="Close settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={applyCustomDuration} className="mt-5 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-min"
                  className="block text-xs font-bold uppercase"
                >
                  Minutes
                </label>
                <input
                  id="custom-min"
                  type="number"
                  min={0}
                  max={99}
                  value={customMin}
                  onChange={(e) =>
                    setCustomMin(Math.max(0, Math.min(99, Number(e.target.value) || 0)))
                  }
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-2xl font-extrabold"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-sec"
                  className="block text-xs font-bold uppercase"
                >
                  Seconds
                </label>
                <input
                  id="custom-sec"
                  type="number"
                  min={0}
                  max={59}
                  value={customSec}
                  onChange={(e) =>
                    setCustomSec(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                  }
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-2xl font-extrabold"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase">Alarm Sound</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['bell', 'arcade', 'chime'] as AlarmStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => {
                      actions.setAlarmSound(style)
                      actions.previewAlarm(style)
                    }}
                    aria-pressed={slot.alarmSound === style}
                    className={`min-h-11 rounded-md border-2 border-[#111111] px-2 text-xs font-bold uppercase ${
                      slot.alarmSound === style
                        ? 'bg-[#111111] text-[#60A5FA]'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 py-2.5">
              <span className="text-sm font-bold">Final 10-second ticks</span>
              <button
                type="button"
                role="switch"
                aria-checked={slot.finalTicks}
                onClick={actions.toggleFinalTicks}
                className={`relative h-7 w-13 rounded-full border-2 border-[#111111] transition-colors ${
                  slot.finalTicks ? 'bg-[#111111]' : 'bg-white'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                    slot.finalTicks
                      ? 'translate-x-6 bg-[#60A5FA]'
                      : 'translate-x-0.5 bg-neutral-300'
                  }`}
                />
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
              >
                Set Timer
              </button>
            </div>
          </form>
        </div>
      </NativeDialog>
    </AppShell>
  )
}
