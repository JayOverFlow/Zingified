import { CheckCircle2, FastForward, RotateCw, Sparkles, ThumbsUp } from 'lucide-react'
import { DoodleAvatar } from './DoodleAvatar'
import type { Student } from './pickerData'

interface OutcomePanelProps {
  winner: Student
  outcomeRecorded: 'nailed' | 'good' | 'skip' | null
  skipCountsAsPicked: boolean
  compact?: boolean
  onRecord: (outcome: 'nailed' | 'good' | 'skip') => void
  onPickAgain: () => void
}

// Post-reveal Point buttons (exact Issue #7 specification):
// "Nailed it +2" / "Good try +1" / "Skip" — manual only, never negative, never automatic.
// Student's cumulative Points are intentionally hidden here (Leaderboard only).
export function OutcomePanel({
  winner,
  outcomeRecorded,
  skipCountsAsPicked,
  compact = false,
  onRecord,
  onPickAgain,
}: OutcomePanelProps) {

  return (
    <div
      className={`animate-winner-pop rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF] shadow-[3px_3px_0_#111111]">
            <DoodleAvatar
              avatar={winner.avatar}
              size={compact ? 64 : 84}
              bg="#EFF6FF"
              accent="#2563EB"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-xs font-extrabold tracking-wider text-[#60A5FA] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Selected Student
            </div>
            <h2
              className={`mt-1 leading-none font-bold tracking-tight text-[#111111] ${
                compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {winner.name}
            </h2>
            {outcomeRecorded && (
              <p className="mt-1.5 font-mono-num text-sm font-bold">
                <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#EFF6FF] px-2 py-0.5 text-xs font-extrabold text-[#2563EB]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {outcomeRecorded === 'nailed'
                    ? 'Awarded +2'
                    : outcomeRecorded === 'good'
                      ? 'Awarded +1'
                      : skipCountsAsPicked
                        ? 'Skipped (marked picked)'
                        : 'Skipped (returned to pool)'}
                </span>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onPickAgain}
          className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#111111] px-5 text-base font-bold text-white shadow-[4px_4px_0_#2563EB] hover:bg-neutral-800 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <RotateCw className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
          Pick Next
          <kbd className="ml-1 rounded border border-white/30 bg-white/10 px-1.5 py-0.5 font-mono-num text-xs text-[#60A5FA]">
            Space
          </kbd>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onRecord('nailed')}
          disabled={outcomeRecorded !== null}
          className={`tactile-press flex min-h-14 items-center justify-between rounded-lg border-[3px] border-[#111111] px-4 py-3 text-left font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
            outcomeRecorded === 'nailed'
              ? 'bg-[#16A34A] text-white'
              : outcomeRecorded !== null
                ? 'bg-neutral-100 text-neutral-400 opacity-60 shadow-none'
                : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
          }`}
        >
          <span className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            Nailed it
          </span>
          <span className="flex items-center gap-1.5 font-mono-num text-lg font-extrabold">
            +2
            <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 text-xs">
              2
            </kbd>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onRecord('good')}
          disabled={outcomeRecorded !== null}
          className={`tactile-press flex min-h-14 items-center justify-between rounded-lg border-[3px] border-[#111111] px-4 py-3 text-left font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
            outcomeRecorded === 'good'
              ? 'bg-[#2563EB] text-white'
              : outcomeRecorded !== null
                ? 'bg-neutral-100 text-neutral-400 opacity-60 shadow-none'
                : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
          }`}
        >
          <span className="flex items-center gap-2 text-lg">
            <ThumbsUp className="h-5 w-5" aria-hidden="true" />
            Good try
          </span>
          <span className="flex items-center gap-1.5 font-mono-num text-lg font-extrabold">
            +1
            <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 text-xs">
              1
            </kbd>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onRecord('skip')}
          disabled={outcomeRecorded !== null}
          className={`tactile-press flex min-h-14 items-center justify-between rounded-lg border-[3px] border-[#111111] px-4 py-3 text-left font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
            outcomeRecorded === 'skip'
              ? 'bg-[#111111] text-white'
              : outcomeRecorded !== null
                ? 'bg-neutral-100 text-neutral-400 opacity-60 shadow-none'
                : 'bg-[#F7F5EE] text-[#111111] hover:bg-white'
          }`}
        >
          <span className="flex items-center gap-2 text-lg">
            <FastForward className="h-5 w-5" aria-hidden="true" />
            Skip
          </span>
          <span className="flex items-center gap-1.5 font-mono-num text-sm font-extrabold">
            {skipCountsAsPicked ? 'Done' : 'Re-pool'}
            <kbd className="rounded border border-[#111111]/30 bg-white px-1.5 py-0.5 text-xs text-[#111111]">
              0
            </kbd>
          </span>
        </button>
      </div>
    </div>
  )
}
