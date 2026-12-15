import { getLocalDateKey, getStudentStatus } from './classroom'
import type { Classroom, LeaderboardToolSlot, Student } from './types'

export const DEFAULT_TERM_LABEL = 'Current Term'

export const LEADERBOARD_PRIMARY_COLOR = '#2563EB'

/** Non-cobalt, zero-yellow color-block accents for non-#1 Race Bars. */
export const OTHER_BAR_PALETTE = [
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#16A34A', // Emerald
  '#E11D48', // Rose
  '#4338CA', // Indigo
] as const

export interface RankedStudent {
  student: Student
  points: number
  rank: number
  tied: boolean
  isAbsent: boolean
  awardCount: number
  lastAwardAt: string | null
}

export function getLeaderboardToolSlot(cls: Classroom): LeaderboardToolSlot {
  const raw = cls.toolSlots.leaderboard
  const record =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const termLabel =
    typeof record.termLabel === 'string' && record.termLabel.trim()
      ? record.termLabel.trim()
      : DEFAULT_TERM_LABEL
  const lastResetAt =
    typeof record.lastResetAt === 'string' && record.lastResetAt.trim()
      ? record.lastResetAt
      : null
  return { termLabel, lastResetAt }
}

export function updateLeaderboardToolSlot(
  cls: Classroom,
  patch: Partial<LeaderboardToolSlot>,
): Classroom {
  const next: LeaderboardToolSlot = { ...getLeaderboardToolSlot(cls), ...patch }
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      leaderboard: next,
    },
  }
}

export function resetLeaderboardClass(
  cls: Classroom,
  nextTermLabel?: string,
  resetAt = new Date().toISOString(),
): Classroom {
  const current = getLeaderboardToolSlot(cls)
  const trimmed = nextTermLabel?.trim()
  const updated = updateLeaderboardToolSlot(cls, {
    termLabel: trimmed || current.termLabel,
    lastResetAt: resetAt,
  })
  return {
    ...updated,
    pointAwards: [],
  }
}

export function computeStandings(
  cls: Classroom,
  dateKey = getLocalDateKey(),
): RankedStudent[] {
  const totals = new Map<string, number>()
  const counts = new Map<string, number>()
  const lastAt = new Map<string, string>()

  for (const award of cls.pointAwards) {
    totals.set(award.studentId, (totals.get(award.studentId) ?? 0) + award.amount)
    counts.set(award.studentId, (counts.get(award.studentId) ?? 0) + 1)
    const prev = lastAt.get(award.studentId)
    if (!prev || award.at > prev) lastAt.set(award.studentId, award.at)
  }

  const sorted = [...cls.students]
    .map((student) => ({
      student,
      points: totals.get(student.id) ?? 0,
      isAbsent: getStudentStatus(cls, student.id, dateKey) === 'absent',
      awardCount: counts.get(student.id) ?? 0,
      lastAwardAt: lastAt.get(student.id) ?? null,
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      return a.student.name.localeCompare(b.student.name)
    })

  const pointFreq = new Map<number, number>()
  for (const row of sorted) {
    pointFreq.set(row.points, (pointFreq.get(row.points) ?? 0) + 1)
  }

  const ranked: RankedStudent[] = []
  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i]
    const prev = ranked[i - 1]
    const rank = prev && prev.points === row.points ? prev.rank : i + 1
    ranked.push({
      ...row,
      rank,
      tied: (pointFreq.get(row.points) ?? 0) > 1 && row.points > 0,
    })
  }
  return ranked
}

export function formatShortTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return 'Start'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Start'
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}
