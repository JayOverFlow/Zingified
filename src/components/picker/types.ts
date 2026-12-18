import { useCallback, useRef } from 'react'
import { playPickerSound } from '../../model/pickerSound'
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

/**
 * Keep latest mutable picker props in refs and guard reveal completion to once per run
 * so active animations/timers never restart when props like `muted` update mid-spin.
 */
export function usePickerStageRefs(
  muted: boolean,
  suspenseDurationSec: number,
  onRevealComplete: () => void,
) {
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete

  const resetRevealGuard = useCallback(() => {
    completedRef.current = false
  }, [])

  const finishReveal = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    playPickerSound('reveal', mutedRef.current)
    onRevealCompleteRef.current()
  }, [])

  return {
    mutedRef,
    suspenseDurationSecRef,
    resetRevealGuard,
    finishReveal,
  }
}
