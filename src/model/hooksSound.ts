let cachedCtor: typeof AudioContext | null = null
let cachedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  if (!cachedCtx || cachedCtor !== Ctor) {
    cachedCtor = Ctor
    cachedCtx = new Ctor()
  }
  if (cachedCtx.state === 'suspended') {
    cachedCtx.resume().catch(() => {})
  }
  return cachedCtx
}

export type HookSoundEffect = 'tap' | 'vote' | 'step' | 'guessBeat' | 'reveal' | 'save'

export function playHookSound(
  effect: HookSoundEffect,
  muted: boolean,
  step = 0,
): void {
  if (muted) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime

    const note = (
      freq: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainVal = 0.1,
      delay = 0,
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + delay)
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.025)
    }

    switch (effect) {
      case 'tap':
        note(420, 0.045, 'triangle', 0.05)
        break
      case 'vote':
        note(540 + step * 60, 0.06, 'triangle', 0.08)
        break
      case 'step': {
        const base = 360 * Math.pow(1.11, Math.min(step, 6))
        note(base, 0.075, 'triangle', 0.095, 0)
        note(base * 1.25, 0.13, 'triangle', 0.1, 0.055)
        break
      }
      case 'guessBeat':
        note(440, 0.09, 'square', 0.05, 0)
        note(554.37, 0.09, 'triangle', 0.1, 0.08)
        note(659.25, 0.22, 'triangle', 0.11, 0.16)
        break
      case 'reveal':
        note(523.25, 0.09, 'square', 0.055, 0)
        note(659.25, 0.09, 'triangle', 0.11, 0.07)
        note(783.99, 0.1, 'triangle', 0.115, 0.14)
        note(1046.5, 0.14, 'triangle', 0.125, 0.22)
        note(1318.51, 0.42, 'triangle', 0.13, 0.33)
        break
      case 'save':
        note(493.88, 0.07, 'triangle', 0.09, 0)
        note(739.99, 0.15, 'triangle', 0.1, 0.06)
        break
    }
  } catch {
    // Ignore Web Audio errors when blocked by autoplay policy
  }
}
