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
