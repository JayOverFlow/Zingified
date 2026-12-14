// Lightweight Web Audio sound engine for the Group Maker prototype.
// Respects global mute; fails silently if audio is blocked.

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

export type GroupSoundEffect =
  | 'tap'
  | 'riffle'
  | 'deal'
  | 'flip'
  | 'swap'
  | 'lock'
  | 'reroll'
  | 'award'
  | 'point1'
  | 'undo'
  | 'complete'

export function playSound(
  effect: GroupSoundEffect,
  muted: boolean,
  pitchStep = 0,
) {
  if (muted) return
  try {
    const ctx = getCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const beep = (
      freq: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainVal = 0.09,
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
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + duration + 0.02)
    }

    switch (effect) {
      case 'tap':
        beep(440, 0.045, 'triangle', 0.055)
        break
      case 'riffle':
        // Crisp 6-card riffle flutter
        for (let i = 0; i < 6; i++) {
          beep(320 + i * 35, 0.03, 'square', 0.04, i * 0.042, 220)
        }
        break
      case 'deal':
        beep(420 + (pitchStep % 8) * 32, 0.06, 'triangle', 0.07, 0, 620 + (pitchStep % 8) * 24)
        break
      case 'flip':
        beep(380, 0.08, 'triangle', 0.08, 0, 660)
        break
      case 'swap':
        beep(460, 0.06, 'triangle', 0.08, 0, 620)
        beep(620, 0.07, 'triangle', 0.08, 0.055, 520)
        break
      case 'lock':
        beep(280, 0.05, 'square', 0.05, 0, 420)
        break
      case 'reroll':
        beep(490, 0.06, 'triangle', 0.07, 0)
        beep(640, 0.08, 'triangle', 0.07, 0.055)
        break
      case 'complete':
        beep(523.25, 0.09, 'triangle', 0.1, 0)
        beep(659.25, 0.1, 'triangle', 0.1, 0.07)
        beep(783.99, 0.16, 'triangle', 0.11, 0.14)
        break
      case 'award':
        beep(523.25, 0.1, 'triangle', 0.11, 0)
        beep(659.25, 0.1, 'triangle', 0.11, 0.075)
        beep(783.99, 0.11, 'triangle', 0.12, 0.15)
        beep(1046.5, 0.28, 'triangle', 0.13, 0.225)
        break
      case 'point1':
        beep(587.33, 0.08, 'triangle', 0.09, 0)
        beep(880, 0.14, 'triangle', 0.1, 0.065)
        break
      case 'undo':
        beep(420, 0.1, 'sine', 0.08, 0, 290)
        break
    }
  } catch {
    // Ignore autoplay errors
  }
}
