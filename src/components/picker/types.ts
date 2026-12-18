import type { Student } from '../../model/types'

export type PickerPhase = 'idle' | 'running' | 'revealed'

export interface PickerModeStageProps {
  eligible: Student[]
  remaining: Student[]
  winner: Student | null
  phase: PickerPhase
  muted: boolean
  reducedMotion: boolean
  suspenseDurationSec: number
  onTrigger: () => void
  onRevealComplete: () => void
}

export function firstName(student: Student): string {
  return student.name.split(' ')[0] ?? student.name
}
