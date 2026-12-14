import { useState } from 'react'
import {
  BatteryCharging,
  Bell,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { FlipDigits, FuseBar } from './FlipDigits'
import type { AlarmStyle } from './sound'
import {
  formatShortDuration,
  formatTimeParts,
  type TimerContext,
} from './timerData'

type VisualMetaphor = 'flip' | 'dial' | 'blocks'

// Variant B — "Visual Meter + Teacher Deck" (2-Column Asymmetric Split)
// Left (8 cols): Swappable visual time metaphors (Flip + Fuse / Radial Sand-Pie Dial / 10-Block Gauge)
//   plus live Overtime Count-Up option.
// Right (4 cols): Teacher Control Deck with named per-Class presets, alarm picker, and behavior switches.
export function VariantB({ ctx }: { ctx: TimerContext }) {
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

  const [visual, setVisual] = useState<VisualMetaphor>('dial')
  const [newPresetName, setNewPresetName] = useState('')
  const [newPresetMins, setNewPresetMins] = useState(4)

  const isRunning = status === 'running'
  const isAlarm = status === 'alarm'
  const isOvertime = status === 'overtime'
  const displayParts = isOvertime
    ? formatTimeParts(overtimeMs)
    : formatTimeParts(remainingMs)

  const dialRadius = 112
  const dialCirc = 2 * Math.PI * dialRadius
  const dialDashOffset = dialCirc * (1 - Math.max(0, Math.min(1, progress)))
  const dialStroke =
    zone === 'zero' || zone === 'danger'
      ? '#DC2626'
      : zone === 'warn'
        ? '#EA580C'
        : '#2563EB'

  const filledBlocks = Math.ceil(Math.max(0, Math.min(1, progress)) * 10)

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newPresetName.trim() || `${newPresetMins}m Sprint`
    actions.saveCustomPreset(clean, Math.max(15, newPresetMins * 60))
    setNewPresetName('')
  }

  return (
    <AppShell ctx={ctx} variantNote="Variant B · Visual Meter + Teacher Deck">
      <div
        className={`grid flex-1 gap-6 ${
          projectorFocus ? 'grid-cols-1' : 'lg:grid-cols-12'
        }`}
      >
        {/* Left Stage (8 cols): Visual Time Metaphor */}
        <section
          key={shakeKey}
          aria-label="Visual countdown display"
          className={`flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] p-6 shadow-[7px_7px_0_#111111] sm:p-8 ${
            projectorFocus ? 'mx-auto w-full max-w-5xl' : 'lg:col-span-8'
          } ${
            shakeKey > 0 && (isAlarm || isOvertime) ? 'animate-stage-shake' : ''
          } ${isAlarm || isOvertime ? 'bg-[#FEF2F2]' : 'bg-white'}`}
        >
          {/* Stage Top Bar: Visual Metaphor Switcher + Activity Tag */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Visual timer style"
              className="inline-flex rounded-lg border-[3px] border-[#111111] bg-[#F7F5EE] p-1"
            >
              {(
                [
                  { id: 'dial', label: 'Clock Dial', icon: Clock },
                  { id: 'flip', label: 'Flip + Fuse', icon: Bell },
                  { id: 'blocks', label: 'Block Tank', icon: BatteryCharging },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon
                const active = visual === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setVisual(tab.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-bold uppercase ${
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

            <span className="rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-3 py-1 text-sm font-bold text-[#111111]">
              {slot.activityLabel || 'Classroom Timer'}
            </span>
          </div>

          {/* Visual Body */}
          <div className="my-6 flex flex-1 flex-col items-center justify-center gap-6">
            {visual === 'dial' && (
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-10">
                <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
                  <svg
                    viewBox="0 0 280 280"
                    className="h-full w-full -rotate-90 drop-shadow-[5px_5px_0_#111111]"
                    aria-hidden="true"
                  >
                    {/* Outer frame */}
                    <circle
                      cx="140"
                      cy="140"
                      r="128"
                      fill="#F7F5EE"
                      stroke="#111111"
                      strokeWidth="6"
                    />
                    {/* Remaining time radial wedge (stroke ring) */}
                    <circle
                      cx="140"
                      cy="140"
                      r={dialRadius}
                      fill="none"
                      stroke={dialStroke}
                      strokeWidth="36"
                      strokeDasharray={dialCirc}
                      strokeDashoffset={isOvertime ? dialCirc : dialDashOffset}
                      strokeLinecap="butt"
                    />
                    {/* Inner center cap */}
                    <circle
                      cx="140"
                      cy="140"
                      r="92"
                      fill="#FFFFFF"
                      stroke="#111111"
                      strokeWidth="5"
                    />
                    {/* Quarter ticks */}
                    {[0, 90, 180, 270].map((deg) => (
                      <line
                        key={deg}
                        x1="140"
                        y1="14"
                        x2="140"
                        y2="28"
                        stroke="#111111"
                        strokeWidth="5"
                        transform={`rotate(${deg} 140 140)`}
                      />
                    ))}
                  </svg>

                  {/* Center numeric readout */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span
                      className={`font-mono-num text-5xl font-extrabold tracking-tight sm:text-6xl ${
                        zone === 'zero' || zone === 'danger'
                          ? 'text-[#DC2626]'
                          : 'text-[#111111]'
                      }`}
                    >
                      {isOvertime ? '+' : ''}
                      {displayParts.minutes}:{displayParts.seconds}
                    </span>
                    <span className="mt-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-xs font-extrabold uppercase">
                      {isOvertime
                        ? 'OVER TIME'
                        : isAlarm
                          ? "TIME'S UP"
                          : `${Math.round(progress * 100)}% LEFT`}
                    </span>
                  </div>
                </div>

                {/* Large companion flip digits for back-row legibility */}
                <div className="flex flex-col items-center gap-3">
                  <FlipDigits
                    minutes={displayParts.minutes}
                    seconds={displayParts.seconds}
                    zone={zone}
                    prefix={isOvertime ? '+' : undefined}
                    size="lg"
                  />
                  <p className="text-center text-xs font-semibold text-neutral-600">
                    Proportional dial + back-row flip numerals
                  </p>
                </div>
              </div>
            )}

            {visual === 'flip' && (
              <div className="flex w-full max-w-2xl flex-col items-center gap-8">
                <FlipDigits
                  minutes={displayParts.minutes}
                  seconds={displayParts.seconds}
                  zone={zone}
                  prefix={isOvertime ? '+' : undefined}
                  size="hero"
                />
                <FuseBar
                  progress={isOvertime ? 0 : progress}
                  zone={zone}
                  running={isRunning}
                  height="lg"
                />
              </div>
            )}

            {visual === 'blocks' && (
              <div className="flex w-full max-w-2xl flex-col items-center gap-6">
                <FlipDigits
                  minutes={displayParts.minutes}
                  seconds={displayParts.seconds}
                  zone={zone}
                  prefix={isOvertime ? '+' : undefined}
                  size="xl"
                />
                {/* 10 Chunky Neo-Brutalist Battery Blocks (inspired by design reference 3.webp) */}
                <div
                  role="progressbar"
                  aria-label="Time remaining blocks"
                  aria-valuenow={Math.round(progress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="grid w-full grid-cols-10 gap-2 rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] p-3 shadow-[5px_5px_0_#111111]"
                >
                  {Array.from({ length: 10 }, (_, idx) => {
                    const lit = !isOvertime && idx < filledBlocks
                    const blockColor =
                      zone === 'danger' || zone === 'zero'
                        ? 'bg-[#DC2626] bg-danger-hatch'
                        : zone === 'warn'
                          ? 'bg-[#EA580C] bg-warn-hatch'
                          : 'bg-[#2563EB]'
                    return (
                      <div
                        key={idx}
                        className={`h-16 rounded-md border-[3px] border-[#111111] sm:h-20 ${
                          lit
                            ? `${blockColor} shadow-[2px_2px_0_#111111]`
                            : 'bg-white opacity-40'
                        }`}
                      />
                    )
                  })}
                </div>
                <p className="font-mono-num text-xs font-bold uppercase text-neutral-600">
                  {isOvertime
                    ? '0 / 10 blocks · running in overtime'
                    : `${filledBlocks} / 10 time blocks left`}
                </p>
              </div>
            )}
          </div>

          {/* Stage Footer: Primary Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] pt-5">
            <div className="flex flex-wrap items-center gap-2.5">
              {isAlarm ? (
                <button
                  type="button"
                  onClick={actions.dismissAlarm}
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#DC2626] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  <span>Stop Alarm &amp; Reset (Space)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={actions.startOrPause}
                  className={`tactile-press inline-flex min-h-12 min-w-[168px] items-center justify-center gap-2 rounded-lg border-[3px] border-[#111111] px-6 text-lg font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                    isRunning || isOvertime
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'bg-[#2563EB] text-white'
                  }`}
                >
                  {isRunning || isOvertime ? (
                    <>
                      <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>{isOvertime ? 'Stop Overtime' : 'Pause'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>{status === 'paused' ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={actions.reset}
                className="tactile-press inline-flex min-h-12 items-center gap-1.5 rounded-lg border-[3px] border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => actions.adjustTime(-30)}
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 font-mono-num text-xs font-bold shadow-[2px_2px_0_#111111]"
              >
                -30s
              </button>
              <button
                type="button"
                onClick={() => actions.adjustTime(15)}
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 font-mono-num text-xs font-bold shadow-[2px_2px_0_#111111]"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => actions.adjustTime(60)}
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-3 font-mono-num text-xs font-bold text-[#2563EB] shadow-[2px_2px_0_#111111]"
              >
                +1m
              </button>
            </div>
          </div>
        </section>

        {/* Right Column (4 cols): Teacher Control Deck */}
        {!projectorFocus && (
          <aside
            aria-label="Teacher control deck"
            className="flex flex-col gap-5 lg:col-span-4"
          >
            {/* Card 1: Named Per-Class Presets */}
            <div className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold tracking-wider uppercase">
                  Class Presets
                </h2>
                <span className="font-mono-num text-[11px] font-bold text-neutral-500">
                  Keys 1 / 3 / 5 / 0
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {slot.presets.map((preset) => {
                  const selected = slot.durationSec === preset.seconds
                  return (
                    <div key={preset.id} className="group relative">
                      <button
                        type="button"
                        onClick={() =>
                          actions.setDuration(preset.seconds, preset.label)
                        }
                        aria-pressed={selected}
                        className={`tactile-press flex min-h-14 w-full flex-col items-start justify-center rounded-lg border-2 border-[#111111] px-3 py-2 text-left shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                          selected
                            ? 'bg-[#111111] text-[#60A5FA]'
                            : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        <span className="font-mono-num text-lg font-extrabold leading-tight">
                          {formatShortDuration(preset.seconds)}
                        </span>
                        <span className="max-w-full truncate text-xs font-semibold opacity-85">
                          {preset.label}
                        </span>
                      </button>
                      {slot.presets.length > 2 && !preset.hotkey && (
                        <button
                          type="button"
                          onClick={() => actions.deletePreset(preset.id)}
                          aria-label={`Delete preset ${preset.label}`}
                          className="absolute top-1.5 right-1.5 rounded border border-[#111111] bg-white p-1 text-[#DC2626] opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Save new named preset */}
              <form
                onSubmit={handleSavePreset}
                className="mt-3 flex items-center gap-2 border-t-2 border-dashed border-neutral-300 pt-3"
              >
                <label htmlFor="preset-name" className="sr-only">
                  Preset name
                </label>
                <input
                  id="preset-name"
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="New preset label..."
                  className="min-h-10 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-bold"
                />
                <label htmlFor="preset-mins" className="sr-only">
                  Minutes
                </label>
                <input
                  id="preset-mins"
                  type="number"
                  min={1}
                  max={60}
                  value={newPresetMins}
                  onChange={(e) =>
                    setNewPresetMins(
                      Math.max(1, Math.min(60, Number(e.target.value) || 1)),
                    )
                  }
                  className="font-mono-num min-h-10 w-14 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 text-center text-xs font-extrabold"
                />
                <button
                  type="submit"
                  aria-label="Add named preset"
                  className="tactile-press inline-flex min-h-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] px-2.5 text-white shadow-[2px_2px_0_#111111]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>

            {/* Card 2: Alarm Sound & At-Zero Behavior */}
            <div className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
              <h2 className="text-sm font-extrabold tracking-wider uppercase">
                Alarm &amp; At-Zero Behavior
              </h2>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'bell', label: 'Desk Bell' },
                    { id: 'arcade', label: 'Arcade' },
                    { id: 'chime', label: 'Chime' },
                  ] as { id: AlarmStyle; label: string }[]
                ).map((item) => {
                  const active = slot.alarmSound === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        actions.setAlarmSound(item.id)
                        actions.previewAlarm(item.id)
                      }}
                      aria-pressed={active}
                      className={`tactile-press flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md border-2 border-[#111111] px-2 text-xs font-bold ${
                        active
                          ? 'bg-[#111111] text-[#60A5FA]'
                          : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2">
                  <div>
                    <p className="text-xs font-extrabold">Final 10s Ticks</p>
                    <p className="text-[11px] text-neutral-600">
                      Audible countdown cues at 10…1
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={slot.finalTicks}
                    aria-label="Toggle final 10-second ticks"
                    onClick={actions.toggleFinalTicks}
                    className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-[#111111] ${
                      slot.finalTicks ? 'bg-[#111111]' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                        slot.finalTicks
                          ? 'translate-x-5 bg-[#60A5FA]'
                          : 'translate-x-0.5 bg-neutral-300'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2">
                  <div>
                    <p className="text-xs font-extrabold">Overtime Count-Up</p>
                    <p className="text-[11px] text-neutral-600">
                      Count +00:01 past zero to track overrun
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={slot.overtimeCountUp}
                    aria-label="Toggle overtime count-up past zero"
                    onClick={actions.toggleOvertimeCountUp}
                    className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-[#111111] ${
                      slot.overtimeCountUp ? 'bg-[#111111]' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                        slot.overtimeCountUp
                          ? 'translate-x-5 bg-[#60A5FA]'
                          : 'translate-x-0.5 bg-neutral-300'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </AppShell>
  )
}
