import { useEffect, useState, type FormEvent } from 'react'
import {
  Bell,
  Check,
  Edit3,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  TIMER_PRESETS,
  formatShortDuration,
  formatTimeParts,
  type GlobalTimerState,
} from '../model/timer'
import type { AlarmSound } from '../model/types'
import { FlipDigits, FuseBar } from './FlipDigits'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface TimerHeaderActionsProps {
  projectorFocus: boolean
  onToggleProjectorFocus: () => void
  onOpenSettings: () => void
}

export function TimerHeaderActions({
  projectorFocus,
  onToggleProjectorFocus,
  onOpenSettings,
}: TimerHeaderActionsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggleProjectorFocus}
        aria-pressed={projectorFocus}
        className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
          projectorFocus
            ? 'bg-[#111111] text-[#60A5FA]'
            : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        {projectorFocus ? (
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{projectorFocus ? 'Exit Focus' : 'Projector Focus'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenSettings}
        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span>Timer Settings</span>
      </button>
    </>
  )
}

interface TimerToolProps {
  timer: GlobalTimerState
  settingsOpen: boolean
  onOpenSettings: () => void
  onCloseSettings: () => void
}

export function TimerTool({
  timer,
  settingsOpen,
  onOpenSettings,
  onCloseSettings,
}: TimerToolProps) {
  const {
    slot,
    status,
    remainingMs,
    totalMs,
    zone,
    progress,
    isShaking,
    projectorFocus,
    activePrompt,
  } = timer

  const [editingLabel, setEditingLabel] = useState(false)
  const [labelDraft, setLabelDraft] = useState(slot.activityLabel)
  const [minDraft, setMinDraft] = useState(String(Math.floor(slot.durationSec / 60)))
  const [secDraft, setSecDraft] = useState(String(slot.durationSec % 60))
  const [settingsError, setSettingsError] = useState<string | null>(null)

  const isRunning = status === 'running'
  const isAlarm = status === 'alarm'
  const displayParts = formatTimeParts(remainingMs)

  // Space starts/pauses Timer when Timer is active and no <dialog> or input is focused
  useEffect(() => {
    if (settingsOpen || editingLabel) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      if (document.querySelector('dialog[open]')) return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select, textarea, [contenteditable="true"]')
      ) {
        return
      }
      e.preventDefault()
      timer.startOrPause()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [settingsOpen, editingLabel, timer.startOrPause])

  useEffect(() => {
    if (!settingsOpen) return
    setMinDraft(String(Math.floor(slot.durationSec / 60)))
    setSecDraft(String(slot.durationSec % 60))
    setSettingsError(null)
  }, [settingsOpen, slot.durationSec])

  const statusBadge = isAlarm
    ? { text: "TIME'S UP!", cls: 'bg-[#DC2626] text-white' }
    : zone === 'danger' && isRunning
      ? { text: 'FINAL 10s', cls: 'bg-[#DC2626] text-white' }
      : zone === 'warn' && isRunning
        ? { text: 'WRAPPING UP', cls: 'bg-[#C2410C] text-white' }
        : isRunning
          ? { text: 'RUNNING', cls: 'bg-[#16A34A] text-white' }
          : status === 'paused'
            ? { text: 'PAUSED', cls: 'bg-[#111111] text-[#60A5FA]' }
            : { text: 'READY', cls: 'bg-[#EFF6FF] text-[#2563EB]' }

  const commitLabel = (e: FormEvent) => {
    e.preventDefault()
    timer.setActivityLabel(labelDraft)
    setEditingLabel(false)
  }

  const applyCustomDuration = (e: FormEvent) => {
    e.preventDefault()
    const mins = Number(minDraft)
    const secs = Number(secDraft)
    if (
      !Number.isInteger(mins) ||
      !Number.isInteger(secs) ||
      mins < 0 ||
      mins > 99 ||
      secs < 0 ||
      secs > 59
    ) {
      setSettingsError('Enter minutes (0–99) and seconds (0–59).')
      return
    }
    const total = mins * 60 + secs
    if (total < 1) {
      setSettingsError('Enter at least 1 second.')
      return
    }
    setSettingsError(null)
    timer.setDuration(total)
    onCloseSettings()
  }

  return (
    <div
      className={`mx-auto flex w-full flex-col justify-center gap-6 ${
        projectorFocus ? 'max-w-5xl py-4' : 'max-w-4xl'
      }`}
    >
      <section
        aria-label="Countdown stage"
        className={`relative overflow-hidden rounded-2xl border-[3px] border-[#111111] p-6 shadow-[8px_8px_0_#111111] sm:p-10 ${
          isShaking && isAlarm ? 'animate-stage-shake' : ''
        } ${isAlarm ? 'bg-[#FEF2F2]' : 'bg-white'}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0 right-0 h-8 w-8 border-b-[3px] border-l-[3px] border-[#111111] ${
            zone === 'zero' || zone === 'danger'
              ? 'bg-[#DC2626]'
              : zone === 'warn'
                ? 'bg-[#C2410C]'
                : 'bg-[#2563EB]'
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
          {editingLabel ? (
            <form onSubmit={commitLabel} className="flex flex-1 items-center gap-2">
              <label htmlFor="timer-activity-prompt" className="sr-only">
                Activity prompt
              </label>
              <input
                id="timer-activity-prompt"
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
                className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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
                aria-label="Cancel prompt edit"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-sm font-bold"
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
                {activePrompt || 'Add activity prompt for class...'}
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
            className={`rounded-md border-2 border-[#111111] px-3 py-1 font-mono-num text-xs font-extrabold tracking-wider uppercase shadow-[2px_2px_0_#111111] ${statusBadge.cls}`}
          >
            {statusBadge.text}
          </span>
        </div>

        <div className="my-8 sm:my-10">
          <FlipDigits
            minutes={displayParts.minutes}
            seconds={displayParts.seconds}
            zone={zone}
            size="hero"
          />
        </div>

        <div className="mx-auto max-w-2xl">
          <FuseBar progress={progress} zone={zone} running={isRunning} />
        </div>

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
                  {formatShortDuration(Math.round(totalMs / 1000))} countdown finished.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={timer.ringAgain}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-neutral-800 px-4 text-sm font-bold text-white hover:bg-neutral-700"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>Ring Again</span>
              </button>
              <button
                type="button"
                onClick={() => timer.adjustTime(60)}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>+1 min Extra</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={timer.startOrPause}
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
              <kbd
                aria-hidden="true"
                className="ml-1 rounded border border-current/40 px-1.5 py-0.5 font-mono-num text-xs"
              >
                Space
              </kbd>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur()
                  timer.adjustTime(-30)
                }}
                className="tactile-press min-h-12 min-w-11 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 font-mono-num text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                -30s
              </button>
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur()
                  timer.adjustTime(30)
                }}
                className="tactile-press min-h-12 min-w-11 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 font-mono-num text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur()
                  timer.adjustTime(60)
                }}
                className="tactile-press min-h-12 min-w-11 rounded-lg border-2 border-[#111111] bg-[#EFF6FF] px-3.5 font-mono-num text-sm font-bold text-[#2563EB] shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                +1m
              </button>
            </div>
          </div>
        )}
      </section>

      {!projectorFocus && (
        <section
          aria-label="Duration presets"
          className="flex flex-wrap items-center justify-center gap-3"
        >
          {TIMER_PRESETS.map((preset) => {
            const selected = slot.durationSec === preset.seconds
            return (
              <button
                key={preset.id}
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur()
                  timer.setDuration(preset.seconds)
                }}
                aria-pressed={selected}
                className={`tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] px-5 font-mono-num text-base font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                  selected
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                }`}
              >
                {preset.label}
              </button>
            )
          })}

          <button
            type="button"
            onClick={onOpenSettings}
            className="tactile-press inline-flex min-h-12 items-center gap-1.5 rounded-lg border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold text-[#111111] hover:bg-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Custom</span>
          </button>
        </section>
      )}

      <NativeDialog
        open={settingsOpen}
        onClose={onCloseSettings}
        labelledBy="timer-settings-heading"
      >
        <DialogFrame
          titleId="timer-settings-heading"
          title="Timer Settings"
          onClose={onCloseSettings}
          widthClass="w-[min(92vw,440px)]"
        >
          <form onSubmit={applyCustomDuration} className="mt-5 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="timer-custom-min"
                  className="block text-xs font-bold uppercase"
                >
                  Minutes
                </label>
                <input
                  id="timer-custom-min"
                  type="number"
                  min={0}
                  max={99}
                  value={minDraft}
                  onChange={(e) => setMinDraft(e.target.value)}
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-2xl font-extrabold"
                />
              </div>
              <div>
                <label
                  htmlFor="timer-custom-sec"
                  className="block text-xs font-bold uppercase"
                >
                  Seconds
                </label>
                <input
                  id="timer-custom-sec"
                  type="number"
                  min={0}
                  max={59}
                  value={secDraft}
                  onChange={(e) => setSecDraft(e.target.value)}
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-2xl font-extrabold"
                />
              </div>
            </div>

            {settingsError && (
              <p
                role="alert"
                className="rounded-md border-2 border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-sm font-bold text-[#DC2626]"
              >
                {settingsError}
              </p>
            )}

            <div>
              <p className="text-xs font-bold uppercase">Alarm Sound</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['bell', 'arcade', 'chime'] as AlarmSound[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => {
                      timer.setAlarmSound(style)
                      timer.previewAlarm(style)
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

            <div className="flex min-h-11 items-center justify-between rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 py-2">
              <span className="text-sm font-bold">Final 10-second ticks</span>
              <button
                type="button"
                role="switch"
                aria-checked={slot.finalTicks}
                aria-label="Final 10-second ticks"
                onClick={timer.toggleFinalTicks}
                className={`relative inline-flex h-11 w-14 items-center rounded-full border-2 border-[#111111] px-1 transition-colors ${
                  slot.finalTicks ? 'bg-[#111111]' : 'bg-white'
                }`}
              >
                <span
                  className={`block h-6 w-6 rounded-full border border-[#111111] transition-transform ${
                    slot.finalTicks
                      ? 'translate-x-5 bg-[#60A5FA]'
                      : 'translate-x-0 bg-neutral-300'
                  }`}
                />
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseSettings}
                className="min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Set Timer
              </button>
            </div>
          </form>
        </DialogFrame>
      </NativeDialog>
    </div>
  )
}
