// Shared in-memory state & fairness engine for the Name Picker prototype (Issue #7).
// Models Issue #5 decisions directly:
//   - Exceptions-only attendance per Class per date (absent Students skipped; late Students included)
//   - Append-only Point awards per Class with Undo last award (manual only, never negative)
//   - Per-Class Name Picker Tool slot: { defaultSkin, fairNoRepeat, skipAbsent, skipCountsAsPicked, pickedIds, excludedIds, roundNumber }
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

export type SkinId = 'slot' | 'wheel' | 'cards' | 'gacha' | 'race' | 'claw'

export type PickerPhase = 'idle' | 'running' | 'revealed'

export interface SkinDef {
  id: SkinId
  name: string
  shortName: string
  tagline: string
  paceLabel: string
  vibeTag: string
  accentHex: string
  ctaLabel: string
}

export const SKINS: SkinDef[] = [
  {
    id: 'slot',
    name: 'Slot Machine',
    shortName: 'Slots',
    tagline: '3-row vertical reel drum — center payline wins + pull lever',
    paceLabel: '2.7s · Punchy',
    vibeTag: 'Classic Suspense',
    accentHex: '#2563EB',
    ctaLabel: 'Pull Lever',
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
  },
]

export function getSkinDef(id: SkinId): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0]
}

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

export interface PickHistoryItem {
  id: string
  studentId: string
  studentName: string
  skin: SkinId
  outcome: 'nailed' | 'good' | 'skip' | 'pending'
  pointsAwarded: number
  roundNumber: number
  at: string
}

export interface NamePickerSlot {
  defaultSkin: SkinId
  fairNoRepeat: boolean
  skipAbsent: boolean
  skipCountsAsPicked: boolean
  pickedIds: string[]
  excludedIds: string[]
  roundNumber: number
}

export interface Classroom {
  id: string
  name: string
  students: Student[]
  attendanceByDate: Record<string, Record<string, AttendanceException>>
  pointAwards: PointAward[]
  pickerSlot: NamePickerSlot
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

export const TODAY_ISO = '2026-12-14'

export function createInitialClasses(): Classroom[] {
  return [
    {
      id: 'cls-math',
      name: 'Period 2 — Math',
      students: [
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
      ],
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
        { id: 'p3', studentId: 'm6', amount: 2, at: '2026-12-14T08:08:00Z', reason: 'Nailed it' },
      ],
      pickerSlot: {
        defaultSkin: 'slot',
        fairNoRepeat: true,
        skipAbsent: true,
        skipCountsAsPicked: true,
        pickedIds: ['m1', 'm6'],
        excludedIds: [],
        roundNumber: 1,
      },
    },
    {
      id: 'cls-science',
      name: 'Period 4 — Science',
      students: [
        { id: 's1', name: 'Aria Gomez', avatar: 'stars' },
        { id: 's2', name: 'Mateo Silva', avatar: 'cap' },
        { id: 's3', name: 'Chloe Park', avatar: 'glasses' },
        { id: 's4', name: 'Devon Hall', avatar: 'beanie' },
        { id: 's5', name: 'Nadia Hassan', avatar: 'braids' },
        { id: 's6', name: 'Samir Rao', avatar: 'curly' },
        { id: 's7', name: 'Tessa Lin', avatar: 'glasses' },
        { id: 's8', name: 'Eli Ross', avatar: 'cap' },
      ],
      attendanceByDate: {
        [TODAY_ISO]: {
          s4: 'absent',
        },
      },
      pointAwards: [
        { id: 'sp1', studentId: 's5', amount: 2, at: '2026-12-14T09:04:00Z', reason: 'Nailed it' },
      ],
      pickerSlot: {
        defaultSkin: 'wheel',
        fairNoRepeat: true,
        skipAbsent: true,
        skipCountsAsPicked: true,
        pickedIds: [],
        excludedIds: [],
        roundNumber: 1,
      },
    },
    {
      id: 'cls-english',
      name: 'Period 6 — English (Edge Case: 2 Left)',
      students: [
        { id: 'e1', name: 'Ruby Vance', avatar: 'braids' },
        { id: 'e2', name: 'Jude Morales', avatar: 'beanie' },
        { id: 'e3', name: 'Kira Sato', avatar: 'stars' },
        { id: 'e4', name: 'Miles Reed', avatar: 'glasses' },
        { id: 'e5', name: 'Ivy Brooks', avatar: 'curly' },
      ],
      attendanceByDate: {
        [TODAY_ISO]: {
          e5: 'absent',
        },
      },
      pointAwards: [],
      pickerSlot: {
        defaultSkin: 'cards',
        fairNoRepeat: true,
        skipAbsent: true,
        skipCountsAsPicked: true,
        pickedIds: ['e1', 'e2'],
        excludedIds: [],
        roundNumber: 1,
      },
    },
  ]
}

export function getStudentStatus(
  cls: Classroom,
  date: string,
  studentId: string,
): AttendanceStatus {
  return cls.attendanceByDate[date]?.[studentId] ?? 'present'
}

export function getStudentPoints(cls: Classroom, studentId: string): number {
  return cls.pointAwards
    .filter((a) => a.studentId === studentId)
    .reduce((sum, a) => sum + a.amount, 0)
}

export interface PoolSnapshot {
  absent: Student[]
  excluded: Student[]
  eligible: Student[]
  pickedInRound: Student[]
  remaining: Student[]
}

export function getPoolSnapshot(cls: Classroom, date: string): PoolSnapshot {
  const { skipAbsent, fairNoRepeat, pickedIds, excludedIds } = cls.pickerSlot
  const absent: Student[] = []
  const excluded: Student[] = []
  const eligible: Student[] = []

  for (const s of cls.students) {
    const status = getStudentStatus(cls, date, s.id)
    if (status === 'absent' && skipAbsent) {
      absent.push(s)
    } else if (excludedIds.includes(s.id)) {
      excluded.push(s)
    } else {
      eligible.push(s)
    }
  }

  const pickedSet = new Set(pickedIds)
  const pickedInRound = eligible.filter((s) => pickedSet.has(s.id))
  const remaining = fairNoRepeat
    ? eligible.filter((s) => !pickedSet.has(s.id))
    : eligible

  return { absent, excluded, eligible, pickedInRound, remaining }
}

export interface PickerContext {
  classes: Classroom[]
  activeClass: Classroom
  date: string
  activeSkin: SkinId
  phase: PickerPhase
  currentWinner: Student | null
  outcomeRecorded: 'nailed' | 'good' | 'skip' | null
  history: PickHistoryItem[]
  muted: boolean
  reducedMotion: boolean
  fastPreview: boolean
  lastEvent: string
  lastAward: { id: string; studentName: string; amount: number } | null
  pool: PoolSnapshot
  actions: {
    selectClass: (classId: string) => void
    selectSkin: (skin: SkinId) => void
    setDefaultSkin: (skin: SkinId) => void
    toggleMute: () => void
    toggleFastPreview: () => void
    startPick: (overrideSkin?: SkinId) => void
    completeReveal: () => void
    recordOutcome: (outcome: 'nailed' | 'good' | 'skip') => void
    dismissReveal: () => void
    undoLastPoint: () => void
    resetRound: () => void
    toggleFairNoRepeat: () => void
    toggleSkipAbsent: () => void
    toggleSkipCountsAsPicked: () => void
    toggleStudentExcluded: (studentId: string) => void
    returnStudentToPool: (studentId: string) => void
  }
}
