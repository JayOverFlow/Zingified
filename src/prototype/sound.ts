// Lightweight Web Audio sound engine for the Leaderboard & Point Awarding prototype.
// Respects global mute; fails silently if browser audio is blocked.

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

export type LeaderboardSound =
  | 'point1'
  | 'point2'
  | 'teamAward'
  | 'rankUp'
  | 'milestone'
  | 'curtainHide'
  | 'curtainReveal'
  | 'stageReveal'
  | 'stageChampion'
  | 'undo'
  | 'reset'
  | 'tap'

export function playSound(effect: LeaderboardSound, muted: boolean, step = 0) {
  if (muted) return
  try {
    const ctx = getCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const note = (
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
      case 'point1':
        // Bright arcade coin-pop (C5 -> G5)
        note(523.25, 0.08, 'triangle', 0.1, 0)
        note(783.99, 0.16, 'triangle', 0.11, 0.065)
        break
      case 'point2':
        // Nailed it! Rising triad (C5 -> E5 -> G5 -> C6)
        note(523.25, 0.08, 'triangle', 0.1, 0)
        note(659.25, 0.08, 'triangle', 0.1, 0.06)
        note(783.99, 0.09, 'triangle', 0.11, 0.12)
        note(1046.5, 0.22, 'triangle', 0.12, 0.18)
        break
      case 'teamAward':
        // Big winning team fanfare
        note(392.0, 0.09, 'square', 0.06, 0)
        note(523.25, 0.09, 'triangle', 0.11, 0.07)
        note(659.25, 0.09, 'triangle', 0.11, 0.14)
        note(783.99, 0.12, 'triangle', 0.12, 0.21)
        note(1046.5, 0.32, 'triangle', 0.13, 0.29)
        break
      case 'rankUp':
        // Extra sparkle jump on top of point chime
        note(659.25, 0.07, 'triangle', 0.09, 0)
        note(880.0, 0.08, 'triangle', 0.1, 0.06)
        note(1174.66, 0.2, 'triangle', 0.11, 0.13)
        break
      case 'milestone':
        // Whole-class goal unlocked fanfare
        note(523.25, 0.1, 'triangle', 0.11, 0)
        note(659.25, 0.1, 'triangle', 0.11, 0.09)
        note(783.99, 0.1, 'triangle', 0.11, 0.18)
        note(1046.5, 0.16, 'triangle', 0.13, 0.27)
        note(1318.51, 0.36, 'triangle', 0.13, 0.39)
        break
      case 'curtainHide':
        // Tactile latch down
        note(440, 0.07, 'triangle', 0.08, 0, 260)
        note(240, 0.09, 'square', 0.045, 0.06)
        break
      case 'curtainReveal':
        // Dramatic reveal lift
        note(329.63, 0.08, 'triangle', 0.09, 0, 440)
        note(523.25, 0.09, 'triangle', 0.1, 0.07)
        note(783.99, 0.22, 'triangle', 0.11, 0.14)
        break
      case 'stageReveal': {
        // Ascending podium reveal fanfare — climbs higher as countdown approaches #1
        const base = 392 * Math.pow(1.09, step)
        note(base, 0.08, 'triangle', 0.1, 0)
        note(base * 1.25, 0.09, 'triangle', 0.11, 0.065)
        note(base * 1.5, 0.22, 'triangle', 0.12, 0.13)
        break
      }
      case 'stageChampion':
        // Grand #1 Champion reveal fanfare
        note(523.25, 0.09, 'square', 0.06, 0)
        note(659.25, 0.09, 'triangle', 0.11, 0.07)
        note(783.99, 0.1, 'triangle', 0.12, 0.14)
        note(1046.5, 0.14, 'triangle', 0.13, 0.22)
        note(1318.51, 0.42, 'triangle', 0.14, 0.34)
        break
      case 'undo':
        note(420, 0.09, 'sine', 0.08, 0, 280)
        break
      case 'reset':
        note(340, 0.08, 'triangle', 0.08, 0)
        note(260, 0.12, 'triangle', 0.08, 0.07)
        break
    }
  } catch {
    // Ignore autoplay errors
  }
}
