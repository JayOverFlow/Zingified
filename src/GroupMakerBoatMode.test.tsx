import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEY,
  type Student,
  type ZingifiedDocument,
} from './model/types'

function makeStudents(count: number): Student[] {
  const avatars = ['beanie', 'glasses', 'curly', 'cap', 'braids', 'stars'] as const
  const names = [
    'Maya Lin',
    'Leo Patel',
    'Amara Okafor',
    'Noah Brooks',
    'Sofia Reyes',
    'Ethan Kim',
    'Zoe Alvarez',
    'Caleb Wright',
    'Nadia Vance',
    'Owen Mercer',
  ]
  return Array.from({ length: count }, (_, i) => ({
    id: `stu-${i + 1}`,
    name: names[i] ?? `Student ${i + 1}`,
    avatar: avatars[i % avatars.length],
  }))
}

function seedBoatDoc(
  students: Student[],
  options?: {
    absentIds?: string[]
    lateIds?: string[]
    muted?: boolean
    keepApartPairs?: [string, string][]
    lockedByTeam?: Record<string, string>
    teams?: Array<{
      id: string
      name: string
      colorIndex: number
      memberIds: string[]
      captainId?: string | null
      score?: number
    }>
    mode?: 'byTeams' | 'bySize'
    teamCount?: number
    teamSize?: number
    animationDurationSec?: number
    extraClass?: { id: string; name: string; students: Student[] }
  },
) {
  const today = new Date()
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const attendanceDay: Record<string, 'late' | 'absent'> = {}
  for (const id of options?.absentIds ?? []) attendanceDay[id] = 'absent'
  for (const id of options?.lateIds ?? []) attendanceDay[id] = 'late'

  const classes: ZingifiedDocument['classes'] = [
    {
      id: 'cls-1',
      name: 'Period 2 — Math',
      students,
      attendanceByDate: Object.keys(attendanceDay).length > 0 ? { [dateKey]: attendanceDay } : {},
      pointAwards: [],
      toolSlots: {
        groups: {
          mode: options?.mode ?? 'byTeams',
          teamCount: options?.teamCount ?? 2,
          teamSize: options?.teamSize ?? 3,
          nameTheme: 'classic',
          skipAbsent: true,
          pickCaptains: false,
          excludedIds: [],
          lockedByTeam: options?.lockedByTeam ?? {},
          keepApartPairs: options?.keepApartPairs ?? [],
          teams: (options?.teams ?? []).map((t) => ({
            ...t,
            captainId: t.captainId ?? null,
            score: t.score ?? 0,
          })),
          savedPresets: [],
          defaultMode: 'boat-sinking',
          animationDurationSec: options?.animationDurationSec ?? 4,
        },
      },
    },
  ]

  if (options?.extraClass) {
    classes.push({
      id: options.extraClass.id,
      name: options.extraClass.name,
      students: options.extraClass.students,
      attendanceByDate: {},
      pointAwards: [],
      toolSlots: {},
    })
  }

  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes,
    hooks: [],
    settings: {
      muted: options?.muted ?? false,
      lastSelectedClassId: 'cls-1',
      lastBackupAt: null,
    },
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
}

async function openBoatStage(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /group maker/i }))
  const card = screen.getByRole('heading', { name: 'The Boat Is Sinking' }).closest('article')!
  await user.click(within(card).getByRole('button', { name: /open stage/i }))
}

describe('<App /> — Group Maker: The Boat Is Sinking Mode', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows split-mode callout banner copy, all eligible Students on deck (skipping Absent), keeps Boat Stage visible on completion, and reveals balanced dealTeams output with keep-apart & zero eliminations', async () => {
    const user = userEvent.setup()
    // 7 students with stu-7 Absent => 6 eligible; keep-apart Maya (stu-1) != Leo (stu-2)
    seedBoatDoc(makeStudents(7), {
      absentIds: ['stu-7'],
      mode: 'byTeams',
      teamCount: 2,
      teamSize: 3,
      animationDurationSec: 2,
      keepApartPairs: [['stu-1', 'stu-2']],
    })

    render(<App />)
    await openBoatStage(user)

    const boatStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(boatStage).getByText('2 LIFEBOATS!')).toBeInTheDocument()
    expect(within(boatStage).getByText(/zero eliminations/i)).toBeInTheDocument()

    // Eligible students appear on deck, Absent stu-7 (Zoe Alvarez) is skipped
    for (const name of ['Maya Lin', 'Leo Patel', 'Amara Okafor', 'Noah Brooks', 'Sofia Reyes', 'Ethan Kim']) {
      expect(within(boatStage).getByText(name)).toBeInTheDocument()
    }
    expect(within(boatStage).queryByText('Zoe Alvarez')).not.toBeInTheDocument()

    // Switch to By Team Size (3) -> banner copy updates to "THE BOAT IS SINKING! GROUP YOURSELVES INTO 3!"
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /by team size/i }))
    expect(
      within(boatStage).getByText('THE BOAT IS SINKING! GROUP YOURSELVES INTO 3!'),
    ).toBeInTheDocument()

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    fireEvent.click(within(setup).getByRole('button', { name: /sound the horn/i }))

    // Advance past 2s duration (scramble + celebrate beat)
    act(() => {
      vi.advanceTimersByTime(2200)
    })

    // Boat Stage stays visible showing ALL ABOARD! and seated boats alongside Teams Grid below
    const completedStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(completedStage).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)
    expect(within(completedStage).getByText(/6 \/ 6 aboard/i)).toBeInTheDocument()

    const teamsGrid = screen.getByRole('region', { name: /teams grid/i })
    const teamCards = within(teamsGrid).getAllByRole('article')
    expect(teamCards).toHaveLength(2)

    // Exact balanced output (3 and 3), zero eliminations, keep-apart Maya != Leo respected
    for (const card of teamCards) {
      const members = card.querySelectorAll('[data-student-id]')
      expect(members).toHaveLength(3)
      const hasMaya = Boolean(within(card).queryByText('Maya Lin'))
      const hasLeo = Boolean(within(card).queryByText('Leo Patel'))
      expect(hasMaya && hasLeo).toBe(false)
    }
  })

  it('launches all unlocked avatars simultaneously and steers mind-changers to a decoy boat mid-way before landing in their exact dealTeams lifeboat', async () => {
    const user = userEvent.setup()
    seedBoatDoc(makeStudents(6), {
      mode: 'byTeams',
      teamCount: 2,
      animationDurationSec: 4,
    })

    render(<App />)
    await openBoatStage(user)

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    const setup = screen.getByRole('region', { name: /deal setup/i })
    fireEvent.click(within(setup).getByRole('button', { name: /sound the horn/i }))

    const boatStage = screen.getByRole('region', { name: /the boat is sinking stage/i })

    // Early scramble (~20% progress): all 6 unlocked students are out swimming simultaneously
    act(() => {
      vi.advanceTimersByTime(650)
    })
    const earlySwimmers = Array.from(
      boatStage.querySelectorAll<HTMLElement>('[data-boat-swimmer]'),
    )
    expect(earlySwimmers).toHaveLength(6)
    expect(within(boatStage).getByText(/6 swimming/i)).toBeInTheDocument()

    const initialTargets = new Map(
      earlySwimmers.map((el) => [
        el.getAttribute('data-boat-swimmer')!,
        el.getAttribute('data-boat-target-team')!,
      ]),
    )

    // Past mid-way (~65% progress): mind-changers have switched to a different target boat
    act(() => {
      vi.advanceTimersByTime(1450)
    })
    const midSwimmers = Array.from(
      boatStage.querySelectorAll<HTMLElement>('[data-boat-swimmer]'),
    )
    expect(midSwimmers.length).toBeGreaterThanOrEqual(4)

    const switchedSwimmers = midSwimmers.filter(
      (el) => el.getAttribute('data-boat-switched') === 'true',
    )
    expect(switchedSwimmers.length).toBeGreaterThanOrEqual(1)

    const finalTargetsByStudent = new Map<string, string>()
    for (const el of switchedSwimmers) {
      const sid = el.getAttribute('data-boat-swimmer')!
      const newTarget = el.getAttribute('data-boat-target-team')!
      expect(newTarget).not.toBe(initialTargets.get(sid))
      finalTargetsByStudent.set(sid, newTarget)
    }

    // Complete 4s animation -> mind-changers land in the exact boat they switched to
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    for (const [sid, expectedTeamId] of finalTargetsByStudent.entries()) {
      const boatEl = boatStage.querySelector<HTMLElement>(`[data-boat-id="${expectedTeamId}"]`)!
      const studentName = makeStudents(6).find((s) => s.id === sid)!.name
      expect(within(boatEl).getByText(studentName)).toBeInTheDocument()
    }
  })

  it('pre-seats locked Students in their target lifeboat from t = 0 and handles all-locked rosters via ALL ABOARD! beat', async () => {
    const user = userEvent.setup()
    seedBoatDoc(makeStudents(4), {
      mode: 'byTeams',
      teamCount: 2,
      animationDurationSec: 2,
      teams: [
        { id: 'team-1', name: 'Team 1', colorIndex: 0, memberIds: ['stu-1', 'stu-2'] },
        { id: 'team-2', name: 'Team 2', colorIndex: 1, memberIds: ['stu-3', 'stu-4'] },
      ],
      lockedByTeam: { 'stu-1': 'team-1' },
    })

    const firstLockRender = render(<App />)
    await openBoatStage(user)

    const boatStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    const boat1 = boatStage.querySelector<HTMLElement>('[data-boat-id="team-1"]')!
    // Locked student Maya Lin is pre-seated at t = 0 with lock indicator, NOT swimming
    expect(within(boat1).getByText('Maya Lin')).toBeInTheDocument()
    expect(within(boat1).getByLabelText(/locked pre-seated/i)).toBeInTheDocument()
    expect(within(boatStage).getByText(/1 \/ 4 aboard/i)).toBeInTheDocument()

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    const setup = screen.getByRole('region', { name: /deal setup/i })
    fireEvent.click(within(setup).getByRole('button', { name: /re-deal \(keep 1 locked\)/i }))

    // Mid-scramble: only the 3 unlocked students swim; Maya Lin stays seated in Boat 1
    act(() => {
      vi.advanceTimersByTime(450)
    })
    expect(boatStage.querySelectorAll('[data-boat-swimmer]')).toHaveLength(3)
    expect(boatStage.querySelector('[data-boat-swimmer="stu-1"]')).toBeNull()
    expect(within(boat1).getByText('Maya Lin')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1750)
    })
    expect(within(boat1).getByText('Maya Lin')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

    // Now test all-locked roster: jumps straight to ALL ABOARD! beat and completes cleanly
    firstLockRender.unmount()
    vi.useRealTimers()
    seedBoatDoc(makeStudents(2), {
      mode: 'byTeams',
      teamCount: 2,
      animationDurationSec: 2,
      teams: [
        { id: 'team-1', name: 'Team 1', colorIndex: 0, memberIds: ['stu-1'] },
        { id: 'team-2', name: 'Team 2', colorIndex: 1, memberIds: ['stu-2'] },
      ],
      lockedByTeam: { 'stu-1': 'team-1', 'stu-2': 'team-2' },
    })

    const allLockedRender = render(<App />)
    await openBoatStage(user)

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })
    const setupAllLocked = allLockedRender.getByRole('region', { name: /deal setup/i })
    fireEvent.click(within(setupAllLocked).getByRole('button', { name: /re-deal \(keep 2 locked\)/i }))
    expect(allLockedRender.getByRole('heading', { name: 'ALL ABOARD!' })).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(allLockedRender.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()
  })

  it('keeps Boat Stage visible after inline Skip with interactive Teams Grid below, and resets completed stage on mode switch or Class change', async () => {
    const user = userEvent.setup()
    seedBoatDoc(makeStudents(4), {
      mode: 'byTeams',
      teamCount: 2,
      animationDurationSec: 6,
      extraClass: { id: 'cls-2', name: 'Period 4 — Science', students: makeStudents(4) },
    })

    render(<App />)
    await openBoatStage(user)

    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /sound the horn/i }))

    const boatStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    // Teams Grid hidden while scrambling
    expect(screen.queryByRole('region', { name: /teams grid/i })).not.toBeInTheDocument()

    // Click inline Skip inside Boat Stage
    await user.click(within(boatStage).getByRole('button', { name: /skip/i }))

    // Boat Stage stays visible with ALL ABOARD! AND Teams Grid appears below for live scoring
    expect(screen.getByRole('region', { name: /the boat is sinking stage/i })).toBeInTheDocument()
    expect(within(boatStage).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)

    const grid = screen.getByRole('region', { name: /teams grid/i })
    const cards = within(grid).getAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /add \+1 group points/i }))
    expect(within(cards[0]).getByText('1')).toBeInTheDocument()

    // Returning to All 3 Modes and re-opening Boat Is Sinking resets completed stage to ready
    await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
    const boatCard = screen.getByRole('heading', { name: 'The Boat Is Sinking' }).closest('article')!
    await user.click(within(boatCard).getByRole('button', { name: /open stage/i }))
    const resetStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(resetStage).getByText('2 LIFEBOATS!')).toBeInTheDocument()
    expect(within(resetStage).queryByText('ALL ABOARD!')).not.toBeInTheDocument()

    // Trigger Skip again, then change Active Class -> resets completed Boat Stage
    await user.click(within(screen.getByRole('region', { name: /deal setup/i })).getByRole('button', { name: /sound the horn/i }))
    await user.click(within(screen.getByRole('region', { name: /the boat is sinking stage/i })).getByRole('button', { name: /skip/i }))
    expect(within(screen.getByRole('region', { name: /the boat is sinking stage/i })).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)

    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-2')
    const cls2Stage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(cls2Stage).queryByText('ALL ABOARD!')).not.toBeInTheDocument()
  })

  it('scales to Animation Duration, plays sounds honoring Mute, works in Projector Focus, supports prefers-reduced-motion, and uses zero yellow', async () => {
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

    const user = userEvent.setup()
    seedBoatDoc(makeStudents(4), {
      mode: 'byTeams',
      teamCount: 2,
      animationDurationSec: 9,
    })

    const firstRender = render(<App />)
    await openBoatStage(user)

    // Verify zero yellow/amber inline colors in Boat Stage
    const stageEl = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(stageEl.innerHTML).not.toMatch(/#(?:FACC15|EAB308|FDE047|FEF08A|F59E0B|FBBF24)/i)

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    // Drama 9s: at 2.5s it is STILL scrambling (not finished)
    createOscillator.mockClear()
    fireEvent.click(within(screen.getByRole('region', { name: /deal setup/i })).getByRole('button', { name: /sound the horn/i }))
    act(() => {
      vi.advanceTimersByTime(2500)
    })
    expect(screen.queryByRole('region', { name: /teams grid/i })).not.toBeInTheDocument()
    expect(createOscillator).toHaveBeenCalled()

    // Finish Drama 9s
    act(() => {
      vi.advanceTimersByTime(6700)
    })
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

    // Mute and test Projector Focus compact header Shuffle & Deal + Skip
    vi.useRealTimers()
    await user.click(screen.getByRole('button', { name: /mute sound effects/i }))
    createOscillator.mockClear()

    const header = screen.getByRole('banner')
    await user.click(within(header).getByRole('button', { name: /projector focus/i }))
    expect(screen.queryByRole('region', { name: /deal setup/i })).not.toBeInTheDocument()

    await user.click(within(header).getByRole('button', { name: /shuffle & deal/i }))
    expect(within(header).getByRole('button', { name: /skip/i })).toBeInTheDocument()
    await user.click(within(header).getByRole('button', { name: /skip/i }))

    expect(createOscillator).not.toHaveBeenCalled()
    expect(screen.getByRole('region', { name: /the boat is sinking stage/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

    // Reduced motion: instant static reveal without scrambling timers
    firstRender.unmount()
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    )

    seedBoatDoc(makeStudents(4), { mode: 'bySize', teamSize: 2, animationDurationSec: 9 })
    render(<App />)
    await openBoatStage(user)

    await user.click(within(screen.getByRole('region', { name: /deal setup/i })).getByRole('button', { name: /sound the horn/i }))
    const reducedStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(reducedStage).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()
  })
})
