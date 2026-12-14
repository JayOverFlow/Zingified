// Lightweight Web Audio sound engine for the Timer prototype.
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

export type AlarmStyle = 'bell' | 'arcade' | 'chime'

export type TimerSoundEffect =
  | 'tap'
  | 'start'
  | 'pause'
  | 'reset'
  | 'addTime'
  | 'tick'
  | 'tickUrgent'
  | 'phase'
  | 'alarm-bell'
  | 'alarm-arcade'
  | 'alarm-chime'

export function playTimerSound(effect: TimerSoundEffect, muted: boolean) {
  if (muted) return
  try {
    const ctx = getCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const tone = (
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
      osc.stop(now + delay + duration + 0.03)
    }

    switch (effect) {
      case 'tap':
        tone(460, 0.04, 'triangle', 0.055)
        break
      case 'start':
        tone(440, 0.07, 'triangle', 0.09, 0)
        tone(659.25, 0.12, 'triangle', 0.1, 0.06)
        break
      case 'pause':
        tone(520, 0.065, 'triangle', 0.08, 0)
        tone(370, 0.1, 'triangle', 0.075, 0.055)
        break
      case 'reset':
        tone(340, 0.06, 'square', 0.045, 0, 520)
        break
      case 'addTime':
        tone(523.25, 0.06, 'triangle', 0.08, 0)
        tone(783.99, 0.09, 'triangle', 0.085, 0.05)
        break
      case 'tick':
        tone(820, 0.035, 'triangle', 0.065, 0, 620)
        break
      case 'tickUrgent':
        tone(1046.5, 0.05, 'square', 0.06, 0, 880)
        break
      case 'phase':
        tone(587.33, 0.12, 'triangle', 0.1, 0)
        tone(880, 0.22, 'triangle', 0.11, 0.1)
        break
      case 'alarm-bell':
        // Bright classroom desk bell (3 metallic strikes with harmonic overtone)
        for (let i = 0; i < 3; i++) {
          const offset = i * 0.34
          tone(1046.5, 0.32, 'sine', 0.14, offset)
          tone(2093, 0.22, 'triangle', 0.07, offset)
          tone(3136, 0.12, 'sine', 0.04, offset)
        }
        break
      case 'alarm-arcade':
        // Punchy retro arcade end-of-round fanfare
        tone(523.25, 0.1, 'square', 0.08, 0)
        tone(659.25, 0.1, 'square', 0.08, 0.11)
        tone(783.99, 0.1, 'square', 0.08, 0.22)
        tone(1046.5, 0.32, 'square', 0.09, 0.33)
        tone(1046.5, 0.28, 'triangle', 0.09, 0.33)
        break
      case 'alarm-chime':
        // Warm resonant classroom chime chord
        tone(523.25, 0.45, 'sine', 0.11, 0)
        tone(659.25, 0.45, 'sine', 0.1, 0.12)
        tone(783.99, 0.55, 'sine', 0.11, 0.24)
        tone(1046.5, 0.75, 'sine', 0.1, 0.36)
        break
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

export function alarmEffectForStyle(style: AlarmStyle): TimerSoundEffect {
  if (style === 'arcade') return 'alarm-arcade'
  if (style === 'chime') return 'alarm-chime'
  return 'alarm-bell'
}
