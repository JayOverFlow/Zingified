import { isAvatarId } from './avatars'
import { sanitizeCustomSubjects, sanitizeHooks } from './hooks'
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
      customSubjects: [],
    },
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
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

export function sanitizeClassroom(raw: unknown): Classroom | null {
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

function normalizeV0Document(record: Record<string, unknown>): Record<string, unknown> {
  const rawSettings =
    record.settings && typeof record.settings === 'object'
      ? (record.settings as Record<string, unknown>)
      : {}

  const classes = Array.isArray(record.classes)
    ? record.classes.map((cls) => {
        if (!cls || typeof cls !== 'object') return cls
        const c = cls as Record<string, unknown>
        const students = Array.isArray(c.students)
          ? c.students.map((stu) => {
              if (!stu || typeof stu !== 'object') return stu
              const s = stu as Record<string, unknown>
              return {
                ...s,
                avatar: s.avatar ?? s.avatarId,
              }
            })
          : c.students
        const pointAwards = Array.isArray(c.pointAwards)
          ? c.pointAwards.map((award) => {
              if (!award || typeof award !== 'object') return award
              const a = award as Record<string, unknown>
              return {
                ...a,
                amount: a.amount ?? a.points,
              }
            })
          : c.pointAwards
        return {
          ...c,
          students,
          pointAwards,
        }
      })
    : record.classes

  return {
    ...record,
    schemaVersion: 1,
    classes,
    settings: {
      ...rawSettings,
      muted: rawSettings.muted ?? rawSettings.soundMuted,
      lastSelectedClassId:
        rawSettings.lastSelectedClassId ?? rawSettings.activeClassId,
    },
  }
}

export type MigrateResult =
  | { ok: true; doc: ZingifiedDocument }
  | { ok: false; reason: 'future-version' | 'invalid'; message: string }

export function tryMigrateDocument(raw: unknown): MigrateResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, reason: 'invalid', message: 'Invalid document format.' }
  }
  let record = raw as Record<string, unknown>
  const rawVersion =
    record.schemaVersion === undefined
      ? 0
      : typeof record.schemaVersion === 'number'
        ? record.schemaVersion
        : NaN

  if (!Number.isInteger(rawVersion) || rawVersion < 0) {
    return { ok: false, reason: 'invalid', message: 'Invalid schemaVersion.' }
  }
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: 'future-version',
      message: 'Update Zingified to open this file',
    }
  }

  if (rawVersion < 1) {
    record = normalizeV0Document(record)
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
    ok: true,
    doc: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      classes,
      hooks: sanitizeHooks(record.hooks),
      settings: {
        muted: Boolean(rawSettings.muted),
        lastSelectedClassId: validSelectedId,
        lastBackupAt:
          typeof rawSettings.lastBackupAt === 'string'
            ? rawSettings.lastBackupAt
            : null,
        customSubjects: sanitizeCustomSubjects(rawSettings.customSubjects),
      },
    },
  }
}

export function migrateDocument(raw: unknown): ZingifiedDocument {
  const result = tryMigrateDocument(raw)
  return result.ok ? result.doc : createEmptyDocument()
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
        'Browser storage is full — changes could not be saved. Export a Backup now and free up browser storage space.',
    }
  }
}
