// Shared in-memory state, ranking helpers, and Point award actions for Leaderboard (Issue #10).
// Models Issue #5 decisions directly:
//   - Append-only Point award list per Class since last reset (studentId, amount, at)
//   - Leaderboard total = sum of awards; manual only, never negative, never automatic
//   - Undo removes the last award (or batch for a team/class award)
//   - Reset clears the list (no term archive — prompt to export Backup first)
//   - Per-Class Leaderboard Tool slot: { hiddenFromProjector, termLabel, lastResetAt, classGoal, classGoalReward }

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export type AvatarKey = 'beanie' | 'glasses' | 'curly' | 'cap' | 'braids' | 'stars'

export type AttendanceException = 'late' | 'absent'

export type AwardSource = 'quick' | 'picker' | 'team' | 'bonus'

export interface Student {
  id: string
  name: string
  avatar: AvatarKey
}

export interface PointAward {
  id: string
  studentId: string
  amount: number
  at: string
  source: AwardSource
  note: string
  batchId?: string
}

export interface LeaderboardSlot {
  hiddenFromProjector: boolean
  termLabel: string
  lastResetAt: string
  classGoal: number
  classGoalReward: string
}

export interface Classroom {
  id: string
  name: string
  students: Student[]
  attendanceToday: Record<string, AttendanceException>
  pointAwards: PointAward[]
  leaderboardSlot: LeaderboardSlot
}

export interface RankedStudent {
  student: Student
  points: number
  rank: number // Standard competition rank: 1, 2, 2, 4
  tied: boolean
  isAbsent: boolean
  awardCount: number
  lastAwardAt: string | null
}

export interface AwardBatchUndo {
  awardIds: string[]
  label: string
  amount: number
  count: number
}

export interface CelebrationEvent {
  id: string
  studentIds: string[]
  primaryStudent: Student | null
  title: string
  subtitle: string
  amount: number
  source: AwardSource
  rankUps: Record<string, number> // studentId -> spots climbed
  milestoneReached: boolean
  createdAt: number
}

export interface ToolDef {
  id: ToolId
  label: string
  shortLabel: string
  shortcut: string
}

export const TOOLS: ToolDef[] = [
  { id: 'roster', label: 'Roster & Attendance', shortLabel: 'Roster', shortcut: '1' },
  { id: 'picker', label: 'Name Picker', shortLabel: 'Picker', shortcut: '2' },
  { id: 'groups', label: 'Group Maker', shortLabel: 'Groups', shortcut: '3' },
  { id: 'timer', label: 'Timer', shortLabel: 'Timer', shortcut: '4' },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Board', shortcut: '5' },
  { id: 'hooks', label: 'Lesson Hooks', shortLabel: 'Hooks', shortcut: '6' },
]

// High-contrast neo-brutalist rank accents (Electric Cobalt primary, ZERO yellow)
export const RANK_STYLES = {
  1: {
    bg: '#2563EB',
    ink: '#FFFFFF',
    tint: '#EFF6FF',
    badgeBg: '#111111',
    badgeInk: '#60A5FA',
    label: '1ST',
  },
  2: {
    bg: '#7C3AED',
    ink: '#FFFFFF',
    tint: '#F5F3FF',
    badgeBg: '#111111',
    badgeInk: '#FFFFFF',
    label: '2ND',
  },
  3: {
    bg: '#0D9488',
    ink: '#FFFFFF',
    tint: '#F0FDFA',
    badgeBg: '#111111',
    badgeInk: '#FFFFFF',
    label: '3RD',
  },
} as const

export const BAR_PALETTE = [
  '#2563EB', // Electric Cobalt
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#16A34A', // Emerald
  '#E11D48', // Rose
  '#4338CA', // Indigo
]

const mathStudents: Student[] = [
  { id: 'm1', name: 'Maya Lin', avatar: 'stars' },
  { id: 'm2', name: 'Noah Brooks', avatar: 'cap' },
  { id: 'm3', name: 'Amara Osei', avatar: 'braids' },
  { id: 'm4', name: 'Lucas Perez', avatar: 'beanie' },
  { id: 'm5', name: 'Priya Nair', avatar: 'glasses' },
  { id: 'm6', name: 'Owen Kim', avatar: 'curly' },
  { id: 'm7', name: 'Chloe Reed', avatar: 'braids' },
  { id: 'm8', name: 'Mateo Cruz', avatar: 'cap' },
  { id: 'm9', name: 'Zara Ali', avatar: 'stars' },
  { id: 'm10', name: 'Ethan Park', avatar: 'beanie' },
  { id: 'm11', name: 'Sofia Rossi', avatar: 'glasses' },
  { id: 'm12', name: 'Caleb Wu', avatar: 'curly' },
  { id: 'm13', name: 'Hannah Fox', avatar: 'stars' },
  { id: 'm14', name: 'Leo Chen', avatar: 'cap' },
]

const scienceStudents: Student[] = [
  { id: 's1', name: 'Aiden Cho', avatar: 'cap' },
  { id: 's2', name: 'Nora Patel', avatar: 'glasses' },
  { id: 's3', name: 'Kai Morales', avatar: 'curly' },
  { id: 's4', name: 'Elena Novak', avatar: 'braids' },
  { id: 's5', name: 'Samir Haddad', avatar: 'beanie' },
  { id: 's6', name: 'Ruby Vance', avatar: 'stars' },
  { id: 's7', name: 'Devon Hall', avatar: 'cap' },
  { id: 's8', name: 'Tessa Grant', avatar: 'glasses' },
  { id: 's9', name: 'Miles Okafor', avatar: 'curly' },
  { id: 's10', name: 'Ivy Sato', avatar: 'braids' },
]

function seedAwards(entries: Array<[string, number, AwardSource, string, string]>): PointAward[] {
  return entries.map(([studentId, amount, source, note, at], idx) => ({
    id: `seed-${idx + 1}`,
    studentId,
    amount,
    source,
    note,
    at,
  }))
}

export function createInitialClasses(): Classroom[] {
  return [
    {
      id: 'cls-math',
      name: 'Period 2 — Math',
      students: mathStudents,
      attendanceToday: {
        m4: 'absent',
        m10: 'absent',
        m7: 'late',
      },
      // Includes a tie at #2 (Amara & Noah both at 12) so tie display is testable out of the box
      pointAwards: seedAwards([
        ['m1', 3, 'team', 'Turbo Foxes won Relay', '2026-12-08T09:15:00Z'],
        ['m1', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-09T09:20:00Z'],
        ['m1', 3, 'team', 'Cosmic Otters won Lab', '2026-12-10T09:30:00Z'],
        ['m1', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-11T09:10:00Z'],
        ['m1', 3, 'bonus', 'Helped partner debug', '2026-12-12T09:42:00Z'],
        ['m1', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-14T08:15:00Z'],
        ['m3', 3, 'team', 'Turbo Foxes won Relay', '2026-12-08T09:15:00Z'],
        ['m3', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-09T09:40:00Z'],
        ['m3', 3, 'team', 'Rocket Owls won Quiz', '2026-12-11T09:35:00Z'],
        ['m3', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-12T09:12:00Z'],
        ['m3', 2, 'quick', 'Quick +2 board proof', '2026-12-14T08:22:00Z'],
        ['m2', 3, 'team', 'Cosmic Otters won Lab', '2026-12-10T09:30:00Z'],
        ['m2', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-10T09:45:00Z'],
        ['m2', 3, 'team', 'Rocket Owls won Quiz', '2026-12-11T09:35:00Z'],
        ['m2', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-13T09:05:00Z'],
        ['m2', 2, 'bonus', 'Great explanation', '2026-12-14T08:30:00Z'],
        ['m5', 3, 'team', 'Turbo Foxes won Relay', '2026-12-08T09:15:00Z'],
        ['m5', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-10T09:20:00Z'],
        ['m5', 3, 'team', 'Cosmic Otters won Lab', '2026-12-11T09:35:00Z'],
        ['m5', 2, 'quick', 'Quick +2 exit ticket', '2026-12-14T08:35:00Z'],
        ['m6', 3, 'team', 'Rocket Owls won Quiz', '2026-12-11T09:35:00Z'],
        ['m6', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-12T09:15:00Z'],
        ['m6', 3, 'bonus', 'Cleanest graph sketch', '2026-12-14T08:40:00Z'],
        ['m9', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-09T09:11:00Z'],
        ['m9', 3, 'team', 'Turbo Foxes won Relay', '2026-12-10T09:18:00Z'],
        ['m9', 2, 'quick', 'Quick +2 warm-up', '2026-12-13T09:20:00Z'],
        ['m8', 3, 'team', 'Cosmic Otters won Lab', '2026-12-10T09:30:00Z'],
        ['m8', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-12T09:50:00Z'],
        ['m8', 1, 'picker', 'Good try (Name Picker)', '2026-12-14T08:45:00Z'],
        ['m11', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-09T09:30:00Z'],
        ['m11', 3, 'team', 'Rocket Owls won Quiz', '2026-12-11T09:35:00Z'],
        ['m7', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-10T09:14:00Z'],
        ['m7', 2, 'quick', 'Quick +2', '2026-12-12T09:22:00Z'],
        ['m12', 3, 'team', 'Turbo Foxes won Relay', '2026-12-10T09:18:00Z'],
        ['m12', 1, 'picker', 'Good try (Name Picker)', '2026-12-13T09:11:00Z'],
        ['m13', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-11T09:05:00Z'],
        ['m13', 1, 'quick', 'Quick +1', '2026-12-14T08:50:00Z'],
        ['m14', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-12T09:05:00Z'],
        ['m4', 2, 'quick', 'Quick +2', '2026-12-09T09:05:00Z'],
        ['m10', 1, 'picker', 'Good try (Name Picker)', '2026-12-10T09:05:00Z'],
      ]),
      leaderboardSlot: {
        hiddenFromProjector: false,
        termLabel: 'Winter Term',
        lastResetAt: '2026-12-01T08:00:00Z',
        classGoal: 100,
        classGoalReward: '10-Min Trivia Party',
      },
    },
    {
      id: 'cls-science',
      name: 'Period 4 — Science',
      students: scienceStudents,
      attendanceToday: {
        s5: 'absent',
      },
      pointAwards: seedAwards([
        ['s2', 2, 'picker', 'Nailed it (Name Picker)', '2026-12-14T10:05:00Z'],
        ['s4', 1, 'picker', 'Good try (Name Picker)', '2026-12-14T10:12:00Z'],
        ['s1', 2, 'quick', 'Lab safety champ', '2026-12-14T10:18:00Z'],
      ]),
      leaderboardSlot: {
        hiddenFromProjector: false,
        termLabel: 'Unit 3 — Ecosystems',
        lastResetAt: '2026-12-14T09:50:00Z',
        classGoal: 50,
        classGoalReward: 'Outdoor Experiment Day',
      },
    },
  ]
}

export function computeStandings(
  students: Student[],
  awards: PointAward[],
  attendanceToday: Record<string, AttendanceException>,
): RankedStudent[] {
  const totals = new Map<string, number>()
  const counts = new Map<string, number>()
  const lastAt = new Map<string, string>()

  for (const a of awards) {
    totals.set(a.studentId, (totals.get(a.studentId) ?? 0) + a.amount)
    counts.set(a.studentId, (counts.get(a.studentId) ?? 0) + 1)
    const prev = lastAt.get(a.studentId)
    if (!prev || a.at > prev) lastAt.set(a.studentId, a.at)
  }

  const sorted = [...students]
    .map((student) => ({
      student,
      points: totals.get(student.id) ?? 0,
      isAbsent: attendanceToday[student.id] === 'absent',
      awardCount: counts.get(student.id) ?? 0,
      lastAwardAt: lastAt.get(student.id) ?? null,
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      return a.student.name.localeCompare(b.student.name)
    })

  // Count frequencies for tie detection
  const pointFreq = new Map<number, number>()
  for (const row of sorted) {
    pointFreq.set(row.points, (pointFreq.get(row.points) ?? 0) + 1)
  }

  // Standard competition ranking (1, 2, 2, 4); students at 0 points share bottom rank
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

export function formatShortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Today'
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export interface LeaderboardContext {
  classes: Classroom[]
  activeClass: Classroom
  standings: RankedStudent[]
  totalClassPoints: number
  muted: boolean
  projectorFocus: boolean
  lastEvent: string
  lastAward: AwardBatchUndo | null
  celebration: CelebrationEvent | null
  lastBackupExportedAt: string | null
  actions: {
    selectClass: (classId: string) => void
    toggleMute: () => void
    toggleProjectorFocus: () => void
    toggleHideFromProjector: () => void
    awardStudent: (
      studentId: string,
      amount: number,
      source?: AwardSource,
      note?: string,
    ) => void
    awardMultiple: (
      studentIds: string[],
      amount: number,
      source: AwardSource,
      label: string,
      note: string,
    ) => void
    simulatePickerAward: () => void
    simulateTeamWinAward: () => void
    undoLastAward: () => void
    dismissCelebration: () => void
    updateSlot: (patch: Partial<LeaderboardSlot>, note?: string) => void
    resetLeaderboard: (nextTermLabel?: string, nextGoal?: number) => void
    exportBackup: () => void
    resetDemo: () => void
  }
}
