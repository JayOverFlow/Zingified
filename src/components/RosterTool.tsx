import { useEffect, useState } from 'react'
import {
  Check,
  ClipboardPaste,
  Clock,
  LayoutGrid,
  List,
  Pencil,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Settings2,
  Users,
  X,
} from 'lucide-react'
import { AVATAR_OPTIONS } from '../model/avatars'
import {
  getAttendanceSummary,
  getRosterToolSlot,
  getStudentPoints,
  getStudentStatus,
} from '../model/classroom'
import type {
  AttendanceStatus,
  AvatarId,
  Classroom,
  RosterSortMode,
  RosterToolSlot,
  Student,
} from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import { PasteStudentsModal } from './PasteStudentsModal'
import { RollCallDialog } from './RollCallDialog'
import { StudentModal } from './StudentModal'

type FilterMode = 'all' | 'exceptions' | 'present'

const STATUS_ORDER: Record<AttendanceStatus, number> = {
  absent: 0,
  late: 1,
  present: 2,
}

function getEffectiveStatus(
  cls: Classroom,
  studentId: string,
  absenteesOnly: boolean,
): AttendanceStatus {
  const status = getStudentStatus(cls, studentId)
  return absenteesOnly && status === 'late' ? 'present' : status
}

interface RosterToolProps {
  activeClass: Classroom
  manageMode: boolean
  onChangeManageMode: (manage: boolean) => void
  onAddStudent: (name: string, avatar: AvatarId) => string | null
  onAddStudents: (names: string[]) => void
  onUpdateStudent: (studentId: string, name: string, avatar: AvatarId) => string | null
  onDeleteStudent: (studentId: string) => void
  onAwardPoint: (studentId: string) => void
  onCycleAttendance: (studentId: string, absenteesOnly: boolean) => void
  onSetAttendance: (studentId: string, status: AttendanceStatus) => void
  onMarkAllPresent: () => void
  onUpdateSlot: (patch: Partial<RosterToolSlot>) => void
}

export function RosterModeToggle({
  manageMode,
  onChangeManageMode,
}: {
  manageMode: boolean
  onChangeManageMode: (manage: boolean) => void
}) {
  return (
    <div
      className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5 text-[#111111] shadow-[3px_3px_0_#111111]"
      role="group"
      aria-label="Workspace mode"
    >
      <button
        type="button"
        onClick={() => onChangeManageMode(false)}
        aria-pressed={!manageMode}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-bold uppercase ${
          !manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        <Presentation className="h-4 w-4" aria-hidden="true" />
        Classroom
      </button>
      <button
        type="button"
        onClick={() => onChangeManageMode(true)}
        aria-pressed={manageMode}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-bold uppercase ${
          manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        Manage Roster
      </button>
    </div>
  )
}

export function RosterTool({
  activeClass,
  manageMode,
  onChangeManageMode,
  onAddStudent,
  onAddStudents,
  onUpdateStudent,
  onDeleteStudent,
  onAwardPoint,
  onCycleAttendance,
  onSetAttendance,
  onMarkAllPresent,
  onUpdateSlot,
}: RosterToolProps) {
  const { viewMode, absenteesOnly, hidePoints, sort } = getRosterToolSlot(activeClass)
  const effectiveSort: RosterSortMode =
    hidePoints && (sort === 'points' || sort === 'points-asc') ? 'name' : sort
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [rollCallOpen, setRollCallOpen] = useState(false)
  const [pasteModalOpen, setPasteModalOpen] = useState(false)
  const [modalState, setModalState] = useState<{
    open: boolean
    mode: 'add' | 'edit'
    student: Student | null
  }>({ open: false, mode: 'add', student: null })

  useEffect(() => {
    setSearch('')
    setFilter('all')
    setRollCallOpen(false)
    setPasteModalOpen(false)
  }, [activeClass.id])

  useEffect(() => {
    if (manageMode) {
      setRollCallOpen(false)
    } else {
      setPasteModalOpen(false)
    }
  }, [manageMode])

  const students = activeClass.students
  const summary = getAttendanceSummary(activeClass)
  const exceptionCount = summary.late + summary.absent
  const trimmedSearch = search.trim().toLowerCase()

  const visibleStudents = students
    .filter((s) => {
      if (trimmedSearch && !s.name.toLowerCase().includes(trimmedSearch)) {
        return false
      }
      const effectiveStatus = getEffectiveStatus(activeClass, s.id, absenteesOnly)
      if (filter === 'exceptions') return effectiveStatus !== 'present'
      if (filter === 'present') return effectiveStatus === 'present'
      return true
    })
    .slice()
    .sort((a, b) => {
      if (effectiveSort === 'name') return a.name.localeCompare(b.name)
      if (effectiveSort === 'points') {
        return (
          getStudentPoints(activeClass, b.id) - getStudentPoints(activeClass, a.id) ||
          a.name.localeCompare(b.name)
        )
      }
      if (effectiveSort === 'points-asc') {
        return (
          getStudentPoints(activeClass, a.id) - getStudentPoints(activeClass, b.id) ||
          a.name.localeCompare(b.name)
        )
      }
      const sa = getEffectiveStatus(activeClass, a.id, absenteesOnly)
      const sb = getEffectiveStatus(activeClass, b.id, absenteesOnly)
      return STATUS_ORDER[sa] - STATUS_ORDER[sb] || a.name.localeCompare(b.name)
    })

  return (
    <div className="space-y-5">
      <section
        aria-label="Attendance summary"
        className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111]"
      >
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
                {manageMode ? 'Manage Roster Mode' : activeClass.name}
              </p>
              <p className="font-mono-num text-4xl font-extrabold tracking-tight sm:text-5xl">
                {summary.here}
                <span className="text-2xl text-neutral-500">/{summary.total}</span>
                <span className="font-space ml-2.5 text-2xl font-bold tracking-normal uppercase">
                  Here
                </span>
              </p>
            </div>

            {!manageMode && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {absenteesOnly ? summary.here : summary.present} Present
                </span>
                {!absenteesOnly && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#C2410C] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    {summary.late} Late
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-dashed border-[#111111] bg-[#DC2626] bg-[repeating-linear-gradient(-45deg,transparent,transparent_6px,rgba(17,17,17,0.16)_6px,rgba(17,17,17,0.16)_12px)] px-2.5 py-1 font-mono-num text-sm font-bold text-white">
                  <X className="h-4 w-4" aria-hidden="true" />
                  {summary.absent} Absent
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {manageMode ? (
              <>
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(true)}
                  className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                  Paste Students
                </button>
                <button
                  type="button"
                  onClick={() => setModalState({ open: true, mode: 'add', student: null })}
                  className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Add Student
                </button>
              </>
            ) : (
              <>
                <label
                  htmlFor="roster-absentees-only"
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5"
                >
                  <span className="text-sm font-bold">Absentees-only</span>
                  <span className="relative inline-flex items-center">
                    <input
                      id="roster-absentees-only"
                      type="checkbox"
                      role="switch"
                      checked={absenteesOnly}
                      onChange={() => onUpdateSlot({ absenteesOnly: !absenteesOnly })}
                      className="peer sr-only"
                    />
                    <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111]" />
                    <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] bg-[#60A5FA] transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>

                <label
                  htmlFor="roster-hide-points"
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5"
                >
                  <span className="text-sm font-bold">Hide Points</span>
                  <span className="relative inline-flex items-center">
                    <input
                      id="roster-hide-points"
                      type="checkbox"
                      role="switch"
                      checked={hidePoints}
                      onChange={() => onUpdateSlot({ hidePoints: !hidePoints })}
                      className="peer sr-only"
                    />
                    <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111]" />
                    <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] bg-[#60A5FA] transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>

                {(summary.absent > 0 || summary.late > 0) && (
                  <button
                    type="button"
                    onClick={onMarkAllPresent}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    All Present
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setRollCallOpen(true)}
                  disabled={students.length === 0}
                  className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Roll Call
                </button>
              </>
            )}
          </div>
        </div>

        <p className="mt-2.5 pl-4 text-xs font-semibold text-neutral-600">
          {manageMode
            ? 'Add, rename, change avatars, or permanently delete Students. Switch back to Classroom when projecting.'
            : absenteesOnly
              ? 'Absentees-only mode: everyone is Present by default. Mark only the Students who are away.'
              : viewMode === 'grid'
                ? 'Grid view: tap any Student card to cycle Present → Late → Absent, or tap +1 to award a Point.'
                : 'Rows view: click Present, Late, or Absent directly on any Student row, or tap +1 to award a Point.'}
        </p>
      </section>

      {students.length > 0 && (
        <section
          aria-label="Filter, sort, and view controls"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <label htmlFor="roster-search" className="sr-only">
              Search Students
            </label>
            <input
              id="roster-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find Student…"
              className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-1.5 pr-3 pl-10 text-sm font-semibold shadow-[2px_2px_0_#111111]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
                  ['present', `Present (${absenteesOnly ? summary.here : summary.present})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={`min-h-11 rounded px-3 text-xs font-bold ${
                    filter === key
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-[#EFF6FF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label htmlFor="roster-sort" className="sr-only">
              Sort Students
            </label>
            <select
              id="roster-sort"
              value={effectiveSort}
              onChange={(e) => onUpdateSlot({ sort: e.target.value as RosterSortMode })}
              className="min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-bold shadow-[2px_2px_0_#111111]"
            >
              <option value="name">Sort: A–Z</option>
              <option value="status">Sort: Exceptions First</option>
              {!hidePoints && (
                <>
                  <option value="points">Sort: Most Points</option>
                  <option value="points-asc">Sort: Least Points</option>
                </>
              )}
            </select>

            <div
              className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5 shadow-[2px_2px_0_#111111]"
              role="group"
              aria-label="Roster view mode"
            >
              <button
                type="button"
                onClick={() => onUpdateSlot({ viewMode: 'grid' })}
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                className={`inline-flex min-h-11 items-center gap-1.5 rounded px-3 text-xs font-bold ${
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
                onClick={() => onUpdateSlot({ viewMode: 'rows' })}
                aria-pressed={viewMode === 'rows'}
                aria-label="Rows view"
                className={`inline-flex min-h-11 items-center gap-1.5 rounded px-3 text-xs font-bold ${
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
      )}

      <section aria-label="Roster">
        {students.length === 0 && !manageMode ? (
          <div className="rounded-xl border-[3px] border-dashed border-[#111111] bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border-2 border-[#111111] bg-[#EFF6FF] text-[#2563EB]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-xl font-bold">No Students in {activeClass.name} yet</h2>
            <p className="mt-1 text-sm font-medium text-neutral-600">
              Switch to Manage Roster to add Students to this Class.
            </p>
            <button
              type="button"
              onClick={() => onChangeManageMode(true)}
              className="tactile-press mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Open Manage Roster
            </button>
          </div>
        ) : visibleStudents.length === 0 && !manageMode ? (
          <div className="rounded-xl border-2 border-dashed border-[#111111] bg-white p-10 text-center text-base font-bold text-neutral-600">
            No Students match this search or filter.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {manageMode && (
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'add', student: null })}
                className="tactile-press flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#2563EB] bg-[#EFF6FF] p-4 text-[#2563EB] hover:bg-white"
              >
                <Plus className="h-8 w-8" aria-hidden="true" />
                <span className="text-sm font-bold uppercase">Add Student</span>
              </button>
            )}

            {visibleStudents.map((student) => {
              const points = getStudentPoints(activeClass, student.id)
              const displayStatus = getEffectiveStatus(activeClass, student.id, absenteesOnly)
              const isAbsent = displayStatus === 'absent'
              const isLate = displayStatus === 'late'
              const cardVisual = manageMode
                ? 'border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]'
                : isAbsent
                  ? 'border-[3px] border-dashed border-[#111111] bg-absent-hatch'
                  : isLate
                    ? 'border-[3px] border-[#111111] bg-[#FFF7ED] shadow-[4px_4px_0_#111111]'
                    : 'border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF]'

              return (
                <div
                  key={student.id}
                  data-status={displayStatus}
                  data-student-name={student.name}
                  className={`flex flex-col overflow-hidden rounded-xl transition ${cardVisual}`}
                >
                  <div
                    className={`flex items-center gap-1 px-2.5 pt-2.5 ${
                      !manageMode && hidePoints ? 'justify-end' : 'justify-between'
                    }`}
                  >
                    {manageMode ? (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ open: true, mode: 'edit', student })
                        }
                        aria-label={`Edit ${student.name}`}
                        className="tactile-press inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-bold shadow-[3px_3px_0_#111111] hover:bg-[#111111] hover:text-[#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit / Delete
                      </button>
                    ) : (
                      <>
                        {!hidePoints && (
                          <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-sm font-extrabold">
                            {points} pts
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onAwardPoint(student.id)}
                          aria-label={`Award +1 Point to ${student.name}`}
                          className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-sm font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                        >
                          +1
                        </button>
                      </>
                    )}
                  </div>

                  {manageMode ? (
                    <div className="flex flex-1 flex-col items-center px-3 py-4 text-center">
                      <div className="overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                        <DoodleAvatar
                          avatar={student.avatar}
                          size={74}
                          accent="#2563EB"
                        />
                      </div>
                      <span className="mt-2.5 line-clamp-1 text-lg font-bold tracking-tight sm:text-xl">
                        {student.name}
                      </span>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onCycleAttendance(student.id, absenteesOnly)}
                        aria-label={`${student.name}: ${displayStatus}. Activate to change status.`}
                        className="flex flex-1 flex-col items-center px-3 pt-2.5 pb-3 text-center"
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

                      <button
                        type="button"
                        onClick={() => onCycleAttendance(student.id, absenteesOnly)}
                        tabIndex={-1}
                        aria-hidden="true"
                        className={`flex min-h-11 w-full items-center justify-center gap-1.5 border-t-2 border-[#111111] px-2 text-xs font-extrabold tracking-wider uppercase ${
                          isAbsent
                            ? 'bg-[#DC2626] text-white'
                            : isLate
                              ? 'bg-[#C2410C] text-white'
                              : 'bg-[#16A34A] text-white'
                        }`}
                      >
                        {isAbsent ? (
                          <>
                            <X className="h-3.5 w-3.5" aria-hidden="true" /> Absent
                          </>
                        ) : isLate ? (
                          <>
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Late
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Present
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-2.5" role="list">
            {manageMode && (
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'add', student: null })}
                className="tactile-press flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#2563EB] bg-[#EFF6FF] p-3 text-sm font-bold text-[#2563EB] uppercase hover:bg-white"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                Add Student
              </button>
            )}
            {visibleStudents.map((student) => {
              const points = getStudentPoints(activeClass, student.id)
              const displayStatus = getEffectiveStatus(activeClass, student.id, absenteesOnly)
              const isAbsent = displayStatus === 'absent'
              const isLate = displayStatus === 'late'

              return (
                <div
                  key={student.id}
                  role="listitem"
                  data-status={displayStatus}
                  data-student-name={student.name}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#111111] p-3 transition ${
                    manageMode
                      ? 'bg-white shadow-[3px_3px_0_#111111]'
                      : isAbsent
                        ? 'border-dashed bg-absent-hatch'
                        : isLate
                          ? 'bg-[#FFF7ED] shadow-[3px_3px_0_#111111]'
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
                      {!hidePoints && (
                        <span className="rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 font-mono-num text-sm font-bold">
                          {points} pts
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ open: true, mode: 'edit', student })
                        }
                        aria-label={`Edit ${student.name}`}
                        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-extrabold shadow-[3px_3px_0_#111111] hover:bg-[#111111] hover:text-[#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Edit / Delete
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div
                        className="inline-flex rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-0.5"
                        role="group"
                        aria-label={`Attendance for ${student.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSetAttendance(student.id, 'present')}
                          aria-pressed={displayStatus === 'present'}
                          className={`inline-flex min-h-11 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                            displayStatus === 'present'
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
                            onClick={() => onSetAttendance(student.id, 'late')}
                            aria-pressed={displayStatus === 'late'}
                            className={`inline-flex min-h-11 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                              displayStatus === 'late'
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
                          onClick={() => onSetAttendance(student.id, 'absent')}
                          aria-pressed={displayStatus === 'absent'}
                          className={`inline-flex min-h-11 items-center gap-1 rounded px-3 text-xs font-extrabold ${
                            displayStatus === 'absent'
                              ? 'bg-[#DC2626] text-white'
                              : 'text-neutral-700 hover:bg-white'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Absent
                        </button>
                      </div>

                      {!hidePoints && (
                        <span className="rounded border-2 border-[#111111] bg-white px-2.5 py-1 font-mono-num text-sm font-extrabold">
                          {points} pts
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onAwardPoint(student.id)}
                        aria-label={`Award +1 Point to ${student.name}`}
                        className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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

      <RollCallDialog
        open={rollCallOpen}
        className={activeClass.name}
        students={students.slice().sort((a, b) => a.name.localeCompare(b.name))}
        absenteesOnly={absenteesOnly}
        hidePoints={hidePoints}
        summary={summary}
        getPoints={(studentId) => getStudentPoints(activeClass, studentId)}
        onClose={() => setRollCallOpen(false)}
        onSetAttendance={onSetAttendance}
        onAwardPoint={onAwardPoint}
      />

      <StudentModal
        open={modalState.open}
        mode={modalState.mode}
        student={modalState.student}
        defaultAvatar={
          AVATAR_OPTIONS[students.length % AVATAR_OPTIONS.length].id
        }
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        onSave={(name, avatar) =>
          modalState.mode === 'add'
            ? onAddStudent(name, avatar)
            : modalState.student
              ? onUpdateStudent(modalState.student.id, name, avatar)
              : null
        }
        onDelete={onDeleteStudent}
      />

      <PasteStudentsModal
        open={pasteModalOpen}
        existingStudents={students}
        onClose={() => setPasteModalOpen(false)}
        onAddStudents={onAddStudents}
      />
    </div>
  )
}
