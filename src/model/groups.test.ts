import { describe, expect, it } from 'vitest'
import {
  GROUP_MAKER_MODES,
  getGroupMakerToolSlot,
  getGroupModeMeta,
  updateGroupMakerToolSlot,
} from './groups'
import type { Classroom, GroupRevealModeId } from './types'

function makeClass(groupsSlot?: unknown): Classroom {
  return {
    id: 'cls-1',
    name: 'Period 1',
    students: [
      { id: 'stu-1', name: 'Maya Lin', avatar: 'beanie' },
      { id: 'stu-2', name: 'Leo Patel', avatar: 'glasses' },
    ],
    attendanceByDate: {},
    pointAwards: [],
    toolSlots: groupsSlot === undefined ? {} : { groups: groupsSlot },
  }
}

describe('getGroupMakerToolSlot & updateGroupMakerToolSlot', () => {
  it('defaults missing defaultMode to card-deal and animationDurationSec to 4 for empty or legacy saved slots', () => {
    const emptySlot = getGroupMakerToolSlot(makeClass())
    expect(emptySlot.defaultMode).toBe('card-deal')
    expect(emptySlot.animationDurationSec).toBe(4)

    // Legacy slot saved prior to Group Maker Modes overhaul
    const legacyClass = makeClass({
      mode: 'bySize',
      teamCount: 4,
      teamSize: 3,
      nameTheme: 'space',
      skipAbsent: false,
      pickCaptains: true,
      excludedIds: ['stu-2'],
      lockedByTeam: {},
      keepApartPairs: [['stu-1', 'stu-2']],
      teams: [],
      savedPresets: [],
    })
    const legacySlot = getGroupMakerToolSlot(legacyClass)
    expect(legacySlot.defaultMode).toBe('card-deal')
    expect(legacySlot.animationDurationSec).toBe(4)
    expect(legacySlot.mode).toBe('bySize')
    expect(legacySlot.nameTheme).toBe('space')
    expect(legacySlot.pickCaptains).toBe(true)
    expect(legacySlot.excludedIds).toEqual(['stu-2'])
  })

  it('preserves valid defaultMode values and falls back to card-deal on invalid values', () => {
    const validModes: GroupRevealModeId[] = ['card-deal', 'boat-sinking', 'plinko-drop']
    for (const mode of validModes) {
      expect(getGroupMakerToolSlot(makeClass({ defaultMode: mode })).defaultMode).toBe(mode)
    }

    for (const invalid of ['mystery-draft', 'slots', 42, null, undefined]) {
      expect(getGroupMakerToolSlot(makeClass({ defaultMode: invalid })).defaultMode).toBe(
        'card-deal',
      )
    }
  })

  it('clamps animationDurationSec to 2..10 and defaults non-numeric or non-finite values to 4', () => {
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 0 })).animationDurationSec).toBe(2)
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 1 })).animationDurationSec).toBe(2)
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 2 })).animationDurationSec).toBe(2)
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 6.6 })).animationDurationSec).toBe(7)
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 10 })).animationDurationSec).toBe(10)
    expect(getGroupMakerToolSlot(makeClass({ animationDurationSec: 99 })).animationDurationSec).toBe(10)

    for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, 'fast', null, undefined]) {
      expect(
        getGroupMakerToolSlot(makeClass({ animationDurationSec: invalid })).animationDurationSec,
      ).toBe(4)
    }
  })

  it('sanitizes defaultMode and clamps animationDurationSec inside updateGroupMakerToolSlot', () => {
    const updated = updateGroupMakerToolSlot(makeClass(), (prev) => ({
      ...prev,
      defaultMode: 'plinko-drop',
      animationDurationSec: 25,
    }))
    expect(getGroupMakerToolSlot(updated).defaultMode).toBe('plinko-drop')
    expect(getGroupMakerToolSlot(updated).animationDurationSec).toBe(10)

    const clampedLow = updateGroupMakerToolSlot(updated, (prev) => ({
      ...prev,
      defaultMode: 'invalid' as GroupRevealModeId,
      animationDurationSec: -3,
    }))
    expect(getGroupMakerToolSlot(clampedLow).defaultMode).toBe('card-deal')
    expect(getGroupMakerToolSlot(clampedLow).animationDurationSec).toBe(2)
  })
})

describe('GROUP_MAKER_MODES & getGroupModeMeta', () => {
  it('defines all three Group Maker Modes and resolves metadata by id', () => {
    expect(GROUP_MAKER_MODES.map((m) => m.id)).toEqual([
      'card-deal',
      'boat-sinking',
      'plinko-drop',
    ])
    expect(getGroupModeMeta('boat-sinking').name).toBe('The Boat Is Sinking')
    expect(getGroupModeMeta('plinko-drop').ctaLabel).toBe('Drop the Wave')
    expect(getGroupModeMeta('unknown' as GroupRevealModeId).id).toBe('card-deal')
  })
})
