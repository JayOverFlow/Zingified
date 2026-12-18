import type {
  AttendanceStatus,
  Classroom,
  PointAward,
  RosterSortMode,
  RosterToolSlot,
  RosterViewMode,
  Student,
} from './types'

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getStudentStatus(
  cls: Classroom,
  studentId: string,
  dateKey = getLocalDateKey(),
): AttendanceStatus {
  return cls.attendanceByDate[dateKey]?.[studentId] ?? 'present'
}

export function getAttendanceSummary(
  activeClass: Classroom | null,
  dateKey = getLocalDateKey(),
): { total: number; here: number; present: number; late: number; absent: number } {
  if (!activeClass) {
    return { total: 0, here: 0, present: 0, late: 0, absent: 0 }
  }
  const exceptions = activeClass.attendanceByDate[dateKey] ?? {}
  let late = 0
  let absent = 0
  for (const student of activeClass.students) {
    const status = exceptions[student.id]
    if (status === 'late') late++
    else if (status === 'absent') absent++
  }
  const total = activeClass.students.length
  const present = total - late - absent
  return { total, here: total - absent, present, late, absent }
}

export function setStudentAttendance(
  cls: Classroom,
  studentId: string,
  status: AttendanceStatus,
  dateKey = getLocalDateKey(),
): Classroom {
  if (!cls.students.some((s) => s.id === studentId)) return cls
  const nextDay = { ...(cls.attendanceByDate[dateKey] ?? {}) }
  if (status === 'present') {
    delete nextDay[studentId]
  } else {
    nextDay[studentId] = status
  }
  const nextByDate = { ...cls.attendanceByDate }
  if (Object.keys(nextDay).length === 0) {
    delete nextByDate[dateKey]
  } else {
    nextByDate[dateKey] = nextDay
  }
  return { ...cls, attendanceByDate: nextByDate }
}

export function cycleStudentAttendance(
  cls: Classroom,
  studentId: string,
  absenteesOnly: boolean,
  dateKey = getLocalDateKey(),
): Classroom {
  const current = getStudentStatus(cls, studentId, dateKey)
  const next: AttendanceStatus = absenteesOnly
    ? current === 'absent'
      ? 'present'
      : 'absent'
    : current === 'present'
      ? 'late'
      : current === 'late'
        ? 'absent'
        : 'present'
  return setStudentAttendance(cls, studentId, next, dateKey)
}

export function markAllPresent(
  cls: Classroom,
  dateKey = getLocalDateKey(),
): Classroom {
  if (!cls.attendanceByDate[dateKey]) return cls
  const nextByDate = { ...cls.attendanceByDate }
  delete nextByDate[dateKey]
  return { ...cls, attendanceByDate: nextByDate }
}

const ROSTER_SORTS: readonly RosterSortMode[] = ['name', 'status', 'points', 'points-asc']
const ROSTER_VIEWS: readonly RosterViewMode[] = ['grid', 'rows']

export function getRosterToolSlot(cls: Classroom): RosterToolSlot {
  const raw = cls.toolSlots.roster
  const record =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const viewMode = ROSTER_VIEWS.includes(record.viewMode as RosterViewMode)
    ? (record.viewMode as RosterViewMode)
    : 'grid'
  const sort = ROSTER_SORTS.includes(record.sort as RosterSortMode)
    ? (record.sort as RosterSortMode)
    : 'name'
  return {
    viewMode,
    absenteesOnly: Boolean(record.absenteesOnly),
    hidePoints: Boolean(record.hidePoints),
    sort,
  }
}

export function updateRosterToolSlot(
  cls: Classroom,
  patch: Partial<RosterToolSlot>,
): Classroom {
  const next: RosterToolSlot = { ...getRosterToolSlot(cls), ...patch }
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      roster: next,
    },
  }
}

export function removeStudentRecords(cls: Classroom, studentId: string): Classroom {
  const attendanceByDate: Classroom['attendanceByDate'] = {}
  for (const [dateKey, entries] of Object.entries(cls.attendanceByDate)) {
    const rest = { ...entries }
    delete rest[studentId]
    if (Object.keys(rest).length > 0) {
      attendanceByDate[dateKey] = rest
    }
  }
  return {
    ...cls,
    students: cls.students.filter((s) => s.id !== studentId),
    attendanceByDate,
    pointAwards: cls.pointAwards.filter((p) => p.studentId !== studentId),
  }
}

export function getStudentPoints(cls: Classroom, studentId: string): number {
  let total = 0
  for (const award of cls.pointAwards) {
    if (award.studentId === studentId) {
      total += award.amount
    }
  }
  return total
}

export function appendPointAward(
  cls: Classroom,
  studentId: string,
  amount: number,
  at = new Date().toISOString(),
  batchId?: string,
): Classroom {
  if (!Number.isFinite(amount) || amount <= 0) return cls
  if (!cls.students.some((s) => s.id === studentId)) return cls
  const entry: PointAward = batchId
    ? { studentId, amount, at, batchId }
    : { studentId, amount, at }
  return {
    ...cls,
    pointAwards: [...cls.pointAwards, entry],
  }
}

export function getLatestPointAward(cls: Classroom | null): PointAward | null {
  if (!cls || cls.pointAwards.length === 0) return null
  return cls.pointAwards[cls.pointAwards.length - 1]
}

export function undoLastPointAward(cls: Classroom): Classroom {
  if (cls.pointAwards.length === 0) return cls
  const last = cls.pointAwards[cls.pointAwards.length - 1]
  if (!last.batchId) {
    return {
      ...cls,
      pointAwards: cls.pointAwards.slice(0, -1),
    }
  }
  let cutoff = cls.pointAwards.length - 1
  while (cutoff > 0 && cls.pointAwards[cutoff - 1].batchId === last.batchId) {
    cutoff--
  }
  return {
    ...cls,
    pointAwards: cls.pointAwards.slice(0, cutoff),
  }
}

export function normalizeRequiredName(
  raw: string,
  emptyError: string,
): { value: string; error: null } | { value: null; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: null, error: emptyError }
  return { value: trimmed, error: null }
}

export function normalizeStudentNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function hasDuplicateStudentName(
  students: readonly Student[],
  candidateName: string,
  excludeStudentId?: string,
): boolean {
  const key = normalizeStudentNameKey(candidateName)
  return students.some(
    (s) => s.id !== excludeStudentId && normalizeStudentNameKey(s.name) === key,
  )
}

export function dedupeStudentNames(
  candidates: readonly string[],
  existingStudents: readonly Student[],
): { toAdd: string[]; skippedDuplicates: string[] } {
  const seen = new Set(existingStudents.map((s) => normalizeStudentNameKey(s.name)))
  const toAdd: string[] = []
  const skippedDuplicates: string[] = []

  for (const candidate of candidates) {
    const cleaned = candidate.trim().replace(/\s+/g, ' ')
    if (!cleaned) continue
    const key = normalizeStudentNameKey(cleaned)
    if (seen.has(key)) {
      skippedDuplicates.push(cleaned)
      continue
    }
    seen.add(key)
    toAdd.push(cleaned)
  }

  return { toAdd, skippedDuplicates }
}

export function parsePastedStudentNames(
  raw: string,
  existingStudents: readonly Student[],
): { toAdd: string[]; skippedDuplicates: string[] } {
  return dedupeStudentNames(raw.split(/\r?\n/), existingStudents)
}
