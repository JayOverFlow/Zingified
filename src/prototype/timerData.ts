import type { AlarmStyle } from './sound'

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export interface ToolDef {
  id: ToolId
  label: string
  shortLabel: string
}

export const TOOLS: ToolDef[] = [
  { id: 'roster', label: 'Roster & Attendance', shortLabel: 'Roster' },
  { id: 'picker', label: 'Name Picker', shortLabel: 'Picker' },
  { id: 'groups', label: 'Group Maker', shortLabel: 'Groups' },
  { id: 'timer', label: 'Timer', shortLabel: 'Timer' },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Board' },
  { id: 'hooks', label: 'Lesson Hooks', shortLabel: 'Hooks' },
]

export interface TimerPreset {
  id: string
  label: string
  seconds: number
  hotkey?: string
}

export interface RoutinePhase {
  id: string
  label: string
  seconds: number
  accent: string
}

export interface TimerRoutine {
  id: string
  name: string
  autoAdvance: boolean
  phases: RoutinePhase[]
}

export interface TimerSlot {
  durationSec: number
  activityLabel: string
  alarmSound: AlarmStyle
  finalTicks: boolean
  overtimeCountUp: boolean
  presets: TimerPreset[]
  routines: TimerRoutine[]
  activeRoutineId: string
}

export interface ClassDemo {
  id: string
  name: string
  presentCount: number
  totalCount: number
  timerSlot: TimerSlot
}

export type TimerStatus = 'idle' | 'running' | 'paused' | 'alarm' | 'overtime'
export type TimerZone = 'normal' | 'warn' | 'danger' | 'zero'

export const CORE_PRESETS: TimerPreset[] = [
  { id: 'p-1', label: '1 min', seconds: 60, hotkey: '1' },
  { id: 'p-3', label: '3 min', seconds: 180, hotkey: '3' },
  { id: 'p-5', label: '5 min', seconds: 300, hotkey: '5' },
  { id: 'p-10', label: '10 min', seconds: 600, hotkey: '0' },
]

export function createInitialClasses(): ClassDemo[] {
  return [
    {
      id: 'cls-5a',
      name: 'Grade 5 — Homeroom',
      presentCount: 22,
      totalCount: 24,
      timerSlot: {
        durationSec: 180,
        activityLabel: 'Exit Ticket — Quiet Writing',
        alarmSound: 'bell',
        finalTicks: true,
        overtimeCountUp: false,
        presets: [
          { id: 'c1-1', label: 'Quick Check', seconds: 60, hotkey: '1' },
          { id: 'c1-3', label: 'Warm-Up', seconds: 180, hotkey: '3' },
          { id: 'c1-5', label: 'Partner Talk', seconds: 300, hotkey: '5' },
          { id: 'c1-10', label: 'Reading Sprint', seconds: 600, hotkey: '0' },
        ],
        routines: [
          {
            id: 'r-tps',
            name: 'Think · Pair · Share',
            autoAdvance: true,
            phases: [
              { id: 'ph-1', label: 'Think Solo', seconds: 60, accent: '#2563EB' },
              { id: 'ph-2', label: 'Pair Discuss', seconds: 120, accent: '#0D9488' },
              { id: 'ph-3', label: 'Class Share', seconds: 180, accent: '#7C3AED' },
            ],
          },
          {
            id: 'r-stations',
            name: '3-Station Rotation',
            autoAdvance: false,
            phases: [
              { id: 'st-1', label: 'Station 1', seconds: 180, accent: '#2563EB' },
              { id: 'st-2', label: 'Station 2', seconds: 180, accent: '#0D9488' },
              { id: 'st-3', label: 'Station 3', seconds: 180, accent: '#7C3AED' },
              { id: 'st-4', label: 'Clean Up', seconds: 60, accent: '#EA580C' },
            ],
          },
        ],
        activeRoutineId: 'r-tps',
      },
    },
    {
      id: 'cls-7b',
      name: 'Grade 7 — Science Lab',
      presentCount: 19,
      totalCount: 20,
      timerSlot: {
        durationSec: 300,
        activityLabel: 'Lab Observation Round 1',
        alarmSound: 'arcade',
        finalTicks: true,
        overtimeCountUp: true,
        presets: [
          { id: 'c2-1', label: 'Safety Check', seconds: 60, hotkey: '1' },
          { id: 'c2-3', label: 'Hypothesis', seconds: 180, hotkey: '3' },
          { id: 'c2-5', label: 'Lab Trial', seconds: 300, hotkey: '5' },
          { id: 'c2-10', label: 'Data Write-Up', seconds: 600, hotkey: '0' },
        ],
        routines: [
          {
            id: 'r-lab',
            name: 'Lab Cycle',
            autoAdvance: false,
            phases: [
              { id: 'l-1', label: 'Predict', seconds: 90, accent: '#2563EB' },
              { id: 'l-2', label: 'Run Trial', seconds: 240, accent: '#0D9488' },
              { id: 'l-3', label: 'Log Results', seconds: 120, accent: '#7C3AED' },
            ],
          },
        ],
        activeRoutineId: 'r-lab',
      },
    },
  ]
}

export function formatTimeParts(ms: number): {
  minutes: string
  seconds: string
  totalSeconds: number
} {
  const safeMs = Math.max(0, ms)
  const totalSeconds = Math.ceil(safeMs / 1000)
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return {
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
    totalSeconds,
  }
}

export function formatElapsedParts(ms: number): {
  minutes: string
  seconds: string
  tenths: string
} {
  const safeMs = Math.max(0, ms)
  const totalSec = Math.floor(safeMs / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  const tenths = Math.floor((safeMs % 1000) / 100)
  return {
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
    tenths: String(tenths),
  }
}

export function formatShortDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (m === 0) return `${s}s`
  if (s === 0) return `${m}m`
  return `${m}m ${s}s`
}

export function getTimerZone(
  remainingMs: number,
  totalMs: number,
  status: TimerStatus,
): TimerZone {
  if (status === 'alarm' || status === 'overtime' || remainingMs <= 0) {
    return 'zero'
  }
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0
  if (remainingMs <= 10_000 || ratio <= 0.1) return 'danger'
  if (ratio <= 0.25) return 'warn'
  return 'normal'
}

export interface TimerActions {
  selectClass: (id: string) => void
  toggleMute: () => void
  toggleFastPreview: () => void
  toggleProjectorFocus: () => void
  setDuration: (seconds: number, labelHint?: string) => void
  startOrPause: () => void
  reset: () => void
  adjustTime: (deltaSeconds: number) => void
  jumpToEightSeconds: () => void
  dismissAlarm: () => void
  setActivityLabel: (label: string) => void
  setAlarmSound: (style: AlarmStyle) => void
  previewAlarm: (style?: AlarmStyle) => void
  toggleFinalTicks: () => void
  toggleOvertimeCountUp: () => void
  saveCustomPreset: (label: string, seconds: number) => void
  deletePreset: (id: string) => void
  // Routine & Stopwatch controls (used in Variant C)
  setActiveRoutine: (routineId: string) => void
  loadRoutinePhase: (index: number, autoStart?: boolean) => void
  nextRoutinePhase: () => void
  toggleRoutineAutoAdvance: () => void
  addRoutinePhase: (label: string, seconds: number) => void
  removeRoutinePhase: (phaseId: string) => void
  resetDemo: () => void
}

export interface TimerContext {
  classes: ClassDemo[]
  activeClass: ClassDemo
  slot: TimerSlot
  status: TimerStatus
  remainingMs: number
  totalMs: number
  overtimeMs: number
  zone: TimerZone
  progress: number // 1 -> 0 remaining fraction
  shakeKey: number
  muted: boolean
  fastPreview: boolean
  projectorFocus: boolean
  lastEvent: string
  activeRoutine: TimerRoutine
  activePhaseIndex: number
  actions: TimerActions
}
