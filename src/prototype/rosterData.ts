// Shared in-memory state & domain helpers for the Roster & Attendance prototype.
// Models Issue #5 decisions directly:
//   - Exceptions-only attendance per Class per date (unmarked === 'present')
//   - Append-only Point awards per Class with Undo last award
//   - Built-in DoodleAvatar ids, permanent Student deletion
// No persistence: state resets on reload.

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export type AvatarKey = 'beanie' | 'glasses' | 'curly' | 'cap' | 'braids' | 'stars'

export const AVATAR_OPTIONS: { key: AvatarKey; label: string }[] = [
  { key: 'beanie', label: 'Beanie' },
  { key: 'glasses', label: 'Glasses' },
  { key: 'curly', label: 'Curly' },
  { key: 'cap', label: 'Cap' },
  { key: 'braids', label: 'Braids' },
  { key: 'stars', label: 'Star' },
]

export type AttendanceStatus = 'present' | 'late' | 'absent'
export type AttendanceException = Exclude<AttendanceStatus, 'present'>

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

export interface Classroom {
  id: string
  name: string
  students: Student[]
  // date (YYYY-MM-DD) -> { [studentId]: 'late' | 'absent' }
  attendanceByDate: Record<string, Record<string, AttendanceException>>
  pointAwards: PointAward[]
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
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Leaders', shortcut: '5' },
  { id: 'hooks', label: 'Lesson Hooks', shortLabel: 'Hooks', shortcut: '6' },
]

export const TODAY_ISO = new Date().toISOString().slice(0, 10)

export function formatFriendlyDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function seedAwards(pairs: [string, number][]): PointAward[] {
  const awards: PointAward[] = []
  pairs.forEach(([studentId, count], idx) => {
    for (let i = 0; i < count; i++) {
      awards.push({
        id: `seed-${studentId}-${idx}-${i}`,
        studentId,
        amount: 1,
        at: new Date(Date.now() - (idx * 60 + i) * 60000).toISOString(),
        reason: 'Seed',
      })
    }
  })
  return awards
}

export const INITIAL_CLASSES: Classroom[] = [
  {
    id: 'room-204',
    name: 'Room 204 · 5th Grade',
    students: [
      { id: 's01', name: 'Maya Lin', avatar: 'beanie' },
      { id: 's02', name: 'Mateo Cruz', avatar: 'glasses' },
      { id: 's03', name: 'Zara Okafor', avatar: 'curly' },
      { id: 's04', name: 'Noah Patel', avatar: 'cap' },
      { id: 's05', name: 'Chloe Park', avatar: 'braids' },
      { id: 's06', name: 'Liam Brooks', avatar: 'stars' },
      { id: 's07', name: 'Amara Diallo', avatar: 'braids' },
      { id: 's08', name: 'Owen Kim', avatar: 'beanie' },
      { id: 's09', name: 'Sofia Rossi', avatar: 'stars' },
      { id: 's10', name: 'Eliot Vance', avatar: 'curly' },
      { id: 's11', name: 'Hana Sato', avatar: 'beanie' },
      { id: 's12', name: 'Devon Grant', avatar: 'glasses' },
      { id: 's13', name: 'Priya Nair', avatar: 'glasses' },
      { id: 's14', name: 'Lucas Weber', avatar: 'cap' },
      { id: 's15', name: 'Tessa Morales', avatar: 'curly' },
      { id: 's16', name: 'Caleb Foster', avatar: 'cap' },
      { id: 's17', name: 'Nadia Benali', avatar: 'stars' },
      { id: 's18', name: 'Leo Takahashi', avatar: 'beanie' },
      { id: 's19', name: 'Ruby Bennett', avatar: 'braids' },
      { id: 's20', name: 'Isaac Mensah', avatar: 'glasses' },
    ],
    attendanceByDate: {
      [TODAY_ISO]: {
        s05: 'absent',
        s12: 'late',
      },
    },
    pointAwards: seedAwards([
      ['s01', 6],
      ['s02', 4],
      ['s03', 8],
      ['s04', 3],
      ['s05', 5],
      ['s06', 2],
      ['s07', 7],
      ['s09', 4],
      ['s11', 5],
      ['s13', 6],
      ['s15', 3],
      ['s17', 5],
      ['s19', 4],
    ]),
  },
  {
    id: 'period-3',
    name: 'Period 3 · Science',
    students: [
      { id: 'p01', name: 'Amina Hassan', avatar: 'braids' },
      { id: 'p02', name: 'Benji Cho', avatar: 'cap' },
      { id: 'p03', name: 'Clara Novak', avatar: 'glasses' },
      { id: 'p04', name: 'Diego Silva', avatar: 'curly' },
      { id: 'p05', name: 'Eva Lindholm', avatar: 'stars' },
      { id: 'p06', name: 'Finn Gallagher', avatar: 'beanie' },
      { id: 'p07', name: 'Grace Osei', avatar: 'braids' },
      { id: 'p08', name: 'Hugo Martins', avatar: 'cap' },
      { id: 'p09', name: 'Iris Chen', avatar: 'glasses' },
      { id: 'p10', name: 'Jonah Reyes', avatar: 'beanie' },
      { id: 'p11', name: 'Kira Volkov', avatar: 'stars' },
      { id: 'p12', name: 'Miles Carter', avatar: 'curly' },
    ],
    attendanceByDate: {},
    pointAwards: seedAwards([
      ['p01', 4],
      ['p03', 5],
      ['p05', 3],
      ['p09', 6],
    ]),
  },
]

export function getStudentStatus(
  cls: Classroom,
  date: string,
  studentId: string,
): AttendanceStatus {
  return cls.attendanceByDate[date]?.[studentId] ?? 'present'
}

export function getStudentPoints(cls: Classroom, studentId: string): number {
  let sum = 0
  for (const award of cls.pointAwards) {
    if (award.studentId === studentId) sum += award.amount
  }
  return sum
}

export function getAttendanceSummary(cls: Classroom, date: string) {
  const exceptions = cls.attendanceByDate[date] ?? {}
  let late = 0
  let absent = 0
  for (const student of cls.students) {
    const status = exceptions[student.id]
    if (status === 'late') late++
    else if (status === 'absent') absent++
  }
  const total = cls.students.length
  const present = total - late - absent
  const here = total - absent // Present + Late are physically in the room
  return { total, present, late, absent, here, exceptions }
}

export function cycleStatus(
  current: AttendanceStatus,
  binaryOnly: boolean,
): AttendanceStatus {
  if (binaryOnly) {
    return current === 'absent' ? 'present' : 'absent'
  }
  if (current === 'present') return 'late'
  if (current === 'late') return 'absent'
  return 'present'
}

export interface RosterActions {
  selectClass: (classId: string) => void
  toggleMute: () => void
  setStatus: (studentId: string, status: AttendanceStatus) => void
  cycleStudentStatus: (studentId: string, binaryOnly?: boolean) => void
  markAllPresent: () => void
  awardPoint: (studentId: string, reason?: string) => void
  undoLastPoint: () => void
  addStudent: (name: string, avatar: AvatarKey) => string | null
  updateStudent: (studentId: string, name: string, avatar: AvatarKey) => string | null
  deleteStudent: (studentId: string) => void
}

export interface RosterContext {
  classes: Classroom[]
  activeClass: Classroom
  date: string
  muted: boolean
  lastEvent: string
  lastAward: (PointAward & { studentName: string }) | null
  actions: RosterActions
}

// Tiny Web Audio tactile sound feedback — zero assets, respects global mute
let audioCtx: AudioContext | null = null

export function playTone(
  kind: 'tap' | 'present' | 'late' | 'absent' | 'point' | 'undo' | 'complete',
  muted: boolean,
) {
  if (muted || typeof window === 'undefined') return
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()

    const now = audioCtx.currentTime
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)

    switch (kind) {
      case 'present':
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(520, now)
        osc.frequency.setValueAtTime(660, now + 0.04)
        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
        osc.start(now)
        osc.stop(now + 0.11)
        break
      case 'late':
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(440, now)
        osc.frequency.exponentialRampToValueAtTime(370, now + 0.08)
        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
        osc.start(now)
        osc.stop(now + 0.1)
        break
      case 'absent':
        osc.type = 'sine'
        osc.frequency.setValueAtTime(290, now)
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.09)
        gain.gain.setValueAtTime(0.08, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
        osc.start(now)
        osc.stop(now + 0.11)
        break
      case 'point':
        osc.type = 'sine'
        osc.frequency.setValueAtTime(587.3, now)
        osc.frequency.setValueAtTime(880, now + 0.055)
        gain.gain.setValueAtTime(0.1, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
        osc.start(now)
        osc.stop(now + 0.17)
        break
      case 'undo':
        osc.type = 'sine'
        osc.frequency.setValueAtTime(420, now)
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.07)
        gain.gain.setValueAtTime(0.06, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
        osc.start(now)
        osc.stop(now + 0.09)
        break
      case 'complete':
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(523.25, now)
        osc.frequency.setValueAtTime(659.25, now + 0.07)
        osc.frequency.setValueAtTime(1046.5, now + 0.14)
        gain.gain.setValueAtTime(0.11, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
        osc.start(now)
        osc.stop(now + 0.31)
        break
      default:
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(500, now)
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.04)
        gain.gain.setValueAtTime(0.07, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
        osc.start(now)
        osc.stop(now + 0.055)
    }
  } catch {
    // Ignore autoplay errors in prototype
  }
}
