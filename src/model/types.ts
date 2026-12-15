export const STORAGE_KEY = 'zingified:state'
export const CURRENT_SCHEMA_VERSION = 1

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export type AvatarId =
  | 'beanie'
  | 'glasses'
  | 'curly'
  | 'cap'
  | 'braids'
  | 'stars'

export type AttendanceException = 'late' | 'absent'
export type AttendanceStatus = 'present' | AttendanceException

export type RosterViewMode = 'grid' | 'rows'
export type RosterSortMode = 'name' | 'status' | 'points'

export interface RosterToolSlot {
  viewMode: RosterViewMode
  absenteesOnly: boolean
  sort: RosterSortMode
}

export interface LeaderboardToolSlot {
  termLabel: string
  lastResetAt: string | null
}

export interface Student {
  id: string
  name: string
  avatar: AvatarId
}

export interface PointAward {
  studentId: string
  amount: number
  at: string
}

export interface Classroom {
  id: string
  name: string
  students: Student[]
  attendanceByDate: Record<string, Record<string, AttendanceException>>
  pointAwards: PointAward[]
  toolSlots: Record<string, unknown>
}

export interface AppSettings {
  muted: boolean
  lastSelectedClassId: string | null
  lastBackupAt: string | null
}

export type HookFormat = 'emoji-rebus' | 'clue-drop' | 'odd-wyr'

export type HookSubject =
  | 'Science'
  | 'Math'
  | 'History'
  | 'English'
  | 'Geography'
  | 'General'

export interface HookBase {
  id: string
  format: HookFormat
  subject: HookSubject
  teaserLabel: string
  lessonTitle: string
  revealSubtext: string
  createdAt: string
  timesPlayed: number
}

export interface EmojiRebusHook extends HookBase {
  format: 'emoji-rebus'
  emojis: string[]
  revealMode: 'one-by-one' | 'all-at-once'
  hint: string
}

export interface ClueDropHook extends HookBase {
  format: 'clue-drop'
  clues: string[]
}

export interface OddWyrHook extends HookBase {
  format: 'odd-wyr'
  subMode: 'odd-one-out' | 'would-you-rather'
  prompt: string
  options: string[]
  oddIndex?: number
  whyNote: string
}

export type HookRecord = EmojiRebusHook | ClueDropHook | OddWyrHook

export type HookDraft =
  | Omit<EmojiRebusHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<ClueDropHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<OddWyrHook, 'id' | 'createdAt' | 'timesPlayed'>

export interface ZingifiedDocument {
  schemaVersion: number
  classes: Classroom[]
  hooks: HookRecord[]
  settings: AppSettings
}
