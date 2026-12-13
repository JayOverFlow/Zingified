import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  Clock,
  X,
  Plus,
  Play,
  Square,
  Search,
  Pencil,
  Trash2,
  RotateCcw,
  ChevronLeft,
} from 'lucide-react'
import {
  AVATAR_OPTIONS,
  getAttendanceSummary,
  getStudentPoints,
  getStudentStatus,
  playTone,
  type AttendanceStatus,
  type AvatarKey,
  type RosterContext,
} from './rosterData'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'

type FilterMode = 'all' | 'exceptions' | 'present'
type SortMode = 'name' | 'status' | 'points'

// Variant B — "Split Desk & Live Roster Rail"
// NOT a card grid: 2-column master-detail workspace.
// Left: Horizontal Student rows (VariantD anatomy) with direct P / L / A segmented pills
//       and inline Quick-Add + inline Edit/Delete (no modals).
// Right: Sticky Control & Exceptions Dock with embedded live Roll Call spotlight so
//        the Teacher watches the Roster tick off beside the spotlight card.
export function VariantB(ctx: RosterContext) {
  const { activeClass, date, muted, actions } = ctx
  const summary = getAttendanceSummary(activeClass, date)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [sort, setSort] = useState<SortMode>('name')
  const [binaryMode, setBinaryMode] = useState(false)

  // Inline Quick-Add state
  const [newName, setNewName] = useState('')
  const [newAvatar, setNewAvatar] = useState<AvatarKey>('beanie')
  const [addError, setAddError] = useState<string | null>(null)

  // Inline Edit/Delete state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editAvatar, setEditAvatar] = useState<AvatarKey>('beanie')
  const [editError, setEditError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Inline Dock Roll Call state
  const [rollActive, setRollActive] = useState(false)
  const [rollIndex, setRollIndex] = useState(0)

  const students = activeClass.students
  const activeRollStudent = rollActive ? students[rollIndex] ?? null : null

  const handleInlineAdd = (e: FormEvent) => {
    e.preventDefault()
    const err = actions.addStudent(newName, newAvatar)
    if (err) {
      setAddError(err)
      return
    }
    setAddError(null)
    setNewName('')
    const nextAvatar =
      AVATAR_OPTIONS[(students.length + 1) % AVATAR_OPTIONS.length].key
    setNewAvatar(nextAvatar)
  }

  const startEdit = (studentId: string) => {
    const s = students.find((x) => x.id === studentId)
    if (!s) return
    setEditingId(s.id)
    setEditName(s.name)
    setEditAvatar(s.avatar)
    setEditError(null)
    setConfirmDeleteId(null)
  }

  const handleInlineSave = (e: FormEvent, studentId: string) => {
    e.preventDefault()
    const err = actions.updateStudent(studentId, editName, editAvatar)
    if (err) {
      setEditError(err)
      return
    }
    setEditingId(null)
    setEditError(null)
  }

  const handleDockRollChoice = (status: AttendanceStatus) => {
    if (!activeRollStudent) return
    actions.setStatus(activeRollStudent.id, status)
    if (rollIndex + 1 >= students.length) {
      setRollActive(false)
      playTone('complete', muted)
    } else {
      setRollIndex((i) => i + 1)
    }
  }

  // Keyboard shortcuts while embedded Roll Call is active
  useEffect(() => {
    if (!rollActive) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return
      }
      const key = e.key.toLowerCase()
      if (key === 'p' || e.code === 'Space') {
        e.preventDefault()
        handleDockRollChoice('present')
      } else if (key === 'l' && !binaryMode) {
        e.preventDefault()
        handleDockRollChoice('late')
      } else if (key === 'a') {
        e.preventDefault()
        handleDockRollChoice('absent')
      } else if ((e.key === 'Backspace' || key === 'b') && rollIndex > 0) {
        e.preventDefault()
        setRollIndex((i) => Math.max(0, i - 1))
      } else if (e.key === 'Escape') {
        setRollActive(false)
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

  const exceptionStudents = students.filter(
    (s) => getStudentStatus(activeClass, date, s.id) !== 'present',
  )

  return (
    <AppShell
      ctx={ctx}
      variantNote="B · Split Desk (Direct P/L/A Pills + Sticky Roll Call Dock)"
    >
      <div
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start"
        data-lock-switcher={rollActive ? 'true' : undefined}
      >
        {/* LEFT COLUMN: Inline Quick-Add + Live Horizontal Roster List */}
        <div className="space-y-4">
          {/* Inline Quick-Add Bar (Zero-modal Roster entry) */}
          <form
            onSubmit={handleInlineAdd}
            className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-[200px] flex-1">
                <label htmlFor="vb-add-name" className="sr-only">
                  Quick add Student name
                </label>
                <input
                  id="vb-add-name"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    if (addError) setAddError(null)
                  }}
                  placeholder="Quick add a Student name and press Enter…"
                  className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 text-base font-semibold"
                  aria-invalid={addError ? 'true' : undefined}
                />
              </div>

              <div className="flex items-center gap-1" role="group" aria-label="Pick avatar">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setNewAvatar(opt.key)}
                    aria-pressed={newAvatar === opt.key}
                    aria-label={opt.label}
                    className={`overflow-hidden rounded-full border-2 border-[#111111] p-0.5 ${
                      newAvatar === opt.key
                        ? 'bg-[#2563EB] shadow-[2px_2px_0_#111111]'
                        : 'bg-white opacity-70 hover:opacity-100'
                    }`}
                  >
                    <DoodleAvatar avatar={opt.key} size={30} accent="#2563EB" />
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </button>
            </div>
            {addError && (
              <p role="alert" className="mt-2 text-xs font-bold text-[#DC2626]">
                {addError}
              </p>
            )}
          </form>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                aria-hidden="true"
              />
              <label htmlFor="vb-search" className="sr-only">
                Filter Students
              </label>
              <input
                id="vb-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find Student…"
                className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white py-1.5 pr-3 pl-9 text-sm font-semibold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5"
                role="group"
                aria-label="Filter Roster"
              >
                {(
                  [
                    ['all', `All (${students.length})`],
                    ['exceptions', `Out/Late (${exceptionStudents.length})`],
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

              <label htmlFor="vb-sort" className="sr-only">
                Sort Students
              </label>
              <select
                id="vb-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                className="min-h-11 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold"
              >
                <option value="name">Sort: A–Z</option>
                <option value="status">Sort: Exceptions First</option>
                <option value="points">Sort: Most Points</option>
              </select>
            </div>
          </div>

          {/* Horizontal Roster Rows */}
          <div className="space-y-2.5" role="list" aria-label="Roster">
            {visibleStudents.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[#111111] bg-white p-8 text-center text-sm font-bold text-neutral-600">
                No Students match this filter.
              </div>
            ) : (
              visibleStudents.map((student) => {
                const status = getStudentStatus(activeClass, date, student.id)
                const points = getStudentPoints(activeClass, student.id)
                const isSpotlight = activeRollStudent?.id === student.id
                const isEditing = editingId === student.id

                return (
                  <div
                    key={student.id}
                    role="listitem"
                    className={`rounded-xl border-2 border-[#111111] p-3 transition ${
                      isSpotlight
                        ? 'border-[3px] bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]'
                        : status === 'absent'
                          ? 'border-dashed bg-absent-hatch'
                          : status === 'late'
                            ? 'bg-[#FFF7ED] shadow-[3px_3px_0_#C2410C]'
                            : 'bg-white shadow-[3px_3px_0_#111111]'
                    }`}
                  >
                    {!isEditing ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                            <DoodleAvatar
                              avatar={student.avatar}
                              size={48}
                              accent="#2563EB"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-lg font-bold">{student.name}</p>
                            {isSpotlight && (
                              <span className="inline-block rounded bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
                                Roll Call Active
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          {/* Direct Segmented Status Pills (no cycling ambiguity) */}
                          <div
                            className="inline-flex rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-0.5"
                            role="group"
                            aria-label={`Attendance for ${student.name}`}
                          >
                            <button
                              type="button"
                              onClick={() => actions.setStatus(student.id, 'present')}
                              aria-pressed={status === 'present'}
                              className={`inline-flex min-h-10 items-center gap-1 rounded px-2.5 text-xs font-extrabold ${
                                status === 'present'
                                  ? 'bg-[#16A34A] text-white'
                                  : 'text-neutral-700 hover:bg-white'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Present
                            </button>

                            {!binaryMode && (
                              <button
                                type="button"
                                onClick={() => actions.setStatus(student.id, 'late')}
                                aria-pressed={status === 'late'}
                                className={`inline-flex min-h-10 items-center gap-1 rounded px-2.5 text-xs font-extrabold ${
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
                              className={`inline-flex min-h-10 items-center gap-1 rounded px-2.5 text-xs font-extrabold ${
                                status === 'absent'
                                  ? 'bg-[#DC2626] text-white'
                                  : 'text-neutral-700 hover:bg-white'
                              }`}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Absent
                            </button>
                          </div>

                          {/* Points + Quick +1 */}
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

                          <button
                            type="button"
                            onClick={() => startEdit(student.id)}
                            aria-label={`Edit ${student.name}`}
                            className="flex h-11 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Inline Edit / Delete Drawer */
                      <form
                        onSubmit={(e) => handleInlineSave(e, student.id)}
                        className="space-y-3"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <label htmlFor={`edit-${student.id}`} className="sr-only">
                            Student name
                          </label>
                          <input
                            id={`edit-${student.id}`}
                            type="text"
                            autoFocus
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="min-h-10 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 font-bold"
                          />
                          <div className="flex items-center gap-1">
                            {AVATAR_OPTIONS.map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setEditAvatar(opt.key)}
                                aria-label={opt.label}
                                aria-pressed={editAvatar === opt.key}
                                className={`overflow-hidden rounded-full border-2 border-[#111111] p-0.5 ${
                                  editAvatar === opt.key
                                    ? 'bg-[#2563EB]'
                                    : 'bg-white opacity-60'
                                }`}
                              >
                                <DoodleAvatar avatar={opt.key} size={28} accent="#2563EB" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {editError && (
                          <p role="alert" className="text-xs font-bold text-[#DC2626]">
                            {editError}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {confirmDeleteId === student.id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[#DC2626]">
                                Delete permanently?
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  actions.deleteStudent(student.id)
                                  setEditingId(null)
                                }}
                                className="min-h-9 rounded border-2 border-[#111111] bg-[#DC2626] px-2.5 text-xs font-bold text-white"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-9 rounded border-2 border-[#111111] bg-white px-2.5 text-xs font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(student.id)}
                              className="inline-flex min-h-9 items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 text-xs font-bold text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete Student
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="min-h-9 rounded border-2 border-[#111111] bg-white px-3 text-xs font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="min-h-9 rounded border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-bold text-white"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Attendance Control & Inline Roll Call Dock */}
        <aside className="space-y-4 lg:sticky lg:top-5">
          {/* Scoreboard Card */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
                  Attendance Scoreboard
                </p>
                <p className="mt-1 font-mono-num text-5xl font-extrabold tracking-tight">
                  {summary.here}
                  <span className="text-2xl text-neutral-500">/{summary.total}</span>
                </p>
              </div>
              <span className="rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-2.5 py-1 text-xs font-extrabold text-[#2563EB] uppercase">
                {Math.round((summary.here / Math.max(1, summary.total)) * 100)}% Here
              </span>
            </div>

            {/* Proportional status bar */}
            <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F7F5EE]">
              <div
                className="bg-[#16A34A] transition-[width]"
                style={{ width: `${(summary.present / Math.max(1, summary.total)) * 100}%` }}
              />
              <div
                className="bg-[#C2410C] transition-[width]"
                style={{ width: `${(summary.late / Math.max(1, summary.total)) * 100}%` }}
              />
              <div
                className="bg-[#DC2626] transition-[width]"
                style={{ width: `${(summary.absent / Math.max(1, summary.total)) * 100}%` }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono-num text-xs font-bold">
              <div className="rounded border-2 border-[#111111] bg-[#F0FDF4] py-1.5 text-[#16A34A]">
                {summary.present} Present
              </div>
              <div className="rounded border-2 border-[#111111] bg-[#FFF7ED] py-1.5 text-[#C2410C]">
                {summary.late} Late
              </div>
              <div className="rounded border-2 border-[#111111] bg-[#FEF2F2] py-1.5 text-[#DC2626]">
                {summary.absent} Absent
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (rollActive) {
                    setRollActive(false)
                  } else {
                    setRollIndex(0)
                    setRollActive(true)
                  }
                  playTone('tap', muted)
                }}
                disabled={students.length === 0}
                className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] text-base font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                  rollActive
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'bg-[#2563EB] text-white'
                }`}
              >
                {rollActive ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    Stop Roll Call
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Inline Roll Call
                  </>
                )}
              </button>

              <label
                htmlFor="vb-binary-mode"
                className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5"
              >
                <span className="text-xs font-bold">Simple 2-state (hide Late)</span>
                <span className="relative inline-flex items-center">
                  <input
                    id="vb-binary-mode"
                    type="checkbox"
                    role="switch"
                    checked={binaryMode}
                    onChange={() => setBinaryMode((v) => !v)}
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111]" />
                  <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-full border-2 border-[#111111] bg-[#60A5FA] transition-transform peer-checked:translate-x-4.5" />
                </span>
              </label>
            </div>
          </section>

          {/* Embedded Roll Call Spotlight Card (only while Roll Call is running) */}
          {rollActive && activeRollStudent && (
            <section
              aria-label="Roll Call Spotlight"
              className="rounded-xl border-[3px] border-[#111111] bg-[#111111] p-5 text-white shadow-[5px_5px_0_#2563EB]"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#60A5FA] uppercase">
                <span>Live Roll Call</span>
                <span className="font-mono-num">
                  {rollIndex + 1} / {students.length}
                </span>
              </div>

              <div className="mt-4 flex flex-col items-center text-center">
                <div className="overflow-hidden rounded-full border-[3px] border-[#60A5FA] bg-white">
                  <DoodleAvatar
                    avatar={activeRollStudent.avatar}
                    size={96}
                    accent="#2563EB"
                  />
                </div>
                <p className="mt-3 text-3xl font-bold">{activeRollStudent.name}</p>
              </div>

              <div
                className={`mt-4 grid gap-2 ${
                  binaryMode ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleDockRollChoice('present')}
                  className="tactile-press flex min-h-12 flex-col items-center justify-center rounded-md border-2 border-white bg-[#16A34A] px-2 py-1.5 text-sm font-extrabold text-white"
                >
                  <span>Present</span>
                  <kbd className="font-mono-num text-[10px] opacity-85">P</kbd>
                </button>
                {!binaryMode && (
                  <button
                    type="button"
                    onClick={() => handleDockRollChoice('late')}
                    className="tactile-press flex min-h-12 flex-col items-center justify-center rounded-md border-2 border-white bg-[#C2410C] px-2 py-1.5 text-sm font-extrabold text-white"
                  >
                    <span>Late</span>
                    <kbd className="font-mono-num text-[10px] opacity-85">L</kbd>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDockRollChoice('absent')}
                  className="tactile-press flex min-h-12 flex-col items-center justify-center rounded-md border-2 border-white bg-[#DC2626] px-2 py-1.5 text-sm font-extrabold text-white"
                >
                  <span>Absent</span>
                  <kbd className="font-mono-num text-[10px] opacity-85">A</kbd>
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-neutral-300">
                <button
                  type="button"
                  disabled={rollIndex === 0}
                  onClick={() => setRollIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 font-bold text-[#60A5FA] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back
                </button>
                <span>Esc to stop</span>
              </div>
            </section>
          )}

          {/* Today's Exceptions Tray */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold uppercase">Today&apos;s Exceptions</h2>
              {exceptionStudents.length > 0 && (
                <button
                  type="button"
                  onClick={actions.markAllPresent}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] underline underline-offset-2"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all
                </button>
              )}
            </div>

            {exceptionStudents.length === 0 ? (
              <p className="mt-3 rounded-lg border-2 border-dashed border-[#16A34A] bg-[#F0FDF4] p-3 text-sm font-bold text-[#16A34A]">
                All {students.length} Students are Present!
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {exceptionStudents.map((s) => {
                  const st = getStudentStatus(activeClass, date, s.id)
                  return (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-extrabold text-white uppercase ${
                            st === 'absent' ? 'bg-[#DC2626]' : 'bg-[#C2410C]'
                          }`}
                        >
                          {st}
                        </span>
                        <span className="truncate text-sm font-bold">{s.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => actions.setStatus(s.id, 'present')}
                        className="shrink-0 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#16A34A] hover:text-white"
                      >
                        Mark Here
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  )
}
