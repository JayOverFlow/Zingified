import type { Student } from '../../model/types'

export type PickerPhase = 'idle' | 'running' | 'revealed'

export interface PickerSkinStageProps {
  eligible: Student[]
  remaining: Student[]
  winner: Student | null
  phase: PickerPhase
  muted: boolean
  reducedMotion: boolean
  onTrigger: () => void
  onRevealComplete: () => void
}

export function firstName(student: Student): string {
  return student.name.split(' ')[0] ?? student.name
}
