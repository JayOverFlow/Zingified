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

function playNotes(
  notes: readonly [freq: number, duration: number, delay: number, type?: OscillatorType, gainVal?: number, endFreq?: number][],
) {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    for (const [freq, duration, delay, type = 'triangle', gainVal = 0.1, endFreq] of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + delay)
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + duration)
      }
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.025)
    }
  } catch {
    // Ignore Web Audio errors when blocked by autoplay policy
  }
}

export function playPointChime(amount: number, muted: boolean): void {
  if (muted || !Number.isFinite(amount) || amount <= 0) return
  if (amount === 1) {
    playNotes([
      [523.25, 0.08, 0, 'triangle', 0.1],
      [783.99, 0.16, 0.065, 'triangle', 0.11],
    ])
    return
  }
  if (amount === 2) {
    playNotes([
      [523.25, 0.08, 0, 'triangle', 0.1],
      [659.25, 0.08, 0.06, 'triangle', 0.1],
      [783.99, 0.09, 0.12, 'triangle', 0.11],
      [1046.5, 0.22, 0.18, 'triangle', 0.12],
    ])
    return
  }
  playNotes([
    [392.0, 0.09, 0, 'square', 0.06],
    [523.25, 0.09, 0.07, 'triangle', 0.11],
    [659.25, 0.09, 0.14, 'triangle', 0.11],
    [783.99, 0.12, 0.21, 'triangle', 0.12],
    [1046.5, 0.32, 0.29, 'triangle', 0.13],
  ])
}

export function playUndoChime(muted: boolean): void {
  if (muted) return
  playNotes([[420, 0.09, 0, 'sine', 0.08, 280]])
}
