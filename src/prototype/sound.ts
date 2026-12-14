// Lightweight Web Audio sound engine for the Name Picker prototype.
// Respects the global mute toggle; fails silently if audio is blocked.

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export type SoundEffect =
  | 'tap'
  | 'tick'
  | 'clunk'
  | 'lever'
  | 'crank'
  | 'grab'
  | 'flip'
  | 'reveal'
  | 'point1'
  | 'point2'
  | 'skip'
  | 'undo'
  | 'reset'

export function playSound(effect: SoundEffect, muted: boolean, pitchOffset = 0) {
  if (muted) return
  try {
    const ctx = getCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const beep = (
      freq: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainVal = 0.1,
      delay = 0,
      endFreq?: number,
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + delay)
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + duration)
      }
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.02)
    }

    switch (effect) {
      case 'tap':
        beep(440, 0.05, 'triangle', 0.06)
        break
      case 'tick':
        beep(580 + pitchOffset * 28, 0.035, 'square', 0.045)
        break
      case 'clunk':
        beep(220 + pitchOffset * 40, 0.11, 'triangle', 0.13, 0, 110)
        break
      case 'lever':
        beep(260, 0.14, 'sawtooth', 0.08, 0, 140)
        beep(380, 0.09, 'triangle', 0.09, 0.12, 520)
        break
      case 'crank':
        beep(340, 0.05, 'square', 0.05, 0)
        beep(390, 0.05, 'square', 0.05, 0.08)
        beep(440, 0.05, 'square', 0.05, 0.16)
        break
      case 'grab':
        beep(300, 0.08, 'square', 0.08, 0, 180)
        beep(480, 0.09, 'triangle', 0.09, 0.07)
        break
      case 'flip':
        beep(420, 0.09, 'triangle', 0.09, 0, 680)
        break
      case 'reveal':
        beep(523.25, 0.12, 'triangle', 0.12, 0)
        beep(659.25, 0.12, 'triangle', 0.12, 0.09)
        beep(783.99, 0.14, 'triangle', 0.13, 0.18)
        beep(1046.5, 0.28, 'triangle', 0.14, 0.27)
        break
      case 'point1':
        beep(587.33, 0.1, 'triangle', 0.11, 0)
        beep(880, 0.18, 'triangle', 0.12, 0.08)
        break
      case 'point2':
        beep(523.25, 0.09, 'triangle', 0.11, 0)
        beep(659.25, 0.09, 'triangle', 0.12, 0.07)
        beep(1046.5, 0.22, 'triangle', 0.14, 0.14)
        break
      case 'skip':
        beep(330, 0.08, 'sine', 0.07, 0, 260)
        break
      case 'undo':
        beep(420, 0.11, 'sine', 0.08, 0, 290)
        break
      case 'reset':
        beep(392, 0.08, 'triangle', 0.09, 0)
        beep(523.25, 0.14, 'triangle', 0.09, 0.07)
        break
    }
  } catch {
    // Ignore autoplay errors
  }
}
