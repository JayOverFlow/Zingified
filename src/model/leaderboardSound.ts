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

type NoteSpec = readonly [
  freq: number,
  duration: number,
  delay: number,
  type?: OscillatorType,
  gainVal?: number,
  endFreq?: number,
]

function playNotes(notes: readonly NoteSpec[]) {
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
    // Ignore autoplay errors
  }
}

export function playRankUpSparkle(muted: boolean): void {
  if (muted) return
  playNotes([
    [659.25, 0.07, 0, 'triangle', 0.09],
    [880.0, 0.08, 0.06, 'triangle', 0.1],
    [1174.66, 0.2, 0.13, 'triangle', 0.11],
  ])
}

export function playStageReveal(muted: boolean, step = 0): void {
  if (muted) return
  const base = 392 * Math.pow(1.09, step)
  playNotes([
    [base, 0.08, 0, 'triangle', 0.1],
    [base * 1.25, 0.09, 0.065, 'triangle', 0.11],
    [base * 1.5, 0.22, 0.13, 'triangle', 0.12],
  ])
}

export function playStageChampion(muted: boolean): void {
  if (muted) return
  playNotes([
    [523.25, 0.09, 0, 'square', 0.06],
    [659.25, 0.09, 0.07, 'triangle', 0.11],
    [783.99, 0.1, 0.14, 'triangle', 0.12],
    [1046.5, 0.14, 0.22, 'triangle', 0.13],
    [1318.51, 0.42, 0.34, 'triangle', 0.14],
  ])
}

export function playLeaderboardTap(muted: boolean): void {
  if (muted) return
  playNotes([[420, 0.045, 0, 'triangle', 0.05]])
}

export function playLeaderboardReset(muted: boolean): void {
  if (muted) return
  playNotes([
    [340, 0.08, 0, 'triangle', 0.08],
    [260, 0.12, 0.07, 'triangle', 0.08],
  ])
}
