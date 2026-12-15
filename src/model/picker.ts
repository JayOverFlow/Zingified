import { getLocalDateKey, getStudentStatus } from './classroom'
import type {
  Classroom,
  PickerSkinId,
  PickerToolSlot,
  Student,
} from './types'

export interface PickerSkinDef {
  id: PickerSkinId
  name: string
  shortName: string
  tagline: string
  paceLabel: string
  vibeTag: string
  accentHex: string
  ctaLabel: string
  implemented: boolean
}

export const PICKER_SKINS: readonly PickerSkinDef[] = [
  {
    id: 'slot',
    name: 'Slot Machine',
    shortName: 'Slots',
    tagline: '3-row vertical reel drum — center payline wins + pull lever',
    paceLabel: '2.7s · Punchy',
    vibeTag: 'Classic Suspense',
    accentHex: '#2563EB',
    ctaLabel: 'Pull Lever',
    implemented: true,
  },
  {
    id: 'wheel',
    name: 'Spin Wheel',
    shortName: 'Wheel',
    tagline: 'Prize wheel with peg ticks & flapper bounce',
    paceLabel: '3.4s · Smooth',
    vibeTag: 'Everyone Visible',
    accentHex: '#16A34A',
    ctaLabel: 'Spin Wheel',
    implemented: false,
  },
  {
    id: 'cards',
    name: 'Mystery Card Flip',
    shortName: 'Cards',
    tagline: 'Shuffle 6 cards — auto-flip or let class pick #1–6',
    paceLabel: '1.8s · Snappy',
    vibeTag: 'Class Choice',
    accentHex: '#7C3AED',
    ctaLabel: 'Shuffle & Flip',
    implemented: false,
  },
  {
    id: 'gacha',
    name: 'Gacha Capsule',
    shortName: 'Gacha',
    tagline: 'Turn the crank, drop a capsule & pop it open',
    paceLabel: '2.6s · Playful',
    vibeTag: 'Toy Surprise',
    accentHex: '#E11D48',
    ctaLabel: 'Turn Crank',
    implemented: false,
  },
  {
    id: 'race',
    name: 'Horse Race',
    shortName: 'Race',
    tagline: '6-lane sprint with lead changes & photo finish',
    paceLabel: '3.8s · Hype',
    vibeTag: 'Crowd Energy',
    accentHex: '#EA580C',
    ctaLabel: 'Start Race',
    implemented: false,
  },
  {
    id: 'claw',
    name: 'Claw Machine',
    shortName: 'Claw',
    tagline: 'Arcade crane glides, drops & hoists a Student',
    paceLabel: '3.0s · Arcade',
    vibeTag: 'Tactile Drama',
    accentHex: '#0D9488',
    ctaLabel: 'Drop Claw',
    implemented: false,
  },
] as const

const VALID_SKIN_IDS = new Set<PickerSkinId>(PICKER_SKINS.map((s) => s.id))

export function getSkinDef(id: PickerSkinId): PickerSkinDef {
  return PICKER_SKINS.find((s) => s.id === id) ?? PICKER_SKINS[0]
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

  const defaultSkin = VALID_SKIN_IDS.has(record.defaultSkin as PickerSkinId)
    ? (record.defaultSkin as PickerSkinId)
    : 'slot'

  const roundNumber =
    typeof record.roundNumber === 'number' &&
    Number.isInteger(record.roundNumber) &&
    record.roundNumber >= 1
      ? record.roundNumber
      : 1

  return {
    defaultSkin,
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
  }
}

export function updatePickerToolSlot(
  cls: Classroom,
  patch: Partial<PickerToolSlot>,
): Classroom {
  const next: PickerToolSlot = { ...getPickerToolSlot(cls), ...patch }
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

export type PickOutcome = 'nailed' | 'good' | 'skip'

export interface PickHistoryItem {
  id: string
  studentId: string
  studentName: string
  skin: PickerSkinId
  outcome: PickOutcome | 'pending'
  pointsAwarded: number
  roundNumber: number
  at: string
}
