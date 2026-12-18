import { useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Timer,
  UserMinus,
  UserPlus,
} from 'lucide-react'
import { getStudentStatus } from '../../model/classroom'
import {
  MAX_SUSPENSE_DURATION_SEC,
  MIN_SUSPENSE_DURATION_SEC,
  SUSPENSE_DURATION_PRESETS,
  getModeDef,
  type PickHistoryItem,
  type PickerPoolSnapshot,
} from '../../model/picker'
import type { Classroom, PickerToolSlot } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'

const COLLAPSED_POOL_LIMIT = 5

interface FairnessPoolRailProps {
  activeClass: Classroom
  slot: PickerToolSlot
  pool: PickerPoolSnapshot
  history: PickHistoryItem[]
  onResetRound: () => void
  onToggleFairNoRepeat: () => void
  onToggleSkipAbsent: () => void
  onToggleSkipCountsAsPicked: () => void
  onChangeSuspenseDuration: (seconds: number) => void
  onToggleStudentExcluded: (studentId: string) => void
  onReturnStudentToPool: (studentId: string) => void
}

function RuleSwitch({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5 text-xs font-bold"
    >
      <span>{label}</span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />
        <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111] peer-focus-visible:outline-3 peer-focus-visible:outline-[#1d4ed8] peer-focus-visible:outline-offset-2" />
        <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] bg-[#60A5FA] transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

export function FairnessPoolRail({
  activeClass,
  slot,
  pool,
  history,
  onResetRound,
  onToggleFairNoRepeat,
  onToggleSkipAbsent,
  onToggleSkipCountsAsPicked,
  onChangeSuspenseDuration,
  onToggleStudentExcluded,
  onReturnStudentToPool,
}: FairnessPoolRailProps) {
  const [poolExpanded, setPoolExpanded] = useState(false)
  const skippedCount = pool.absent.length + pool.excluded.length
  const totalPoolCount =
    pool.remaining.length + pool.pickedInRound.length + skippedCount
  const canExpand =
    pool.remaining.length > COLLAPSED_POOL_LIMIT ||
    pool.pickedInRound.length > 0 ||
    skippedCount > 0
  const visibleRemaining = poolExpanded
    ? pool.remaining
    : pool.remaining.slice(0, COLLAPSED_POOL_LIMIT)

  return (
    <aside
      aria-label="Live fairness pool and rules"
      className="flex flex-col gap-4"
    >
      {/* Fairness Rules */}
      <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold uppercase">
            <ShieldCheck
              className="h-5 w-5 text-[#2563EB]"
              aria-hidden="true"
            />
            Fairness Rules
          </h2>
          <button
            type="button"
            onClick={onResetRound}
            className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-extrabold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New Round
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          <RuleSwitch
            id="picker-rule-no-repeat"
            label="No repeats until everyone is picked"
            checked={slot.fairNoRepeat}
            onChange={onToggleFairNoRepeat}
          />
          <RuleSwitch
            id="picker-rule-skip-absent"
            label="Skip Absent Students (Late stays in)"
            checked={slot.skipAbsent}
            onChange={onToggleSkipAbsent}
          />
          <RuleSwitch
            id="picker-rule-skip-counts"
            label={'"Skip" counts Student as picked'}
            checked={slot.skipCountsAsPicked}
            onChange={onToggleSkipCountsAsPicked}
          />
        </div>
      </div>

      {/* Suspense Duration */}
      <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold uppercase">
            <Timer className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            Suspense Duration
          </h2>
          <span className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
            {slot.suspenseDurationSec}s
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {SUSPENSE_DURATION_PRESETS.map((preset) => {
            const active = slot.suspenseDurationSec === preset.seconds
            return (
              <button
                key={preset.seconds}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSuspenseDuration(preset.seconds)}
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

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            aria-label="Decrease suspense duration"
            disabled={slot.suspenseDurationSec <= MIN_SUSPENSE_DURATION_SEC}
            onClick={() => onChangeSuspenseDuration(slot.suspenseDurationSec - 1)}
            className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <label htmlFor="picker-suspense-slider" className="sr-only">
            Suspense Duration (seconds)
          </label>
          <input
            id="picker-suspense-slider"
            type="range"
            min={MIN_SUSPENSE_DURATION_SEC}
            max={MAX_SUSPENSE_DURATION_SEC}
            step={1}
            value={slot.suspenseDurationSec}
            onChange={(e) => onChangeSuspenseDuration(Number(e.target.value))}
            className="min-h-11 flex-1 cursor-pointer accent-[#2563EB]"
          />

          <button
            type="button"
            aria-label="Increase suspense duration"
            disabled={slot.suspenseDurationSec >= MAX_SUSPENSE_DURATION_SEC}
            onClick={() => onChangeSuspenseDuration(slot.suspenseDurationSec + 1)}
            className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Pool & Benching */}
      <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
        <div className="flex items-center justify-between border-b-2 border-[#111111]/15 pb-2">
          <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#2563EB] uppercase">
            Up Next · Round {slot.roundNumber} ({pool.remaining.length})
          </h3>
          <span className="text-[11px] font-semibold text-neutral-500">
            Click chip to bench
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {visibleRemaining.map((s) => {
            const late = getStudentStatus(activeClass, s.id) === 'late'
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onToggleStudentExcluded(s.id)}
                aria-label={`Bench ${s.name}`}
                title={`Temporarily bench ${s.name} (stepped out)`}
                className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold hover:border-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <DoodleAvatar avatar={s.avatar} size={20} />
                <span>{s.name}</span>
                {late && (
                  <Clock
                    className="h-3.5 w-3.5 text-[#C2410C]"
                    aria-label="Late (eligible)"
                  />
                )}
                <UserMinus
                  className="h-3.5 w-3.5 text-neutral-500 group-hover:text-[#DC2626]"
                  aria-hidden="true"
                />
              </button>
            )
          })}
          {pool.remaining.length === 0 && (
            <p className="text-xs font-semibold text-neutral-600">
              Round complete! Next pick auto-starts Round{' '}
              {slot.roundNumber + 1}.
            </p>
          )}
        </div>

        {poolExpanded && (
          <>
            {/* Picked This Round */}
            <div className="mt-4 border-t-2 border-[#111111]/15 pt-3">
              <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#16A34A] uppercase">
                Picked This Round ({pool.pickedInRound.length})
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {pool.pickedInRound.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onReturnStudentToPool(s.id)}
                    aria-label={`Return ${s.name} to pool`}
                    title={`Return ${s.name} to remaining pool`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#F0FDF4] px-2.5 py-1 text-xs font-bold text-[#166534] hover:bg-white"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{s.name}</span>
                    <span className="ml-0.5 text-xs opacity-75" aria-hidden="true">
                      ↺
                    </span>
                  </button>
                ))}
                {pool.pickedInRound.length === 0 && (
                  <span className="text-xs text-neutral-500">
                    Nobody picked yet.
                  </span>
                )}
              </div>
            </div>

            {/* Absent & Benched */}
            {(pool.absent.length > 0 || pool.excluded.length > 0) && (
              <div className="mt-4 border-t-2 border-[#111111]/15 pt-3">
                <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#DC2626] uppercase">
                  Skipped ({pool.absent.length} Absent · {pool.excluded.length}{' '}
                  Benched)
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pool.absent.map((s) => (
                    <span
                      key={s.id}
                      className="bg-absent-hatch inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-[#DC2626] px-2.5 py-1 text-xs font-bold text-[#DC2626] line-through"
                    >
                      {s.name} (Absent)
                    </span>
                  ))}
                  {pool.excluded.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onToggleStudentExcluded(s.id)}
                      aria-label={`Un-bench ${s.name}`}
                      title={`Put ${s.name} back into eligible pool`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold text-neutral-700 hover:bg-[#EFF6FF]"
                    >
                      <UserPlus
                        className="h-3.5 w-3.5 text-[#2563EB]"
                        aria-hidden="true"
                      />
                      {s.name} (Benched)
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#111111]/15 pt-2.5">
          {!poolExpanded && (
            <span className="font-mono-num text-xs font-bold text-neutral-700">
              {pool.pickedInRound.length} picked · {skippedCount} skipped
            </span>
          )}
          {(canExpand || poolExpanded) && (
            <button
              type="button"
              aria-expanded={poolExpanded}
              onClick={() => setPoolExpanded((prev) => !prev)}
              className={`tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                poolExpanded ? 'ml-auto' : ''
              }`}
            >
              {poolExpanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Show all ({totalPoolCount})
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Session Pick Log */}
      <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
        <h3 className="flex items-center gap-1.5 font-mono-num text-xs font-extrabold tracking-wider text-neutral-700 uppercase">
          <History className="h-4 w-4" aria-hidden="true" />
          Session Pick Log ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="mt-2 text-xs text-neutral-500">
            Picks appear here as you run spins.
          </p>
        ) : (
          <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {history.slice(0, 12).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-md border border-[#111111]/25 bg-[#F7F5EE] px-2.5 py-1.5 text-xs"
              >
                <span className="font-bold">
                  {item.studentName}{' '}
                  <span className="font-normal text-neutral-500">
                    via {getModeDef(item.mode).shortName}
                  </span>
                </span>
                <span className="font-mono-num font-extrabold">
                  {item.outcome === 'nailed' && (
                    <span className="text-[#16A34A]">+2 Nailed it</span>
                  )}
                  {item.outcome === 'good' && (
                    <span className="text-[#2563EB]">+1 Good try</span>
                  )}
                  {item.outcome === 'skip' && (
                    <span className="text-neutral-600">Skip</span>
                  )}
                  {item.outcome === 'pending' && (
                    <span className="text-[#C2410C]">Waiting…</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
