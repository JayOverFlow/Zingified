import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { CURRENT_SCHEMA_VERSION, STORAGE_KEY, type ZingifiedDocument } from './model/types'

function seedLeaderboardDoc(overrides?: Partial<ZingifiedDocument>): void {
  const today = new Date()
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [
      {
        id: 'cls-1',
        name: 'Period 1 Math',
        students: [
          { id: 's1', name: 'Alice Wu', avatar: 'stars' },
          { id: 's2', name: 'Bob Chen', avatar: 'cap' },
          { id: 's3', name: 'Carol Diaz', avatar: 'braids' },
          { id: 's4', name: 'Dave Patel', avatar: 'beanie' },
          { id: 's5', name: 'Eve Kim', avatar: 'glasses' },
          { id: 's6', name: 'Frank Osei', avatar: 'curly' },
        ],
        attendanceByDate: {
          [dateKey]: { s5: 'absent' },
        },
        pointAwards: [
          { studentId: 's1', amount: 5, at: '2026-12-10T09:00:00.000Z' },
          { studentId: 's1', amount: 5, at: '2026-12-10T09:05:00.000Z' }, // 10 pts -> #1
          { studentId: 's2', amount: 5, at: '2026-12-10T09:10:00.000Z' }, // 5 pts -> T2
          { studentId: 's3', amount: 5, at: '2026-12-10T09:15:00.000Z' }, // 5 pts -> T2
          { studentId: 's4', amount: 2, at: '2026-12-10T09:20:00.000Z' }, // 2 pts -> #4
          { studentId: 's5', amount: 1, at: '2026-12-10T09:25:00.000Z' }, // 1 pt -> #5
        ],
        toolSlots: {},
      },
    ],
    hooks: [],
    settings: {
      muted: false,
      lastSelectedClassId: 'cls-1',
      lastBackupAt: null,
    },
    ...overrides,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
}

describe('<App /> — Leaderboard Tool', () => {
  it('derives standings with standard competition ranks, scales proportional bars to leader, and toggles Top 5 / All (N)', async () => {
    seedLeaderboardDoc()
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /leaderboard/i }))

    const raceBoard = screen.getByRole('region', { name: /live leaderboard race/i })

    // Default scope is Top 5
    const top5Btn = within(raceBoard).getByRole('button', { name: /^top 5$/i })
    const allBtn = within(raceBoard).getByRole('button', { name: /^all \(6\)$/i })
    expect(top5Btn).toHaveAttribute('aria-pressed', 'true')
    expect(allBtn).toHaveAttribute('aria-pressed', 'false')

    // Top 5 visible, #6 Frank hidden initially
    expect(within(raceBoard).getByText('Alice Wu')).toBeInTheDocument()
    expect(within(raceBoard).getByText('Bob Chen')).toBeInTheDocument()
    expect(within(raceBoard).getByText('Carol Diaz')).toBeInTheDocument()
    expect(within(raceBoard).getByText('Dave Patel')).toBeInTheDocument()
    expect(within(raceBoard).getByText('Eve Kim')).toBeInTheDocument()
    expect(within(raceBoard).queryByText('Frank Osei')).not.toBeInTheDocument()

    // Standard competition ranks (#1, T2, #4, #5) and Absent badge on Eve
    expect(within(raceBoard).getByText('#1')).toBeInTheDocument()
    expect(within(raceBoard).getAllByText('T2')).toHaveLength(2)
    expect(within(raceBoard).getByText('#4')).toBeInTheDocument()
    expect(within(raceBoard).getByText('#5')).toBeInTheDocument()
    expect(within(raceBoard).getByText('Absent')).toBeInTheDocument()

    // Proportional bars scaled to leader (10 pts = 100%, 5 pts = 50%, 2 pts = 20%), #1 in Cobalt
    const aliceBar = within(raceBoard).getByTestId('race-bar-s1')
    const bobBar = within(raceBoard).getByTestId('race-bar-s2')
    const daveBar = within(raceBoard).getByTestId('race-bar-s4')
    expect(aliceBar).toHaveStyle({ width: '100%', backgroundColor: '#2563EB' })
    expect(bobBar).toHaveStyle({ width: '50%' })
    expect(daveBar).toHaveStyle({ width: '20%' })

    // No Hide Board control exists in MVP
    expect(screen.queryByRole('button', { name: /hide board|show names/i })).not.toBeInTheDocument()

    // Switch to All (6) reveals 0-point Frank Osei (#6) at 5% gate width
    await user.click(allBtn)
    expect(allBtn).toHaveAttribute('aria-pressed', 'true')
    expect(within(raceBoard).getByText('Frank Osei')).toBeInTheDocument()
    expect(within(raceBoard).getByText('#6')).toBeInTheDocument()
    expect(within(raceBoard).getByTestId('race-bar-s6')).toHaveStyle({ width: '5%' })
  })

  it('awards Points via A-Z Quick-Award Pad with inline surge, Celebration Toast, Recent Point Log Undo last, and Projector Focus toggle', async () => {
    seedLeaderboardDoc()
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
      const user = userEvent.setup()
      render(<App />)

      await user.click(screen.getByRole('button', { name: /leaderboard/i }))

      const deck = screen.getByRole('complementary', { name: /teacher point deck/i })
      // Quick-Award Pad lists Students alphabetically A-Z
      const padButtons = within(deck).getAllByRole('button', {
        name: /\+\d/,
      })
      const studentPadNames = within(deck)
        .getAllByTestId(/^pad-student-/)
        .map((el) => el.textContent)
      expect(studentPadNames[0]).toContain('Alice Wu')
      expect(studentPadNames[studentPadNames.length - 1]).toContain('Frank Osei')
      expect(padButtons.length).toBeGreaterThanOrEqual(4)

      // Choose +5, filter for Dave, and award +5 (climbs #4 -> T2 = UP 2)
      await user.click(within(deck).getByRole('button', { name: '+5' }))
      await user.type(within(deck).getByLabelText(/filter students/i), 'Dave')
      expect(within(deck).queryByTestId('pad-student-s1')).not.toBeInTheDocument()

      await user.click(within(deck).getByTestId('pad-student-s4'))

      // Shared Point pipeline: Web Audio chime + Celebration Toast + persisted pointAwards
      expect(createOscillator).toHaveBeenCalled()
      const toast = screen.getByRole('region', { name: /point notifications/i })
      expect(within(toast).getByText(/\+5/)).toBeInTheDocument()
      expect(within(toast).getByText(/dave patel/i)).toBeInTheDocument()

      // Race Board shows inline +5! pop and UP 2 overtake badge on Dave Patel
      const raceBoard = screen.getByRole('region', { name: /live leaderboard race/i })
      expect(within(raceBoard).getByText('+5!')).toBeInTheDocument()
      expect(within(raceBoard).getByText(/up 2/i)).toBeInTheDocument()
      expect(within(raceBoard).getByText('7')).toBeInTheDocument()

      // Recent Point Log displays the new award and Undo last reverts it
      const recentLog = within(deck).getByRole('list', { name: /recent point log/i })
      expect(within(recentLog).getAllByRole('listitem')[0]).toHaveTextContent(/dave patel/i)
      expect(within(recentLog).getAllByRole('listitem')[0]).toHaveTextContent(/\+5/)

      await user.click(within(deck).getByRole('button', { name: /undo last/i }))
      expect(screen.queryByRole('region', { name: /point notifications/i })).not.toBeInTheDocument()
      expect(within(raceBoard).queryByText('+5!')).not.toBeInTheDocument()
      expect(within(raceBoard).queryByText(/up 2/i)).not.toBeInTheDocument()

      // Projector Focus hides Teacher Deck and shows Exit Focus button
      const focusBtn = screen.getByRole('button', { name: /projector focus/i })
      await user.click(focusBtn)
      expect(screen.queryByRole('complementary', { name: /teacher point deck/i })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /exit focus/i }))
      expect(screen.getByRole('complementary', { name: /teacher point deck/i })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('opens Top 5 Stage via Space or button, seals names with teased totals on #4-#2-#1-#3-#5 podium, and reveals #5 to #1 with Space, Replay, and Reveal All', async () => {
    seedLeaderboardDoc()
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
      const user = userEvent.setup()
      render(<App />)

      await user.click(screen.getByRole('button', { name: /leaderboard/i }))

      // Typing Space inside search input must NOT open Top 5 Stage
      const searchInput = screen.getByLabelText(/filter students/i)
      await user.type(searchInput, 'Alice ')
      expect(screen.queryByRole('dialog', { name: /top 5 spotlight stage/i })).not.toBeInTheDocument()

      // Blur input and press Space to open Top 5 Stage
      searchInput.blur()
      await user.keyboard(' ')
      const stage = screen.getByRole('dialog', { name: /top 5 spotlight stage/i })
      expect(stage).toBeInTheDocument()

      // Podium pedestals follow #4 · #2 · #1 · #3 · #5 visual order
      const pedestalLabels = within(stage)
        .getAllByTestId(/^podium-slot-/)
        .map((el) => el.getAttribute('data-testid'))
      expect(pedestalLabels).toEqual([
        'podium-slot-4',
        'podium-slot-2',
        'podium-slot-1',
        'podium-slot-3',
        'podium-slot-5',
      ])

      // Names are sealed while totals are teased
      expect(within(stage).getAllByText('Sealed')).toHaveLength(5)
      expect(within(stage).getByText('10 PTS')).toBeInTheDocument()
      expect(within(stage).queryByText('Alice Wu')).not.toBeInTheDocument()
      expect(within(stage).queryByText('Eve Kim')).not.toBeInTheDocument()

      // Reveal #5 -> #1 one at a time using Space
      expect(within(stage).getByRole('button', { name: /reveal top 5/i })).toBeInTheDocument()
      await user.keyboard(' ')
      expect(within(stage).getByText('Eve Kim')).toBeInTheDocument()
      expect(within(stage).queryByText('Dave Patel')).not.toBeInTheDocument()
      expect(within(stage).getByText('1 / 5 REVEALED')).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(stage).getByText('Dave Patel')).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(stage).getByText('Carol Diaz')).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(stage).getByText('Bob Chen')).toBeInTheDocument()
      expect(within(stage).queryByText('Alice Wu')).not.toBeInTheDocument()

      createOscillator.mockClear()
      await user.keyboard(' ')
      expect(within(stage).getByText('Alice Wu')).toBeInTheDocument()
      expect(within(stage).getByText('Champion')).toBeInTheDocument()
      expect(within(stage).getByText('5 / 5 REVEALED')).toBeInTheDocument()
      expect(within(stage).getByText(/all top 5 revealed/i)).toBeInTheDocument()
      // Champion fanfare plays 5 notes
      expect(createOscillator).toHaveBeenCalledTimes(5)

      // Replay seals all 5 again
      await user.click(within(stage).getByRole('button', { name: /replay/i }))
      expect(within(stage).getByText('0 / 5 REVEALED')).toBeInTheDocument()
      expect(within(stage).getAllByText('Sealed')).toHaveLength(5)

      // Reveal All opens all 5 at once
      await user.click(within(stage).getByRole('button', { name: /reveal all/i }))
      expect(within(stage).getByText('5 / 5 REVEALED')).toBeInTheDocument()
      expect(within(stage).getByText('Alice Wu')).toBeInTheDocument()

      await user.click(within(stage).getByRole('button', { name: /done/i }))
      expect(screen.queryByRole('dialog', { name: /top 5 spotlight stage/i })).not.toBeInTheDocument()

      // Reopen via header button
      await user.click(screen.getByRole('button', { name: /top 5 stage/i }))
      expect(screen.getByRole('dialog', { name: /top 5 spotlight stage/i })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('opens Term Reset <dialog> autofocused on Cancel, summarizes cleared Points and no term archive, clears pointAwards, and persists { termLabel, lastResetAt }', async () => {
    seedLeaderboardDoc()
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await user.click(screen.getByRole('button', { name: /leaderboard/i }))

    // Open Term Reset dialog
    await user.click(screen.getByRole('button', { name: /reset/i }))
    const resetDialog = screen.getByRole('dialog', { name: /reset period 1 math leaderboard/i })

    // Destructive dialog autofocuses Cancel
    const cancelBtn = within(resetDialog).getByRole('button', { name: /^cancel$/i })
    expect(cancelBtn).toHaveFocus()

    // Summarizes Points to clear (5+5+5+5+2+1 = 23), Award Entries (6), Current #1 (Alice), and no term archive
    expect(within(resetDialog).getByText('23')).toBeInTheDocument()
    expect(within(resetDialog).getByText('6')).toBeInTheDocument()
    expect(within(resetDialog).getByText('Alice')).toBeInTheDocument()
    expect(within(resetDialog).getByText(/does not keep a term archive/i)).toBeInTheDocument()
    expect(
      within(resetDialog).getByRole('button', { name: /export backup/i }),
    ).toBeInTheDocument()

    // Cancel closes without clearing
    await user.click(cancelBtn)
    expect(screen.queryByRole('dialog', { name: /reset period 1 math leaderboard/i })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: /live leaderboard race/i })).toHaveTextContent('10pts')

    // Reopen, enter new Term label, and complete two-step confirmation
    await user.click(screen.getByRole('button', { name: /reset/i }))
    const dialog2 = screen.getByRole('dialog', { name: /reset period 1 math leaderboard/i })
    const termInput = within(dialog2).getByLabelText(/new term/i)
    await user.clear(termInput)
    await user.type(termInput, 'Spring Term')
    await user.click(within(dialog2).getByRole('button', { name: /reset points to 0/i }))

    // Step 2 stays open with Cancel autofocused and permanent confirmation button
    expect(screen.getByRole('dialog', { name: /reset period 1 math leaderboard/i })).toBeInTheDocument()
    expect(within(dialog2).getByRole('button', { name: /^cancel$/i })).toHaveFocus()
    await user.click(within(dialog2).getByRole('button', { name: /confirm reset points/i }))

    expect(screen.queryByRole('dialog', { name: /reset period 1 math leaderboard/i })).not.toBeInTheDocument()

    // Race Board updates to Spring Term and 0 points
    const raceBoard = screen.getByRole('region', { name: /live leaderboard race/i })
    expect(within(raceBoard).getByRole('heading', { name: /spring term — point race/i })).toBeInTheDocument()
    expect(within(raceBoard).getByText(/everyone starts at the gate/i)).toBeInTheDocument()

    // Persisted in localStorage and survives remount
    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as ZingifiedDocument
    expect(persisted.classes[0].pointAwards).toHaveLength(0)
    expect(persisted.classes[0].toolSlots.leaderboard).toMatchObject({
      termLabel: 'Spring Term',
    })
    expect(
      (persisted.classes[0].toolSlots.leaderboard as { lastResetAt?: string | null }).lastResetAt,
    ).toEqual(expect.any(String))

    firstRender.unmount()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /leaderboard/i }))
    expect(
      screen.getByRole('heading', { name: /spring term — point race/i }),
    ).toBeInTheDocument()
  })
})
