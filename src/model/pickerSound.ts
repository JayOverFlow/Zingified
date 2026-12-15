import { playNotes } from './sound'

export type PickerSoundEffect =
  | 'tap'
  | 'tick'
  | 'clunk'
  | 'lever'
  | 'crank'
  | 'grab'
  | 'flip'
  | 'reveal'
  | 'skip'
  | 'undo'
  | 'reset'

export function playPickerSound(
  effect: PickerSoundEffect,
  muted: boolean,
  pitchOffset = 0,
): void {
  if (muted) return
  switch (effect) {
    case 'tap':
      playNotes([[440, 0.05, 0, 'triangle', 0.06]])
      break
    case 'tick':
      playNotes([[580 + pitchOffset * 28, 0.035, 0, 'square', 0.045]])
      break
    case 'clunk':
      playNotes([[220 + pitchOffset * 40, 0.11, 0, 'triangle', 0.13, 110]])
      break
    case 'lever':
      playNotes([
        [260, 0.14, 0, 'sawtooth', 0.08, 140],
        [380, 0.09, 0.12, 'triangle', 0.09, 520],
      ])
      break
    case 'crank':
      playNotes([
        [340, 0.05, 0, 'square', 0.05],
        [390, 0.05, 0.08, 'square', 0.05],
        [440, 0.05, 0.16, 'square', 0.05],
      ])
      break
    case 'grab':
      playNotes([
        [300, 0.08, 0, 'square', 0.08, 180],
        [480, 0.09, 0.07, 'triangle', 0.09],
      ])
      break
    case 'flip':
      playNotes([[420, 0.09, 0, 'triangle', 0.09, 680]])
      break
    case 'reveal':
      playNotes([
        [523.25, 0.12, 0, 'triangle', 0.12],
        [659.25, 0.12, 0.09, 'triangle', 0.12],
        [783.99, 0.14, 0.18, 'triangle', 0.13],
        [1046.5, 0.28, 0.27, 'triangle', 0.14],
      ])
      break
    case 'skip':
      playNotes([[330, 0.08, 0, 'sine', 0.07, 260]])
      break
    case 'undo':
      playNotes([[420, 0.11, 0, 'sine', 0.08, 290]])
      break
    case 'reset':
      playNotes([
        [392, 0.08, 0, 'triangle', 0.09],
        [523.25, 0.14, 0.07, 'triangle', 0.09],
      ])
      break
  }
}
