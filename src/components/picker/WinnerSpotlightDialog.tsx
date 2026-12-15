import { useEffect, useRef } from 'react'
import {
  CheckCircle2,
  FastForward,
  RotateCcw,
  RotateCw,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react'
import { motion } from 'motion/react'
import type { PickOutcome } from '../../model/picker'
import type { PointAward, Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { NativeDialog } from '../NativeDialog'

interface WinnerSpotlightDialogProps {
  open: boolean
  winner: Student | null
  outcomeRecorded: PickOutcome | null
  skipCountsAsPicked: boolean
  latestAward: PointAward | null
  onUndoLastPoint: () => void
  onRecordOutcome: (outcome: PickOutcome) => void
  onPickNext: () => void
  onClose: () => void
}

export function WinnerSpotlightDialog({
  open,
  winner,
  outcomeRecorded,
  skipCountsAsPicked,
  latestAward,
  onUndoLastPoint,
  onRecordOutcome,
  onPickNext,
  onClose,
}: WinnerSpotlightDialogProps) {
  const pickNextRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open && outcomeRecorded !== null) {
      pickNextRef.current?.focus()
    }
  }, [open, outcomeRecorded])

  return (
    <NativeDialog
      open={open && winner !== null}
      onClose={onClose}
      labelledBy="picker-winner-title"
    >
      {winner && (
        <div data-picker-spotlight="true" className="w-[min(92vw,640px)]">
          <div className="mb-2 flex items-center justify-end gap-2">
            {latestAward && (
              <button
                type="button"
                onClick={onUndoLastPoint}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Undo +{latestAward.amount}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close winner spotlight"
              className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-[3px] border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <h2 id="picker-winner-title" className="sr-only">
            Selected Student: {winner.name}
          </h2>

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[6px_6px_0_#111111] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF] shadow-[3px_3px_0_#111111]">
                  <DoodleAvatar
                    avatar={winner.avatar}
                    size={84}
                    bg="#EFF6FF"
                    accent="#2563EB"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-xs font-extrabold tracking-wider text-[#60A5FA] uppercase">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Selected Student
                  </div>
                  <h3 className="mt-1.5 text-3xl leading-none font-bold tracking-tight text-[#111111] sm:text-5xl">
                    {winner.name}
                  </h3>
                  {outcomeRecorded && (
                    <p className="mt-2 font-mono-num text-sm font-bold">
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
                ref={pickNextRef}
                type="button"
                autoFocus
                data-pick-next="true"
                onClick={onPickNext}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#111111] px-5 text-base font-bold text-white shadow-[4px_4px_0_#2563EB] hover:bg-neutral-800 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCw className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
                Pick Next
                <kbd className="ml-1 rounded border border-white/30 bg-white/10 px-1.5 py-0.5 font-mono-num text-xs text-[#60A5FA]">
                  Space
                </kbd>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onRecordOutcome('nailed')}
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
                <span className="font-mono-num text-lg font-extrabold">+2</span>
              </button>

              <button
                type="button"
                onClick={() => onRecordOutcome('good')}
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
                <span className="font-mono-num text-lg font-extrabold">+1</span>
              </button>

              <button
                type="button"
                onClick={() => onRecordOutcome('skip')}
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
                <span className="font-mono-num text-sm font-extrabold">
                  {skipCountsAsPicked ? 'Done' : 'Re-pool'}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </NativeDialog>
  )
}
