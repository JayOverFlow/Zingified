import type { PickerPhase, Student } from '../pickerData'

export interface SkinStageProps {
  eligible: Student[]
  remaining: Student[]
  winner: Student | null
  phase: PickerPhase
  muted: boolean
  instant: boolean
  onTrigger: () => void
  onRevealComplete: () => void
}

export function firstName(student: Student): string {
  return student.name.split(' ')[0] ?? student.name
}

export function shortName(student: Student): string {
  const parts = student.name.split(' ')
  if (parts.length < 2) return student.name
  return `${parts[0]} ${parts[1][0]}.`
}
