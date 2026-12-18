import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, CheckCircle2, ChevronLeft, Clock, X } from 'lucide-react'
import type { AttendanceStatus, Student } from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface RollCallDialogProps {
  open: boolean
  className: string
  students: Student[]
  absenteesOnly: boolean
  hidePoints: boolean
  summary: { here: number; total: number; late: number; absent: number }
  getPoints: (studentId: string) => number
  onClose: () => void
  onSetAttendance: (studentId: string, status: AttendanceStatus) => void
  onAwardPoint: (studentId: string) => void
}

export function RollCallDialog({
  open,
  className,
  students,
  absenteesOnly,
  hidePoints,
  summary,
  getPoints,
  onClose,
  onSetAttendance,
  onAwardPoint,
}: RollCallDialogProps) {
  const [rollIndex, setRollIndex] = useState(0)
  const [rollDone, setRollDone] = useState(false)
  const presentButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    setRollIndex(0)
    setRollDone(students.length === 0)
  }, [open, students.length])

  useEffect(() => {
    if (!open || rollDone) return
    presentButtonRef.current?.focus()
  }, [open, rollDone, rollIndex])

  const currentStudent = students[rollIndex] ?? null

  const handleChoice = useCallback(
    (status: AttendanceStatus) => {
      if (!currentStudent) return
      onSetAttendance(currentStudent.id, status)
      if (rollIndex + 1 >= students.length) {
        setRollDone(true)
      } else {
        setRollIndex((i) => i + 1)
      }
    },
    [currentStudent, onSetAttendance, rollIndex, students.length],
  )

  useEffect(() => {
    if (!open || rollDone || !currentStudent) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      // Let focused controls other than Present handle Space natively
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select, textarea') &&
        !e.target.hasAttribute('data-roll-present')
      ) {
        return
      }
      e.preventDefault()
      handleChoice('present')
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, rollDone, currentStudent, handleChoice])

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="rollcall-dialog-title">
      <DialogFrame
        titleId="rollcall-dialog-title"
        title={`Roll Call · ${className}`}
        onClose={onClose}
        widthClass="w-[min(92vw,600px)]"
      >
        {!rollDone && currentStudent ? (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-bold uppercase">
              <span className="font-mono-num">
                Student {rollIndex + 1} of {students.length}
              </span>
              <span className="font-mono-num text-[#2563EB]">
                {summary.here}/{summary.total} Here
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Roll Call progress"
              aria-valuenow={rollIndex + 1}
              aria-valuemin={1}
              aria-valuemax={students.length}
              className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F7F5EE]"
            >
              <div
                className="h-full bg-[#2563EB] transition-[width] duration-150"
                style={{
                  width: `${((rollIndex + 1) / students.length) * 100}%`,
                }}
              />
            </div>

            <div className="mt-5 flex flex-col items-center rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] px-6 py-7 text-center">
              <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]">
                <DoodleAvatar
                  avatar={currentStudent.avatar}
                  size={128}
                  accent="#2563EB"
                />
              </div>
              <p className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                {currentStudent.name}
              </p>
              <div className="mt-3 flex items-center gap-2">
                {!hidePoints && (
                  <span className="rounded-md border-2 border-[#111111] bg-white px-2.5 py-1 font-mono-num text-sm font-bold">
                    {getPoints(currentStudent.id)} pts
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onAwardPoint(currentStudent.id)}
                  className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 font-mono-num text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  +1 Point
                </button>
              </div>
            </div>

            <div
              className={`mt-5 grid gap-3 ${
                absenteesOnly ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              <button
                ref={presentButtonRef}
                type="button"
                autoFocus
                data-roll-present="true"
                onClick={() => handleChoice('present')}
                className="tactile-press flex min-h-14 flex-col items-center justify-center rounded-md border-2 border-[#111111] bg-[#16A34A] px-3 py-2 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <span className="flex items-center gap-1.5 text-lg font-extrabold">
                  <Check className="h-5 w-5" aria-hidden="true" /> Present
                </span>
                <kbd className="font-mono-num text-xs opacity-90">Space</kbd>
              </button>

              {!absenteesOnly && (
                <button
                  type="button"
                  onClick={() => handleChoice('late')}
                  className="tactile-press flex min-h-14 items-center justify-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#C2410C] px-3 py-2 text-lg font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Clock className="h-5 w-5" aria-hidden="true" /> Late
                </button>
              )}

              <button
                type="button"
                onClick={() => handleChoice('absent')}
                className="tactile-press flex min-h-14 items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-[#111111] bg-[#DC2626] bg-[repeating-linear-gradient(-45deg,transparent,transparent_6px,rgba(17,17,17,0.16)_6px,rgba(17,17,17,0.16)_12px)] px-3 py-2 text-lg font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <X className="h-5 w-5" aria-hidden="true" /> Absent
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                disabled={rollIndex === 0}
                onClick={() => setRollIndex((i) => Math.max(0, i - 1))}
                className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40 disabled:shadow-none"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-xs font-semibold text-neutral-600">
                Press Space for Present · Esc to exit
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center rounded-xl border-[3px] border-[#111111] bg-[#EFF6FF] p-8 text-center">
            <CheckCircle2
              className="h-14 w-14 text-[#16A34A]"
              aria-hidden="true"
            />
            <p className="mt-3 text-3xl font-bold">Roll Call Complete!</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold">
              {summary.here}/{summary.total} Here
              {!absenteesOnly ? ` · ${summary.late} Late` : ''} · {summary.absent} Absent
            </p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="tactile-press mt-6 min-h-12 rounded-md border-2 border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Back to Board
            </button>
          </div>
        )}
      </DialogFrame>
    </NativeDialog>
  )
}
