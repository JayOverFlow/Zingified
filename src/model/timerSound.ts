import { playNotes, type NoteSpec } from './sound'
import type { AlarmSound } from './types'

export type TimerSoundEffect =
  | 'start'
  | 'pause'
  | 'addTime'
  | 'tick'
  | 'tickUrgent'
  | 'alarm-bell'
  | 'alarm-arcade'
  | 'alarm-chime'

export function alarmEffectForStyle(style: AlarmSound): TimerSoundEffect {
  if (style === 'arcade') return 'alarm-arcade'
  if (style === 'chime') return 'alarm-chime'
  return 'alarm-bell'
}

export function playTimerSound(effect: TimerSoundEffect, muted: boolean): void {
  if (muted) return
  switch (effect) {
    case 'start':
      playNotes([
        [440, 0.07, 0, 'triangle', 0.09],
        [659.25, 0.12, 0.06, 'triangle', 0.1],
      ])
      break
    case 'pause':
      playNotes([
        [520, 0.065, 0, 'triangle', 0.08],
        [370, 0.1, 0.055, 'triangle', 0.075],
      ])
      break
    case 'addTime':
      playNotes([
        [523.25, 0.06, 0, 'triangle', 0.08],
        [783.99, 0.09, 0.05, 'triangle', 0.085],
      ])
      break
    case 'tick':
      playNotes([[820, 0.035, 0, 'triangle', 0.065, 620]])
      break
    case 'tickUrgent':
      playNotes([[1046.5, 0.05, 0, 'square', 0.06, 880]])
      break
    case 'alarm-bell': {
      const notes: NoteSpec[] = []
      for (let i = 0; i < 3; i++) {
        const offset = i * 0.34
        notes.push(
          [1046.5, 0.32, offset, 'sine', 0.14],
          [2093, 0.22, offset, 'triangle', 0.07],
          [3136, 0.12, offset, 'sine', 0.04],
        )
      }
      playNotes(notes)
      break
    }
    case 'alarm-arcade':
      playNotes([
        [523.25, 0.1, 0, 'square', 0.08],
        [659.25, 0.1, 0.11, 'square', 0.08],
        [783.99, 0.1, 0.22, 'square', 0.08],
        [1046.5, 0.32, 0.33, 'square', 0.09],
        [1046.5, 0.28, 0.33, 'triangle', 0.09],
      ])
      break
    case 'alarm-chime':
      playNotes([
        [523.25, 0.45, 0, 'sine', 0.11],
        [659.25, 0.45, 0.12, 'sine', 0.1],
        [783.99, 0.55, 0.24, 'sine', 0.11],
        [1046.5, 0.75, 0.36, 'sine', 0.1],
      ])
      break
  }
}
