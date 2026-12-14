import type { Classroom, PointAward } from './types'

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getAttendanceSummary(
  activeClass: Classroom | null,
  dateKey = getLocalDateKey(),
): { total: number; here: number } {
  if (!activeClass) {
    return { total: 0, here: 0 }
  }
  const exceptions = activeClass.attendanceByDate[dateKey] ?? {}
  let absent = 0
  for (const student of activeClass.students) {
    if (exceptions[student.id] === 'absent') {
      absent++
    }
  }
  const total = activeClass.students.length
  return { total, here: total - absent }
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
): Classroom {
  if (!Number.isFinite(amount) || amount <= 0) return cls
  if (!cls.students.some((s) => s.id === studentId)) return cls
  return {
    ...cls,
    pointAwards: [...cls.pointAwards, { studentId, amount, at }],
  }
}

export function getLatestPointAward(cls: Classroom | null): PointAward | null {
  if (!cls || cls.pointAwards.length === 0) return null
  return cls.pointAwards[cls.pointAwards.length - 1]
}

export function undoLastPointAward(cls: Classroom): Classroom {
  if (cls.pointAwards.length === 0) return cls
  return {
    ...cls,
    pointAwards: cls.pointAwards.slice(0, -1),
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
