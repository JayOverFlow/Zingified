import { describe, expect, it } from 'vitest'
import {
  addCustomSubject,
  MAX_SUBJECT_LENGTH,
  normalizeHookSubject,
  sanitizeCustomSubjects,
} from './hooks'

describe('hooks subject helpers', () => {
  it('normalizeHookSubject maps math alias, normalizes built-in casing, caps at 40 chars, and falls back to Science', () => {
    expect(normalizeHookSubject('math')).toBe('Mathematics')
    expect(normalizeHookSubject('  MATH  ')).toBe('Mathematics')
    expect(normalizeHookSubject('science')).toBe('Science')
    expect(normalizeHookSubject('mapeh')).toBe('MAPEH')
    expect(normalizeHookSubject('   ')).toBe('Science')
    expect(normalizeHookSubject(null)).toBe('Science')

    const longName = 'A'.repeat(MAX_SUBJECT_LENGTH + 15)
    expect(normalizeHookSubject(longName)).toBe('A'.repeat(MAX_SUBJECT_LENGTH))
    expect(normalizeHookSubject(`  ${'B'.repeat(MAX_SUBJECT_LENGTH - 2)}   X`)).toBe(
      'B'.repeat(MAX_SUBJECT_LENGTH - 2),
    )
  })

  it('sanitizeCustomSubjects trims, caps length, drops non-strings/empties, and deduplicates case-insensitively', () => {
    expect(sanitizeCustomSubjects('not-an-array')).toEqual([])
    const longCustom = 'Robotics Engineering & Applied Mechanics Lab'
    expect(
      sanitizeCustomSubjects([
        '  Science  ',
        'ROBOTICS',
        'robotics',
        '  ',
        42,
        null,
        `  ${longCustom}  `,
        longCustom.slice(0, MAX_SUBJECT_LENGTH).toUpperCase(),
      ]),
    ).toEqual(['ROBOTICS', longCustom.slice(0, MAX_SUBJECT_LENGTH).trim()])
  })

  it('addCustomSubject rejects empty and case-insensitive duplicates and accepts valid capped names', () => {
    expect(addCustomSubject('   ', [])).toEqual({
      ok: false,
      error: 'Enter a Subject name.',
    })

    expect(addCustomSubject('mathematics', [])).toEqual({
      ok: false,
      error: '"mathematics" already exists.',
    })

    expect(addCustomSubject('  robotics ', ['Robotics'])).toEqual({
      ok: false,
      error: '"robotics" already exists.',
    })

    const longInput = `  ${'C'.repeat(MAX_SUBJECT_LENGTH + 10)}  `
    expect(addCustomSubject(longInput, ['Robotics'])).toEqual({
      ok: true,
      subject: 'C'.repeat(MAX_SUBJECT_LENGTH),
      nextCustomSubjects: ['Robotics', 'C'.repeat(MAX_SUBJECT_LENGTH)],
    })
  })
})
