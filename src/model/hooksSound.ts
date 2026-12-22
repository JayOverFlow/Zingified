import { getAudioContext, playNotes, type NoteSpec } from './sound'

export type HookSoundEffect =
  | 'tap'
  | 'vote'
  | 'step'
  | 'guessBeat'
  | 'drumroll'
  | 'reveal'
  | 'save'

function playDrumrollSound(): void {
  try {
    const ctx = getAudioContext()
    if (!ctx) return

    if (
      typeof ctx.createBuffer !== 'function' ||
      typeof ctx.createBiquadFilter !== 'function'
    ) {
      const notes: NoteSpec[] = []
      let t = 0
      let i = 0
      while (t < 1.0) {
        const progress = t / 1.0
        notes.push([150 + progress * 55, 0.045, t, 'triangle', 0.05 + progress * 0.06])
        t += Math.max(0.045, 0.1 - progress * 0.055)
        i += 1
        if (i > 24) break
      }
      playNotes(notes)
      return
    }

    const now = ctx.currentTime
    const total = 1.15

    const bufferSize = Math.floor(ctx.sampleRate * 0.045)
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    let t = 0
    let step = 0
    while (t < total - 0.08) {
      const progress = t / total
      const src = ctx.createBufferSource()
      src.buffer = noiseBuffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(1100 + progress * 900, now + t)

      const gain = ctx.createGain()
      const peak = 0.03 + progress * 0.1
      gain.gain.setValueAtTime(0.0001, now + t)
      gain.gain.linearRampToValueAtTime(peak, now + t + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.04)

      src.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      src.start(now + t)
      src.stop(now + t + 0.045)

      if (step % 4 === 0) {
        const tom = ctx.createOscillator()
        const tomGain = ctx.createGain()
        tom.type = 'triangle'
        tom.frequency.setValueAtTime(135 + progress * 45, now + t)
        tom.frequency.exponentialRampToValueAtTime(75, now + t + 0.055)
        tomGain.gain.setValueAtTime(0.0001, now + t)
        tomGain.gain.linearRampToValueAtTime(0.04 + progress * 0.07, now + t + 0.005)
        tomGain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.06)
        tom.connect(tomGain)
        tomGain.connect(ctx.destination)
        tom.start(now + t)
        tom.stop(now + t + 0.065)
      }

      const interval = Math.max(0.032, 0.085 - progress * 0.053)
      t += interval
      step += 1
    }

    const boom = ctx.createOscillator()
    const boomGain = ctx.createGain()
    boom.type = 'triangle'
    boom.frequency.setValueAtTime(180, now + total - 0.05)
    boom.frequency.exponentialRampToValueAtTime(60, now + total + 0.12)
    boomGain.gain.setValueAtTime(0.0001, now + total - 0.05)
    boomGain.gain.linearRampToValueAtTime(0.16, now + total - 0.04)
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + total + 0.14)
    boom.connect(boomGain)
    boomGain.connect(ctx.destination)
    boom.start(now + total - 0.05)
    boom.stop(now + total + 0.15)
  } catch {
    // Ignore Web Audio errors when blocked by autoplay policy
  }
}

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
    case 'drumroll':
      playDrumrollSound()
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
