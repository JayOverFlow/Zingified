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
  ]
  return Array.from({ length: count }, (_, i) => ({
    id: `stu-${i + 1}`,
    name: names[i] ?? `Student ${i + 1}`,
    avatar: avatars[i % avatars.length],
  }))
}

function seedClass(
  students: Student[],
  options?: {
    absentIds?: string[]
    muted?: boolean
    animationDurationSec?: number
    keepApartPairs?: [string, string][]
  },
) {
  const today = new Date()
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const attendanceDay: Record<string, 'late' | 'absent'> = {}
  for (const id of options?.absentIds ?? []) attendanceDay[id] = 'absent'

  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [
      {
        id: 'cls-1',
        name: 'Period 2 — Math',
        students,
        attendanceByDate:
          Object.keys(attendanceDay).length > 0 ? { [dateKey]: attendanceDay } : {},
        pointAwards: [],
        toolSlots: {
          groups: {
            defaultMode: 'card-deal',
            animationDurationSec: options?.animationDurationSec ?? 4,
            mode: 'byTeams',
            teamCount: 2,
            teamSize: 3,
            nameTheme: 'classic',
            skipAbsent: true,
            pickCaptains: false,
            excludedIds: [],
            lockedByTeam: {},
            keepApartPairs: options?.keepApartPairs ?? [],
            teams: [],
            savedPresets: [],
          },
        },
      },
    ],
    hooks: [],
    settings: {
      muted: options?.muted ?? false,
      lastSelectedClassId: 'cls-1',
      lastBackupAt: null,
    },
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
}

async function openCardDealStage(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /group maker/i }))
  const card = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
  await user.click(within(card).getByRole('button', { name: /open stage/i }))
  return screen.getByRole('region', { name: /card deal stage/i })
}

describe('<App /> — Group Maker Card Deal Mode Upgrade (#59)', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('renders Variant B Central Dealer Deck with Arcade Foil anatomy, deals into solitaire-stacked student cards with avatars and names visible, and keeps the stage visible after deal & Skip', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4))
    render(<App />)

    const stage = await openCardDealStage(user)

    // Central Dealer Deck shows Arcade Foil card back anatomy (DECK stub + count + barcode)
    const deck = within(stage).getByTestId('central-dealer-deck')
    expect(within(deck).getByText('DECK')).toBeInTheDocument()
    expect(within(deck).getByText('4')).toBeInTheDocument()
    expect(within(deck).getByText(/DECK-04/i)).toBeInTheDocument()

    // No unrequested inline Deal from Deck button inside stage; trigger via Deal Setup Shuffle & Deal
    expect(within(stage).queryByRole('button', { name: /deal from deck|deal again/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /shuffle & deal/i }))
    const skipBtn = within(stage).queryByRole('button', { name: /^skip$/i })
    if (skipBtn) {
      await user.click(skipBtn)
    }

    // Card Deal stage remains visible after deal finishes with Deck Empty! state and no Deal Again button
    expect(screen.getByRole('region', { name: /card deal stage/i })).toBeInTheDocument()
    expect(within(stage).getByText(/deck empty!/i)).toBeInTheDocument()
    expect(within(stage).queryByRole('button', { name: /deal from deck|deal again/i })).not.toBeInTheDocument()

    // Each surrounding team zone renders students as solitaire-stacked cards keeping avatar + name visible
    const stacks = stage.querySelectorAll('[data-solitaire-stack="true"]')
    expect(stacks).toHaveLength(2)
    for (const stack of Array.from(stacks)) {
      const cards = within(stack as HTMLElement).getAllByRole('listitem')
      expect(cards).toHaveLength(2)
      // Stacked cards overlap via negative top margin on subsequent cards while header remains visible
      expect(cards[1].className).toMatch(/-mt-/)
      for (const card of cards) {
        expect(card.querySelector('svg')).not.toBeNull()
      }
    }

    // Exact dealTeams parity between Card Deal stage and Teams Grid below
    const grid = screen.getByRole('region', { name: /teams grid/i })
    const gridTeams = within(grid).getAllByRole('article')
    expect(gridTeams).toHaveLength(2)
    for (const s of makeStudents(4)) {
      expect(within(stage).getByText(s.name)).toBeInTheDocument()
      expect(within(grid).getByText(s.name)).toBeInTheDocument()
    }
  })

  it('keeps locked Students pre-seated with Lock badges from t=0 during re-deal, flings Arcade Foil cards in flight, skips Absent, and honors Keep-Apart pairs', async () => {
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })
    const students = makeStudents(5)
    seedClass(students, {
      absentIds: ['stu-5'],
      keepApartPairs: [['stu-1', 'stu-2']],
      animationDurationSec: 4,
    })
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
    const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
    fireEvent.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))

    // Initial deal -> skip so we can lock a student on Team 1
    const setup = screen.getByRole('region', { name: /deal setup/i })
    fireEvent.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    fireEvent.click(within(setup).getByRole('button', { name: /skip/i }))

    const grid = screen.getByRole('region', { name: /teams grid/i })
    const team1Card = within(grid).getAllByRole('article')[0]
    const lockedRow = team1Card.querySelector('[data-student-id]') as HTMLElement
    const lockedName = within(lockedRow).getAllByRole('button')[0].textContent!
    fireEvent.click(
      within(lockedRow).getByRole('button', { name: new RegExp(`lock ${lockedName}`, 'i') }),
    )

    // Re-deal: locked student stays pre-seated with Lock badge at t=0; flying Arcade Foil layer appears mid-flight
    fireEvent.click(within(setup).getByRole('button', { name: /re-deal \(keep 1 locked\)/i }))
    const stage = screen.getByRole('region', { name: /card deal stage/i })
    expect(within(stage).getByText(lockedName)).toBeInTheDocument()
    expect(within(stage).getByText(/^lock$/i)).toBeInTheDocument()
    // 3 unlocked students remain in deck (5 total - 1 absent - 1 locked = 3)
    expect(within(stage).getByText(/3 in deck/i)).toBeInTheDocument()

    // Advance into active flight window -> Arcade Foil flying card layer renders
    act(() => {
      vi.advanceTimersByTime(650)
    })
    const flyingLayer = within(stage).getByTestId('flying-cards-layer')
    expect(flyingLayer.querySelectorAll('svg').length).toBeGreaterThan(0)

    // Advance so first unlocked card lands (~1550ms at 4s): stage landed count matches Teams Grid revealed count
    act(() => {
      vi.advanceTimersByTime(950)
    })
    const landedCardsInStage = stage.querySelectorAll('[data-solitaire-stack="true"] [data-student-card]')
    const revealedRowsInGrid = Array.from(grid.querySelectorAll('[data-student-id]'))
    expect(landedCardsInStage).toHaveLength(revealedRowsInGrid.length)
    expect(revealedRowsInGrid.length).toBeGreaterThanOrEqual(2)
    expect(revealedRowsInGrid.length).toBeLessThan(4)

    // Finish deal -> stage remains visible, Absent stu-5 excluded, Keep-Apart pair separated
    act(() => {
      vi.advanceTimersByTime(3800)
    })
    expect(within(stage).queryByText('Sofia Reyes')).not.toBeInTheDocument()
    expect(within(grid).queryByText('Sofia Reyes')).not.toBeInTheDocument()
    expect(within(stage).getByText(lockedName)).toBeInTheDocument()

    const stageStacks = Array.from(stage.querySelectorAll('[data-solitaire-stack="true"]'))
    expect(stageStacks).toHaveLength(2)
    const stack0Names = stageStacks[0].textContent ?? ''
    const stack1Names = stageStacks[1].textContent ?? ''
    expect(stack0Names.includes('Maya Lin') && stack0Names.includes('Leo Patel')).toBe(false)
    expect(stack1Names.includes('Maya Lin') && stack1Names.includes('Leo Patel')).toBe(false)
  })

  it('scales deal timing with Animation Duration (2s vs 9s), plays sounds honoring Mute, and falls back instantaneously under prefers-reduced-motion', () => {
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

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })
    seedClass(makeStudents(4), { animationDurationSec: 2 })
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
    const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
    fireEvent.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))

    // Fast 2s finishes within ~2000ms and plays riffle/deal/complete sounds
    fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
    expect(createOscillator).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /dealing 0\/4 · skip/i })).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2100)
    })
    expect(screen.queryByRole('button', { name: /dealing/i })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: /card deal stage/i })).toBeInTheDocument()

    // Drama 9s is still mid-deal at 2500ms, and Skip completes immediately
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
    act(() => {
      vi.advanceTimersByTime(2500)
    })
    expect(screen.getByRole('button', { name: /dealing \d\/4 · skip/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /dealing \d\/4 · skip/i }))
    expect(screen.queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()

    // Mute silences all deal sounds
    fireEvent.click(screen.getByRole('button', { name: /mute sound effects/i }))
    createOscillator.mockClear()
    fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
    act(() => {
      vi.runAllTimers()
    })
    expect(createOscillator).not.toHaveBeenCalled()

    // Reduced motion deals instantaneously with static solitaire stacks
    fireEvent.click(screen.getByRole('button', { name: /unmute sound effects/i }))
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
    fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
    expect(screen.queryByRole('button', { name: /dealing/i })).not.toBeInTheDocument()
    const stage = screen.getByRole('region', { name: /card deal stage/i })
    for (const s of makeStudents(4)) {
      expect(within(stage).getByText(s.name)).toBeInTheDocument()
    }
  })

  it('works in Projector Focus with compact header Shuffle & Deal / Skip, zero Space shortcut, and zero yellow anywhere', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4), { animationDurationSec: 4 })
    render(<App />)

    const stage = await openCardDealStage(user)
    const header = screen.getByRole('banner')

    // Enable Projector Focus
    await user.click(within(header).getByRole('button', { name: /projector focus/i }))
    expect(within(header).getByRole('button', { name: /exit focus/i })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /deal setup/i })).not.toBeInTheDocument()

    // Space never triggers deal in Projector Focus
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    await user.keyboard(' ')
    expect(within(header).queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
    expect(within(stage).getByText(/4 cards ready/i)).toBeInTheDocument()

    // Compact header Shuffle & Deal starts deal -> inline stage button shows Dealing N/M · Skip -> compact header Skip finishes it -> stage stays visible
    await user.click(within(header).getByRole('button', { name: /shuffle & deal/i }))
    expect(within(stage).getByRole('button', { name: /dealing \d+\/4 · skip/i })).toBeInTheDocument()
    const headerSkipBtn = within(header).getByRole('button', { name: /skip/i })
    await user.click(headerSkipBtn)
    expect(within(header).getByRole('button', { name: /shuffle & deal/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /card deal stage/i })).toBeInTheDocument()
    for (const s of makeStudents(4)) {
      expect(within(stage).getByText(s.name)).toBeInTheDocument()
    }

    // Zero yellow/amber anywhere in inline styles or classes on Card Deal stage
    const yellowHexes = /#(facc15|fde047|eab308|ca8a04|fef08a|fef9c3|fbbf24|f59e0b|d97706)/i
    const yellowClasses = /\b(bg|text|border|ring)-(yellow|amber)-/i
    expect(stage.innerHTML).not.toMatch(yellowHexes)
    expect(stage.innerHTML).not.toMatch(yellowClasses)
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>('[style]'))) {
      for (const prop of [el.style.backgroundColor, el.style.color, el.style.borderColor]) {
        const match = prop.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
        if (match) {
          const [, r, g, b] = match.map(Number)
          expect(r > 180 && g > 130 && b < 100).toBe(false)
        }
      }
    }
  })
})
