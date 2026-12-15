import { playNotes } from './sound'

export type HookSoundEffect = 'tap' | 'vote' | 'step' | 'guessBeat' | 'reveal' | 'save'

export function playHookSound(
  effect: HookSoundEffect,
  muted: boolean,
  step = 0,
): void {
  if (muted) return
  switch (effect) {
    case 'tap':
      playNotes([[420, 0.045, 0, 'triangle', 0.05]])
      break
    case 'vote':
      playNotes([[540 + step * 60, 0.06, 0, 'triangle', 0.08]])
      break
    case 'step': {
      const base = 360 * Math.pow(1.11, Math.min(step, 6))
      playNotes([
        [base, 0.075, 0, 'triangle', 0.095],
        [base * 1.25, 0.13, 0.055, 'triangle', 0.1],
      ])
      break
    }
    case 'guessBeat':
      playNotes([
        [440, 0.09, 0, 'square', 0.05],
        [554.37, 0.09, 0.08, 'triangle', 0.1],
        [659.25, 0.22, 0.16, 'triangle', 0.11],
      ])
      break
    case 'reveal':
      playNotes([
        [523.25, 0.09, 0, 'square', 0.055],
        [659.25, 0.09, 0.07, 'triangle', 0.11],
        [783.99, 0.1, 0.14, 'triangle', 0.115],
        [1046.5, 0.14, 0.22, 'triangle', 0.125],
        [1318.51, 0.42, 0.33, 'triangle', 0.13],
      ])
      break
    case 'save':
      playNotes([
        [493.88, 0.07, 0, 'triangle', 0.09],
        [739.99, 0.15, 0.06, 'triangle', 0.1],
      ])
      break
  }
}
