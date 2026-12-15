import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, RotateCcw, X } from 'lucide-react'
import {
  formatShortDate,
  getLeaderboardToolSlot,
  type RankedStudent,
} from '../model/leaderboard'
import type { Classroom } from '../model/types'
import { NativeDialog } from './NativeDialog'

interface TermResetDialogProps {
  open: boolean
  onClose: () => void
  activeClass: Classroom
  standings: RankedStudent[]
  totalClassPoints: number
  lastBackupAt: string | null
  onConfirmReset: (nextTermLabel: string) => void
  onExportBackup?: () => void | Promise<void>
}

export function TermResetDialog({
  open,
  onClose,
  activeClass,
  standings,
  totalClassPoints,
  lastBackupAt,
  onConfirmReset,
  onExportBackup,
}: TermResetDialogProps) {
  const slot = getLeaderboardToolSlot(activeClass)
  const [nextTerm, setNextTerm] = useState(slot.termLabel)
  const [exportedThisOpen, setExportedThisOpen] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) {
      setNextTerm(slot.termLabel)
      setExportedThisOpen(false)
      setStep(1)
    } else {
      setStep(1)
    }
  }, [open, slot.termLabel])

  useEffect(() => {
    if (open) {
      cancelRef.current?.focus()
    }
  }, [open, step])

  const leader = standings[0]

  const handleExport = async () => {
    if (!onExportBackup) return
    await onExportBackup()
    setExportedThisOpen(true)
  }

  const handleConfirm = () => {
    onConfirmReset(nextTerm.trim() || slot.termLabel)
    onClose()
  }

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      labelledBy="reset-board-title"
      lightDismiss={false}
      className="w-full max-w-lg"
    >
      <div className="rounded-xl border-[3px] border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
        <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#FEF2F2] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#DC2626] text-white">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1
                id="reset-board-title"
                className="text-xl font-bold tracking-tight text-[#111111]"
              >
                Reset {activeClass.name} Leaderboard?
              </h1>
              <p className="text-xs font-semibold text-neutral-700">
                {slot.termLabel} · Since {formatShortDate(slot.lastResetAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reset dialog"
            className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#F7F5EE]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

          <div className="space-y-4 p-5">
          {step === 2 ? (
            <div className="rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4 text-sm font-bold text-[#DC2626]">
              Permanently clear all {totalClassPoints} Points ({activeClass.pointAwards.length}{' '}
              award {activeClass.pointAwards.length === 1 ? 'entry' : 'entries'}) for{' '}
              {activeClass.name} and start &ldquo;{nextTerm.trim() || slot.termLabel}&rdquo;?
              This cannot be undone.
            </div>
          ) : (
            <>
          <div className="grid grid-cols-3 gap-2.5 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3 text-center">
            <div>
              <div className="font-mono-num text-2xl font-extrabold text-[#111111]">
                {totalClassPoints}
              </div>
              <div className="text-[11px] font-bold uppercase text-neutral-600">
                Points to Clear
              </div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-extrabold text-[#111111]">
                {activeClass.pointAwards.length}
              </div>
              <div className="text-[11px] font-bold uppercase text-neutral-600">
                Award Entries
              </div>
            </div>
            <div>
              <div className="truncate text-base font-extrabold text-[#2563EB]">
                {leader && leader.points > 0
                  ? leader.student.name.split(' ')[0]
                  : '—'}
              </div>
              <div className="text-[11px] font-bold uppercase text-neutral-600">
                Current #1
              </div>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-neutral-800">
            Resetting clears all <strong>Points</strong> for{' '}
            <strong>{activeClass.name}</strong> back to zero. Zingified does not
            keep a term archive — export a <strong>Backup</strong> first if you
            want a copy of this term&apos;s totals.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#111111] bg-[#EFF6FF] p-3.5">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold uppercase tracking-wide text-[#2563EB]">
                Recommended before term reset
              </div>
              <div className="text-xs font-medium text-neutral-700">
                {exportedThisOpen ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[#16A34A]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Backup saved (.zingified.json)
                  </span>
                ) : !onExportBackup ? (
                  'Backup export (.zingified.json) is wired in the Backup & Class File tool.'
                ) : lastBackupAt ? (
                  `Last Backup exported ${formatShortDate(lastBackupAt)}`
                ) : (
                  'Saves all Classes, Rosters, and current Points.'
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={!onExportBackup}
              onClick={handleExport}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Backup (.zingified.json)</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="next-term-label"
              className="mb-1 block text-xs font-bold uppercase tracking-wide text-neutral-700"
            >
              New Term / Reset Label (optional)
            </label>
            <input
              id="next-term-label"
              type="text"
              value={nextTerm}
              onChange={(e) => setNextTerm(e.target.value)}
              placeholder="e.g. Spring Term, Week 6"
              className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-sm font-semibold text-[#111111]"
            />
          </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t-[3px] border-[#111111] bg-[#F7F5EE] px-5 py-3.5">
          <button
            ref={cancelRef}
            type="button"
            autoFocus
            onClick={onClose}
            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-neutral-100 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Cancel
          </button>
          {step === 1 ? (
            <button
              key="reset-step-1"
              type="button"
              onClick={() => setStep(2)}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] hover:bg-[#B91C1C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Points to 0</span>
            </button>
          ) : (
            <button
              key="reset-step-2"
              type="button"
              onClick={handleConfirm}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] hover:bg-[#B91C1C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Confirm Reset Points</span>
            </button>
          )}
        </div>
      </div>
    </NativeDialog>
  )
}
