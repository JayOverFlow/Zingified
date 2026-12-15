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

export type PickerSkinId = 'slot' | 'wheel' | 'cards' | 'gacha' | 'race' | 'claw'

export interface PickerToolSlot {
  defaultSkin: PickerSkinId
  fairNoRepeat: boolean
  skipAbsent: boolean
  skipCountsAsPicked: boolean
  pickedIds: string[]
  excludedIds: string[]
  roundNumber: number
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

export interface ZingifiedDocument {
  schemaVersion: number
  classes: Classroom[]
  hooks: unknown[]
  settings: AppSettings
}
