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

function installAudioMock() {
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
  return { createOscillator }
}

function installReducedMotionMock(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? matches : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

function makeStudents(count: number): Student[] {
  const avatars = ['beanie', 'glasses', 'curly', 'cap', 'braids', 'stars'] as const
  const baseNames = [
    'Maya Lin',
    'Leo Patel',
    'Amara Okafor',
    'Noah Brooks',
    'Sofia Reyes',
    'Ethan Kim',
    'Zoe Alvarez',
    'Caleb Wright',
  ]
  return Array.from({ length: count }, (_, i) => ({
    id: `stu-${i + 1}`,
    name: baseNames[i] ?? `Student ${String(i + 1).padStart(2, '0')}`,
    avatar: avatars[i % avatars.length],
  }))
}

function seedClass(
  students: Student[],
  options?: {
    absentIds?: string[]
    lateIds?: string[]
    muted?: boolean
    groupsSlot?: Record<string, unknown>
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
      attendanceByDate:
        Object.keys(attendanceDay).length > 0 ? { [dateKey]: attendanceDay } : {},
      pointAwards: [],
      toolSlots: options?.groupsSlot ? { groups: options.groupsSlot } : {},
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

async function openPlinkoStage(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /group maker/i }))
  const card = screen
    .getByRole('heading', { name: 'Plinko Drop' })
    .closest('article')!
  await user.click(within(card).getByRole('button', { name: /open stage/i }))
  return screen.getByRole('region', { name: /plinko drop stage/i })
}

describe('<App /> — Group Maker Plinko Drop Mode (#57)', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('renders Classic Arcade Pegboard with clean Drop Rail (no queued student names), longer 8-row pegboard, callout copy, and pre-seated locked Students on Re-Deal', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(8), {
      groupsSlot: {
        mode: 'byTeams',
        teamCount: 2,
        teamSize: 4,
        nameTheme: 'classic',
        teams: [],
      },
    })
    render(<App />)

    const plinkoStage = await openPlinkoStage(user)

    // Classic Arcade Pegboard header & By # of Teams callout in ready state (teams: [])
    expect(within(plinkoStage).getByText(/arcade pegboard/i)).toBeInTheDocument()
    expect(within(plinkoStage).getByText('DROP INTO 2 BINS!')).toBeInTheDocument()

    // Switching to By Team Size updates callout to DROP INTO TEAMS OF N!
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /by team size/i }))
    expect(within(plinkoStage).getByText('DROP INTO TEAMS OF 4!')).toBeInTheDocument()
    await user.click(within(setup).getByRole('button', { name: /by # of teams/i }))
    expect(within(plinkoStage).getByText('DROP INTO 2 BINS!')).toBeInTheDocument()

    // Top Drop Rail shows queued count without rendering any queued student names
    const dropRail = within(plinkoStage).getByTestId('plinko-drop-rail')
    expect(within(dropRail).getByText(/8 pucks queued/i)).toBeInTheDocument()
    for (const student of makeStudents(8)) {
      expect(within(dropRail).queryByText(student.name)).not.toBeInTheDocument()
    }

    // Longer pegboard chamber has 8 staggered rows (>= 60 pegs)
    const pegboardSvg = within(plinkoStage).getByTestId('plinko-pegboard-svg')
    const pegs = pegboardSvg.querySelectorAll('[data-plinko-peg="true"]')
    expect(pegs.length).toBeGreaterThanOrEqual(60)

    // Unlocked Students are NOT seated in bins before drop
    const bin1 = within(plinkoStage).getByTestId('plinko-bin-0')
    expect(within(bin1).queryByText('Leo Patel')).not.toBeInTheDocument()

    // Drop & skip, then lock Maya Lin and trigger Re-Deal -> locked Student stays pre-seated in bin at t=0
    await user.click(within(setup).getByRole('button', { name: /drop the wave/i }))
    await user.click(within(plinkoStage).getByRole('button', { name: /skip/i }))

    const grid = screen.getByRole('region', { name: /teams grid/i })
    const mayaRow = within(grid).getByText('Maya Lin').closest('[data-student-id]') as HTMLElement
    await user.click(within(mayaRow).getByRole('button', { name: /lock maya lin/i }))

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })
    fireEvent.click(within(setup).getByRole('button', { name: /re-deal \(keep 1 locked\)/i }))

    const activeBinWithLock = Array.from(
      plinkoStage.querySelectorAll<HTMLElement>('[data-testid^="plinko-bin-"]'),
    ).find((b) => within(b).queryByText('Maya Lin') !== null)
    expect(activeBinWithLock).toBeDefined()
    expect(within(activeBinWithLock!).getByTitle(/locked pre-seated/i)).toBeInTheDocument()
    expect(within(activeBinWithLock!).getByText('1/4')).toBeInTheDocument()
    expect(within(dropRail).getByText(/7 pucks queued/i)).toBeInTheDocument()
  })

  it('drops balanced dealTeams output (skipping Absent, honoring Keep-Apart & locks), scales with Animation Duration for 8 and 30 Students, plays sounds honoring Mute, and keeps completed Plinko board visible with Teams Grid below', () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)

    // Seed 8 students with 1 Absent (stu-8 -> Caleb Wright), Keep-Apart (Maya != Leo), 2 teams -> 7 eligible balanced 4 + 3
    seedClass(makeStudents(8), {
      absentIds: ['stu-8'],
      groupsSlot: {
        mode: 'byTeams',
        teamCount: 2,
        teamSize: 4,
        nameTheme: 'classic',
        animationDurationSec: 2,
        keepApartPairs: [['stu-1', 'stu-2']],
      },
    })

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    const firstRender = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
    const plinkoCard = screen
      .getByRole('heading', { name: 'Plinko Drop' })
      .closest('article')!
    fireEvent.click(within(plinkoCard).getByRole('button', { name: /open stage/i }))

    // Start Fast 2s drop -> plays riffle sound, hides Teams Grid while dropping
    fireEvent.click(screen.getByRole('button', { name: /drop the wave/i }))
    expect(createOscillator).toHaveBeenCalled()
    const plinkoStage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(plinkoStage).getByRole('button', { name: /skip/i })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /teams grid/i })).not.toBeInTheDocument()

    // Drop phase at 2s is 2000 - 650 = 1350ms; advance 1400ms -> hits TEAMS LOCKED! beat
    act(() => {
      vi.advanceTimersByTime(1400)
    })
    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(plinkoStage).getByText('7/7 dropped')).toBeInTheDocument()

    // Hold celebrate beat (650ms) -> auto-transitions isAnimating=false while keeping Plinko board visible + Teams Grid below
    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(screen.getByRole('region', { name: /plinko drop stage/i })).toBeInTheDocument()
    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(plinkoStage).queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
    expect(within(plinkoStage).queryByRole('button', { name: /drop again/i })).not.toBeInTheDocument()

    const grid = screen.getByRole('region', { name: /teams grid/i })
    expect(grid).toBeInTheDocument()
    const teamCards = within(grid).getAllByRole('article')
    expect(teamCards).toHaveLength(2)

    // Verify exact dealTeams output: 4 + 3 balanced, Absent excluded, Keep-Apart separated, bins match Teams Grid
    const counts = teamCards.map(
      (c) => c.querySelectorAll('[data-student-id]').length,
    )
    expect(counts.sort()).toEqual([3, 4])
    expect(within(grid).queryByText('Caleb Wright')).not.toBeInTheDocument()
    expect(within(plinkoStage).queryByText('Caleb Wright')).not.toBeInTheDocument()

    for (const card of teamCards) {
      const hasMaya = Boolean(within(card).queryByText('Maya Lin'))
      const hasLeo = Boolean(within(card).queryByText('Leo Patel'))
      expect(hasMaya && hasLeo).toBe(false)
    }

    const bin0 = within(plinkoStage).getByTestId('plinko-bin-0')
    const bin1 = within(plinkoStage).getByTestId('plinko-bin-1')
    for (const el of teamCards[0].querySelectorAll('[data-student-id]')) {
      const sid = el.getAttribute('data-student-id')!
      const studentName = makeStudents(8).find((s) => s.id === sid)!.name
      expect(within(bin0).getByText(studentName)).toBeInTheDocument()
    }
    for (const el of teamCards[1].querySelectorAll('[data-student-id]')) {
      const sid = el.getAttribute('data-student-id')!
      const studentName = makeStudents(8).find((s) => s.id === sid)!.name
      expect(within(bin1).getByText(studentName)).toBeInTheDocument()
    }

    // Score +1 on Team 1 right below completed Plinko board
    fireEvent.click(
      within(teamCards[0]).getByRole('button', { name: /add \+1 group points/i }),
    )
    expect(within(teamCards[0]).getByText('1')).toBeInTheDocument()

    // Test Drama 9s scaling with a 30-Student Class while muted -> silent and still animating at 3s, finishes by 9.1s
    firstRender.unmount()
    seedClass(makeStudents(30), {
      muted: true,
      groupsSlot: {
        mode: 'byTeams',
        teamCount: 5,
        teamSize: 6,
        nameTheme: 'classic',
        animationDurationSec: 9,
      },
    })
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
    fireEvent.click(
      within(
        screen.getByRole('heading', { name: 'Plinko Drop' }).closest('article')!,
      ).getByRole('button', { name: /open stage/i }),
    )

    createOscillator.mockClear()
    fireEvent.click(screen.getByRole('button', { name: /drop the wave/i }))
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    // Still dropping at 3s on Drama 9s (dropMs = 7750ms) and completely silent when muted
    expect(createOscillator).not.toHaveBeenCalled()
    expect(screen.queryByRole('region', { name: /teams grid/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(6200)
    })
    const largeStage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(largeStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(largeStage).getByText('30/30 dropped')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()
  })

  it('supports inline Skip, Projector Focus compact header Shuffle & Deal / Skip + scoring & Crown, and resets completed Plinko stage on All 3 Modes or Class change', async () => {
    installReducedMotionMock(false)
    seedClass(makeStudents(4), {
      groupsSlot: {
        mode: 'byTeams',
        teamCount: 2,
        teamSize: 2,
        nameTheme: 'classic',
        animationDurationSec: 4,
      },
      extraClass: {
        id: 'cls-2',
        name: 'Period 4 — History',
        students: makeStudents(4),
      },
    })

    const user = userEvent.setup()
    render(<App />)

    const plinkoStage = await openPlinkoStage(user)

    // Inline Skip keeps completed Plinko board visible and shows Teams Grid below
    await user.click(screen.getByRole('button', { name: /drop the wave/i }))
    await user.click(within(plinkoStage).getByRole('button', { name: /skip/i }))

    expect(screen.getByRole('region', { name: /plinko drop stage/i })).toBeInTheDocument()
    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(plinkoStage).queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
    expect(within(plinkoStage).queryByRole('button', { name: /drop again/i })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

    // Enter Projector Focus: completed Plinko board stays visible; header Shuffle & Deal -> Skip works
    const header = screen.getByRole('banner')
    await user.click(within(header).getByRole('button', { name: /projector focus/i }))
    expect(within(header).getByRole('button', { name: /exit focus/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /plinko drop stage/i })).toBeInTheDocument()

    await user.click(within(header).getByRole('button', { name: /shuffle & deal/i }))
    const headerSkip = within(header).getByRole('button', { name: /^skip$/i })
    expect(screen.queryByRole('region', { name: /teams grid/i })).not.toBeInTheDocument()
    await user.click(headerSkip)

    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    const focusGrid = screen.getByRole('region', { name: /teams grid/i })
    const focusCards = within(focusGrid).getAllByRole('article')
    await user.click(
      within(focusCards[0]).getByRole('button', { name: /add \+1 group points/i }),
    )
    expect(within(focusCards[0]).getByText('1')).toBeInTheDocument()

    await user.click(
      within(focusCards[0]).getByRole('button', { name: /crown final winner/i }),
    )
    const crownDialog = screen.getByRole('dialog')
    await user.click(within(crownDialog).getByRole('button', { name: /\+1\s*each/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // Switching back via All 3 Modes resets Projector Focus while keeping Plinko stage synced to existing slot.teams
    await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
    const reopenedPlinko = within(
      screen.getByRole('heading', { name: 'Plinko Drop' }).closest('article')!,
    ).getByRole('button', { name: /open stage/i })
    await user.click(reopenedPlinko)
    const syncedStage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(syncedStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(syncedStage).getByText(/4\/4 dropped/i)).toBeInTheDocument()

    // Changing Active Class to cls-2 (no teams yet) renders ready state
    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-2')
    const class2Stage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(class2Stage).queryByRole('status')).not.toBeInTheDocument()
    expect(within(class2Stage).getByText(/4 queued/i)).toBeInTheDocument()
  })

  it('reveals statically under prefers-reduced-motion with zero yellow hues anywhere in the Plinko stage', async () => {
    installReducedMotionMock(true)
    seedClass(makeStudents(4), {
      groupsSlot: {
        mode: 'byTeams',
        teamCount: 2,
        teamSize: 2,
        nameTheme: 'classic',
        teams: [
          {
            id: 'team-1',
            name: 'Team 1',
            colorIndex: 0,
            memberIds: ['stu-1', 'stu-2'],
            captainId: null,
            score: 0,
          },
          {
            id: 'team-2',
            name: 'Team 2',
            colorIndex: 1,
            memberIds: ['stu-3', 'stu-4'],
            captainId: null,
            score: 0,
          },
        ],
        lockedByTeam: { 'stu-1': 'team-1' },
      },
    })

    const user = userEvent.setup()
    render(<App />)

    const plinkoStage = await openPlinkoStage(user)
    await user.click(screen.getByRole('button', { name: /re-deal \(keep 1 locked\)/i }))

    // Instant static fallback: no Skip button, TEAMS LOCKED! and Teams Grid visible immediately
    expect(within(plinkoStage).queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(plinkoStage).getByText('3/3 dropped · 1 locked')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

    const bin0 = within(plinkoStage).getByTestId('plinko-bin-0')
    expect(within(bin0).getByText('Maya Lin')).toBeInTheDocument()
    expect(within(bin0).getByTitle(/locked pre-seated/i)).toBeInTheDocument()

    // Zero yellow/amber hues in inline styles or SVG fill/stroke inside Plinko stage
    const styledEls = plinkoStage.querySelectorAll<HTMLElement>('[style]')
    for (const el of styledEls) {
      const bg = el.style.backgroundColor
      const match = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
      if (match) {
        const [, r, g, b] = match.map(Number)
        expect(r > 180 && g > 130 && b < 100).toBe(false)
      }
    }
    const svgColored = plinkoStage.querySelectorAll('[fill], [stroke]')
    for (const el of svgColored) {
      for (const attr of ['fill', 'stroke'] as const) {
        const val = el.getAttribute(attr) ?? ''
        expect(val.toLowerCase()).not.toMatch(/yellow|amber|gold|#facc15|#eab308|#f59e0b|#fbbf24/)
      }
    }
  })
})
