import { getLocalDateKey, getStudentStatus } from './classroom'
import type {
  Classroom,
  GroupMakerToolSlot,
  GroupMode,
  GroupNameTheme,
  GroupSavedPreset,
  GroupTeam,
  Student,
} from './types'

export interface TeamPalette {
  bg: string
  ink: string
  tint: string
  label: string
}

// High-contrast neo-brutalist color-block accents (Electric Cobalt primary, zero yellow)
export const TEAM_PALETTES: readonly TeamPalette[] = [
  { bg: '#2563EB', ink: '#FFFFFF', tint: '#EFF6FF', label: 'Cobalt' },
  { bg: '#16A34A', ink: '#FFFFFF', tint: '#F0FDF4', label: 'Emerald' },
  { bg: '#7C3AED', ink: '#FFFFFF', tint: '#F5F3FF', label: 'Violet' },
  { bg: '#E11D48', ink: '#FFFFFF', tint: '#FFF1F2', label: 'Rose' },
  { bg: '#0D9488', ink: '#FFFFFF', tint: '#F0FDFA', label: 'Teal' },
  { bg: '#C2410C', ink: '#FFFFFF', tint: '#FFF7ED', label: 'Rust' },
  { bg: '#4338CA', ink: '#FFFFFF', tint: '#EEF2FF', label: 'Indigo' },
  { bg: '#111111', ink: '#60A5FA', tint: '#F3F4F6', label: 'Ink' },
]

export const GROUP_NAME_THEMES: readonly { id: GroupNameTheme; label: string }[] = [
  { id: 'animals', label: 'Wild Animals' },
  { id: 'space', label: 'Space Crew' },
  { id: 'snacks', label: 'Snack Squad' },
  { id: 'classic', label: 'Numbered' },
]

const THEME_NAMES: Record<GroupNameTheme, readonly string[]> = {
  animals: [
    'Cosmic Otters',
    'Turbo Foxes',
    'Neon Narwhals',
    'Rocket Owls',
    'Velvet Pandas',
    'Electric Geckos',
    'Ninja Koalas',
    'Sonic Capybaras',
    'Polar Badgers',
    'Laser Lynx',
    'Pixel Penguins',
    'Mighty Axolotls',
  ],
  space: [
    'Orbit Crew',
    'Nova Pilots',
    'Comet Riders',
    'Pulsar Squad',
    'Nebula Rangers',
    'Lunar Rovers',
    'Gravity Club',
    'Meteor Scouts',
    'Starlight Pods',
    'Quasar Fleet',
    'Eclipse Unit',
    'Apollo Makers',
  ],
  snacks: [
    'Zesty Tacos',
    'Crunch Pretzels',
    'Berry Waffles',
    'Mochi Club',
    'Sizzle Dumplings',
    'Maple Pancakes',
    'Crispy Nachos',
    'Bagel Bandits',
    'Noodle Ninjas',
    'Mint Sorbet',
    'Popcorn Posse',
    'Fizzy Sodas',
  ],
  classic: [
    'Team 1',
    'Team 2',
    'Team 3',
    'Team 4',
    'Team 5',
    'Team 6',
    'Team 7',
    'Team 8',
    'Team 9',
    'Team 10',
    'Team 11',
    'Team 12',
  ],
}

const VALID_MODES: readonly GroupMode[] = ['byTeams', 'bySize']
const VALID_THEMES: readonly GroupNameTheme[] = ['animals', 'space', 'snacks', 'classic']

function clampStepper(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(8, Math.max(2, Math.round(value)))
}

function sanitizeTeam(
  raw: unknown,
  idx: number,
  validStudentIds: Set<string>,
): GroupTeam | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.name !== 'string') return null
  const name = r.name.trim()
  if (!name) return null
  const memberIds = Array.isArray(r.memberIds)
    ? r.memberIds.filter(
        (id): id is string => typeof id === 'string' && validStudentIds.has(id),
      )
    : []
  const captainId =
    typeof r.captainId === 'string' && memberIds.includes(r.captainId)
      ? r.captainId
      : null
  const score =
    typeof r.score === 'number' && Number.isFinite(r.score) && r.score >= 0
      ? Math.floor(r.score)
      : 0
  const colorIndex =
    typeof r.colorIndex === 'number' && Number.isFinite(r.colorIndex) && r.colorIndex >= 0
      ? Math.floor(r.colorIndex)
      : idx
  return { id: r.id, name, colorIndex, memberIds, captainId, score }
}

export function getGroupMakerToolSlot(cls: Classroom): GroupMakerToolSlot {
  const raw = cls.toolSlots.groups
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const validStudentIds = new Set(cls.students.map((s) => s.id))

  const mode = VALID_MODES.includes(r.mode as GroupMode)
    ? (r.mode as GroupMode)
    : 'byTeams'
  const nameTheme = VALID_THEMES.includes(r.nameTheme as GroupNameTheme)
    ? (r.nameTheme as GroupNameTheme)
    : 'animals'

  const teams = Array.isArray(r.teams)
    ? r.teams
        .map((t, idx) => sanitizeTeam(t, idx, validStudentIds))
        .filter((t): t is GroupTeam => t !== null)
    : []
  const validTeamIds = new Set(teams.map((t) => t.id))

  const lockedByTeam: Record<string, string> = {}
  if (r.lockedByTeam && typeof r.lockedByTeam === 'object') {
    for (const [sid, tid] of Object.entries(r.lockedByTeam as Record<string, unknown>)) {
      if (
        validStudentIds.has(sid) &&
        typeof tid === 'string' &&
        (validTeamIds.size === 0 || validTeamIds.has(tid))
      ) {
        lockedByTeam[sid] = tid
      }
    }
  }

  const excludedIds = Array.isArray(r.excludedIds)
    ? r.excludedIds.filter(
        (id): id is string => typeof id === 'string' && validStudentIds.has(id),
      )
    : []

  const keepApartPairs: [string, string][] = Array.isArray(r.keepApartPairs)
    ? r.keepApartPairs.filter(
        (pair): pair is [string, string] =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          typeof pair[0] === 'string' &&
          typeof pair[1] === 'string' &&
          validStudentIds.has(pair[0]) &&
          validStudentIds.has(pair[1]) &&
          pair[0] !== pair[1],
      )
    : []

  const savedPresets: GroupSavedPreset[] = Array.isArray(r.savedPresets)
    ? (r.savedPresets as GroupSavedPreset[])
    : []

  return {
    mode,
    teamCount: clampStepper(r.teamCount, 4),
    teamSize: clampStepper(r.teamSize, 3),
    nameTheme,
    skipAbsent: r.skipAbsent === undefined ? true : Boolean(r.skipAbsent),
    pickCaptains: Boolean(r.pickCaptains),
    excludedIds,
    lockedByTeam,
    keepApartPairs,
    teams,
    savedPresets,
  }
}

export function updateGroupMakerToolSlot(
  cls: Classroom,
  updater: (slot: GroupMakerToolSlot) => GroupMakerToolSlot,
): Classroom {
  const next = updater(getGroupMakerToolSlot(cls))
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      groups: next,
    },
  }
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function generateTeamNames(
  theme: GroupNameTheme,
  count: number,
  avoid: string[] = [],
): string[] {
  if (theme === 'classic') {
    const pool = THEME_NAMES.classic
    const fresh = pool.filter((n) => !avoid.includes(n))
    const fallback = pool.filter((n) => avoid.includes(n))
    const combined = [...fresh, ...fallback]
    return Array.from({ length: count }, (_, i) => combined[i % combined.length])
  }
  const pool = THEME_NAMES[theme]
  const fresh = shuffleArray(pool.filter((n) => !avoid.includes(n)))
  const fallback = shuffleArray(pool.filter((n) => avoid.includes(n)))
  const combined = [...fresh, ...fallback]
  return Array.from({ length: count }, (_, i) => combined[i % combined.length])
}

export function getEligibleAndSkipped(
  cls: Classroom,
  dateKey = getLocalDateKey(),
): { eligible: Student[]; absent: Student[]; benched: Student[] } {
  const slot = getGroupMakerToolSlot(cls)
  const excludedSet = new Set(slot.excludedIds)
  const eligible: Student[] = []
  const absent: Student[] = []
  const benched: Student[] = []

  for (const s of cls.students) {
    const status = getStudentStatus(cls, s.id, dateKey)
    if (status === 'absent') {
      absent.push(s)
      if (!slot.skipAbsent && !excludedSet.has(s.id)) {
        eligible.push(s)
      }
      continue
    }
    if (excludedSet.has(s.id)) {
      benched.push(s)
      continue
    }
    eligible.push(s)
  }

  return { eligible, absent, benched }
}

export function computeTeamLayout(
  eligibleCount: number,
  mode: GroupMode,
  teamCount: number,
  teamSize: number,
): { count: number; sizes: number[]; summary: string } {
  if (eligibleCount <= 0) {
    return { count: 0, sizes: [], summary: 'No eligible Students' }
  }
  const maxTeams = Math.min(8, Math.max(2, eligibleCount))
  let count: number
  if (mode === 'byTeams') {
    count = Math.min(maxTeams, Math.max(2, teamCount))
    if (eligibleCount === 1) count = 1
  } else {
    const safeSize = Math.max(2, teamSize)
    if (eligibleCount <= safeSize) {
      count = 1
    } else {
      // Balance remainders so we avoid a lonely team of 1 whenever possible
      const floorTeams = Math.floor(eligibleCount / safeSize)
      const ceilTeams = Math.ceil(eligibleCount / safeSize)
      const rem = eligibleCount % safeSize
      count = rem === 1 && floorTeams >= 2 ? floorTeams : ceilTeams
      count = Math.min(8, Math.max(2, count))
    }
  }

  const base = Math.floor(eligibleCount / count)
  const extra = eligibleCount % count
  const sizes = Array.from({ length: count }, (_, i) =>
    i < extra ? base + 1 : base,
  )
  const minS = Math.min(...sizes)
  const maxS = Math.max(...sizes)
  const sizeDesc = minS === maxS ? `${minS} each` : sizes.join(', ')
  const summary = `${eligibleCount} ready → ${count} ${count === 1 ? 'team' : 'teams'} (${sizeDesc})`
  return { count, sizes, summary }
}

function countKeepApartViolations(
  buckets: string[][],
  pairs: [string, string][],
): number {
  if (pairs.length === 0) return 0
  let violations = 0
  for (const [a, b] of pairs) {
    for (const bucket of buckets) {
      if (bucket.includes(a) && bucket.includes(b)) {
        violations++
      }
    }
  }
  return violations
}

export interface DealResult {
  teams: GroupTeam[]
  dealOrder: { studentId: string; teamIndex: number }[]
  lockedKeptIds: string[]
}

export function dealTeams(
  cls: Classroom,
  options?: { rerollNames?: boolean; dateKey?: string },
): DealResult {
  const slot = getGroupMakerToolSlot(cls)
  const { eligible } = getEligibleAndSkipped(cls, options?.dateKey)
  const { count } = computeTeamLayout(
    eligible.length,
    slot.mode,
    slot.teamCount,
    slot.teamSize,
  )
  if (count === 0) {
    return { teams: [], dealOrder: [], lockedKeptIds: [] }
  }

  const eligibleIds = new Set(eligible.map((s) => s.id))
  const teamIds = Array.from({ length: count }, (_, i) => `team-${i + 1}`)

  const lockedBuckets: string[][] = Array.from({ length: count }, () => [])
  const lockedSet = new Set<string>()
  for (const [studentId, teamId] of Object.entries(slot.lockedByTeam)) {
    if (!eligibleIds.has(studentId)) continue
    const idx = teamIds.indexOf(teamId)
    if (idx !== -1) {
      lockedBuckets[idx].push(studentId)
      lockedSet.add(studentId)
    }
  }

  const unlockedIds = eligible
    .map((s) => s.id)
    .filter((id) => !lockedSet.has(id))

  let bestBuckets: string[][] = []
  let bestViolations = Number.POSITIVE_INFINITY
  let bestOrder: { studentId: string; teamIndex: number }[] = []

  const attempts = slot.keepApartPairs.length > 0 ? 28 : 1
  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = lockedBuckets.map((b) => [...b])
    const shuffled = shuffleArray(unlockedIds)
    const order: { studentId: string; teamIndex: number }[] = []

    for (const sid of shuffled) {
      let minLen = Number.POSITIVE_INFINITY
      let targetIdx = 0
      for (let i = 0; i < count; i++) {
        if (candidate[i].length < minLen) {
          minLen = candidate[i].length
          targetIdx = i
        }
      }
      candidate[targetIdx].push(sid)
      order.push({ studentId: sid, teamIndex: targetIdx })
    }

    const v = countKeepApartViolations(candidate, slot.keepApartPairs)
    if (v < bestViolations) {
      bestViolations = v
      bestBuckets = candidate
      bestOrder = order
      if (v === 0) break
    }
  }

  const keepExistingNames =
    !options?.rerollNames &&
    slot.teams.length === count &&
    slot.teams.every((t) => t.name.trim().length > 0)

  const existingNames = slot.teams.map((t) => t.name)
  const freshNames = generateTeamNames(
    slot.nameTheme,
    count,
    options?.rerollNames ? existingNames : [],
  )

  const teams: GroupTeam[] = bestBuckets.map((memberIds, i) => {
    const name = keepExistingNames ? slot.teams[i].name : freshNames[i]
    const captainId =
      slot.pickCaptains && memberIds.length > 0
        ? memberIds[Math.floor(Math.random() * memberIds.length)]
        : null
    return {
      id: teamIds[i],
      name,
      colorIndex: i % TEAM_PALETTES.length,
      memberIds,
      captainId,
      score: 0,
    }
  })

  return {
    teams,
    dealOrder: bestOrder,
    lockedKeptIds: Array.from(lockedSet),
  }
}

export function swapTeamStudents(
  slot: GroupMakerToolSlot,
  studentAId: string,
  studentBId: string,
): GroupMakerToolSlot {
  if (studentAId === studentBId) return slot
  const teams = slot.teams.map((t) => ({ ...t, memberIds: [...t.memberIds] }))
  let posA: { tIdx: number; mIdx: number } | null = null
  let posB: { tIdx: number; mIdx: number } | null = null
  teams.forEach((t, tIdx) => {
    const iA = t.memberIds.indexOf(studentAId)
    if (iA !== -1) posA = { tIdx, mIdx: iA }
    const iB = t.memberIds.indexOf(studentBId)
    if (iB !== -1) posB = { tIdx, mIdx: iB }
  })
  if (!posA || !posB) return slot
  const a = posA as { tIdx: number; mIdx: number }
  const b = posB as { tIdx: number; mIdx: number }
  teams[a.tIdx].memberIds[a.mIdx] = studentBId
  teams[b.tIdx].memberIds[b.mIdx] = studentAId

  const nextLocked = { ...slot.lockedByTeam }
  if (nextLocked[studentAId]) nextLocked[studentAId] = teams[b.tIdx].id
  if (nextLocked[studentBId]) nextLocked[studentBId] = teams[a.tIdx].id

  return { ...slot, teams, lockedByTeam: nextLocked }
}

export function moveStudentToTeam(
  slot: GroupMakerToolSlot,
  studentId: string,
  targetTeamId: string,
): GroupMakerToolSlot {
  if (!slot.teams.some((t) => t.id === targetTeamId)) return slot
  const teams = slot.teams.map((t) => {
    const without = t.memberIds.filter((id) => id !== studentId)
    return t.id === targetTeamId
      ? { ...t, memberIds: [...without, studentId] }
      : { ...t, memberIds: without }
  })
  const nextLocked = { ...slot.lockedByTeam }
  if (nextLocked[studentId]) nextLocked[studentId] = targetTeamId
  return { ...slot, teams, lockedByTeam: nextLocked }
}

export function toggleLockStudent(
  slot: GroupMakerToolSlot,
  studentId: string,
  teamId: string,
): GroupMakerToolSlot {
  const nextLocked = { ...slot.lockedByTeam }
  if (nextLocked[studentId] === teamId) {
    delete nextLocked[studentId]
  } else {
    nextLocked[studentId] = teamId
  }
  return { ...slot, lockedByTeam: nextLocked }
}

export function renameTeam(
  slot: GroupMakerToolSlot,
  teamId: string,
  rawName: string,
): GroupMakerToolSlot {
  const trimmed = rawName.trim()
  if (!trimmed) return slot
  return {
    ...slot,
    teams: slot.teams.map((t) =>
      t.id === teamId ? { ...t, name: trimmed } : t,
    ),
  }
}

export function rerollAllTeamNames(slot: GroupMakerToolSlot): GroupMakerToolSlot {
  if (slot.teams.length === 0) return slot
  const avoid = slot.teams.map((t) => t.name)
  const fresh = generateTeamNames(slot.nameTheme, slot.teams.length, avoid)
  return {
    ...slot,
    teams: slot.teams.map((t, i) => ({ ...t, name: fresh[i] ?? t.name })),
  }
}

export function rerollSingleTeamName(
  slot: GroupMakerToolSlot,
  teamId: string,
): GroupMakerToolSlot {
  if (slot.teams.length === 0) return slot
  const used = slot.teams.map((t) => t.name)
  const [replacement] = generateTeamNames(slot.nameTheme, 1, used)
  if (!replacement) return slot
  return {
    ...slot,
    teams: slot.teams.map((t) =>
      t.id === teamId ? { ...t, name: replacement } : t,
    ),
  }
}

export function adjustTeamScore(
  slot: GroupMakerToolSlot,
  teamId: string,
  delta: number,
): GroupMakerToolSlot {
  return {
    ...slot,
    teams: slot.teams.map((t) =>
      t.id === teamId ? { ...t, score: Math.max(0, t.score + delta) } : t,
    ),
  }
}

export function resetTeamScores(slot: GroupMakerToolSlot): GroupMakerToolSlot {
  return {
    ...slot,
    teams: slot.teams.map((t) => ({ ...t, score: 0 })),
  }
}
