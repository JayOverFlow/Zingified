import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import indexCss from './index.css?raw'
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

function seedClass(students: Student[], options?: { absentIds?: string[]; lateIds?: string[]; muted?: boolean }) {
  const today = new Date()
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const attendanceDay: Record<string, 'late' | 'absent'> = {}
  for (const id of options?.absentIds ?? []) attendanceDay[id] = 'absent'
  for (const id of options?.lateIds ?? []) attendanceDay[id] = 'late'

  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [
      {
        id: 'cls-1',
        name: 'Period 2 — Math',
        students,
        attendanceByDate: Object.keys(attendanceDay).length > 0 ? { [dateKey]: attendanceDay } : {},
        pointAwards: [],
        toolSlots: {},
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

async function openGroupModeStage(
  user: ReturnType<typeof userEvent.setup>,
  modeName: 'Card Deal' | 'The Boat Is Sinking' | 'Plinko Drop' = 'Card Deal',
) {
  await user.click(screen.getByRole('button', { name: /group maker/i }))
  const card = screen.getByRole('heading', { name: modeName }).closest('article')!
  await user.click(within(card).getByRole('button', { name: /open stage/i }))
}

describe('<App /> — Group Maker', () => {
  it('opens on the 3-Mode landing grid, persists Set Default per Class, navigates via Open Stage / All 3 Modes, and shares teams, scores, locks, captains, keep-apart, saved, and rules across Modes', async () => {
    const user = userEvent.setup()

    const today = new Date()
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const doc: ZingifiedDocument = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      classes: [
        {
          id: 'cls-1',
          name: 'Period 2 — Math',
          students: makeStudents(4),
          attendanceByDate: { [dateKey]: {} },
          pointAwards: [],
          toolSlots: {},
        },
        {
          id: 'cls-2',
          name: 'Period 4 — History',
          students: makeStudents(4),
          attendanceByDate: { [dateKey]: {} },
          pointAwards: [],
          toolSlots: {},
        },
      ],
      hooks: [],
      settings: {
        muted: false,
        lastSelectedClassId: 'cls-1',
        lastBackupAt: null,
      },
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))

    const firstRender = render(<App />)
    await user.click(screen.getByRole('button', { name: /group maker/i }))

    expect(
      screen.getByRole('heading', { name: /choose a group maker mode/i }),
    ).toBeInTheDocument()

    // All 3 Mode cards appear with vibe tags and Open Stage
    for (const mode of [
      { name: 'Card Deal', badge: 'Classic Table' },
      { name: 'The Boat Is Sinking', badge: 'Wave Scramble' },
      { name: 'Plinko Drop', badge: 'Arcade Pegs' },
    ]) {
      const card = screen.getByRole('heading', { name: mode.name }).closest('article')!
      expect(within(card).getByText(mode.badge)).toBeInTheDocument()
      expect(within(card).getByRole('button', { name: /open stage/i })).toBeEnabled()
    }

    // Card Deal is initially default for Period 2; star Plinko Drop as default
    const cardDealDefaultBtn = screen.getByRole('button', {
      name: /set card deal as default/i,
    })
    const plinkoDefaultBtn = screen.getByRole('button', {
      name: /set plinko drop as default/i,
    })
    expect(cardDealDefaultBtn).toHaveAttribute('aria-pressed', 'true')
    await user.click(plinkoDefaultBtn)
    expect(plinkoDefaultBtn).toHaveAttribute('aria-pressed', 'true')
    expect(cardDealDefaultBtn).toHaveAttribute('aria-pressed', 'false')

    // Period 4 still defaults to Card Deal; Period 2 retains Plinko Drop across remount
    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-2')
    expect(
      screen.getByRole('button', { name: /set card deal as default/i }),
    ).toHaveAttribute('aria-pressed', 'true')
    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-1')
    expect(
      screen.getByRole('button', { name: /set plinko drop as default/i }),
    ).toHaveAttribute('aria-pressed', 'true')

    firstRender.unmount()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /group maker/i }))
    expect(
      screen.getByRole('button', { name: /set plinko drop as default/i }),
    ).toHaveAttribute('aria-pressed', 'true')

    // Open Card Deal stage, deal 2 teams, lock a student, score +1, and configure Rules & Saved
    const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
    await user.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    const skipCardBtn = within(setup).queryByRole('button', { name: /skip/i })
    if (skipCardBtn) await user.click(skipCardBtn)

    const cards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /add \+1 group points to team 1/i }))
    const firstStudentRow = cards[0].querySelector('[data-student-id]') as HTMLElement
    const firstStudentName = within(firstStudentRow).getAllByRole('button')[0].textContent!
    await user.click(within(firstStudentRow).getByRole('button', { name: new RegExp(`lock ${firstStudentName}`, 'i') }))

    // Switch back via All 3 Modes -> open Boat Is Sinking -> same teams, score, lock, and header badges preserved
    await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
    expect(screen.getByRole('heading', { name: /choose a group maker mode/i })).toBeInTheDocument()

    const boatCard = screen.getByRole('heading', { name: 'The Boat Is Sinking' }).closest('article')!
    await user.click(within(boatCard).getByRole('button', { name: /open stage/i }))
    expect(screen.getByRole('heading', { name: 'The Boat Is Sinking' })).toBeInTheDocument()
    const boatStage = screen.getByRole('region', { name: /the boat is sinking stage/i })
    expect(within(boatStage).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)
    const boatTeams = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    expect(within(boatTeams[0]).getByText('1')).toBeInTheDocument()
    expect(within(boatTeams[0]).getByRole('button', { name: new RegExp(`unlock ${firstStudentName}`, 'i') })).toBeInTheDocument()

    // Leave Group Maker to Roster and return -> lands on 3-Mode grid, teams intact inside Plinko Drop stage
    await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
    await user.click(screen.getByRole('button', { name: /group maker/i }))
    expect(screen.getByRole('heading', { name: /choose a group maker mode/i })).toBeInTheDocument()

    const plinkoCard = screen.getByRole('heading', { name: 'Plinko Drop' }).closest('article')!
    await user.click(within(plinkoCard).getByRole('button', { name: /open stage/i }))
    const plinkoStage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(plinkoStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    const plinkoTeams = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    expect(within(plinkoTeams[0]).getByText('1')).toBeInTheDocument()
    expect(within(plinkoTeams[0]).getByRole('button', { name: new RegExp(`unlock ${firstStudentName}`, 'i') })).toBeInTheDocument()
  })

  it('supports Deal Setup (By # of Teams / By Team Size, stepper with remainder preview, 4 name themes, button-only Shuffle & Deal with no Space shortcut) with zero per-Student +1 buttons', async () => {
    const user = userEvent.setup()

    // First-run: switching to Group Maker with no Classes prompts to create one
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: /group maker/i }))
    expect(screen.getByRole('button', { name: /create first class/i })).toBeInTheDocument()
    unmount()

    // Seed 8 students, 1 absent => 7 eligible
    seedClass(makeStudents(8), { absentIds: ['stu-8'] })
    render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    expect(screen.getByRole('heading', { name: /card deal/i })).toBeInTheDocument()

    // Default By # of Teams (4) with 7 eligible -> 4 teams (2, 2, 2, 1) or default 3/4
    const setup = screen.getByRole('region', { name: /deal setup/i })
    expect(within(setup).getByRole('group', { name: /team split setting/i })).toBeInTheDocument()
    const byTeamsBtn = within(setup).getByRole('button', { name: /by # of teams/i })
    const bySizeBtn = within(setup).getByRole('button', { name: /by team size/i })
    expect(byTeamsBtn).toHaveAttribute('aria-pressed', 'true')
    expect(bySizeBtn).toHaveAttribute('aria-pressed', 'false')

    // Stepper changes team count and updates live remainder preview
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    expect(within(setup).getByText(/7 ready → 3 teams \(3, 2, 2\)/i)).toBeInTheDocument()

    // Switching to By Team Size (default size 3) balances 7 ready -> 2 teams (4, 3) avoiding lonely 1
    await user.click(bySizeBtn)
    expect(bySizeBtn).toHaveAttribute('aria-pressed', 'true')
    expect(within(setup).getByText(/7 ready → 2 teams \(4, 3\)/i)).toBeInTheDocument()

    // All 4 team-name themes are selectable
    const themeSelect = within(setup).getByLabelText(/names/i)
    for (const label of ['Wild Animals', 'Space Crew', 'Snack Squad', 'Numbered']) {
      expect(within(themeSelect).getByRole('option', { name: label })).toBeInTheDocument()
    }
    await user.selectOptions(themeSelect, 'classic')
    themeSelect.blur()

    // No Space badge or Space keyboard shortcut in Group Maker
    expect(screen.queryByText('Space')).not.toBeInTheDocument()
    await user.keyboard(' ')
    expect(within(setup).queryByRole('button', { name: /dealing/i })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /ready to deal 2 teams/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Team 1' })).not.toBeInTheDocument()

    // Trigger deal via Shuffle & Deal button, blur focus so global Space is tested, verify Space does not skip, then click Skip
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    const skipBtn = within(setup).getByRole('button', { name: /dealing 0\/7 · skip/i })
    expect(skipBtn).toBeInTheDocument()
    expect(within(skipBtn).queryByText('Space')).not.toBeInTheDocument()
    skipBtn.blur()
    await user.keyboard(' ')
    expect(within(setup).getByRole('button', { name: /dealing \d+\/7 · skip/i })).toBeInTheDocument()
    await user.click(skipBtn)

    // Teams Grid appears with Numbered names, 7 eligible students, NO per-Student +1 buttons
    const grid = screen.getByRole('region', { name: /teams grid/i })
    expect(within(grid).getByRole('heading', { name: 'Team 1' })).toBeInTheDocument()
    expect(within(grid).getByRole('heading', { name: 'Team 2' })).toBeInTheDocument()
    expect(within(grid).queryByRole('button', { name: /award \+1/i })).not.toBeInTheDocument()
    for (const row of grid.querySelectorAll('[data-student-id]')) {
      expect(within(row as HTMLElement).queryByRole('button', { name: /\+1/i })).not.toBeInTheDocument()
    }
    // Student 8 (Absent) is not dealt into teams
    expect(within(grid).queryByText('Caleb Wright')).not.toBeInTheDocument()
    // All 7 eligible students appear
    for (const s of makeStudents(7)) {
      expect(within(grid).getByText(s.name)).toBeInTheDocument()
    }

    // Persisted in toolSlots.groups
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    expect(saved.classes[0].toolSlots.groups).toBeTruthy()
  })

  it('animates round-robin Card Deal with Dealing N/M · Skip, deal sounds honoring Mute, and respects prefers-reduced-motion', async () => {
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
      vi.useFakeTimers({
        toFake: [
          'setTimeout',
          'clearTimeout',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'performance',
        ],
      })
      seedClass(makeStudents(4))
      render(<App />)

      fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
      const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
      fireEvent.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))

      // Start deal: plays riffle sound and shows Dealing 0/4 · Skip
      fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
      expect(screen.getByRole('button', { name: /dealing 0\/4 · skip/i })).toBeInTheDocument()
      expect(createOscillator).toHaveBeenCalled()

      // Advance through 2 card landings at default 4s duration
      createOscillator.mockClear()
      act(() => {
        vi.advanceTimersByTime(2300)
      })
      expect(screen.getByRole('button', { name: /dealing 2\/4 · skip/i })).toBeInTheDocument()
      expect(createOscillator).toHaveBeenCalled()

      // Clicking Skip reveals remaining cards immediately and plays completion chime
      createOscillator.mockClear()
      fireEvent.click(screen.getByRole('button', { name: /dealing 2\/4 · skip/i }))
      expect(screen.queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /shuffle & deal/i })).toBeInTheDocument()
      const gridAfterSkip = screen.getByRole('region', { name: /teams grid/i })
      for (const s of makeStudents(4)) {
        expect(within(gridAfterSkip).getByText(s.name)).toBeInTheDocument()
      }
      expect(createOscillator).toHaveBeenCalled()

      // Mute silences all deal sounds
      fireEvent.click(screen.getByRole('button', { name: /mute sound effects/i }))
      createOscillator.mockClear()
      fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
      act(() => {
        vi.runAllTimers()
      })
      expect(createOscillator).not.toHaveBeenCalled()

      // Unmute + prefers-reduced-motion: deals instantly with no Dealing N/M · Skip button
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
      const gridReduced = screen.getByRole('region', { name: /teams grid/i })
      for (const s of makeStudents(4)) {
        expect(within(gridReduced).getByText(s.name)).toBeInTheDocument()
      }
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it('supports inline team rename, per-team & all-team name reroll, click-to-swap with Move here & View Transitions, and Lock across Re-Deals', async () => {
    const user = userEvent.setup()
    const startViewTransition = vi.fn((cb: () => void) => {
      cb()
      return {
        finished: Promise.resolve(),
        ready: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        types: new Set<string>(),
        skipTransition: vi.fn(),
      }
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: startViewTransition,
    })

    try {
      seedClass(makeStudents(4))
      const firstRender = render(<App />)

      await openGroupModeStage(user, 'Card Deal')

      // Set 2 teams, Numbered theme, deal & skip
      const setup = screen.getByRole('region', { name: /deal setup/i })
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
      await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
      await user.click(within(setup).getByRole('button', { name: /skip/i }))

      const grid = screen.getByRole('region', { name: /teams grid/i })
      const teamCards = within(grid).getAllByRole('article')
      expect(teamCards).toHaveLength(2)

      // Inline team rename
      await user.click(within(teamCards[0]).getByRole('button', { name: /rename team 1/i }))
      const renameInput = within(teamCards[0]).getByRole('textbox', { name: /team name/i })
      await user.clear(renameInput)
      await user.type(renameInput, 'Blue Rockets')
      await user.click(within(teamCards[0]).getByRole('button', { name: /save team name/i }))
      expect(within(teamCards[0]).getByRole('heading', { name: 'Blue Rockets' })).toBeInTheDocument()

      // Switch to Wild Animals theme, test per-team reroll and Reroll All
      await user.selectOptions(within(setup).getByLabelText(/names/i), 'animals')
      const nameBeforeSingleReroll = within(teamCards[0]).getByRole('heading').textContent!
      await user.click(within(teamCards[0]).getByRole('button', { name: /reroll name for/i }))
      expect(within(teamCards[0]).getByRole('heading').textContent).not.toBe(nameBeforeSingleReroll)

      const namesBeforeRerollAll = teamCards.map((c) => within(c).getByRole('heading').textContent!)
      await user.click(within(setup).getByRole('button', { name: /reroll all/i }))
      const namesAfterRerollAll = teamCards.map((c) => within(c).getByRole('heading').textContent!)
      expect(namesAfterRerollAll).not.toEqual(namesBeforeRerollAll)

      // Read first student on Team 1 and first student on Team 2
      const team1FirstStudent = teamCards[0].querySelector('[data-student-id]')!.getAttribute('data-student-id')!
      const team2FirstStudent = teamCards[1].querySelector('[data-student-id]')!.getAttribute('data-student-id')!
      const team1NameText = within(teamCards[0].querySelector(`[data-student-id="${team1FirstStudent}"]`)!).getByRole('button', { name: /^(maya|leo|amara|noah)/i }).textContent!
      const team2NameText = within(teamCards[1].querySelector(`[data-student-id="${team2FirstStudent}"]`)!).getByRole('button', { name: /^(maya|leo|amara|noah)/i }).textContent!

      // Click-to-swap across teams using View Transition
      await user.click(within(teamCards[0]).getByRole('button', { name: new RegExp(`^${team1NameText}$`, 'i') }))
      expect(screen.getByText(/picked up/i)).toBeInTheDocument()
      await user.click(within(teamCards[1]).getByRole('button', { name: new RegExp(`^${team2NameText}$`, 'i') }))
      expect(startViewTransition).toHaveBeenCalled()
      expect(within(teamCards[0]).getByText(team2NameText)).toBeInTheDocument()
      expect(within(teamCards[1]).getByText(team1NameText)).toBeInTheDocument()

      // Click-to-move via "Move here"
      await user.click(within(teamCards[0]).getByRole('button', { name: new RegExp(`^${team2NameText}$`, 'i') }))
      await user.click(within(teamCards[1]).getByRole('button', { name: /move here/i }))
      expect(within(teamCards[1]).getByText(team2NameText)).toBeInTheDocument()
      expect(within(teamCards[0]).queryByText(team2NameText)).not.toBeInTheDocument()

      // Lock remaining student on Team 1 and verify Re-Deal (Keep 1 Locked) preserves them on Team 1
      const lockedRow = teamCards[0].querySelector('[data-student-id]')!
      const lockedName = within(lockedRow as HTMLElement).getAllByRole('button')[0].textContent!
      await user.click(within(lockedRow as HTMLElement).getByRole('button', { name: new RegExp(`lock ${lockedName}`, 'i') }))

      const redealBtn = within(setup).getByRole('button', { name: /re-deal \(keep 1 locked\)/i })
      await user.click(redealBtn)
      await user.click(within(setup).getByRole('button', { name: /skip/i }))

      const updatedCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(within(updatedCards[0]).getByText(lockedName)).toBeInTheDocument()

      // Persist across remount
      firstRender.unmount()
      render(<App />)
      await openGroupModeStage(user, 'Card Deal')
      const reloadedCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(within(reloadedCards[0]).getByText(lockedName)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /re-deal \(keep 1 locked\)/i })).toBeInTheDocument()
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
    }
  })

  it('greys out mid-lesson Absent Students without auto-reshuffling, excludes them from Crown Final Winner, and restores them when marked Present/Late', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4))
    render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))

    const grid = screen.getByRole('region', { name: /teams grid/i })
    const firstTeamCard = within(grid).getAllByRole('article')[0]
    const firstTeamStudentIds = Array.from(firstTeamCard.querySelectorAll('[data-student-id]')).map((el) =>
      el.getAttribute('data-student-id')!,
    )
    expect(firstTeamStudentIds).toHaveLength(2)
    const targetName =
      makeStudents(4).find((s) => s.id === firstTeamStudentIds[0])!.name
    const secondName =
      makeStudents(4).find((s) => s.id === firstTeamStudentIds[1])!.name

    // Switch to Roster & Attendance and mark targetName Absent (Present -> Late -> Absent)
    await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
    await user.click(screen.getByRole('button', { name: new RegExp(`${targetName}: present`, 'i') }))
    await user.click(screen.getByRole('button', { name: new RegExp(`${targetName}: late`, 'i') }))

    // Return to Group Maker: team assignment intact, targetName greyed out with Absent badge
    await openGroupModeStage(user, 'Card Deal')
    const updatedCard = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')[0]
    const updatedIds = Array.from(updatedCard.querySelectorAll('[data-student-id]')).map((el) =>
      el.getAttribute('data-student-id')!,
    )
    expect(updatedIds).toEqual(firstTeamStudentIds)
    const absentRow = updatedCard.querySelector(`[data-student-id="${firstTeamStudentIds[0]}"]`)!
    expect(absentRow).toHaveAttribute('data-student-absent', 'true')
    expect(within(absentRow as HTMLElement).getByText(/absent/i)).toBeInTheDocument()

    // Crown Final Winner excludes Absent targetName and lists only secondName
    await user.click(within(updatedCard).getByRole('button', { name: /crown final winner/i }))
    const crownDialog = screen.getByRole('dialog')
    const memberList = within(crownDialog).getByRole('list', { name: /present team members/i })
    expect(within(memberList).queryByText(targetName)).not.toBeInTheDocument()
    expect(within(memberList).getByText(secondName)).toBeInTheDocument()
    await user.click(within(crownDialog).getByRole('button', { name: /close final winner/i }))

    // Mark targetName Late in Roster -> restored in Group Maker & Crown Final Winner
    await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
    await user.click(screen.getByRole('button', { name: new RegExp(`${targetName}: absent`, 'i') }))
    await user.click(screen.getByRole('button', { name: new RegExp(`${targetName}: present`, 'i') }))

    await openGroupModeStage(user, 'Card Deal')
    const restoredCard = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')[0]
    const restoredRow = restoredCard.querySelector(`[data-student-id="${firstTeamStudentIds[0]}"]`)!
    expect(restoredRow).toHaveAttribute('data-student-absent', 'false')
    expect(within(restoredRow as HTMLElement).getByText(/late/i)).toBeInTheDocument()

    await user.click(within(restoredCard).getByRole('button', { name: /crown final winner/i }))
    const restoredDialog = screen.getByRole('dialog')
    const restoredList = within(restoredDialog).getByRole('list', { name: /present team members/i })
    expect(within(restoredList).getByText(targetName)).toBeInTheDocument()
    expect(within(restoredList).getByText(secondName)).toBeInTheDocument()
  })

  it('tracks group pts (+1/+2/+3/+5 step, -1 undo, Reset Scores, LEAD badge) separately from Points and awards Points via Crown Final Winner <dialog>', async () => {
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
      seedClass(makeStudents(4))
      const firstRender = render(<App />)

      await openGroupModeStage(user, 'Card Deal')
      const setup = screen.getByRole('region', { name: /deal setup/i })
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
      await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
      await user.click(within(setup).getByRole('button', { name: /skip/i }))

      const grid = screen.getByRole('region', { name: /teams grid/i })
      const cards = within(grid).getAllByRole('article')

      // Initially no LEAD badge and no Reset Scores button
      expect(within(grid).queryByText('LEAD')).not.toBeInTheDocument()
      expect(within(setup).queryByRole('button', { name: /reset scores/i })).not.toBeInTheDocument()

      // Choose +3 step and score Team 1 -> 3 group pts + LEAD badge
      const stepGroup = within(setup).getByRole('group', { name: /group points per tap/i })
      await user.click(within(stepGroup).getByRole('button', { name: '+3' }))
      await user.click(within(cards[0]).getByRole('button', { name: /add \+3 group points to team 1/i }))
      expect(within(cards[0]).getByText('3')).toBeInTheDocument()
      expect(within(cards[0]).getByText('LEAD')).toBeInTheDocument()
      expect(within(cards[1]).queryByText('LEAD')).not.toBeInTheDocument()

      // Undo -1 on Team 1 -> 2 group pts; switch step to +5 and score Team 2 -> 5 group pts + LEAD moves
      await user.click(within(cards[0]).getByRole('button', { name: /subtract 1 group point from team 1/i }))
      expect(within(cards[0]).getByText('2')).toBeInTheDocument()

      await user.click(within(stepGroup).getByRole('button', { name: '+5' }))
      await user.click(within(cards[1]).getByRole('button', { name: /add \+5 group points to team 2/i }))
      expect(within(cards[1]).getByText('5')).toBeInTheDocument()
      expect(within(cards[1]).getByText('LEAD')).toBeInTheDocument()
      expect(within(cards[0]).queryByText('LEAD')).not.toBeInTheDocument()

      // Group score never added any Student pointAwards
      const beforeCrownDoc = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(beforeCrownDoc.classes[0].pointAwards).toHaveLength(0)

      // Reset Scores zeroes all team scores, then re-score Team 1 (+2) for Crown dialog test
      await user.click(within(setup).getByRole('button', { name: /reset scores/i }))
      expect(within(cards[1]).queryByText('LEAD')).not.toBeInTheDocument()
      await user.click(within(stepGroup).getByRole('button', { name: '+2' }))
      await user.click(within(cards[0]).getByRole('button', { name: /add \+2 group points to team 1/i }))

      const team1MemberIds = Array.from(cards[0].querySelectorAll('[data-student-id]')).map((el) =>
        el.getAttribute('data-student-id')!,
      )
      const team1MemberNames = team1MemberIds.map(
        (id) => makeStudents(4).find((s) => s.id === id)!.name,
      )

      // Open Crown Final Winner <dialog> for Team 1
      await user.click(within(cards[0]).getByRole('button', { name: /crown final winner/i }))
      const dialog = screen.getByRole('dialog')
      expect(within(dialog).getByText(/final winner · 2 group pts/i)).toBeInTheDocument()
      expect(within(dialog).getByRole('heading', { name: 'Team 1' })).toBeInTheDocument()
      for (const name of team1MemberNames) {
        expect(within(dialog).getByText(name)).toBeInTheDocument()
      }

      // Pressing number keys or Space while Crown dialog is open does NOT award or deal
      await user.keyboard('1235 ')
      const stillEmptyDoc = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(stillEmptyDoc.classes[0].pointAwards).toHaveLength(0)
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      // Click +2 Each -> dispatches one +2 Point award per present member through shared pipeline
      createOscillator.mockClear()
      await user.click(within(dialog).getByRole('button', { name: /\+2\s*each/i }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(createOscillator).toHaveBeenCalled()

      // Celebration Toast appears
      const toast = screen.getByRole('region', { name: /point notifications/i })
      expect(within(toast).getByText(/\+2 · Team 1 \(2 Students\)/i)).toBeInTheDocument()

      // Verify localStorage has 2 separate PointAwards (+2 each) AND group pts persisted
      const afterCrownDoc = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(afterCrownDoc.classes[0].pointAwards).toHaveLength(2)
      expect(afterCrownDoc.classes[0].pointAwards.map((a) => a.studentId)).toEqual(team1MemberIds)
      expect(afterCrownDoc.classes[0].pointAwards.every((a) => a.amount === 2)).toBe(true)

      // Remount <App /> and verify Roster shows +2 pts for Team 1 members and 0 pts for Team 2, plus Group Maker state persists
      firstRender.unmount()
      render(<App />)
      expect(screen.getAllByText('2 pts')).toHaveLength(2)
      expect(screen.getAllByText('0 pts')).toHaveLength(2)

      await openGroupModeStage(user, 'Card Deal')
      const persistedCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(within(persistedCards[0]).getByText('2')).toBeInTheDocument()
      expect(within(persistedCards[0]).getByText('LEAD')).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('opens Rules <dialog> from header to toggle Skip Absent Students (Late stays eligible) and Pick Team Captain', async () => {
    const user = userEvent.setup()
    // Seed 4 students: stu-3 Late, stu-4 Absent => 3 eligible initially
    seedClass(makeStudents(4), { lateIds: ['stu-3'], absentIds: ['stu-4'] })
    const firstRender = render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    expect(within(setup).getByText(/3 ready →/i)).toBeInTheDocument()

    // Open Rules native <dialog> from header
    await user.click(screen.getByRole('button', { name: /rules/i }))
    const rulesDialog = screen.getByRole('dialog', { name: /rules & constraints/i })
    expect(rulesDialog.tagName).toBe('DIALOG')

    const skipAbsentSwitch = within(rulesDialog).getByRole('switch', {
      name: /skip absent students/i,
    })
    const captainSwitch = within(rulesDialog).getByRole('switch', {
      name: /pick team captain/i,
    })
    expect(skipAbsentSwitch).toHaveAttribute('aria-checked', 'true')
    expect(captainSwitch).toHaveAttribute('aria-checked', 'false')

    // Toggle Skip Absent off => Absent student (Noah Brooks) becomes eligible (4 ready)
    await user.click(skipAbsentSwitch)
    expect(skipAbsentSwitch).toHaveAttribute('aria-checked', 'false')
    expect(within(setup).getByText(/4 ready →/i)).toBeInTheDocument()

    // Toggle Skip Absent back on => Late student (Amara Okafor) stays eligible, Absent skipped (3 ready)
    await user.click(skipAbsentSwitch)
    expect(skipAbsentSwitch).toHaveAttribute('aria-checked', 'true')
    expect(within(setup).getByText(/3 ready →/i)).toBeInTheDocument()

    // Toggle Pick Team Captain on and close Rules
    await user.click(captainSwitch)
    expect(captainSwitch).toHaveAttribute('aria-checked', 'true')
    await user.click(within(rulesDialog).getByRole('button', { name: /done/i }))
    expect(screen.queryByRole('dialog', { name: /rules & constraints/i })).not.toBeInTheDocument()

    // Decrease to 2 teams and deal -> Amara (Late) is dealt, Noah (Absent) is not, each team has 1 Captain
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))

    const grid = screen.getByRole('region', { name: /teams grid/i })
    expect(within(grid).getByText('Amara Okafor')).toBeInTheDocument()
    expect(within(grid).queryByText('Noah Brooks')).not.toBeInTheDocument()

    const teamCards = within(grid).getAllByRole('article')
    expect(teamCards).toHaveLength(2)
    expect(within(grid).getAllByText(/^captain$/i)).toHaveLength(2)

    // Reassign captain on Team 1 via Make <name> captain button
    const makeCaptainBtn = within(teamCards[0]).getByRole('button', {
      name: /make .+ captain/i,
    })
    const targetName = makeCaptainBtn
      .getAttribute('aria-label')!
      .replace(/^Make /i, '')
      .replace(/ captain$/i, '')
    await user.click(makeCaptainBtn)
    const promotedRow = teamCards[0]
      .querySelector(`[data-student-id]`)!
      .parentElement!.querySelectorAll('[data-student-id]')
    const matchingRow = Array.from(promotedRow).find((el) =>
      el.textContent?.includes(targetName),
    )!
    expect(within(matchingRow as HTMLElement).getByText(/^captain$/i)).toBeInTheDocument()

    // Verify localStorage persistence across remount
    firstRender.unmount()
    render(<App />)
    await openGroupModeStage(user, 'Card Deal')
    expect(screen.getByRole('button', { name: /rules/i })).toHaveTextContent(/1/)
    const persistedGrid = screen.getByRole('region', { name: /teams grid/i })
    expect(within(persistedGrid).getAllByText(/^captain$/i)).toHaveLength(2)
  })

  it('manages Keep-Apart Pairs in Rules <dialog> and separates pairs on Shuffle & Deal', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4))
    const firstRender = render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))

    // Open Rules and add two Keep-Apart pairs: Maya != Leo, Amara != Noah
    await user.click(screen.getByRole('button', { name: /rules/i }))
    const rulesDialog = screen.getByRole('dialog', { name: /rules & constraints/i })
    const selectA = within(rulesDialog).getByLabelText(/first student to keep apart/i)
    const selectB = within(rulesDialog).getByLabelText(/second student to keep apart/i)
    const addBtn = within(rulesDialog).getByRole('button', { name: /^add$/i })

    await user.selectOptions(selectA, 'stu-1')
    await user.selectOptions(selectB, 'stu-2')
    await user.click(addBtn)
    expect(within(rulesDialog).getByText('Maya Lin ≠ Leo Patel')).toBeInTheDocument()

    await user.selectOptions(selectA, 'stu-3')
    await user.selectOptions(selectB, 'stu-4')
    await user.click(addBtn)
    expect(within(rulesDialog).getByText('Amara Okafor ≠ Noah Brooks')).toBeInTheDocument()

    await user.click(within(rulesDialog).getByRole('button', { name: /done/i }))
    expect(screen.getByRole('button', { name: /rules/i })).toHaveTextContent(/2/)

    // Deal multiple times and assert neither pair lands on the same team
    for (let i = 0; i < 4; i++) {
      await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
      await user.click(within(setup).getByRole('button', { name: /skip/i }))
      const cards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(cards).toHaveLength(2)
      for (const card of cards) {
        const hasMaya = Boolean(within(card).queryByText('Maya Lin'))
        const hasLeo = Boolean(within(card).queryByText('Leo Patel'))
        expect(hasMaya && hasLeo).toBe(false)

        const hasAmara = Boolean(within(card).queryByText('Amara Okafor'))
        const hasNoah = Boolean(within(card).queryByText('Noah Brooks'))
        expect(hasAmara && hasNoah).toBe(false)
      }
    }

    // Reopen Rules -> shows "All separated", remove one pair, verify persistence
    await user.click(screen.getByRole('button', { name: /rules/i }))
    const reopened = screen.getByRole('dialog', { name: /rules & constraints/i })
    expect(within(reopened).getByText(/all separated/i)).toBeInTheDocument()

    await user.click(
      within(reopened).getByRole('button', {
        name: /remove keep-apart pair maya lin and leo patel/i,
      }),
    )
    expect(within(reopened).queryByText('Maya Lin ≠ Leo Patel')).not.toBeInTheDocument()
    expect(within(reopened).getByText('Amara Okafor ≠ Noah Brooks')).toBeInTheDocument()
    await user.click(within(reopened).getByRole('button', { name: /done/i }))

    firstRender.unmount()
    render(<App />)
    await openGroupModeStage(user, 'Card Deal')
    expect(screen.getByRole('button', { name: /rules/i })).toHaveTextContent(/1/)
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    const savedSlot = saved.classes[0].toolSlots.groups as { keepApartPairs: [string, string][] }
    expect(savedSlot.keepApartPairs).toEqual([['stu-3', 'stu-4']])
  })

  it('opens Saved <dialog> from header to save, load onto Groups Grid, and delete grouping presets in savedPresets', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4))
    const firstRender = render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))

    // Rename Team 1 so we can verify exact preset restoration
    const initialCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    await user.click(within(initialCards[0]).getByRole('button', { name: /rename/i }))
    const renameInput = within(initialCards[0]).getByRole('textbox', { name: /team name/i })
    await user.clear(renameInput)
    await user.type(renameInput, 'Lab Squad')
    await user.click(within(initialCards[0]).getByRole('button', { name: /save team name/i }))
    const team1Members = Array.from(initialCards[0].querySelectorAll('[data-student-id]')).map((el) =>
      el.getAttribute('data-student-id')!,
    )

    // Open Saved <dialog> and save preset "Lab Partners"
    await user.click(screen.getByRole('button', { name: /saved/i }))
    const savedDialog = screen.getByRole('dialog', { name: /saved groupings/i })
    expect(savedDialog.tagName).toBe('DIALOG')
    expect(within(savedDialog).getByText(/no saved groupings for this class yet/i)).toBeInTheDocument()

    await user.type(
      within(savedDialog).getByLabelText(/grouping preset name/i),
      'Lab Partners',
    )
    await user.click(within(savedDialog).getByRole('button', { name: /^save$/i }))
    expect(within(savedDialog).getByText('Lab Partners')).toBeInTheDocument()
    expect(within(savedDialog).getByText(/2 teams/i)).toBeInTheDocument()

    await user.click(within(savedDialog).getByRole('button', { name: /close saved groupings/i }))
    expect(screen.queryByRole('dialog', { name: /saved groupings/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /saved/i })).toHaveTextContent(/1/)

    // Change to 3 teams and re-deal different grouping
    await user.click(within(setup).getByRole('button', { name: /increase number of teams/i }))
    await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))
    expect(within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')).toHaveLength(3)

    // Load "Lab Partners" from Saved <dialog>
    await user.click(screen.getByRole('button', { name: /saved/i }))
    const loadDialog = screen.getByRole('dialog', { name: /saved groupings/i })
    await user.click(within(loadDialog).getByRole('button', { name: /^lab partners/i }))
    expect(screen.queryByRole('dialog', { name: /saved groupings/i })).not.toBeInTheDocument()

    const restoredCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    expect(restoredCards).toHaveLength(2)
    expect(within(restoredCards[0]).getByRole('heading', { name: 'Lab Squad' })).toBeInTheDocument()
    const restoredTeam1Members = Array.from(restoredCards[0].querySelectorAll('[data-student-id]')).map((el) =>
      el.getAttribute('data-student-id')!,
    )
    expect(restoredTeam1Members).toEqual(team1Members)

    // Switch to Plinko Drop and verify loaded preset stays synced in Plinko Drop stage
    await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
    await user.click(
      within(screen.getByRole('heading', { name: 'Plinko Drop' }).closest('article')!).getByRole(
        'button',
        { name: /open stage/i },
      ),
    )
    const plinkoPresetStage = screen.getByRole('region', { name: /plinko drop stage/i })
    expect(within(plinkoPresetStage).getByRole('status')).toHaveTextContent('TEAMS LOCKED!')
    expect(within(plinkoPresetStage).getByText('Lab Squad')).toBeInTheDocument()

    // Switch back to Card Deal for remount persistence check
    await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
    await user.click(
      within(screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!).getByRole(
        'button',
        { name: /open stage/i },
      ),
    )

    // Remount <App /> and verify savedPresets + loaded teams persisted
    firstRender.unmount()
    render(<App />)
    await openGroupModeStage(user, 'Card Deal')
    expect(screen.getByRole('heading', { name: 'Lab Squad' })).toBeInTheDocument()

    // Delete "Lab Partners" preset and verify removal in UI + localStorage
    await user.click(screen.getByRole('button', { name: /saved/i }))
    const delDialog = screen.getByRole('dialog', { name: /saved groupings/i })
    await user.click(within(delDialog).getByRole('button', { name: /delete lab partners/i }))
    expect(within(delDialog).queryByText('Lab Partners')).not.toBeInTheDocument()
    expect(within(delDialog).getByText(/no saved groupings for this class yet/i)).toBeInTheDocument()

    // Simulate Esc / native dialog close
    fireEvent(delDialog, new Event('close'))
    expect(screen.queryByRole('dialog', { name: /saved groupings/i })).not.toBeInTheDocument()

    const afterDoc = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    const afterSlot = afterDoc.classes[0].toolSlots.groups as { savedPresets: unknown[] }
    expect(afterSlot.savedPresets).toHaveLength(0)
  })

  it('opens Absent & Bench <dialog> from status-line pill to list Absent Students and bench/return Students without changing Roster attendance', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4), { absentIds: ['stu-4'] })
    const firstRender = render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    expect(within(setup).getByText(/3 ready →/i)).toBeInTheDocument()

    // Click status-line Absent & Bench pill
    const benchPill = within(setup).getByRole('button', { name: /1 absent · bench/i })
    await user.click(benchPill)

    const benchDialog = screen.getByRole('dialog', { name: /absent & bench/i })
    expect(benchDialog.tagName).toBe('DIALOG')
    expect(within(benchDialog).getByText(/noah brooks \(absent\)/i)).toBeInTheDocument()

    // Bench Maya Lin (stu-1)
    await user.selectOptions(
      within(benchDialog).getByLabelText(/bench a student temporarily/i),
      'stu-1',
    )
    expect(
      within(benchDialog).getByRole('button', { name: /maya lin · return to pool/i }),
    ).toBeInTheDocument()

    await user.click(within(benchDialog).getByRole('button', { name: /close absent and bench/i }))
    expect(screen.queryByRole('dialog', { name: /absent & bench/i })).not.toBeInTheDocument()

    expect(within(setup).getByRole('button', { name: /1 absent · 1 benched · bench/i })).toBeInTheDocument()
    expect(within(setup).getByText(/2 ready →/i)).toBeInTheDocument()

    // Deal teams -> neither Maya Lin (benched) nor Noah Brooks (absent) is dealt
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))
    const grid = screen.getByRole('region', { name: /teams grid/i })
    expect(within(grid).queryByText('Maya Lin')).not.toBeInTheDocument()
    expect(within(grid).queryByText('Noah Brooks')).not.toBeInTheDocument()
    expect(within(grid).getByText('Leo Patel')).toBeInTheDocument()
    expect(within(grid).getByText('Amara Okafor')).toBeInTheDocument()

    // Roster & Attendance is untouched (Maya Lin still Present, 3/4 HERE)
    await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
    expect(screen.getByText('3/4 HERE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /maya lin: present/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /noah brooks: absent/i })).toBeInTheDocument()

    // Return to Group Maker, remount, verify benched persists, then return Maya Lin to pool
    firstRender.unmount()
    render(<App />)
    await openGroupModeStage(user, 'Card Deal')
    await user.click(screen.getByRole('button', { name: /1 absent · 1 benched · bench/i }))
    const persistedDialog = screen.getByRole('dialog', { name: /absent & bench/i })
    await user.click(
      within(persistedDialog).getByRole('button', { name: /maya lin · return to pool/i }),
    )
    expect(within(persistedDialog).getByText(/no students benched/i)).toBeInTheDocument()

    // Esc / native close dismissal
    fireEvent(persistedDialog, new Event('close'))
    expect(screen.queryByRole('dialog', { name: /absent & bench/i })).not.toBeInTheDocument()
    expect(screen.getByText(/3 ready →/i)).toBeInTheDocument()

    const afterDoc = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    const afterSlot = afterDoc.classes[0].toolSlots.groups as { excludedIds: string[] }
    expect(afterSlot.excludedIds).toEqual([])
  })

  it('reverts all awarded team members Points when clicking Undo after Crown Final Winner', async () => {
    const user = userEvent.setup()
    seedClass(makeStudents(4))
    render(<App />)

    await openGroupModeStage(user, 'Card Deal')
    const setup = screen.getByRole('region', { name: /deal setup/i })
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
    await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
    await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
    await user.click(within(setup).getByRole('button', { name: /skip/i }))

    const cards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /crown final winner/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /\+2\s*each/i }))

    const toast = screen.getByRole('region', { name: /point notifications/i })
    expect(within(toast).getByText(/\+2 · Team 1 \(2 Students\)/i)).toBeInTheDocument()

    const beforeUndo = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    expect(beforeUndo.classes[0].pointAwards).toHaveLength(2)

    await user.click(within(toast).getByRole('button', { name: /^undo$/i }))

    const afterUndo = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    expect(afterUndo.classes[0].pointAwards).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
    expect(screen.getAllByText('0 pts')).toHaveLength(4)
  })

  it('persists Animation Duration (2s-10s presets, -/+ steppers, slider) per Class and scales reveal timing across Modes', async () => {
    const user = userEvent.setup()

    const today = new Date()
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const doc: ZingifiedDocument = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      classes: [
        {
          id: 'cls-1',
          name: 'Period 2 — Math',
          students: makeStudents(4),
          attendanceByDate: { [dateKey]: {} },
          pointAwards: [],
          toolSlots: {},
        },
        {
          id: 'cls-2',
          name: 'Period 4 — History',
          students: makeStudents(4),
          attendanceByDate: { [dateKey]: {} },
          pointAwards: [],
          toolSlots: {},
        },
      ],
      hooks: [],
      settings: {
        muted: false,
        lastSelectedClassId: 'cls-1',
        lastBackupAt: null,
      },
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))

    const firstRender = render(<App />)
    await openGroupModeStage(user, 'Card Deal')

    const slider = screen.getByRole('slider', {
      name: /animation duration \(seconds\)/i,
    })
    expect(slider).toHaveValue('4')

    // Presets & -/+ steppers clamp cleanly at 2..10 and persist per Class
    await user.click(screen.getByRole('button', { name: 'Drama 9s' }))
    expect(slider).toHaveValue('9')
    await user.click(screen.getByRole('button', { name: /increase animation duration/i }))
    expect(slider).toHaveValue('10')
    expect(screen.getByRole('button', { name: /increase animation duration/i })).toBeDisabled()

    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-2')
    expect(
      screen.getByRole('slider', { name: /animation duration \(seconds\)/i }),
    ).toHaveValue('4')
    await user.click(screen.getByRole('button', { name: 'Fast 2s' }))
    expect(
      screen.getByRole('button', { name: /decrease animation duration/i }),
    ).toBeDisabled()

    await user.selectOptions(screen.getByLabelText(/active class/i), 'cls-1')
    expect(
      screen.getByRole('slider', { name: /animation duration \(seconds\)/i }),
    ).toHaveValue('10')

    firstRender.unmount()
    render(<App />)
    await openGroupModeStage(user, 'The Boat Is Sinking')
    expect(
      screen.getByRole('slider', { name: /animation duration \(seconds\)/i }),
    ).toHaveValue('10')

    // Scale Boat Is Sinking reveal timing to Fast 2s, then verify Skip & Plinko Drop stage
    await user.click(screen.getByRole('button', { name: 'Fast 2s' }))
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })
    try {
      fireEvent.click(screen.getByRole('button', { name: /sound the horn/i }))
      expect(
        screen.getByRole('region', { name: /the boat is sinking stage/i }),
      ).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(1950)
      })
      // Celebrate beat holds briefly around 2s, then keeps Boat Stage visible alongside Teams Grid
      act(() => {
        vi.advanceTimersByTime(300)
      })
      const completedBoatStage = screen.getByRole('region', {
        name: /the boat is sinking stage/i,
      })
      expect(completedBoatStage).toBeInTheDocument()
      expect(within(completedBoatStage).getAllByText('ALL ABOARD!').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()

      // Switch to Plinko Drop and verify Skip jumps immediately to Teams Grid
      fireEvent.click(screen.getByRole('button', { name: /all 3 modes/i }))
      const plinkoCard = screen.getByRole('heading', { name: 'Plinko Drop' }).closest('article')!
      fireEvent.click(within(plinkoCard).getByRole('button', { name: /open stage/i }))
      fireEvent.click(screen.getByRole('button', { name: /drop the wave/i }))
      const plinkoStage = screen.getByRole('region', { name: /plinko drop stage/i })
      expect(plinkoStage).toBeInTheDocument()
      fireEvent.click(within(plinkoStage).getByRole('button', { name: /skip/i }))
      expect(screen.getByRole('region', { name: /teams grid/i })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('gates Projector Focus to Mode stages, hides setup/Saved/Rules/card edit chrome while keeping live scoring, Crown Final Winner, and compact header action working, and resets on exit or tool switch', async () => {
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

    try {
      const user = userEvent.setup()
      seedClass(makeStudents(4))
      render(<App />)

      await user.click(screen.getByRole('button', { name: /group maker/i }))

      // 3-Mode grid: Projector Focus is hidden, Saved & Rules are shown
      const header = screen.getByRole('banner')
      expect(
        within(header).queryByRole('button', { name: /projector focus/i }),
      ).not.toBeInTheDocument()
      expect(within(header).getByRole('button', { name: /saved/i })).toBeInTheDocument()
      expect(within(header).getByRole('button', { name: /rules/i })).toBeInTheDocument()

      // Enable Pick Team Captain so captain edit chrome is also verified hidden in Focus
      await user.click(within(header).getByRole('button', { name: /rules/i }))
      const rulesDialog = screen.getByRole('dialog', { name: /rules & constraints/i })
      await user.click(within(rulesDialog).getByRole('switch', { name: /pick team captain/i }))
      await user.click(within(rulesDialog).getByRole('button', { name: /done/i }))

      // Open Boat Is Sinking stage -> Projector Focus appears in header
      const boatCard = screen
        .getByRole('heading', { name: 'The Boat Is Sinking' })
        .closest('article')!
      await user.click(within(boatCard).getByRole('button', { name: /open stage/i }))

      const focusBtn = within(header).getByRole('button', {
        name: /projector focus/i,
      })
      expect(focusBtn).toHaveAttribute('aria-pressed', 'false')

      // Configure 2 teams and deal once before entering Focus
      const setup = screen.getByRole('region', { name: /deal setup/i })
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.selectOptions(within(setup).getByLabelText(/names/i), 'classic')
      await user.click(within(setup).getByRole('button', { name: /sound the horn/i }))

      // Turn Projector Focus ON
      await user.click(focusBtn)
      const exitBtn = within(header).getByRole('button', { name: /exit focus/i })
      expect(exitBtn).toHaveAttribute('aria-pressed', 'true')

      // Setup controls, Set Default, Saved, Rules, and per-card edit chrome are hidden
      expect(screen.queryByRole('region', { name: /deal setup/i })).not.toBeInTheDocument()
      expect(within(header).queryByRole('button', { name: /saved/i })).not.toBeInTheDocument()
      expect(within(header).queryByRole('button', { name: /rules/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /set default/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /rename/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /reroll name for/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /lock /i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /make .+ captain/i })).not.toBeInTheDocument()

      // Compact header Shuffle & Deal works in Focus (and no Space shortcut)
      const headerDealBtn = within(header).getByRole('button', { name: /shuffle & deal/i })
      expect(headerDealBtn).toBeInTheDocument()
      await user.click(headerDealBtn)

      // Live group scoring & Crown Final Winner still work inside Focus
      const grid = screen.getByRole('region', { name: /teams grid/i })
      const cards = within(grid).getAllByRole('article')
      await user.click(within(cards[0]).getByRole('button', { name: /add \+1 group points to team 1/i }))
      expect(within(cards[0]).getByText('1')).toBeInTheDocument()

      await user.click(within(cards[0]).getByRole('button', { name: /crown final winner/i }))
      const crownDialog = screen.getByRole('dialog')
      await user.click(within(crownDialog).getByRole('button', { name: /\+1\s*each/i }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      // Exiting via All 3 Modes resets Projector Focus off
      await user.click(screen.getByRole('button', { name: /all 3 modes/i }))
      expect(within(header).queryByRole('button', { name: /projector focus/i })).not.toBeInTheDocument()
      expect(within(header).queryByRole('button', { name: /exit focus/i })).not.toBeInTheDocument()

      // Re-enter stage -> Focus is OFF; enable Focus again, switch Tool -> resets Focus off
      const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
      await user.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))
      expect(within(header).getByRole('button', { name: /projector focus/i })).toHaveAttribute('aria-pressed', 'false')
      await user.click(within(header).getByRole('button', { name: /projector focus/i }))
      expect(within(header).getByRole('button', { name: /exit focus/i })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /roster & attendance/i }))
      await user.click(screen.getByRole('button', { name: /group maker/i }))
      expect(screen.getByRole('heading', { name: /choose a group maker mode/i })).toBeInTheDocument()
      expect(within(header).queryByRole('button', { name: /exit focus/i })).not.toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('fires a geometric zero-yellow confetti burst and plays fanfare when opening Crown Final Winner <dialog>', async () => {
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
      seedClass(makeStudents(4))
      render(<App />)

      await openGroupModeStage(user, 'Card Deal')
      const setup = screen.getByRole('region', { name: /deal setup/i })
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      await user.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
      await user.click(within(setup).getByRole('button', { name: /skip/i }))

      createOscillator.mockClear()
      const cards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      await user.click(within(cards[0]).getByRole('button', { name: /crown final winner/i }))

      // Fanfare played on dialog open
      expect(createOscillator).toHaveBeenCalled()

      // Burst #1 rendered inside the dialog with zero-yellow geometric confetti pieces
      const dialog = screen.getByRole('dialog')
      const dialogBurst = dialog.querySelector('[data-confetti-burst="dialog"]')
      expect(dialogBurst).not.toBeNull()
      expect(dialogBurst).toHaveAttribute('aria-hidden', 'true')
      const pieces = dialogBurst!.querySelectorAll<HTMLElement>('.confetti-piece')
      expect(pieces.length).toBeGreaterThanOrEqual(12)

      // Zero yellow/amber colors (e.g. no yellow/gold/amber rgb where high red + high green + low blue)
      for (const piece of pieces) {
        const bg = piece.style.backgroundColor
        expect(bg).toBeTruthy()
        const match = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
        expect(match).not.toBeNull()
        const [, r, g, b] = match!.map(Number)
        const isYellowOrAmber = r > 180 && g > 130 && b < 100
        expect(isYellowOrAmber).toBe(false)
      }

      // Close, mute sound, reopen -> Burst #1 renders again without playing audio
      await user.click(within(dialog).getByRole('button', { name: /close final winner/i }))
      await user.click(screen.getByRole('button', { name: /mute sound effects/i }))
      createOscillator.mockClear()

      await user.click(within(cards[0]).getByRole('button', { name: /crown final winner/i }))
      expect(createOscillator).not.toHaveBeenCalled()
      expect(screen.getByRole('dialog').querySelector('[data-confetti-burst="dialog"]')).not.toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('fires a stage-wide zero-yellow confetti burst over Teams Grid on +N Each award, preserves Absent exclusion, Undo & crowned highlight, and cleans up on timeout or Class change', () => {
    try {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const students = makeStudents(4)
      const doc: ZingifiedDocument = {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        classes: [
          {
            id: 'cls-1',
            name: 'Period 2 — Math',
            students,
            attendanceByDate: {},
            pointAwards: [],
            toolSlots: {},
          },
          {
            id: 'cls-2',
            name: 'Period 3 — Science',
            students: makeStudents(4),
            attendanceByDate: {},
            pointAwards: [],
            toolSlots: {},
          },
        ],
        hooks: [],
        settings: {
          muted: false,
          lastSelectedClassId: 'cls-1',
          lastBackupAt: null,
        },
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))

      const { unmount } = render(<App />)

      // Navigate to Group Maker -> Card Deal stage, set 2 teams, deal, and skip
      fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
      const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
      fireEvent.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))
      const setup = screen.getByRole('region', { name: /deal setup/i })
      fireEvent.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      fireEvent.click(within(setup).getByRole('button', { name: /decrease number of teams/i }))
      fireEvent.click(within(setup).getByRole('button', { name: /shuffle & deal/i }))
      fireEvent.click(within(setup).getByRole('button', { name: /skip/i }))

      const grid = screen.getByRole('region', { name: /teams grid/i })
      const team1Card = within(grid).getAllByRole('article')[0]
      const team1Ids = Array.from(team1Card.querySelectorAll('[data-student-id]')).map((el) =>
        el.getAttribute('data-student-id')!,
      )
      const absentMember = students.find((s) => s.id === team1Ids[0])!
      const presentMember = students.find((s) => s.id === team1Ids[1])!

      // Mark Team 1's first member Absent mid-lesson via Roster & Attendance
      fireEvent.click(screen.getByRole('button', { name: /roster & attendance/i }))
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`${absentMember.name}: present`, 'i') }))
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`${absentMember.name}: late`, 'i') }))
      fireEvent.click(screen.getByRole('button', { name: /group maker/i }))
      const cardDealCard2 = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
      fireEvent.click(within(cardDealCard2).getByRole('button', { name: /open stage/i }))

      // No stage confetti before awarding
      expect(document.querySelector('[data-confetti-burst="stage"]')).toBeNull()

      // Open Crown Final Winner for Team 1 and award +3 Each
      const updatedCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      fireEvent.click(within(updatedCards[0]).getByRole('button', { name: /crown final winner/i }))
      const dialog = screen.getByRole('dialog')
      fireEvent.click(within(dialog).getByRole('button', { name: /\+3\s*each/i }))

      // Dialog closed, Team 1 highlighted as crowned winner
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(updatedCards[0].className).toContain('ring-[#16A34A]')

      // Existing Point-award pipeline awarded present member only (Absent excluded), Undo works
      const afterAward = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(afterAward.classes[0].pointAwards).toHaveLength(1)
      expect(afterAward.classes[0].pointAwards[0].studentId).toBe(presentMember.id)
      expect(afterAward.classes[0].pointAwards[0].amount).toBe(3)

      // Burst #2 rendered over the Teams Grid with >= 18 zero-yellow geometric pieces
      const stageBurst = document.querySelector('[data-confetti-burst="stage"]')
      expect(stageBurst).not.toBeNull()
      expect(stageBurst).toHaveAttribute('aria-hidden', 'true')
      expect(stageBurst!.parentElement).toContainElement(
        screen.getByRole('region', { name: /teams grid/i }),
      )
      const pieces = stageBurst!.querySelectorAll<HTMLElement>('.confetti-piece')
      expect(pieces.length).toBeGreaterThanOrEqual(18)
      for (const piece of pieces) {
        const bg = piece.style.backgroundColor
        const match = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
        expect(match).not.toBeNull()
        const [, r, g, b] = match!.map(Number)
        expect(r > 180 && g > 130 && b < 100).toBe(false)
      }

      // Undo reverts the Point award cleanly
      const toast = screen.getByRole('region', { name: /point notifications/i })
      fireEvent.click(within(toast).getByRole('button', { name: /^undo$/i }))
      const afterUndo = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(afterUndo.classes[0].pointAwards).toHaveLength(0)

      // Stage confetti auto-cleans up after animation timer expires
      act(() => {
        vi.advanceTimersByTime(1100)
      })
      expect(document.querySelector('[data-confetti-burst="stage"]')).toBeNull()

      // Trigger Burst #2 again on Team 2, then switch Class before timer expires -> cleans up immediately
      fireEvent.click(within(updatedCards[1]).getByRole('button', { name: /crown final winner/i }))
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /\+1\s*each/i }))
      expect(document.querySelector('[data-confetti-burst="stage"]')).not.toBeNull()

      fireEvent.change(screen.getByLabelText(/active class/i), { target: { value: 'cls-2' } })
      expect(document.querySelector('[data-confetti-burst="stage"]')).toBeNull()

      // Advancing timers after class switch leaves no stale burst
      act(() => {
        vi.advanceTimersByTime(1100)
      })
      fireEvent.change(screen.getByLabelText(/active class/i), { target: { value: 'cls-1' } })
      expect(document.querySelector('[data-confetti-burst="stage"]')).toBeNull()

      // Unmounting while Burst #2 is active cleans up its timer without leaking
      const setTimeoutSpy = vi.spyOn(window, 'setTimeout')
      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout')
      const cardsBeforeUnmount = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      fireEvent.click(within(cardsBeforeUnmount[0]).getByRole('button', { name: /crown final winner/i }))
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /\+2\s*each/i }))
      expect(document.querySelector('[data-confetti-burst="stage"]')).not.toBeNull()
      const confettiTimerIdx = setTimeoutSpy.mock.calls.findIndex(([, delay]) => delay === 1050)
      expect(confettiTimerIdx).toBeGreaterThanOrEqual(0)
      const confettiTimerId = setTimeoutSpy.mock.results[confettiTimerIdx]!.value
      unmount()
      expect(clearTimeoutSpy).toHaveBeenCalledWith(confettiTimerId)
      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()

      // Confetti respects prefers-reduced-motion via .confetti-piece rules in src/index.css
      expect(indexCss).toMatch(/\.confetti-piece\s*\{\s*display:\s*none;/)
      expect(indexCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*?\.confetti-piece\s*\{[\s\S]*?confetti-burst/)
    } finally {
      vi.useRealTimers()
    }
  })
})
