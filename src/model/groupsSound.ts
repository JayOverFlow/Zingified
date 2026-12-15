import { playNotes, type NoteSpec } from './sound'

export type GroupSoundEffect =
  | 'tap'
  | 'riffle'
  | 'deal'
  | 'swap'
  | 'lock'
  | 'reroll'
  | 'complete'
  | 'groupScore'
  | 'undo'

export function playGroupSound(
  effect: GroupSoundEffect,
  muted: boolean,
  pitchStep = 0,
): void {
  if (muted) return
  switch (effect) {
    case 'tap':
      playNotes([[440, 0.045, 0, 'triangle', 0.055]])
      break
    case 'riffle': {
      const notes: NoteSpec[] = []
      for (let i = 0; i < 6; i++) {
        notes.push([320 + i * 35, 0.03, i * 0.042, 'square', 0.04, 220])
      }
      playNotes(notes)
      break
    }
    case 'deal':
      playNotes([
        [
          420 + (pitchStep % 8) * 32,
          0.06,
          0,
          'triangle',
          0.07,
          620 + (pitchStep % 8) * 24,
        ],
      ])
      break
    case 'swap':
      playNotes([
        [460, 0.06, 0, 'triangle', 0.08, 620],
        [620, 0.07, 0.055, 'triangle', 0.08, 520],
      ])
      break
    case 'lock':
      playNotes([[280, 0.05, 0, 'square', 0.05, 420]])
      break
    case 'reroll':
      playNotes([
        [490, 0.06, 0, 'triangle', 0.07],
        [640, 0.08, 0.055, 'triangle', 0.07],
      ])
      break
    case 'complete':
      playNotes([
        [523.25, 0.09, 0, 'triangle', 0.1],
        [659.25, 0.1, 0.07, 'triangle', 0.1],
        [783.99, 0.16, 0.14, 'triangle', 0.11],
      ])
      break
    case 'groupScore':
      playNotes([
        [587.33, 0.08, 0, 'triangle', 0.09],
        [880, 0.14, 0.065, 'triangle', 0.1],
      ])
      break
    case 'undo':
      playNotes([[420, 0.1, 0, 'sine', 0.08, 290]])
      break
  }
}
