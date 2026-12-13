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
  Search,
  LayoutGrid,
  List,
  Presentation,
  Settings2,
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

type FilterMode = 'all' | 'exceptions' | 'present'
type SortMode = 'name' | 'status' | 'points'
type ViewMode = 'grid' | 'rows'

// Variant D — "Hybrid Winner (Proposed Spec)"
// Combines:
// - From A: Color-block Summary/Header card, Absentees-only switch, Sticker Grid view, Roll Call <dialog>
// - From B: Horizontal Roster Rows with direct P/L/A pills, Search bar, Filter & Sort controls
// - From C: Classroom vs Manage Roster mode switch (keeps Add/Edit/Delete clutter off the projector)
// - New: File-explorer style Grid / Rows view toggle; Roll Call retains ONLY Space (Present) + native Esc.
export function VariantD(ctx: RosterContext) {
  const { activeClass, date, muted, actions } = ctx
  const summary = getAttendanceSummary(activeClass, date)
  const students = activeClass.students

  const [manageMode, setManageMode] = useState(false)
  const [absenteesOnly, setAbsenteesOnly] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [sort, setSort] = useState<SortMode>('name')

  // Roll Call modal state
  const [rollCallOpen, setRollCallOpen] = useState(false)
  const [rollIndex, setRollIndex] = useState(0)
  const [rollDone, setRollDone] = useState(false)

  // Add / Edit / Delete modal state
  const [modalState, setModalState] = useState<{
    open: boolean
    mode: 'add' | 'edit'
    student: Student | null
  }>({ open: false, mode: 'add', student: null })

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

  // Roll Call keyboard shortcut: Space ONLY to mark Student as Present (P/L/A removed)
  useEffect(() => {
    if (!rollCallOpen || rollDone) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        handleRollChoice('present')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const statusOrder: Record<AttendanceStatus, number> = {
    absent: 0,
    late: 1,
    present: 2,
  }

  const exceptionCount = students.filter(
    (s) => getStudentStatus(activeClass, date, s.id) !== 'present',
  ).length

  const visibleStudents = students
    .filter((s) => {
      if (search.trim() && !s.name.toLowerCase().includes(search.trim().toLowerCase())) {
        return false
      }
      const st = getStudentStatus(activeClass, date, s.id)
      if (filter === 'exceptions') return st !== 'present'
      if (filter === 'present') return st === 'present'
      return true
    })
    .slice()
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'points') {
        return getStudentPoints(activeClass, b.id) - getStudentPoints(activeClass, a.id)
      }
      const sa = getStudentStatus(activeClass, date, a.id)
      const sb = getStudentStatus(activeClass, date, b.id)
      return statusOrder[sa] - statusOrder[sb] || a.name.localeCompare(b.name)
    })

  return (
    <AppShell
      ctx={ctx}
      variantNote="D · Hybrid Spec (A Summary/Roll Call + B Rows/Filter + C Modes + Grid/Rows Toggle)"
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
              playTone('tap', muted)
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
              playTone('tap', muted)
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
      {/* Hero Summary Card (from A) */}
      <section className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111]">
        <div
          className={`absolute top-0 left-0 h-full w-3 border-r-[3px] border-[#111111] ${
            manageMode ? 'bg-[#111111]' : 'bg-[#2563EB]'
          }`}
          aria-hidden="true"
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pl-4">
          <div className="flex flex-wrap items-baseline gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
                {manageMode ? 'Manage Roster Mode' : 'Checked In Today'}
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
              <>
                {/* Absentees-Only Switch (from A) */}
                <label
                  htmlFor="vd-absentees-only"
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5"
                >
                  <span className="text-sm font-bold">Absentees-only</span>
                  <span className="relative inline-flex items-center">
                    <input
                      id="vd-absentees-only"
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
              </>
            )}
          </div>
        </div>

        <p className="mt-3 pl-4 text-xs font-semibold text-neutral-600">
          {manageMode
            ? 'Add, rename, change avatars, or delete Students. Switch back to Classroom when projecting.'
            : absenteesOnly
              ? 'Absentees-only mode: everyone is Present by default. Mark only the Students who are away.'
              : viewMode === 'grid'
                ? 'Grid view: tap any Student sticker to cycle Present → Late → Absent, or tap +1 to award a Point.'
                : 'Rows view: click Present, Late, or Absent directly on any Student row, or tap +1 to award a Point.'}
        </p>
      </section>

      {/* Search, Filter, Sort (from B) + File-Explorer Grid/Rows View Switcher */}
      <section
        aria-label="Filter, sort, and view controls"
        className="mt-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <label htmlFor="vd-search" className="sr-only">
            Search Students
          </label>
          <input
            id="vd-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find Student…"
            className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white py-1.5 pr-3 pl-10 text-sm font-semibold shadow-[2px_2px_0_#111111]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter Pills */}
          <div
            className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5 shadow-[2px_2px_0_#111111]"
            role="group"
            aria-label="Filter Roster"
          >
            {(
              [
                ['all', `All (${students.length})`],
                [
                  'exceptions',
                  absenteesOnly
                    ? `Absent (${summary.absent})`
                    : `Out/Late (${exceptionCount})`,
                ],
                ['present', `Present (${summary.present})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`min-h-9 rounded px-3 text-xs font-bold ${
                  filter === key
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'text-[#111111] hover:bg-[#EFF6FF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort Select */}
          <label htmlFor="vd-sort" className="sr-only">
            Sort Students
          </label>
          <select
            id="vd-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            className="min-h-11 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[2px_2px_0_#111111]"
          >
            <option value="name">Sort: A–Z</option>
            <option value="status">Sort: Exceptions First</option>
            <option value="points">Sort: Most Points</option>
          </select>

          {/* File-Explorer Style Grid / Rows View Toggle */}
          <div
            className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5 shadow-[2px_2px_0_#111111]"
            role="group"
            aria-label="Student list view"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('grid')
                playTone('tap', muted)
              }}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
              title="Grid view (Sticker cards)"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs font-bold ${
                viewMode === 'grid'
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('rows')
                playTone('tap', muted)
              }}
              aria-pressed={viewMode === 'rows'}
              aria-label="Rows view"
              title="Rows view (Horizontal list)"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs font-bold ${
                viewMode === 'rows'
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              Rows
            </button>
          </div>
        </div>
      </section>

      {/* STUDENT LIST: Grid View (from A) OR Rows View (from B) */}
      <section aria-label="Roster" className="mt-4">
        {visibleStudents.length === 0 && !manageMode ? (
          <div className="rounded-xl border-2 border-dashed border-[#111111] bg-white p-10 text-center text-base font-bold text-neutral-600">
            No Students match this search or filter.
          </div>
        ) : viewMode === 'grid' ? (
          /* GRID VIEW (Sticker Cards from A) */
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {manageMode && (
              <button
                type="button"
                onClick={() =>
                  setModalState({ open: true, mode: 'add', student: null })
                }
                className="tactile-press flex min-h-[210px] flex-col items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#2563EB] bg-[#EFF6FF] p-4 text-[#2563EB] hover:bg-white"
              >
                <Plus className="h-9 w-9" aria-hidden="true" />
                <span className="text-base font-extrabold uppercase">
                  Add Student
                </span>
              </button>
            )}

            {visibleStudents.map((student) => {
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
                  {/* Top bar: Manage mode shows Edit; Classroom mode shows Points + +1 */}
                  <div className="flex items-center justify-between gap-1 px-2.5 pt-2.5">
                    {manageMode ? (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ open: true, mode: 'edit', student })
                        }
                        className="tactile-press inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-extrabold hover:bg-[#111111] hover:text-[#60A5FA]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit / Delete
                      </button>
                    ) : (
                      <>
                        <span
                          className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-sm font-extrabold"
                          aria-label={`${points} Points`}
                        >
                          {points} pts
                        </span>
                        <button
                          type="button"
                          onClick={() => actions.awardPoint(student.id, 'Sticker +1')}
                          aria-label={`Award 1 Point to ${student.name}`}
                          className="tactile-press flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                        >
                          +1
                        </button>
                      </>
                    )}
                  </div>

                  {/* Card body: tap to cycle in Classroom mode; opens Edit in Manage mode */}
                  <button
                    type="button"
                    onClick={() =>
                      manageMode
                        ? setModalState({ open: true, mode: 'edit', student })
                        : actions.cycleStudentStatus(student.id, absenteesOnly)
                    }
                    aria-label={
                      manageMode
                        ? `Edit ${student.name}`
                        : `${student.name}: ${status}. Activate to change status.`
                    }
                    className="flex flex-1 flex-col items-center px-3 pt-2.5 pb-3 text-center"
                  >
                    <div
                      className={`overflow-hidden rounded-full border-2 border-[#111111] bg-white ${
                        isAbsent && !manageMode ? 'grayscale opacity-75' : ''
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
                      manageMode
                        ? setModalState({ open: true, mode: 'edit', student })
                        : actions.cycleStudentStatus(student.id, absenteesOnly)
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
        ) : (
          /* ROWS VIEW (Horizontal List from B) */
          <div className="space-y-2.5" role="list">
            {visibleStudents.map((student) => {
              const status = getStudentStatus(activeClass, date, student.id)
              const points = getStudentPoints(activeClass, student.id)
              const isAbsent = status === 'absent'
              const isLate = status === 'late'

              return (
                <div
                  key={student.id}
                  role="listitem"
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#111111] p-3 transition ${
                    isAbsent
                      ? 'border-dashed bg-absent-hatch'
                      : isLate
                        ? 'bg-[#FFF7ED] shadow-[3px_3px_0_#C2410C]'
                        : 'bg-white shadow-[3px_3px_0_#111111]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-white ${
                        isAbsent && !manageMode ? 'grayscale opacity-75' : ''
                      }`}
                    >
                      <DoodleAvatar
                        avatar={student.avatar}
                        size={48}
                        accent="#2563EB"
                      />
                    </div>
                    <p className="truncate text-lg font-bold sm:text-xl">
                      {student.name}
                    </p>
                  </div>

                  {manageMode ? (
                    <div className="flex items-center gap-3">
                      <span className="rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 font-mono-num text-sm font-bold">
                        {points} pts
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ open: true, mode: 'edit', student })
                        }
                        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-extrabold shadow-[2px_2px_0_#111111] hover:bg-[#111111] hover:text-[#60A5FA]"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Edit / Delete
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Direct Segmented Status Pills (from B) */}
                      <div
                        className="inline-flex rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-0.5"
                        role="group"
                        aria-label={`Attendance for ${student.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => actions.setStatus(student.id, 'present')}
                          aria-pressed={status === 'present'}
                          className={`inline-flex min-h-10 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                            status === 'present'
                              ? 'bg-[#16A34A] text-white'
                              : 'text-neutral-700 hover:bg-white'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Present
                        </button>

                        {!absenteesOnly && (
                          <button
                            type="button"
                            onClick={() => actions.setStatus(student.id, 'late')}
                            aria-pressed={status === 'late'}
                            className={`inline-flex min-h-10 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                              status === 'late'
                                ? 'bg-[#C2410C] text-white'
                                : 'text-neutral-700 hover:bg-white'
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Late
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => actions.setStatus(student.id, 'absent')}
                          aria-pressed={status === 'absent'}
                          className={`inline-flex min-h-10 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                            status === 'absent'
                              ? 'bg-[#DC2626] text-white'
                              : 'text-neutral-700 hover:bg-white'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Absent
                        </button>
                      </div>

                      <span className="rounded border-2 border-[#111111] bg-white px-2.5 py-1 font-mono-num text-base font-extrabold">
                        {points}
                      </span>
                      <button
                        type="button"
                        onClick={() => actions.awardPoint(student.id, 'Roster +1')}
                        aria-label={`Award 1 Point to ${student.name}`}
                        className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        +1
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Roll Call Modal (from A — ONLY Space shortcut for Present; P/L/A shortcuts removed) */}
      <NativeDialog
        open={rollCallOpen}
        onClose={() => setRollCallOpen(false)}
        labelledBy="vd-rollcall-title"
      >
        <div className="w-[min(92vw,600px)] rounded-2xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[8px_8px_0_#111111]">
          <div className="flex items-center justify-between gap-3">
            <h1
              id="vd-rollcall-title"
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
                  style={{
                    width: `${((rollIndex + 1) / students.length) * 100}%`,
                  }}
                />
              </div>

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
                    className="tactile-press inline-flex min-h-10 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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
                  type="button"
                  autoFocus
                  onClick={() => handleRollChoice('present')}
                  className="tactile-press flex min-h-14 flex-col items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#16A34A] px-3 py-2 text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="flex items-center gap-1.5 text-lg font-extrabold">
                    <Check className="h-5 w-5" aria-hidden="true" /> Present
                  </span>
                  <kbd className="font-mono-num text-xs opacity-90">Space</kbd>
                </button>

                {!absenteesOnly && (
                  <button
                    type="button"
                    onClick={() => handleRollChoice('late')}
                    className="tactile-press flex min-h-14 items-center justify-center gap-1.5 rounded-lg border-[3px] border-[#111111] bg-[#C2410C] px-3 py-2 text-lg font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <Clock className="h-5 w-5" aria-hidden="true" /> Late
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRollChoice('absent')}
                  className="tactile-press flex min-h-14 items-center justify-center gap-1.5 rounded-lg border-[3px] border-[#111111] bg-[#DC2626] px-3 py-2 text-lg font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <X className="h-5 w-5" aria-hidden="true" /> Absent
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
                {!absenteesOnly ? ` · ${summary.late} Late` : ''} ·{' '}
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

      {/* Add / Edit / Delete Student Modal (Manage Roster Mode) */}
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
