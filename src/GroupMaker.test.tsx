import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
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

describe('<App /> — Group Maker', () => {
  it('supports Deal Setup (By # of Teams / By Team Size, stepper with remainder preview, 4 name themes, Space & Shuffle & Deal) with zero per-Student +1 buttons', async () => {
    const user = userEvent.setup()

    // First-run: switching to Group Maker with no Classes prompts to create one
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: /group maker/i }))
    expect(screen.getByRole('button', { name: /create first class/i })).toBeInTheDocument()
    unmount()

    // Seed 8 students, 1 absent => 7 eligible
    seedClass(makeStudents(8), { absentIds: ['stu-8'] })
    render(<App />)

    await user.click(screen.getByRole('button', { name: /group maker/i }))
    expect(screen.getByRole('heading', { name: /group maker/i })).toBeInTheDocument()

    // Default By # of Teams (4) with 7 eligible -> 4 teams (2, 2, 2, 1) or default 3/4
    const setup = screen.getByRole('region', { name: /deal setup/i })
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

    // Trigger deal via Space key (no dialog open), then Space again to skip card animation
    await user.keyboard(' ')
    expect(within(setup).getByRole('button', { name: /dealing 0\/7 · skip/i })).toBeInTheDocument()
    await user.keyboard(' ')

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
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      seedClass(makeStudents(4))
      render(<App />)

      fireEvent.click(screen.getByRole('button', { name: /group maker/i }))

      // Start deal: plays riffle sound and shows Dealing 0/4 · Skip
      fireEvent.click(screen.getByRole('button', { name: /shuffle & deal/i }))
      expect(screen.getByRole('button', { name: /dealing 0\/4 · skip/i })).toBeInTheDocument()
      expect(createOscillator).toHaveBeenCalled()

      // Advance through 2 card steps: Dealing 2/4 · Skip and deal sounds play
      createOscillator.mockClear()
      act(() => {
        vi.advanceTimersByTime(180 + 120)
      })
      expect(screen.getByRole('button', { name: /dealing 2\/4 · skip/i })).toBeInTheDocument()
      expect(createOscillator).toHaveBeenCalled()

      // Clicking Skip reveals remaining cards immediately and plays completion chime
      createOscillator.mockClear()
      fireEvent.click(screen.getByRole('button', { name: /dealing 2\/4 · skip/i }))
      expect(screen.queryByRole('button', { name: /skip/i })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /shuffle & deal/i })).toBeInTheDocument()
      for (const s of makeStudents(4)) {
        expect(screen.getByText(s.name)).toBeInTheDocument()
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
      for (const s of makeStudents(4)) {
        expect(screen.getByText(s.name)).toBeInTheDocument()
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

      await user.click(screen.getByRole('button', { name: /group maker/i }))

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
      await user.click(screen.getByRole('button', { name: /group maker/i }))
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

    await user.click(screen.getByRole('button', { name: /group maker/i }))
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
    await user.click(screen.getByRole('button', { name: /group maker/i }))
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

    await user.click(screen.getByRole('button', { name: /group maker/i }))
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

      await user.click(screen.getByRole('button', { name: /group maker/i }))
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

      await user.click(screen.getByRole('button', { name: /group maker/i }))
      const persistedCards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(within(persistedCards[0]).getByText('2')).toBeInTheDocument()
      expect(within(persistedCards[0]).getByText('LEAD')).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
