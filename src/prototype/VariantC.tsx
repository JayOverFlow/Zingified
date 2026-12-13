import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  Check,
  Clock,
  X,
  Plus,
  Play,
  Pencil,
  Search,
  RotateCcw,
  ChevronLeft,
  Settings2,
  Presentation,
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
import { StudentModal } from './StudentModal'

// Variant C — "Exceptions-First Command Board"
// Mirrors Issue #5's exceptions-only model visually:
// - Clean "Classroom Mode" (zero edit clutter on projector) vs "Manage Roster Mode"
// - Quick-Flag command bar: type a Student's name + Enter to flag Absent in 2 seconds
// - Two-Zone Board: Zone 1 "Out / Late Today" Shelf on top, Zone 2 "Here Today" clean tiles below
// - Full-canvas Roll Call Stage (replaces workspace, NOT a modal) with an "Up Next" filmstrip
export function VariantC(ctx: RosterContext) {
  const { activeClass, date, muted, actions } = ctx
  const summary = getAttendanceSummary(activeClass, date)
  const students = activeClass.students

  const [manageMode, setManageMode] = useState(false)
  const [flagQuery, setFlagQuery] = useState('')
  const [rollStageOpen, setRollStageOpen] = useState(false)
  const [rollIndex, setRollIndex] = useState(0)
  const [rollDone, setRollDone] = useState(false)

  const [modalState, setModalState] = useState<{
    open: boolean
    mode: 'add' | 'edit'
    student: Student | null
  }>({ open: false, mode: 'add', student: null })

  const outOrLateStudents = students.filter(
    (s) => getStudentStatus(activeClass, date, s.id) !== 'present',
  )
  const hereStudents = students.filter(
    (s) => getStudentStatus(activeClass, date, s.id) === 'present',
  )

  const queryTrimmed = flagQuery.trim().toLowerCase()
  const matchedHere = queryTrimmed
    ? hereStudents.filter((s) => s.name.toLowerCase().includes(queryTrimmed))
    : hereStudents

  const handleQuickFlagSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!queryTrimmed) return
    const firstMatch = matchedHere[0]
    if (firstMatch) {
      actions.setStatus(firstMatch.id, 'absent')
      setFlagQuery('')
    }
  }

  const startRollStage = () => {
    setRollIndex(0)
    setRollDone(students.length === 0)
    setRollStageOpen(true)
    playTone('tap', muted)
  }

  const currentRollStudent = students[rollIndex] ?? null
  const upNextStudents = students.slice(rollIndex + 1, rollIndex + 6)

  const handleStageChoice = (status: AttendanceStatus) => {
    if (!currentRollStudent) return
    actions.setStatus(currentRollStudent.id, status)
    if (rollIndex + 1 >= students.length) {
      setRollDone(true)
      playTone('complete', muted)
    } else {
      setRollIndex((i) => i + 1)
    }
  }

  // Full-stage Roll Call keyboard controls
  useEffect(() => {
    if (!rollStageOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRollStageOpen(false)
        return
      }
      if (rollDone) return
      const key = e.key.toLowerCase()
      if (key === 'p' || e.code === 'Space') {
        e.preventDefault()
        handleStageChoice('present')
      } else if (key === 'l') {
        e.preventDefault()
        handleStageChoice('late')
      } else if (key === 'a') {
        e.preventDefault()
        handleStageChoice('absent')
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
      variantNote="C · Exceptions-First Board (Classroom vs Manage + Full-Stage Roll Call)"
      headerExtra={
        <div
          className="inline-flex rounded-md border-[3px] border-[#111111] bg-white p-0.5 text-[#111111] shadow-[3px_3px_0_#111111]"
          role="group"
          aria-label="Workspace mode"
        >
          <button
            type="button"
            onClick={() => {
              setManageMode(false)
              setRollStageOpen(false)
            }}
            aria-pressed={!manageMode}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded px-3 text-xs font-extrabold uppercase ${
              !manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111]'
            }`}
          >
            <Presentation className="h-4 w-4" aria-hidden="true" />
            Classroom
          </button>
          <button
            type="button"
            onClick={() => {
              setManageMode(true)
              setRollStageOpen(false)
            }}
            aria-pressed={manageMode}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded px-3 text-xs font-extrabold uppercase ${
              manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111]'
            }`}
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            Manage Roster
          </button>
        </div>
      }
    >
      {/* FULL-CANVAS ROLL CALL STAGE */}
      {rollStageOpen ? (
        <section
          aria-label="Full-stage Roll Call"
          data-lock-switcher="true"
          className="rounded-2xl border-[3px] border-[#111111] bg-white p-6 shadow-[6px_6px_0_#111111]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] pb-4">
            <div className="flex items-center gap-3">
              <span className="rounded-md border-2 border-[#111111] bg-[#111111] px-3 py-1 font-mono-num text-sm font-extrabold text-[#60A5FA] uppercase">
                Roll Call Stage
              </span>
              {!rollDone && (
                <span className="font-mono-num text-lg font-extrabold">
                  {rollIndex + 1} / {students.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setRollStageOpen(false)}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Exit Stage (Esc)
            </button>
          </div>

          {!rollDone && currentRollStudent ? (
            <div className="mt-6 flex flex-col items-center">
              {/* Projector Hero Card */}
              <div className="flex w-full max-w-2xl flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-[#F7F5EE] px-8 py-9 text-center shadow-[6px_6px_0_#111111]">
                <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#2563EB]">
                  <DoodleAvatar
                    avatar={currentRollStudent.avatar}
                    size={140}
                    accent="#2563EB"
                  />
                </div>

                <h2 className="mt-5 text-5xl font-bold tracking-tight sm:text-6xl">
                  {currentRollStudent.name}
                </h2>

                <div className="mt-4 flex items-center gap-3">
                  <span className="rounded-md border-2 border-[#111111] bg-white px-3 py-1 font-mono-num text-base font-extrabold">
                    {getStudentPoints(activeClass, currentRollStudent.id)} Points
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      actions.awardPoint(currentRollStudent.id, 'Roll Call +1')
                    }
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    +1 Point <kbd className="rounded bg-black/25 px-1.5 text-xs">1</kbd>
                  </button>
                </div>

                {/* Big Arcade Action Keys */}
                <div className="mt-7 grid w-full grid-cols-3 gap-3.5">
                  <button
                    type="button"
                    autoFocus
                    onClick={() => handleStageChoice('present')}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#16A34A] px-4 py-3 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="flex items-center gap-2 text-xl font-extrabold">
                      <Check className="h-6 w-6" aria-hidden="true" /> Present
                    </span>
                    <kbd className="font-mono-num text-xs opacity-90">P or Space</kbd>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStageChoice('late')}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#C2410C] px-4 py-3 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="flex items-center gap-2 text-xl font-extrabold">
                      <Clock className="h-6 w-6" aria-hidden="true" /> Late
                    </span>
                    <kbd className="font-mono-num text-xs opacity-90">L</kbd>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStageChoice('absent')}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#DC2626] px-4 py-3 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="flex items-center gap-2 text-xl font-extrabold">
                      <X className="h-6 w-6" aria-hidden="true" /> Absent
                    </span>
                    <kbd className="font-mono-num text-xs opacity-90">A</kbd>
                  </button>
                </div>

                <div className="mt-4 flex w-full items-center justify-between">
                  <button
                    type="button"
                    disabled={rollIndex === 0}
                    onClick={() => setRollIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex min-h-10 items-center gap-1 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous (Backspace)
                  </button>
                  <span className="font-mono-num text-sm font-bold text-neutral-600">
                    {summary.here}/{summary.total} Here so far
                  </span>
                </div>
              </div>

              {/* "Up Next" Classroom Filmstrip */}
              {upNextStudents.length > 0 && (
                <div className="mt-6 w-full max-w-2xl">
                  <p className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
                    Up Next
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {upNextStudents.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-col items-center rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-2.5 text-center"
                      >
                        <div className="overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                          <DoodleAvatar avatar={s.avatar} size={44} accent="#2563EB" />
                        </div>
                        <span className="mt-1.5 line-clamp-1 text-xs font-bold">
                          {s.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="my-8 flex flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-[#EFF6FF] p-10 text-center">
              <CheckCircle2 className="h-16 w-16 text-[#16A34A]" aria-hidden="true" />
              <h2 className="mt-3 text-4xl font-bold">All Checked In!</h2>
              <p className="mt-2 font-mono-num text-2xl font-extrabold">
                {summary.here}/{summary.total} Here · {summary.late} Late ·{' '}
                {summary.absent} Absent
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => setRollStageOpen(false)}
                className="tactile-press mt-6 min-h-12 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Return to Command Board
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-5">
          {/* Top Command Strip */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
            {!manageMode ? (
              <form
                onSubmit={handleQuickFlagSubmit}
                className="flex min-w-[260px] flex-1 flex-wrap items-center gap-2.5"
              >
                <div className="relative flex-1 min-w-[220px]">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-neutral-500"
                    aria-hidden="true"
                  />
                  <label htmlFor="vc-quick-flag" className="sr-only">
                    Quick flag a Student absent
                  </label>
                  <input
                    id="vc-quick-flag"
                    type="search"
                    value={flagQuery}
                    onChange={(e) => setFlagQuery(e.target.value)}
                    placeholder="Type a name + Enter to flag Absent right away…"
                    className="min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-11 text-base font-semibold"
                  />
                </div>
                {queryTrimmed && matchedHere[0] && (
                  <button
                    type="submit"
                    className="tactile-press min-h-12 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111]"
                  >
                    Flag {matchedHere[0].name.split(' ')[0]} Absent (↵)
                  </button>
                )}
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md border-2 border-[#111111] bg-[#111111] px-3 py-1.5 text-xs font-extrabold text-[#60A5FA] uppercase">
                  Manage Roster Mode
                </span>
                <p className="text-sm font-semibold text-neutral-700">
                  Add, rename, swap avatars, or remove Students. Switch back to Classroom when projecting.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {manageMode ? (
                <button
                  type="button"
                  onClick={() =>
                    setModalState({ open: true, mode: 'add', student: null })
                  }
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Add Student
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRollStage}
                  disabled={students.length === 0}
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Full-Stage Roll Call
                </button>
              )}
            </div>
          </section>

          {/* ZONE 1: Exceptions Shelf (Out / Late Today) */}
          <section
            aria-label="Out or Late Today"
            className={`rounded-xl border-[3px] border-[#111111] p-5 shadow-[5px_5px_0_#111111] ${
              outOrLateStudents.length === 0 ? 'bg-[#F0FDF4]' : 'bg-white'
            }`}
          >
            {outOrLateStudents.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#16A34A] text-white">
                    <Check className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#16A34A]">
                      All {students.length} Students Present Today
                    </h2>
                    <p className="text-xs font-semibold text-neutral-700">
                      Exceptions-only mode: tap any Student below only if they are Absent or Late.
                    </p>
                  </div>
                </div>
                <span className="font-mono-num text-3xl font-extrabold text-[#16A34A]">
                  {summary.here}/{summary.total}
                </span>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-extrabold tracking-tight uppercase">
                      Out &amp; Late Today
                    </h2>
                    <span className="rounded-md border-2 border-[#111111] bg-[#DC2626] px-2.5 py-0.5 font-mono-num text-sm font-extrabold text-white">
                      {summary.absent} Absent
                    </span>
                    <span className="rounded-md border-2 border-[#111111] bg-[#C2410C] px-2.5 py-0.5 font-mono-num text-sm font-extrabold text-white">
                      {summary.late} Late
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={actions.markAllPresent}
                    className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-bold shadow-[2px_2px_0_#111111]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset All to Present
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {outOrLateStudents.map((student) => {
                    const st = getStudentStatus(activeClass, date, student.id)
                    const isAbsent = st === 'absent'
                    return (
                      <motion.div
                        key={student.id}
                        layout="position"
                        className={`flex items-center justify-between gap-3 rounded-lg border-2 border-[#111111] p-3 ${
                          isAbsent
                            ? 'border-dashed bg-absent-hatch'
                            : 'bg-[#FFF7ED] shadow-[3px_3px_0_#C2410C]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                            <DoodleAvatar
                              avatar={student.avatar}
                              size={46}
                              accent="#2563EB"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-lg font-bold">{student.name}</p>
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-extrabold text-white uppercase ${
                                isAbsent ? 'bg-[#DC2626]' : 'bg-[#C2410C]'
                              }`}
                            >
                              {isAbsent ? (
                                <X className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Clock className="h-3 w-3" aria-hidden="true" />
                              )}
                              {st}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isAbsent && (
                            <button
                              type="button"
                              onClick={() => actions.setStatus(student.id, 'late')}
                              className="min-h-10 rounded-md border-2 border-[#111111] bg-white px-2.5 text-xs font-bold text-[#C2410C] hover:bg-[#C2410C] hover:text-white"
                            >
                              Arrived Late
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => actions.setStatus(student.id, 'present')}
                            className="min-h-10 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 text-xs font-extrabold text-white shadow-[2px_2px_0_#111111]"
                          >
                            Present ✓
                          </button>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* ZONE 2: Clean "Here Today" Projector Tile Grid */}
          <section aria-label="Here Today">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold tracking-tight uppercase">
                Here Today ({matchedHere.length}
                {queryTrimmed ? ` matching "${flagQuery}"` : ''})
              </h2>
              <span className="text-xs font-semibold text-neutral-600">
                {manageMode
                  ? 'Click Edit on any tile to rename, swap avatar, or delete.'
                  : 'Click a Student to mark Absent (or use Late). Click +1 for a quick Point.'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {manageMode && (
                <button
                  type="button"
                  onClick={() =>
                    setModalState({ open: true, mode: 'add', student: null })
                  }
                  className="tactile-press flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#2563EB] bg-[#EFF6FF] p-4 text-[#2563EB] hover:bg-white"
                >
                  <Plus className="h-8 w-8" aria-hidden="true" />
                  <span className="text-base font-extrabold uppercase">Add Student</span>
                </button>
              )}

              {matchedHere.map((student) => {
                const points = getStudentPoints(activeClass, student.id)
                return (
                  <motion.div
                    key={student.id}
                    layout="position"
                    className="flex flex-col justify-between rounded-xl border-2 border-[#111111] bg-white p-3.5 shadow-[3px_3px_0_#111111] transition hover:bg-[#EFF6FF]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                        <DoodleAvatar
                          avatar={student.avatar}
                          size={52}
                          accent="#2563EB"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold leading-tight">
                          {student.name}
                        </p>
                        <span className="mt-1 inline-block font-mono-num text-xs font-bold text-neutral-600">
                          {points} pts
                        </span>
                      </div>
                    </div>

                    {manageMode ? (
                      <div className="mt-3 flex items-center justify-end border-t border-neutral-200 pt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setModalState({ open: true, mode: 'edit', student })
                          }
                          className="tactile-press inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-xs font-extrabold hover:bg-[#111111] hover:text-[#60A5FA]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit / Delete
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-neutral-200 pt-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => actions.setStatus(student.id, 'absent')}
                            className="min-h-10 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-bold text-[#111111] hover:bg-[#DC2626] hover:text-white"
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.setStatus(student.id, 'late')}
                            className="min-h-10 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 text-xs font-bold text-[#111111] hover:bg-[#C2410C] hover:text-white"
                          >
                            Late
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => actions.awardPoint(student.id, 'Quick +1')}
                          aria-label={`Award 1 Point to ${student.name}`}
                          className="tactile-press flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                        >
                          +1
                        </button>
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </section>
        </div>
      )}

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
