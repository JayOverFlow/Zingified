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
export type RosterSortMode = 'name' | 'status' | 'points' | 'points-asc'

export interface RosterToolSlot {
  viewMode: RosterViewMode
  absenteesOnly: boolean
  hidePoints: boolean
  sort: RosterSortMode
}

export type PickerModeId = 'slot' | 'wheel' | 'cards' | 'gacha' | 'race' | 'claw'

export interface PickerToolSlot {
  defaultMode: PickerModeId
  fairNoRepeat: boolean
  skipAbsent: boolean
  skipCountsAsPicked: boolean
  pickedIds: string[]
  excludedIds: string[]
  roundNumber: number
  suspenseDurationSec: number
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
export type GroupRevealModeId = 'card-deal' | 'boat-sinking' | 'plinko-drop'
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
  defaultMode: GroupRevealModeId
  animationDurationSec: number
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
  batchId?: string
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

export type HookFormat = 'mystery-zoom' | 'emoji-rebus' | 'clue-drop' | 'odd-wyr'

export type BuiltInSceneId =
  | 'water-cycle'
  | 'volcano'
  | 'solar-system'
  | 'fraction-pizza'

export type MysteryZoomImageSource =
  | { kind: 'scene'; sceneId: BuiltInSceneId }
  | { kind: 'upload'; imageId: string }

export type MysteryZoomMode = 'both' | 'zoom' | 'pixelate'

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

export interface MysteryZoomHook extends HookBase {
  format: 'mystery-zoom'
  image: MysteryZoomImageSource
  zoomMode: MysteryZoomMode
  focalX: number
  focalY: number
  steps: number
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

export type HookRecord = MysteryZoomHook | EmojiRebusHook | ClueDropHook | OddWyrHook

export type HookDraft =
  | Omit<MysteryZoomHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<EmojiRebusHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<ClueDropHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<OddWyrHook, 'id' | 'createdAt' | 'timesPlayed'>

export interface ZingifiedDocument {
  schemaVersion: number
  classes: Classroom[]
  hooks: HookRecord[]
  settings: AppSettings
}
