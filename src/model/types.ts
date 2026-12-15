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

export type AlarmSound = 'bell' | 'arcade' | 'chime'

export interface TimerToolSlot {
  durationSec: number
  activityLabel: string
  alarmSound: AlarmSound
  finalTicks: boolean
}

export interface LeaderboardToolSlot {
  termLabel: string
  lastResetAt: string | null
}

export type GroupMode = 'byTeams' | 'bySize'
export type GroupNameTheme = 'animals' | 'space' | 'snacks' | 'classic'

export interface GroupTeam {
  id: string
  name: string
  colorIndex: number
  memberIds: string[]
  captainId: string | null
  score: number
}

export interface GroupSavedPreset {
  id: string
  label: string
  savedAt: string
  mode: GroupMode
  teamCount: number
  teamSize: number
  teams: GroupTeam[]
}

export interface GroupMakerToolSlot {
  mode: GroupMode
  teamCount: number
  teamSize: number
  nameTheme: GroupNameTheme
  skipAbsent: boolean
  pickCaptains: boolean
  excludedIds: string[]
  lockedByTeam: Record<string, string>
  keepApartPairs: [string, string][]
  teams: GroupTeam[]
  savedPresets: GroupSavedPreset[]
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

export interface ZingifiedDocument {
  schemaVersion: number
  classes: Classroom[]
  hooks: unknown[]
  settings: AppSettings
}
