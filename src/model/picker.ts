import { getLocalDateKey, getStudentStatus } from './classroom'
import type {
  Classroom,
  PickerModeId,
  PickerToolSlot,
  Student,
} from './types'

export interface PickerModeDef {
  id: PickerModeId
  name: string
  shortName: string
  tagline: string
  vibeTag: string
  accentHex: string
  ctaLabel: string
  implemented: boolean
}

export const PICKER_MODES: readonly PickerModeDef[] = [
  {
    id: 'slot',
    name: 'Slot Machine',
    shortName: 'Slots',
    tagline: 'Pull the lever and spin the reels to land on a Student.',
    vibeTag: 'Classic Suspense',
    accentHex: '#2563EB',
    ctaLabel: 'Pull Lever',
    implemented: true,
  },
  {
    id: 'wheel',
    name: 'Spin Wheel',
    shortName: 'Wheel',
    tagline: 'Spin the big wheel and see who the pointer lands on.',
    vibeTag: 'Everyone Visible',
    accentHex: '#16A34A',
    ctaLabel: 'Spin Wheel',
    implemented: true,
  },
  {
    id: 'cards',
    name: 'Mystery Card Flip',
    shortName: 'Cards',
    tagline: 'Let the class pick a mystery card to reveal the chosen Student.',
    vibeTag: 'Class Choice',
    accentHex: '#7C3AED',
    ctaLabel: 'Pick a Card',
    implemented: true,
  },
  {
    id: 'gacha',
    name: 'Gacha Capsule',
    shortName: 'Gacha',
    tagline: 'Turn the crank to drop a surprise capsule and pop it open.',
    vibeTag: 'Toy Surprise',
    accentHex: '#E11D48',
    ctaLabel: 'Turn Crank',
    implemented: true,
  },
  {
    id: 'race',
    name: 'Student Race',
    shortName: 'Race',
    tagline: 'Line up the class and watch everyone sprint to the finish line.',
    vibeTag: 'Crowd Energy',
    accentHex: '#EA580C',
    ctaLabel: 'Start Race',
    implemented: true,
  },
  {
    id: 'claw',
    name: 'Claw Machine',
    shortName: 'Claw',
    tagline: 'Drop the arcade claw into the pile to hoist up a Student.',
    vibeTag: 'Tactile Drama',
    accentHex: '#0D9488',
    ctaLabel: 'Drop Claw',
    implemented: true,
  },
] as const

export const MIN_SUSPENSE_DURATION_SEC = 2
export const MAX_SUSPENSE_DURATION_SEC = 10
export const DEFAULT_SUSPENSE_DURATION_SEC = 4

export const SUSPENSE_DURATION_PRESETS = [
  { label: 'Fast', seconds: 2 },
  { label: 'Normal', seconds: 4 },
  { label: 'Suspense', seconds: 6 },
  { label: 'Drama', seconds: 9 },
] as const

/** Clamp a raw Suspense Duration value to 2s–10s, defaulting to 4s when invalid. */
export function clampSuspenseDuration(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SUSPENSE_DURATION_SEC
  }
  return Math.min(
    MAX_SUSPENSE_DURATION_SEC,
    Math.max(MIN_SUSPENSE_DURATION_SEC, Math.round(value)),
  )
}

const VALID_MODE_IDS = new Set<PickerModeId>(PICKER_MODES.map((m) => m.id))

export function getModeDef(id: PickerModeId): PickerModeDef {
  return PICKER_MODES.find((m) => m.id === id) ?? PICKER_MODES[0]
}

function sanitizeIdList(raw: unknown, validStudentIds: Set<string>): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of raw) {
    if (typeof item === 'string' && validStudentIds.has(item) && !seen.has(item)) {
      seen.add(item)
      result.push(item)
    }
  }
  return result
}

export function getPickerToolSlot(cls: Classroom): PickerToolSlot {
  const raw = cls.toolSlots.picker
  const record =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const validIds = new Set(cls.students.map((s) => s.id))

  const defaultMode = VALID_MODE_IDS.has(record.defaultMode as PickerModeId)
    ? (record.defaultMode as PickerModeId)
    : 'slot'

  const roundNumber =
    typeof record.roundNumber === 'number' &&
    Number.isInteger(record.roundNumber) &&
    record.roundNumber >= 1
      ? record.roundNumber
      : 1

  return {
    defaultMode,
    fairNoRepeat:
      typeof record.fairNoRepeat === 'boolean' ? record.fairNoRepeat : true,
    skipAbsent:
      typeof record.skipAbsent === 'boolean' ? record.skipAbsent : true,
    skipCountsAsPicked:
      typeof record.skipCountsAsPicked === 'boolean'
        ? record.skipCountsAsPicked
        : true,
    pickedIds: sanitizeIdList(record.pickedIds, validIds),
    excludedIds: sanitizeIdList(record.excludedIds, validIds),
    roundNumber,
    suspenseDurationSec: clampSuspenseDuration(record.suspenseDurationSec),
  }
}

export function updatePickerToolSlot(
  cls: Classroom,
  patch: Partial<PickerToolSlot>,
): Classroom {
  const next: PickerToolSlot = { ...getPickerToolSlot(cls), ...patch }
  next.suspenseDurationSec = clampSuspenseDuration(next.suspenseDurationSec)
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      picker: next,
    },
  }
}

export interface PickerPoolSnapshot {
  absent: Student[]
  excluded: Student[]
  eligible: Student[]
  pickedInRound: Student[]
  remaining: Student[]
}

export function getPickerPoolSnapshot(
  cls: Classroom,
  dateKey = getLocalDateKey(),
): PickerPoolSnapshot {
  const slot = getPickerToolSlot(cls)
  const excludedSet = new Set(slot.excludedIds)
  const absent: Student[] = []
  const excluded: Student[] = []
  const eligible: Student[] = []

  for (const student of cls.students) {
    const status = getStudentStatus(cls, student.id, dateKey)
    if (status === 'absent' && slot.skipAbsent) {
      absent.push(student)
    } else if (excludedSet.has(student.id)) {
      excluded.push(student)
    } else {
      eligible.push(student)
    }
  }

  const pickedSet = new Set(slot.pickedIds)
  const pickedInRound = eligible.filter((s) => pickedSet.has(s.id))
  const remaining = slot.fairNoRepeat
    ? eligible.filter((s) => !pickedSet.has(s.id))
    : eligible

  return { absent, excluded, eligible, pickedInRound, remaining }
}

/**
 * Return the active display list for a picker mode (`remaining` when non-empty, else `eligible`),
 * ensuring `winner` stays present when `includeWinner` is true (e.g. during/after a pick).
 */
export function getActiveDisplayStudents(
  remaining: Student[],
  eligible: Student[],
  winner: Student | null,
  includeWinner = winner !== null,
): Student[] {
  const base = remaining.length > 0 ? [...remaining] : [...eligible]
  if (includeWinner && winner && !base.some((s) => s.id === winner.id)) {
    base.push(winner)
  }
  return base
}

export type PickOutcome = 'nailed' | 'good' | 'skip'

export interface PickHistoryItem {
  id: string
  studentId: string
  studentName: string
  mode: PickerModeId
  outcome: PickOutcome | 'pending'
  pointsAwarded: number
  roundNumber: number
  at: string
}
