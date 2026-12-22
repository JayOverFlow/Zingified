import { getLocalDateKey, getStudentStatus } from './classroom'
import {
  DEFAULT_SUSPENSE_DURATION_SEC,
  MAX_SUSPENSE_DURATION_SEC,
  MIN_SUSPENSE_DURATION_SEC,
  SUSPENSE_DURATION_PRESETS,
  clampSuspenseDuration,
} from './picker'
import { createId } from './storage'
import type {
  Classroom,
  GroupMakerToolSlot,
  GroupMode,
  GroupNameTheme,
  GroupRevealModeId,
  GroupSavedPreset,
  GroupTeam,
  Student,
} from './types'

export {
  DEFAULT_SUSPENSE_DURATION_SEC,
  MAX_SUSPENSE_DURATION_SEC,
  MIN_SUSPENSE_DURATION_SEC,
  SUSPENSE_DURATION_PRESETS,
  clampSuspenseDuration,
}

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
const VALID_REVEAL_MODES: readonly GroupRevealModeId[] = [
  'card-deal',
  'boat-sinking',
  'plinko-drop',
]
export const DEFAULT_GROUP_REVEAL_MODE: GroupRevealModeId = 'card-deal'

export interface GroupModeMeta {
  id: GroupRevealModeId
  name: string
  shortName: string
  vibeTag: string
  tagline: string
  ctaLabel: string
  accentHex: string
  tintHex: string
}

export const GROUP_MAKER_MODES: readonly GroupModeMeta[] = [
  {
    id: 'card-deal',
    name: 'Card Deal',
    shortName: 'Cards',
    vibeTag: 'Classic Table',
    tagline: 'Deal Students round-robin into team zones with crisp card snaps.',
    ctaLabel: 'Shuffle & Deal',
    accentHex: '#2563EB',
    tintHex: '#EFF6FF',
  },
  {
    id: 'boat-sinking',
    name: 'The Boat Is Sinking',
    shortName: 'Lifeboats',
    vibeTag: 'Wave Scramble',
    tagline:
      'Choppy cobalt wave scramble into balanced color-coded lifeboats — zero eliminations.',
    ctaLabel: 'Sound the Horn',
    accentHex: '#0D9488',
    tintHex: '#F0FDFA',
  },
  {
    id: 'plinko-drop',
    name: 'Plinko Drop',
    shortName: 'Plinko',
    vibeTag: 'Arcade Pegs',
    tagline:
      'Staggered wave of avatars bouncing down arcade pegs into colored team bins.',
    ctaLabel: 'Drop the Wave',
    accentHex: '#7C3AED',
    tintHex: '#F5F3FF',
  },
] as const

export function getGroupModeMeta(id: GroupRevealModeId): GroupModeMeta {
  return GROUP_MAKER_MODES.find((m) => m.id === id) ?? GROUP_MAKER_MODES[0]
}

const VALID_THEMES: readonly GroupNameTheme[] = ['animals', 'space', 'snacks', 'classic']

function sanitizeRevealMode(value: unknown): GroupRevealModeId {
  return VALID_REVEAL_MODES.includes(value as GroupRevealModeId)
    ? (value as GroupRevealModeId)
    : DEFAULT_GROUP_REVEAL_MODE
}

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

  const savedPresets: GroupSavedPreset[] = []
  if (Array.isArray(r.savedPresets)) {
    for (const rawPreset of r.savedPresets) {
      if (!rawPreset || typeof rawPreset !== 'object') continue
      const p = rawPreset as Record<string, unknown>
      if (typeof p.id !== 'string' || typeof p.label !== 'string') continue
      const label = p.label.trim()
      if (!label) continue
      const pTeams = Array.isArray(p.teams)
        ? p.teams
            .map((t, idx) => sanitizeTeam(t, idx, validStudentIds))
            .filter((t): t is GroupTeam => t !== null)
        : []
      savedPresets.push({
        id: p.id,
        label,
        savedAt: typeof p.savedAt === 'string' ? p.savedAt : '',
        mode: VALID_MODES.includes(p.mode as GroupMode)
          ? (p.mode as GroupMode)
          : 'byTeams',
        teamCount: clampStepper(p.teamCount, 4),
        teamSize: clampStepper(p.teamSize, 3),
        teams: pTeams,
      })
    }
  }

  return {
    defaultMode: sanitizeRevealMode(r.defaultMode),
    animationDurationSec: clampSuspenseDuration(r.animationDurationSec),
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
  const sanitized: GroupMakerToolSlot = {
    ...next,
    defaultMode: sanitizeRevealMode(next.defaultMode),
    animationDurationSec: clampSuspenseDuration(next.animationDurationSec),
  }
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      groups: sanitized,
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
      if (!slot.skipAbsent) {
        if (excludedSet.has(s.id)) {
          benched.push(s)
        } else {
          eligible.push(s)
        }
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

function repairKeepApart(
  buckets: string[][],
  lockedSet: Set<string>,
  pairs: [string, string][],
): void {
  if (pairs.length === 0 || buckets.length < 2) return
  let current = countKeepApartViolations(buckets, pairs)
  if (current === 0) return

  let improved = true
  while (improved && current > 0) {
    improved = false
    for (let t1 = 0; t1 < buckets.length && !improved; t1++) {
      for (let i1 = 0; i1 < buckets[t1].length && !improved; i1++) {
        const s1 = buckets[t1][i1]
        if (lockedSet.has(s1)) continue
        for (let t2 = t1 + 1; t2 < buckets.length && !improved; t2++) {
          for (let i2 = 0; i2 < buckets[t2].length && !improved; i2++) {
            const s2 = buckets[t2][i2]
            if (lockedSet.has(s2)) continue
            buckets[t1][i1] = s2
            buckets[t2][i2] = s1
            const next = countKeepApartViolations(buckets, pairs)
            if (next < current) {
              current = next
              improved = true
            } else {
              buckets[t1][i1] = s1
              buckets[t2][i2] = s2
            }
          }
        }
      }
    }
  }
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
  const usedTeamIds = new Set<string>()
  const teamIds = Array.from({ length: count }, (_, i) => {
    const existingId = slot.teams[i]?.id
    if (existingId && !usedTeamIds.has(existingId)) {
      usedTeamIds.add(existingId)
      return existingId
    }
    let candidate = `team-${i + 1}`
    let suffix = i + 1
    while (usedTeamIds.has(candidate)) {
      suffix++
      candidate = `team-${suffix}`
    }
    usedTeamIds.add(candidate)
    return candidate
  })

  const lockedBuckets: string[][] = Array.from({ length: count }, () => [])
  const lockedSet = new Set<string>()
  for (const [studentId, teamId] of Object.entries(slot.lockedByTeam)) {
    if (!eligibleIds.has(studentId)) continue
    let idx = teamIds.indexOf(teamId)
    if (idx === -1) {
      const match = /^team-(\d+)$/.exec(teamId)
      if (match) {
        const parsed = Number(match[1]) - 1
        if (parsed >= 0 && parsed < count) {
          idx = parsed
        }
      }
    }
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

  const attempts = slot.keepApartPairs.length > 0 ? 32 : 1
  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = lockedBuckets.map((b) => [...b])
    const shuffled = shuffleArray(unlockedIds)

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
    }

    const v = countKeepApartViolations(candidate, slot.keepApartPairs)
    if (v < bestViolations) {
      bestViolations = v
      bestBuckets = candidate
      if (v === 0) break
    }
  }

  if (bestViolations > 0 && count > 1) {
    repairKeepApart(bestBuckets, lockedSet, slot.keepApartPairs)
  }

  // Build round-robin dealOrder matching final buckets (unlocked students only)
  const unlockedByBucket = bestBuckets.map((b) =>
    b.filter((id) => !lockedSet.has(id)),
  )
  const maxUnlocked = Math.max(0, ...unlockedByBucket.map((b) => b.length))
  for (let round = 0; round < maxUnlocked; round++) {
    for (let tIdx = 0; tIdx < count; tIdx++) {
      const sid = unlockedByBucket[tIdx][round]
      if (sid) {
        bestOrder.push({ studentId: sid, teamIndex: tIdx })
      }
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

  for (const team of teams) {
    if (team.captainId && !team.memberIds.includes(team.captainId)) {
      team.captainId = slot.pickCaptains ? (team.memberIds[0] ?? null) : null
    }
  }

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
    const memberIds = t.id === targetTeamId ? [...without, studentId] : without
    const captainId =
      t.captainId && memberIds.includes(t.captainId)
        ? t.captainId
        : slot.pickCaptains
          ? (memberIds[0] ?? null)
          : null
    return { ...t, memberIds, captainId }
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

export function getActiveRulesCount(slot: GroupMakerToolSlot): number {
  return (
    slot.keepApartPairs.length +
    (slot.pickCaptains ? 1 : 0) +
    (!slot.skipAbsent ? 1 : 0)
  )
}

export function toggleSkipAbsent(slot: GroupMakerToolSlot): GroupMakerToolSlot {
  return { ...slot, skipAbsent: !slot.skipAbsent }
}

export function togglePickCaptains(slot: GroupMakerToolSlot): GroupMakerToolSlot {
  const nextPick = !slot.pickCaptains
  const teams = nextPick
    ? slot.teams.map((t) => {
        if (t.captainId && t.memberIds.includes(t.captainId)) return t
        const captainId =
          t.memberIds.length > 0
            ? t.memberIds[Math.floor(Math.random() * t.memberIds.length)]
            : null
        return { ...t, captainId }
      })
    : slot.teams
  return { ...slot, pickCaptains: nextPick, teams }
}

export function setTeamCaptain(
  slot: GroupMakerToolSlot,
  teamId: string,
  studentId: string,
): GroupMakerToolSlot {
  return {
    ...slot,
    teams: slot.teams.map((t) =>
      t.id === teamId && t.memberIds.includes(studentId)
        ? { ...t, captainId: studentId }
        : t,
    ),
  }
}

export function addKeepApartPair(
  slot: GroupMakerToolSlot,
  studentAId: string,
  studentBId: string,
): GroupMakerToolSlot {
  if (!studentAId || !studentBId || studentAId === studentBId) return slot
  const exists = slot.keepApartPairs.some(
    ([a, b]) =>
      (a === studentAId && b === studentBId) ||
      (a === studentBId && b === studentAId),
  )
  if (exists) return slot
  return {
    ...slot,
    keepApartPairs: [...slot.keepApartPairs, [studentAId, studentBId]],
  }
}

export function removeKeepApartPair(
  slot: GroupMakerToolSlot,
  index: number,
): GroupMakerToolSlot {
  return {
    ...slot,
    keepApartPairs: slot.keepApartPairs.filter((_, i) => i !== index),
  }
}

export function countTeamKeepApartViolations(slot: GroupMakerToolSlot): number {
  return countKeepApartViolations(
    slot.teams.map((t) => t.memberIds),
    slot.keepApartPairs,
  )
}

export function saveGroupPreset(
  slot: GroupMakerToolSlot,
  rawLabel: string,
): GroupMakerToolSlot {
  const label = rawLabel.trim()
  if (!label || slot.teams.length === 0) return slot
  const savedAt = new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  const preset: GroupSavedPreset = {
    id: createId('preset'),
    label,
    savedAt,
    mode: slot.mode,
    teamCount: slot.teamCount,
    teamSize: slot.teamSize,
    teams: slot.teams.map((t) => ({ ...t, memberIds: [...t.memberIds] })),
  }
  return {
    ...slot,
    savedPresets: [preset, ...slot.savedPresets],
  }
}

export function loadGroupPreset(
  slot: GroupMakerToolSlot,
  presetId: string,
): GroupMakerToolSlot {
  const preset = slot.savedPresets.find((p) => p.id === presetId)
  if (!preset) return slot
  return {
    ...slot,
    mode: preset.mode,
    teamCount: preset.teamCount,
    teamSize: preset.teamSize,
    teams: preset.teams.map((t) => ({ ...t, memberIds: [...t.memberIds] })),
  }
}

export function deleteGroupPreset(
  slot: GroupMakerToolSlot,
  presetId: string,
): GroupMakerToolSlot {
  return {
    ...slot,
    savedPresets: slot.savedPresets.filter((p) => p.id !== presetId),
  }
}

export function toggleBenchStudent(
  slot: GroupMakerToolSlot,
  studentId: string,
): GroupMakerToolSlot {
  const isBenched = slot.excludedIds.includes(studentId)
  if (isBenched) {
    return {
      ...slot,
      excludedIds: slot.excludedIds.filter((id) => id !== studentId),
    }
  }
  const nextLocked = { ...slot.lockedByTeam }
  delete nextLocked[studentId]
  const teams = slot.teams.map((t) => {
    const memberIds = t.memberIds.filter((id) => id !== studentId)
    const captainId =
      t.captainId && memberIds.includes(t.captainId)
        ? t.captainId
        : slot.pickCaptains
          ? (memberIds[0] ?? null)
          : null
    return { ...t, memberIds, captainId }
  })
  return {
    ...slot,
    excludedIds: [...slot.excludedIds, studentId],
    lockedByTeam: nextLocked,
    teams,
  }
}
