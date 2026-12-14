import { isAvatarId } from './avatars'
import {
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEY,
  type AttendanceException,
  type Classroom,
  type PointAward,
  type Student,
  type ZingifiedDocument,
} from './types'

export function createEmptyDocument(): ZingifiedDocument {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [],
    hooks: [],
    settings: {
      muted: false,
      lastSelectedClassId: null,
      lastBackupAt: null,
    },
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getAttendanceSummary(
  activeClass: Classroom | null,
  dateKey = getLocalDateKey(),
): { total: number; present: number; late: number; absent: number; here: number } {
  if (!activeClass) {
    return { total: 0, present: 0, late: 0, absent: 0, here: 0 }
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
  const here = total - absent
  return { total, present, late, absent, here }
}

function sanitizeStudent(raw: unknown): Student | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || typeof record.name !== 'string') return null
  const trimmed = record.name.trim()
  if (!trimmed) return null
  return {
    id: record.id,
    name: trimmed,
    avatar: isAvatarId(record.avatar) ? record.avatar : 'beanie',
  }
}

function sanitizeAttendance(
  raw: unknown,
): Record<string, Record<string, AttendanceException>> {
  if (!raw || typeof raw !== 'object') return {}
  const result: Record<string, Record<string, AttendanceException>> = {}
  for (const [dateKey, entries] of Object.entries(raw as Record<string, unknown>)) {
    if (!entries || typeof entries !== 'object') continue
    const cleanDay: Record<string, AttendanceException> = {}
    for (const [studentId, status] of Object.entries(entries as Record<string, unknown>)) {
      if (status === 'late' || status === 'absent') {
        cleanDay[studentId] = status
      }
    }
    if (Object.keys(cleanDay).length > 0) {
      result[dateKey] = cleanDay
    }
  }
  return result
}

function sanitizePointAwards(raw: unknown): PointAward[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is PointAward => {
    if (!item || typeof item !== 'object') return false
    const record = item as Record<string, unknown>
    return (
      typeof record.studentId === 'string' &&
      typeof record.amount === 'number' &&
      record.amount >= 0 &&
      typeof record.at === 'string'
    )
  })
}

function sanitizeClassroom(raw: unknown): Classroom | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || typeof record.name !== 'string') return null
  const trimmedName = record.name.trim()
  if (!trimmedName) return null
  const students = Array.isArray(record.students)
    ? record.students.map(sanitizeStudent).filter((s): s is Student => s !== null)
    : []
  return {
    id: record.id,
    name: trimmedName,
    students,
    attendanceByDate: sanitizeAttendance(record.attendanceByDate),
    pointAwards: sanitizePointAwards(record.pointAwards),
    toolSlots:
      record.toolSlots && typeof record.toolSlots === 'object'
        ? (record.toolSlots as Record<string, unknown>)
        : {},
  }
}

export function migrateDocument(raw: unknown): ZingifiedDocument {
  if (!raw || typeof raw !== 'object') {
    return createEmptyDocument()
  }
  const record = raw as Record<string, unknown>
  const rawVersion = typeof record.schemaVersion === 'number' ? record.schemaVersion : 1
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    return createEmptyDocument()
  }

  const classes = Array.isArray(record.classes)
    ? record.classes.map(sanitizeClassroom).filter((c): c is Classroom => c !== null)
    : []

  const rawSettings =
    record.settings && typeof record.settings === 'object'
      ? (record.settings as Record<string, unknown>)
      : {}

  const rawSelectedId =
    typeof rawSettings.lastSelectedClassId === 'string'
      ? rawSettings.lastSelectedClassId
      : null
  const validSelectedId =
    rawSelectedId && classes.some((c) => c.id === rawSelectedId)
      ? rawSelectedId
      : (classes[0]?.id ?? null)

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes,
    hooks: Array.isArray(record.hooks) ? record.hooks : [],
    settings: {
      muted: Boolean(rawSettings.muted),
      lastSelectedClassId: validSelectedId,
      lastBackupAt:
        typeof rawSettings.lastBackupAt === 'string' ? rawSettings.lastBackupAt : null,
    },
  }
}

export function parseDocumentString(rawJson: string | null): ZingifiedDocument {
  if (!rawJson) return createEmptyDocument()
  try {
    return migrateDocument(JSON.parse(rawJson))
  } catch {
    return createEmptyDocument()
  }
}

export function loadDocument(): ZingifiedDocument {
  try {
    return parseDocumentString(localStorage.getItem(STORAGE_KEY))
  } catch {
    return createEmptyDocument()
  }
}

export type SaveResult = { ok: true } | { ok: false; message: string }

export function saveDocument(doc: ZingifiedDocument): SaveResult {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
    return { ok: true }
  } catch {
    return {
      ok: false,
      message:
        'Browser storage is full — export a Backup before closing or your latest changes may be lost.',
    }
  }
}

export function requestPersistentStorage(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist()
    }
  } catch {
    // Ignore unsupported environments
  }
}
