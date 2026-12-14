// Shared in-memory state, team generator, and Point award helpers for Group Maker (Issue #8).
// Models Issue #5 & #6 decisions directly:
//   - Exceptions-only attendance per Class per date (Absent skipped; Late stays eligible)
//   - Append-only Point awards per Class with single-click Undo (manual only, never negative)
//   - Per-Class Group Maker Tool slot: { mode, teamCount, teamSize, nameTheme, skipAbsent, ... }
// No persistence: state resets on reload.

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export type AvatarKey = 'beanie' | 'glasses' | 'curly' | 'cap' | 'braids' | 'stars'

export type AttendanceStatus = 'present' | 'late' | 'absent'
export type AttendanceException = Exclude<AttendanceStatus, 'present'>

export type GroupMode = 'byTeams' | 'bySize'
export type NameTheme = 'animals' | 'space' | 'snacks' | 'classic'
export type DealStyle = 'cardDeal' | 'teamByTeam' | 'instant'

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
  reason: string
}

export interface Team {
  id: string
  name: string
  colorIndex: number
  memberIds: string[]
  captainId: string | null
  score: number
}

export interface SavedPreset {
  id: string
  label: string
  savedAt: string
  mode: GroupMode
  teamCount: number
  teamSize: number
  teams: Team[]
}

export interface GroupMakerSlot {
  mode: GroupMode
  teamCount: number
  teamSize: number
  nameTheme: NameTheme
  skipAbsent: boolean
  pickCaptains: boolean
  dealStyle: DealStyle
  excludedIds: string[]
  lockedByTeam: Record<string, string> // studentId -> teamId
  keepApartPairs: [string, string][]
  teams: Team[]
  savedPresets: SavedPreset[]
}

export interface Classroom {
  id: string
  name: string
  students: Student[]
  attendanceByDate: Record<string, Record<string, AttendanceException>>
  pointAwards: PointAward[]
  groupSlot: GroupMakerSlot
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

export interface TeamPalette {
  bg: string
  ink: string
  tint: string
  label: string
}

// High-contrast neo-brutalist color-block accents (Electric Cobalt primary, zero yellow)
export const TEAM_PALETTES: TeamPalette[] = [
  { bg: '#2563EB', ink: '#FFFFFF', tint: '#EFF6FF', label: 'Cobalt' },
  { bg: '#16A34A', ink: '#FFFFFF', tint: '#F0FDF4', label: 'Emerald' },
  { bg: '#7C3AED', ink: '#FFFFFF', tint: '#F5F3FF', label: 'Violet' },
  { bg: '#E11D48', ink: '#FFFFFF', tint: '#FFF1F2', label: 'Rose' },
  { bg: '#0D9488', ink: '#FFFFFF', tint: '#F0FDFA', label: 'Teal' },
  { bg: '#C2410C', ink: '#FFFFFF', tint: '#FFF7ED', label: 'Rust' },
  { bg: '#4338CA', ink: '#FFFFFF', tint: '#EEF2FF', label: 'Indigo' },
  { bg: '#111111', ink: '#60A5FA', tint: '#F3F4F6', label: 'Ink' },
]

export const NAME_THEMES: { id: NameTheme; label: string; sample: string }[] = [
  { id: 'animals', label: 'Wild Animals', sample: 'Turbo Foxes' },
  { id: 'space', label: 'Space Crew', sample: 'Nova Pilots' },
  { id: 'snacks', label: 'Snack Squad', sample: 'Zesty Tacos' },
  { id: 'classic', label: 'Numbered', sample: 'Team 1' },
]

const THEME_NAMES: Record<NameTheme, string[]> = {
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
  ],
}

export const TODAY_ISO = '2026-12-14'

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function generateTeamNames(
  theme: NameTheme,
  count: number,
  avoid: string[] = [],
): string[] {
  if (theme === 'classic') {
    return Array.from({ length: count }, (_, i) => `Team ${i + 1}`)
  }
  const pool = THEME_NAMES[theme]
  const fresh = shuffleArray(pool.filter((n) => !avoid.includes(n)))
  const fallback = shuffleArray(pool.filter((n) => avoid.includes(n)))
  const combined = [...fresh, ...fallback]
  return Array.from({ length: count }, (_, i) => combined[i % combined.length])
}

export function getAttendance(
  cls: Classroom,
  studentId: string,
): AttendanceStatus {
  return cls.attendanceByDate[TODAY_ISO]?.[studentId] ?? 'present'
}

export function getEligibleAndSkipped(cls: Classroom) {
  const { skipAbsent, excludedIds } = cls.groupSlot
  const excludedSet = new Set(excludedIds)
  const eligible: Student[] = []
  const absent: Student[] = []
  const benched: Student[] = []

  for (const s of cls.students) {
    const att = getAttendance(cls, s.id)
    if (att === 'absent') {
      absent.push(s)
      if (!skipAbsent && !excludedSet.has(s.id)) {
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
  const sizeDesc =
    minS === maxS ? `${minS} each` : `${sizes.join(', ')}`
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

export function dealTeams(
  cls: Classroom,
  options?: {
    rerollNames?: boolean
    overrideMode?: GroupMode
    overrideTeamCount?: number
    overrideTeamSize?: number
    overrideTheme?: NameTheme
  },
): { teams: Team[]; violations: number; dealOrder: { studentId: string; teamIndex: number }[] } {
  const slot = cls.groupSlot
  const mode = options?.overrideMode ?? slot.mode
  const teamCount = options?.overrideTeamCount ?? slot.teamCount
  const teamSize = options?.overrideTeamSize ?? slot.teamSize
  const theme = options?.overrideTheme ?? slot.nameTheme

  const { eligible } = getEligibleAndSkipped(cls)
  const { count } = computeTeamLayout(eligible.length, mode, teamCount, teamSize)
  if (count === 0) {
    return { teams: [], violations: 0, dealOrder: [] }
  }

  const eligibleIds = new Set(eligible.map((s) => s.id))
  const teamIds = Array.from({ length: count }, (_, i) => `team-${i + 1}`)

  // Map existing locked Students into their locked team bucket if still eligible & team index valid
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

  // Try up to 24 shuffles to satisfy keep-apart constraints with balanced round-robin fill
  let bestBuckets: string[][] = []
  let bestViolations = Number.POSITIVE_INFINITY
  let bestOrder: { studentId: string; teamIndex: number }[] = []

  const attempts = slot.keepApartPairs.length > 0 ? 28 : 1
  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = lockedBuckets.map((b) => [...b])
    const shuffled = shuffleArray(unlockedIds)
    const order: { studentId: string; teamIndex: number }[] = []

    // Deal each unlocked Student into the currently smallest team (round-robin balanced)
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
    theme === slot.nameTheme &&
    slot.teams.every((t) => t.name.trim().length > 0)

  const existingNames = slot.teams.map((t) => t.name)
  const freshNames = generateTeamNames(
    theme,
    count,
    options?.rerollNames ? existingNames : [],
  )

  const teams: Team[] = bestBuckets.map((memberIds, i) => {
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

  return { teams, violations: bestViolations, dealOrder: bestOrder }
}

export function createInitialClasses(): Classroom[] {
  const mathStudents: Student[] = [
    { id: 'm1', name: 'Maya Chen', avatar: 'glasses' },
    { id: 'm2', name: 'Leo Patel', avatar: 'beanie' },
    { id: 'm3', name: 'Amara Okafor', avatar: 'braids' },
    { id: 'm4', name: 'Noah Brooks', avatar: 'cap' },
    { id: 'm5', name: 'Sofia Reyes', avatar: 'curly' },
    { id: 'm6', name: 'Ethan Kim', avatar: 'stars' },
    { id: 'm7', name: 'Zoe Alvarez', avatar: 'beanie' },
    { id: 'm8', name: 'Caleb Wright', avatar: 'glasses' },
    { id: 'm9', name: 'Priya Nair', avatar: 'braids' },
    { id: 'm10', name: 'Lucas Meyer', avatar: 'cap' },
    { id: 'm11', name: 'Hannah Cho', avatar: 'stars' },
    { id: 'm12', name: 'Owen Grant', avatar: 'curly' },
    { id: 'm13', name: 'Nora Diaz', avatar: 'glasses' },
    { id: 'm14', name: 'Julian Scott', avatar: 'beanie' },
    { id: 'm15', name: 'Aisha Bello', avatar: 'braids' },
    { id: 'm16', name: 'Sam Turner', avatar: 'cap' },
  ]

  const mathInitialTeams: Team[] = [
    {
      id: 'team-1',
      name: 'Cosmic Otters',
      colorIndex: 0,
      memberIds: ['m1', 'm5', 'm9', 'm13'],
      captainId: 'm1',
      score: 2,
    },
    {
      id: 'team-2',
      name: 'Turbo Foxes',
      colorIndex: 1,
      memberIds: ['m2', 'm6', 'm11', 'm14'],
      captainId: 'm6',
      score: 3,
    },
    {
      id: 'team-3',
      name: 'Neon Narwhals',
      colorIndex: 2,
      memberIds: ['m3', 'm7', 'm12'],
      captainId: 'm3',
      score: 1,
    },
    {
      id: 'team-4',
      name: 'Rocket Owls',
      colorIndex: 3,
      memberIds: ['m8', 'm15', 'm16'],
      captainId: 'm15',
      score: 0,
    },
  ]

  const scienceStudents: Student[] = [
    { id: 's1', name: 'Aria Gomez', avatar: 'stars' },
    { id: 's2', name: 'Mateo Silva', avatar: 'cap' },
    { id: 's3', name: 'Chloe Park', avatar: 'glasses' },
    { id: 's4', name: 'Devon Hall', avatar: 'beanie' },
    { id: 's5', name: 'Nadia Hassan', avatar: 'braids' },
    { id: 's6', name: 'Samir Rao', avatar: 'curly' },
    { id: 's7', name: 'Tessa Lin', avatar: 'glasses' },
    { id: 's8', name: 'Eli Ross', avatar: 'cap' },
    { id: 's9', name: 'Kira Novak', avatar: 'stars' },
    { id: 's10', name: 'Jude Price', avatar: 'beanie' },
    { id: 's11', name: 'Mina Sato', avatar: 'braids' },
  ]

  const scienceInitialTeams: Team[] = [
    {
      id: 'team-1',
      name: 'Orbit Crew',
      colorIndex: 0,
      memberIds: ['s1', 's4', 's7', 's10'],
      captainId: 's1',
      score: 0,
    },
    {
      id: 'team-2',
      name: 'Nova Pilots',
      colorIndex: 1,
      memberIds: ['s2', 's5', 's8'],
      captainId: 's5',
      score: 0,
    },
    {
      id: 'team-3',
      name: 'Comet Riders',
      colorIndex: 2,
      memberIds: ['s3', 's6', 's9'],
      captainId: 's9',
      score: 0,
    },
  ]

  return [
    {
      id: 'cls-math',
      name: 'Period 2 — Math',
      students: mathStudents,
      attendanceByDate: {
        [TODAY_ISO]: {
          m4: 'absent',
          m10: 'absent',
          m7: 'late',
        },
      },
      pointAwards: [
        { id: 'p1', studentId: 'm1', amount: 2, at: '2026-12-14T08:02:00Z', reason: 'Nailed it' },
        { id: 'p2', studentId: 'm3', amount: 1, at: '2026-12-14T08:05:00Z', reason: 'Good try' },
      ],
      groupSlot: {
        mode: 'byTeams',
        teamCount: 4,
        teamSize: 4,
        nameTheme: 'animals',
        skipAbsent: true,
        pickCaptains: false,
        dealStyle: 'cardDeal',
        excludedIds: [],
        lockedByTeam: {},
        keepApartPairs: [['m2', 'm8']],
        teams: mathInitialTeams,
        savedPresets: [
          {
            id: 'preset-lab',
            label: 'Math Stations (4×)',
            savedAt: 'Today 8:10 AM',
            mode: 'byTeams',
            teamCount: 4,
            teamSize: 4,
            teams: mathInitialTeams,
          },
        ],
      },
    },
    {
      id: 'cls-science',
      name: 'Period 4 — Science',
      students: scienceStudents,
      attendanceByDate: {
        [TODAY_ISO]: {
          s11: 'absent',
        },
      },
      pointAwards: [],
      groupSlot: {
        mode: 'bySize',
        teamCount: 3,
        teamSize: 3,
        nameTheme: 'space',
        skipAbsent: true,
        pickCaptains: true,
        dealStyle: 'cardDeal',
        excludedIds: [],
        lockedByTeam: {},
        keepApartPairs: [],
        teams: scienceInitialTeams,
        savedPresets: [],
      },
    },
  ]
}

export interface AwardBatchUndo {
  awardIds: string[]
  label: string
  amount: number
  count: number
}

export interface DealAnimationState {
  phase: 'idle' | 'shuffling' | 'dealing' | 'done'
  /** Set of studentIds whose card has landed face-up during a deal animation */
  revealedIds: string[]
  /** Student currently flying from deck to a team */
  flyingCard: { studentId: string; teamIndex: number; step: number; total: number } | null
  /** Team index currently highlighted during team-by-team reveal */
  revealingTeamIndex: number | null
}

export interface GroupContext {
  classes: Classroom[]
  activeClass: Classroom
  muted: boolean
  fastPreview: boolean
  lastEvent: string
  lastAward: AwardBatchUndo | null
  lastWinningTeamId: string | null
  eligible: Student[]
  absent: Student[]
  benched: Student[]
  layoutPreview: { count: number; sizes: number[]; summary: string }
  dealAnim: DealAnimationState
  actions: {
    selectClass: (classId: string) => void
    toggleMute: () => void
    toggleFastPreview: () => void
    updateSlot: (patch: Partial<GroupMakerSlot>, note?: string) => void
    triggerDeal: (opts?: {
      rerollNames?: boolean
      style?: DealStyle
      overrideMode?: GroupMode
      overrideTeamCount?: number
      overrideTeamSize?: number
      overrideTheme?: NameTheme
    }) => void
    skipAnimation: () => void
    rerollAllNames: () => void
    rerollTeamName: (teamId: string) => void
    renameTeam: (teamId: string, name: string) => void
    swapStudents: (studentAId: string, studentBId: string) => void
    moveStudentToTeam: (studentId: string, targetTeamId: string) => void
    toggleLockStudent: (studentId: string, teamId: string) => void
    setCaptain: (teamId: string, studentId: string) => void
    toggleBenchStudent: (studentId: string) => void
    addKeepApart: (studentAId: string, studentBId: string) => void
    removeKeepApart: (index: number) => void
    savePreset: (label: string) => void
    loadPreset: (presetId: string) => void
    deletePreset: (presetId: string) => void
    addTeamScore: (teamId: string, delta: number) => void
    resetTeamScores: () => void
    awardTeamPoints: (teamId: string, amount: number) => void
    awardStudentPoint: (studentId: string, amount?: number) => void
    undoLastAward: () => void
    resetClassDemo: () => void
  }
}
