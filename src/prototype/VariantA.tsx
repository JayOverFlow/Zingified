import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  Check,
  Clock,
  X,
  Plus,
  Play,
  Pencil,
  RotateCcw,
  ChevronLeft,
  CheckCircle2,
} from 'lucide-react'
import {
  AVATAR_OPTIONS,
  getAttendanceSummary,
  getStudentPoints,
  getStudentStatus,
  playTone,
  type AttendanceStatus,
  type RosterContext,
  type Student,
} from './rosterData'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'
import { StudentModal } from './StudentModal'

// Variant A — "Check-in Sticker Board"
// 2D sticker-card grid (tap whole card to cycle Present -> Late -> Absent),
// Absentees-Only toggle (2-state fast flag, Present quiet / Absent pops),
// and a native <dialog> Roll Call flashcard modal with keyboard shortcuts.
export function VariantA(ctx: RosterContext) {
  const { activeClass, date, muted, actions } = ctx
  const summary = getAttendanceSummary(activeClass, date)

  const [absenteesOnly, setAbsenteesOnly] = useState(false)
  const [rollCallOpen, setRollCallOpen] = useState(false)
  const [rollIndex, setRollIndex] = useState(0)
  const [rollDone, setRollDone] = useState(false)

  const [modalState, setModalState] = useState<{
    open: boolean
    mode: 'add' | 'edit'
    student: Student | null
  }>({ open: false, mode: 'add', student: null })

  const students = activeClass.students
  const currentRollStudent = students[rollIndex] ?? null

  const startRollCall = () => {
    setRollIndex(0)
    setRollDone(students.length === 0)
    setRollCallOpen(true)
    playTone('tap', muted)
  }

  const handleRollChoice = (status: AttendanceStatus) => {
    if (!currentRollStudent) return
    actions.setStatus(currentRollStudent.id, status)
    if (rollIndex + 1 >= students.length) {
      setRollDone(true)
      playTone('complete', muted)
    } else {
      setRollIndex((i) => i + 1)
    }
  }

  // Roll Call keyboard controls (active only while Roll Call modal is open)
  useEffect(() => {
    if (!rollCallOpen || rollDone) return
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === 'p' || e.code === 'Space') {
        e.preventDefault()
        handleRollChoice('present')
      } else if (key === 'l' && !absenteesOnly) {
        e.preventDefault()
        handleRollChoice('late')
      } else if (key === 'a') {
        e.preventDefault()
        handleRollChoice('absent')
      } else if (key === '1' && currentRollStudent) {
        e.preventDefault()
        actions.awardPoint(currentRollStudent.id, 'Roll Call +1')
      } else if ((e.key === 'Backspace' || key === 'b') && rollIndex > 0) {
        e.preventDefault()
        setRollIndex((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <AppShell
      ctx={ctx}
      variantNote="A · Sticker Board (Tap-to-Cycle + Roll Call Modal)"
      headerExtra={
        <button
          type="button"
          onClick={() => setModalState({ open: true, mode: 'add', student: null })}
          className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Student
        </button>
      }
    >
      {/* Hero Attendance Strip (Color-Block Card from Variant C/D) */}
      <section className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111]">
        <div
          className="absolute top-0 left-0 h-full w-3 border-r-[3px] border-[#111111] bg-[#2563EB]"
          aria-hidden="true"
        />
        <div className="flex flex-wrap items-center justify-between gap-4 pl-4">
          <div className="flex flex-wrap items-baseline gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
                Checked In Today
              </p>
              <p className="font-mono-num text-4xl font-extrabold tracking-tight sm:text-5xl">
                {summary.here}
                <span className="text-2xl text-neutral-500">/{summary.total}</span>
                <span className="ml-2.5 text-2xl font-bold tracking-normal uppercase">
                  Here
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                <Check className="h-4 w-4" aria-hidden="true" />
                {summary.present} Present
              </span>
              {!absenteesOnly && (
                <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#C2410C] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {summary.late} Late
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#DC2626] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                <X className="h-4 w-4" aria-hidden="true" />
                {summary.absent} Absent
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Absentees-Only Mode Switch */}
            <label
              htmlFor="va-absentees-only"
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5"
            >
              <span className="text-sm font-bold">Absentees-only</span>
              <span className="relative inline-flex items-center">
                <input
                  id="va-absentees-only"
                  type="checkbox"
                  role="switch"
                  checked={absenteesOnly}
                  onChange={() => {
                    setAbsenteesOnly((v) => !v)
                    playTone('tap', muted)
                  }}
                  className="peer sr-only"
                />
                <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111]" />
                <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] bg-[#60A5FA] transition-transform peer-checked:translate-x-5" />
              </span>
            </label>

            {(summary.absent > 0 || summary.late > 0) && (
              <button
                type="button"
                onClick={actions.markAllPresent}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                All Present
              </button>
            )}

            <button
              type="button"
              onClick={startRollCall}
              disabled={students.length === 0}
              className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Roll Call
            </button>
          </div>
        </div>

        <p className="mt-3 pl-4 text-xs font-semibold text-neutral-600">
          {absenteesOnly
            ? 'Absentees-only mode: everyone is Present by default. Tap only the Students who are away.'
            : 'Tap any Student sticker to cycle Present → Late → Absent. Tap +1 to award a Point without changing attendance.'}
        </p>
      </section>

      {/* 2D Sticker Card Grid */}
      <section aria-label="Student Check-in Board" className="mt-5">
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {students.map((student) => {
            const status = getStudentStatus(activeClass, date, student.id)
            const points = getStudentPoints(activeClass, student.id)
            const isAbsent = status === 'absent'
            const isLate = status === 'late'

            const cardVisual = absenteesOnly
              ? isAbsent
                ? 'border-[3px] border-dashed border-[#DC2626] bg-absent-hatch shadow-[4px_4px_0_#DC2626]'
                : 'border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]'
              : isAbsent
                ? 'border-[3px] border-dashed border-[#111111] bg-absent-hatch opacity-85'
                : isLate
                  ? 'border-[3px] border-[#111111] bg-[#FFF7ED] shadow-[4px_4px_0_#C2410C]'
                  : 'border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF]'

            return (
              <motion.div
                key={student.id}
                layout="position"
                className={`relative flex flex-col overflow-hidden rounded-xl transition ${cardVisual}`}
              >
                {/* Top utility strip: Edit on left, Points + Quick +1 on right */}
                <div className="flex items-center justify-between gap-1 px-2.5 pt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({ open: true, mode: 'edit', student })
                    }
                    aria-label={`Edit ${student.name}`}
                    title={`Edit ${student.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-sm font-extrabold"
                      aria-label={`${points} Points`}
                    >
                      {points}
                    </span>
                    <button
                      type="button"
                      onClick={() => actions.awardPoint(student.id, 'Sticker +1')}
                      aria-label={`Award 1 Point to ${student.name}`}
                      className="tactile-press flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      +1
                    </button>
                  </div>
                </div>

                {/* Whole-sticker tap target to cycle attendance */}
                <button
                  type="button"
                  onClick={() =>
                    actions.cycleStudentStatus(student.id, absenteesOnly)
                  }
                  aria-label={`${student.name}: ${status}. Activate to change status.`}
                  className="flex flex-1 flex-col items-center px-3 pt-2 pb-3 text-center"
                >
                  <div
                    className={`overflow-hidden rounded-full border-2 border-[#111111] bg-white ${
                      isAbsent ? 'grayscale opacity-75' : ''
                    }`}
                  >
                    <DoodleAvatar
                      avatar={student.avatar}
                      size={74}
                      accent="#2563EB"
                    />
                  </div>
                  <span className="mt-2.5 line-clamp-1 text-lg font-bold tracking-tight sm:text-xl">
                    {student.name}
                  </span>
                </button>

                {/* Bottom Color-Blind-Safe Status Ribbon */}
                <button
                  type="button"
                  onClick={() =>
                    actions.cycleStudentStatus(student.id, absenteesOnly)
                  }
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`flex min-h-9 w-full items-center justify-center gap-1.5 border-t-2 border-[#111111] px-2 text-xs font-extrabold tracking-wider uppercase ${
                    isAbsent
                      ? 'bg-[#DC2626] text-white'
                      : isLate
                        ? 'bg-[#C2410C] text-white'
                        : absenteesOnly
                          ? 'bg-[#F7F5EE] text-neutral-700'
                          : 'bg-[#16A34A] text-white'
                  }`}
                >
                  {isAbsent ? (
                    <>
                      <X className="h-3.5 w-3.5" /> Absent
                    </>
                  ) : isLate ? (
                    <>
                      <Clock className="h-3.5 w-3.5" /> Late
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />{' '}
                      {absenteesOnly ? 'Here (Default)' : 'Present'}
                    </>
                  )}
                </button>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Native <dialog> Roll Call Modal */}
      <NativeDialog
        open={rollCallOpen}
        onClose={() => setRollCallOpen(false)}
        labelledBy="rollcall-modal-title"
      >
        <div className="w-[min(92vw,600px)] rounded-2xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[8px_8px_0_#111111]">
          <div className="flex items-center justify-between gap-3">
            <h1
              id="rollcall-modal-title"
              className="text-xl font-bold tracking-tight uppercase"
            >
              Roll Call · {activeClass.name}
            </h1>
            <button
              type="button"
              onClick={() => setRollCallOpen(false)}
              aria-label="Close Roll Call"
              className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {!rollDone && currentRollStudent ? (
            <div className="mt-4">
              {/* Progress bar */}
              <div className="flex items-center justify-between text-xs font-bold uppercase">
                <span className="font-mono-num">
                  Student {rollIndex + 1} of {students.length}
                </span>
                <span className="font-mono-num text-[#2563EB]">
                  {summary.here}/{summary.total} Here
                </span>
              </div>
              <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F7F5EE]">
                <div
                  className="h-full bg-[#2563EB] transition-[width] duration-150"
                  style={{ width: `${((rollIndex + 1) / students.length) * 100}%` }}
                />
              </div>

              {/* Giant Back-Row Flashcard */}
              <div className="mt-5 flex flex-col items-center rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] px-6 py-7 text-center">
                <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]">
                  <DoodleAvatar
                    avatar={currentRollStudent.avatar}
                    size={128}
                    accent="#2563EB"
                  />
                </div>
                <p className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                  {currentRollStudent.name}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="rounded-md border-2 border-[#111111] bg-white px-2.5 py-1 font-mono-num text-sm font-bold">
                    {getStudentPoints(activeClass, currentRollStudent.id)} pts
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      actions.awardPoint(currentRollStudent.id, 'Roll Call +1')
                    }
                    className="tactile-press inline-flex min-h-10 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    +1 <kbd className="ml-1 rounded bg-black/25 px-1 text-xs">1</kbd>
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div
                className={`mt-5 grid gap-3 ${
                  absenteesOnly ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                <button
                  type="button"
                  autoFocus
                  onClick={() => handleRollChoice('present')}
                  className="tactile-press flex min-h-14 flex-col items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#16A34A] px-3 py-2 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="flex items-center gap-1.5 text-lg font-extrabold">
                    <Check className="h-5 w-5" aria-hidden="true" /> Present
                  </span>
                  <kbd className="font-mono-num text-xs opacity-90">P / Space</kbd>
                </button>

                {!absenteesOnly && (
                  <button
                    type="button"
                    onClick={() => handleRollChoice('late')}
                    className="tactile-press flex min-h-14 flex-col items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#C2410C] px-3 py-2 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="flex items-center gap-1.5 text-lg font-extrabold">
                      <Clock className="h-5 w-5" aria-hidden="true" /> Late
                    </span>
                    <kbd className="font-mono-num text-xs opacity-90">L</kbd>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRollChoice('absent')}
                  className="tactile-press flex min-h-14 flex-col items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#DC2626] px-3 py-2 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="flex items-center gap-1.5 text-lg font-extrabold">
                    <X className="h-5 w-5" aria-hidden="true" /> Absent
                  </span>
                  <kbd className="font-mono-num text-xs opacity-90">A</kbd>
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  disabled={rollIndex === 0}
                  onClick={() => setRollIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex min-h-10 items-center gap-1 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous (Backspace)
                </button>
                <span className="text-xs font-semibold text-neutral-600">
                  Press Esc to exit anytime
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center rounded-xl border-[3px] border-[#111111] bg-[#EFF6FF] p-8 text-center">
              <CheckCircle2 className="h-14 w-14 text-[#16A34A]" aria-hidden="true" />
              <p className="mt-3 text-3xl font-bold">Roll Call Complete!</p>
              <p className="mt-1 font-mono-num text-xl font-extrabold">
                {summary.here}/{summary.total} Here · {summary.late} Late ·{' '}
                {summary.absent} Absent
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => setRollCallOpen(false)}
                className="tactile-press mt-6 min-h-12 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Back to Board
              </button>
            </div>
          )}
        </div>
      </NativeDialog>

      {/* Add / Edit / Delete Student Modal */}
      <StudentModal
        open={modalState.open}
        mode={modalState.mode}
        student={modalState.student}
        defaultAvatar={
          AVATAR_OPTIONS[students.length % AVATAR_OPTIONS.length].key
        }
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        onSave={(name, avatar) =>
          modalState.mode === 'add'
            ? actions.addStudent(name, avatar)
            : modalState.student
              ? actions.updateStudent(modalState.student.id, name, avatar)
              : null
        }
        onDelete={(id) => actions.deleteStudent(id)}
      />
    </AppShell>
  )
}
