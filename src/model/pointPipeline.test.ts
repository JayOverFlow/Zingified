import { describe, expect, it, vi } from 'vitest'
import { appendPointAward } from './classroom'
import { playPointChime } from './sound'
import type { Classroom } from './types'

describe('Point-award pipeline & tiered chimes', () => {
  it('rejects non-positive and unknown-student awards', () => {
    const cls: Classroom = {
      id: 'c1',
      name: 'Class 1',
      students: [{ id: 's1', name: 'Maya Lin', avatar: 'beanie' }],
      attendanceByDate: {},
      pointAwards: [],
      toolSlots: {},
    }
    expect(appendPointAward(cls, 's1', 0).pointAwards).toHaveLength(0)
    expect(appendPointAward(cls, 's1', -5).pointAwards).toHaveLength(0)
    expect(appendPointAward(cls, 's1', Number.NaN).pointAwards).toHaveLength(0)
    expect(appendPointAward(cls, 'missing', 1).pointAwards).toHaveLength(0)
  })

  it('plays distinct ascending chime tiers for +1, +2, and +3+ and ignores non-positive amounts', () => {
    const createOscillator = vi.fn(() => ({
      type: 'triangle',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }))
    const createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }))
    vi.stubGlobal(
      'AudioContext',
      vi.fn(() => ({
        currentTime: 0,
        state: 'running',
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
        createOscillator,
        createGain,
      })),
    )

    try {
      playPointChime(1, false)
      expect(createOscillator).toHaveBeenCalledTimes(2)

      createOscillator.mockClear()
      playPointChime(2, false)
      expect(createOscillator).toHaveBeenCalledTimes(4)

      createOscillator.mockClear()
      playPointChime(5, false)
      expect(createOscillator).toHaveBeenCalledTimes(5)

      createOscillator.mockClear()
      playPointChime(-1, false)
      expect(createOscillator).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
