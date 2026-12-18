import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { getLocalDateKey } from './model/classroom'
import { STORAGE_KEY } from './model/types'

async function setupClassWithStudents(
  user: ReturnType<typeof userEvent.setup>,
  className: string,
  studentNames: string[],
) {
  await user.click(screen.getByRole('button', { name: /create first class/i }))
  const createDialog = screen.getByRole('dialog', { name: /create class/i })
  await user.type(within(createDialog).getByLabelText(/class name/i), className)
  await user.click(within(createDialog).getByRole('button', { name: /create class/i }))

  await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
  for (const name of studentNames) {
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(addDialog).getByLabelText(/student name/i), name)
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
  }
  await user.click(screen.getByRole('button', { name: /^classroom$/i }))
}

describe('<App /> — Roster & Attendance Tracking, Views, Filters & Roll Call', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 14, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('tracks attendance exceptions per Class and date in Grid mode, updates counts, resets via All Present, and persists', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Room 101', ['Maya Lin', 'Leo Park', 'Zoe Diaz'])

    const header = screen.getByRole('banner')
    const summaryCard = screen.getByRole('region', { name: /attendance summary/i })
    expect(within(header).getByText('3/3 HERE')).toBeInTheDocument()
    expect(within(summaryCard).getByText('3 Present')).toBeInTheDocument()
    expect(within(summaryCard).getByText('0 Late')).toBeInTheDocument()
    expect(within(summaryCard).getByText('0 Absent')).toBeInTheDocument()

    // Grid tap cycles Present -> Late -> Absent -> Present
    await user.click(screen.getByRole('button', { name: /maya lin: present/i }))
    expect(within(header).getByText('3/3 HERE')).toBeInTheDocument()
    expect(within(summaryCard).getByText('2 Present')).toBeInTheDocument()
    expect(within(summaryCard).getByText('1 Late')).toBeInTheDocument()

    const today = getLocalDateKey()
    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    const mayaId = saved.classes[0].students[0].id
    expect(saved.classes[0].attendanceByDate[today]).toEqual({ [mayaId]: 'late' })

    // Late -> Absent
    await user.click(screen.getByRole('button', { name: /maya lin: late/i }))
    expect(within(header).getByText('2/3 HERE')).toBeInTheDocument()
    expect(within(summaryCard).getByText('1 Absent')).toBeInTheDocument()
    const mayaCard = screen.getByRole('button', { name: /maya lin: absent/i }).closest('[data-status]')
    expect(mayaCard).toHaveClass('bg-absent-hatch')

    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].attendanceByDate[today]).toEqual({ [mayaId]: 'absent' })

    // Absent -> Present (clears exception)
    await user.click(screen.getByRole('button', { name: /maya lin: absent/i }))
    expect(within(header).getByText('3/3 HERE')).toBeInTheDocument()
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].attendanceByDate[today]).toBeUndefined()

    // Mark Leo Park Absent and Maya Lin Late, preserve older date, verify remount persistence
    await user.click(screen.getByRole('button', { name: /maya lin: present/i }))
    await user.click(screen.getByRole('button', { name: /leo park: present/i }))
    await user.click(screen.getByRole('button', { name: /leo park: late/i }))
    expect(within(header).getByText('2/3 HERE')).toBeInTheDocument()

    // Seed an older date entry to confirm All Present only clears today
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    saved.classes[0].attendanceByDate['2025-01-15'] = { [mayaId]: 'absent' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))

    firstRender.unmount()
    render(<App />)

    expect(within(screen.getByRole('banner')).getByText('2/3 HERE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /leo park: absent/i })).toBeInTheDocument()

    // All Present resets today while keeping historical dates
    await user.click(screen.getByRole('button', { name: /all present/i }))
    expect(within(screen.getByRole('banner')).getByText('3/3 HERE')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: /attendance summary/i })).getByText('3 Present')).toBeInTheDocument()

    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].attendanceByDate[today]).toBeUndefined()
    expect(saved.classes[0].attendanceByDate['2025-01-15']).toEqual({ [mayaId]: 'absent' })
  })

  it('supports Absentees-only mode across Grid and Rows views while counting Present + Late in X/Y HERE', async () => {
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Room 101', ['Maya Lin', 'Leo Park', 'Zoe Diaz'])

    const header = screen.getByRole('banner')
    const summaryCard = screen.getByRole('region', { name: /attendance summary/i })

    // Mark Maya Lin Late before enabling Absentees-only
    await user.click(screen.getByRole('button', { name: /maya lin: present/i }))
    expect(within(summaryCard).getByText('1 Late')).toBeInTheDocument()
    expect(within(header).getByText('3/3 HERE')).toBeInTheDocument()

    // Toggle Absentees-only ON: Late chip hides, X/Y HERE still counts Present + Late
    const absenteesSwitch = screen.getByRole('switch', { name: /absentees-only/i })
    expect(absenteesSwitch).not.toBeChecked()
    await user.click(absenteesSwitch)
    expect(absenteesSwitch).toBeChecked()

    expect(within(summaryCard).queryByText(/late/i)).not.toBeInTheDocument()
    expect(within(summaryCard).getByText('3 Present')).toBeInTheDocument()
    expect(
      within(summaryCard).getByText(
        (_, el) => el?.tagName === 'P' && /3\/3\s*Here/i.test(el.textContent ?? ''),
      ),
    ).toBeInTheDocument()
    expect(within(header).getByText('3/3 HERE')).toBeInTheDocument()

    // Grid tap in Absentees-only cycles Present <-> Absent (skips Late)
    await user.click(screen.getByRole('button', { name: /leo park: present/i }))
    expect(screen.getByRole('button', { name: /leo park: absent/i })).toBeInTheDocument()
    expect(within(header).getByText('2/3 HERE')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /leo park: absent/i }))
    expect(screen.getByRole('button', { name: /leo park: present/i })).toBeInTheDocument()

    // Switch to Rows view: only Present and Absent pills while Absentees-only is ON
    await user.click(screen.getByRole('button', { name: /rows view/i }))
    const leoRow = screen.getByRole('group', { name: /attendance for leo park/i })
    expect(within(leoRow).getByRole('button', { name: /present/i })).toBeInTheDocument()
    expect(within(leoRow).queryByRole('button', { name: /late/i })).not.toBeInTheDocument()
    expect(within(leoRow).getByRole('button', { name: /absent/i })).toBeInTheDocument()

    await user.click(within(leoRow).getByRole('button', { name: /absent/i }))
    expect(within(leoRow).getByRole('button', { name: /absent/i })).toHaveAttribute('aria-pressed', 'true')
    expect(within(header).getByText('2/3 HERE')).toBeInTheDocument()

    // Turn Absentees-only OFF: Late pill returns in Rows and Late count returns in summary
    await user.click(absenteesSwitch)
    expect(within(summaryCard).getByText('1 Late')).toBeInTheDocument()
    const zoeRow = screen.getByRole('group', { name: /attendance for zoe diaz/i })
    await user.click(within(zoeRow).getByRole('button', { name: /late/i }))
    expect(within(zoeRow).getByRole('button', { name: /late/i })).toHaveAttribute('aria-pressed', 'true')
    expect(within(summaryCard).getByText('2 Late')).toBeInTheDocument()
    expect(within(header).getByText('2/3 HERE')).toBeInTheDocument()

    // Award +1 from Rows view via shared Point pipeline
    await user.click(screen.getByRole('button', { name: /award \+1 point to zoe diaz/i }))
    expect(screen.getByText('1 pts')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: /point notifications/i })).getByText('+1 · Zoe Diaz')).toBeInTheDocument()

    // Manage Roster in Rows view hides attendance pills and +1 controls
    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
    expect(screen.queryByRole('group', { name: /attendance for zoe diaz/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /award \+1 point/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /edit zoe diaz/i })).toBeInTheDocument()
  })

  it('filters by search and status, sorts by A-Z / Exceptions First / Most Points, and persists per-Class toolSlots', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Class A', ['Zoe Diaz', 'Maya Lin', 'Leo Park'])

    // Add Class B with its own student so we can verify per-Class slot isolation
    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const manager = screen.getByRole('dialog', { name: /manage classes/i })
    await user.type(within(manager).getByLabelText(/new class name/i), 'Class B')
    await user.click(within(manager).getByRole('button', { name: /add class/i }))
    await user.click(within(manager).getByRole('button', { name: /done/i }))

    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(addDialog).getByLabelText(/student name/i), 'Sam Vance')
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
    await user.click(screen.getByRole('button', { name: /^classroom$/i }))

    // Switch back to Class A
    const switcher = screen.getByLabelText(/active class/i)
    await user.selectOptions(switcher, within(switcher).getByRole('option', { name: 'Class A' }))

    // Default sort A-Z: Leo Park, Maya Lin, Zoe Diaz
    const roster = screen.getByRole('region', { name: /^roster$/i })
    const getDisplayedNames = () =>
      Array.from(roster.querySelectorAll('[data-student-name]')).map((el) =>
        el.getAttribute('data-student-name'),
      )
    expect(getDisplayedNames()).toEqual(['Leo Park', 'Maya Lin', 'Zoe Diaz'])

    // Award 2 pts to Zoe Diaz and 1 pt to Maya Lin
    await user.click(screen.getByRole('button', { name: /award \+1 point to zoe diaz/i }))
    await user.click(screen.getByRole('button', { name: /award \+1 point to zoe diaz/i }))
    await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))

    // Mark Leo Park Late, Maya Lin Absent
    await user.click(screen.getByRole('button', { name: /leo park: present/i }))
    await user.click(screen.getByRole('button', { name: /maya lin: present/i }))
    await user.click(screen.getByRole('button', { name: /maya lin: late/i }))

    // Sort: Most Points -> Zoe Diaz (2), Maya Lin (1), Leo Park (0)
    const sortSelect = screen.getByLabelText(/sort students/i)
    await user.selectOptions(sortSelect, 'points')
    expect(getDisplayedNames()).toEqual(['Zoe Diaz', 'Maya Lin', 'Leo Park'])

    // Sort: Least Points -> Leo Park (0), Maya Lin (1), Zoe Diaz (2)
    await user.selectOptions(sortSelect, 'points-asc')
    expect(getDisplayedNames()).toEqual(['Leo Park', 'Maya Lin', 'Zoe Diaz'])

    // Sort: Exceptions First -> Maya Lin (absent), Leo Park (late), Zoe Diaz (present)
    await user.selectOptions(sortSelect, 'status')
    expect(getDisplayedNames()).toEqual(['Maya Lin', 'Leo Park', 'Zoe Diaz'])

    // Filter pills: Out/Late (2) shows Maya Lin + Leo Park; Present (1) shows Zoe Diaz
    const filterGroup = screen.getByRole('group', { name: /filter roster/i })
    await user.click(within(filterGroup).getByRole('button', { name: /out\/late \(2\)/i }))
    expect(getDisplayedNames()).toEqual(['Maya Lin', 'Leo Park'])

    await user.click(within(filterGroup).getByRole('button', { name: /present \(1\)/i }))
    expect(getDisplayedNames()).toEqual(['Zoe Diaz'])

    await user.click(within(filterGroup).getByRole('button', { name: /all \(3\)/i }))
    expect(getDisplayedNames()).toEqual(['Maya Lin', 'Leo Park', 'Zoe Diaz'])

    // Search "Find Student…"
    const searchInput = screen.getByPlaceholderText('Find Student…')
    await user.type(searchInput, 'leo')
    expect(getDisplayedNames()).toEqual(['Leo Park'])
    await user.clear(searchInput)
    await user.type(searchInput, 'nobody')
    expect(screen.getByText(/no students match this search or filter/i)).toBeInTheDocument()
    await user.clear(searchInput)

    // Set Class A preferences: Rows + Absentees-only + Exceptions First
    await user.click(screen.getByRole('button', { name: /rows view/i }))
    await user.click(screen.getByRole('switch', { name: /absentees-only/i }))
    expect(within(filterGroup).getByRole('button', { name: /absent \(1\)/i })).toBeInTheDocument()

    // Switch to Class B: defaults remain Grid, Absentees-only OFF, A-Z
    await user.selectOptions(switcher, within(switcher).getByRole('option', { name: 'Class B' }))
    expect(screen.getByRole('button', { name: /grid view/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('switch', { name: /absentees-only/i })).not.toBeChecked()
    expect((screen.getByLabelText(/sort students/i) as HTMLSelectElement).value).toBe('name')

    // Switch back to Class A and remount: slot preferences persist in localStorage
    await user.selectOptions(switcher, within(switcher).getByRole('option', { name: 'Class A' }))
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].toolSlots.roster).toEqual({
      viewMode: 'rows',
      absenteesOnly: true,
      hidePoints: false,
      sort: 'status',
    })

    firstRender.unmount()
    render(<App />)

    expect(screen.getByRole('button', { name: /rows view/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('switch', { name: /absentees-only/i })).toBeChecked()
    expect((screen.getByLabelText(/sort students/i) as HTMLSelectElement).value).toBe('status')
  })

  it('runs Roll Call <dialog> flashcard flow with Space, Previous, +1 Point pipeline, Absentees-only, and end summary', async () => {
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2', ['Maya Lin', 'Leo Park', 'Zoe Diaz'])

    // Launch Roll Call (always alphabetical A-Z: Leo Park -> Maya Lin -> Zoe Diaz)
    await user.click(screen.getByRole('button', { name: /roll call/i }))
    const dialog = screen.getByRole('dialog', { name: /roll call/i })

    expect(within(dialog).getByText('Student 1 of 3')).toBeInTheDocument()
    expect(within(dialog).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(within(dialog).getByText('Leo Park')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /previous/i })).toBeDisabled()

    // Space marks Present (autofocused) and advances to Maya Lin
    await user.keyboard(' ')
    expect(within(dialog).getByText('Student 2 of 3')).toBeInTheDocument()
    expect(within(dialog).getByText('Maya Lin')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /previous/i })).toBeEnabled()

    // Award +1 Point inside Roll Call via shared Point pipeline
    await user.click(within(dialog).getByRole('button', { name: /\+1 point/i }))
    expect(within(dialog).getByText('1 pts')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: /point notifications/i })).getByText('+1 · Maya Lin'),
    ).toBeInTheDocument()

    // Mark Maya Lin Late, then step back with Previous and change to Absent
    await user.click(within(dialog).getByRole('button', { name: /^late$/i }))
    expect(within(dialog).getByText('Student 3 of 3')).toBeInTheDocument()
    expect(within(dialog).getByText('Zoe Diaz')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /previous/i }))
    expect(within(dialog).getByText('Maya Lin')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: /^absent$/i }))

    // Mark Zoe Diaz Late to finish Roll Call -> end summary
    expect(within(dialog).getByText('Zoe Diaz')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: /^late$/i }))

    expect(within(dialog).getByText(/roll call complete!/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/2\/3 Here · 1 Late · 1 Absent/i)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /back to board/i }))
    expect(screen.queryByRole('dialog', { name: /roll call/i })).not.toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('2/3 HERE')).toBeInTheDocument()

    // Space on focused Absent button activates Absent instead of hijacking to Present
    await user.click(screen.getByRole('button', { name: /roll call/i }))
    const focusDialog = screen.getByRole('dialog', { name: /roll call/i })
    within(focusDialog).getByRole('button', { name: /^absent$/i }).focus()
    await user.keyboard(' ')
    expect(within(focusDialog).getByText('Student 2 of 3')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('1/3 HERE')).toBeInTheDocument()

    // Enable Absentees-only and reopen Roll Call: Late is hidden in both card and summary
    await user.click(within(focusDialog).getByRole('button', { name: /close dialog/i }))
    await user.click(screen.getByRole('switch', { name: /absentees-only/i }))
    await user.click(screen.getByRole('button', { name: /roll call/i }))
    const absDialog = screen.getByRole('dialog', { name: /roll call/i })
    expect(within(absDialog).queryByRole('button', { name: /^late$/i })).not.toBeInTheDocument()

    await user.keyboard(' ')
    await user.click(within(absDialog).getByRole('button', { name: /^absent$/i }))
    await user.keyboard(' ')
    expect(within(absDialog).getByText(/roll call complete!/i)).toBeInTheDocument()
    expect(within(absDialog).getByText(/2\/3 Here · 1 Absent/i)).toBeInTheDocument()
    expect(within(absDialog).queryByText(/late/i)).not.toBeInTheDocument()
  })

  it('toggles Hide Points per Class, hides totals while keeping +1 buttons, hides Point sorts with A-Z fallback, and restores saved sort', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Class A', ['Leo Park', 'Zoe Diaz'])

    // Award 1 pt to Zoe Diaz and sort by Most Points
    await user.click(screen.getByRole('button', { name: /award \+1 point to zoe diaz/i }))
    const sortSelect = screen.getByLabelText(/sort students/i) as HTMLSelectElement
    await user.selectOptions(sortSelect, 'points')

    const roster = screen.getByRole('region', { name: /^roster$/i })
    const getDisplayedNames = () =>
      Array.from(roster.querySelectorAll('[data-student-name]')).map((el) =>
        el.getAttribute('data-student-name'),
      )
    expect(getDisplayedNames()).toEqual(['Zoe Diaz', 'Leo Park'])
    expect(within(roster).getByText('1 pts')).toBeInTheDocument()

    // Toggle Hide Points ON
    const hidePointsSwitch = screen.getByRole('switch', { name: /hide points/i })
    expect(hidePointsSwitch).not.toBeChecked()
    await user.click(hidePointsSwitch)
    expect(hidePointsSwitch).toBeChecked()

    // Grid hides totals, keeps +1, hides Point sorts, and falls back to A-Z
    expect(within(roster).queryByText(/\d+ pts/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /award \+1 point to zoe diaz/i })).toBeInTheDocument()
    expect(within(sortSelect).queryByRole('option', { name: /most points/i })).not.toBeInTheDocument()
    expect(within(sortSelect).queryByRole('option', { name: /least points/i })).not.toBeInTheDocument()
    expect(sortSelect.value).toBe('name')
    expect(getDisplayedNames()).toEqual(['Leo Park', 'Zoe Diaz'])

    // Rows view + Manage Roster Rows hide totals while keeping +1 in Classroom mode
    await user.click(screen.getByRole('button', { name: /rows view/i }))
    expect(within(roster).queryByText(/\d+ pts/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /award \+1 point to leo park/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
    expect(within(roster).queryByText(/\d+ pts/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^classroom$/i }))

    // Roll Call hides totals and keeps +1 Point button
    await user.click(screen.getByRole('button', { name: /roll call/i }))
    const rollDialog = screen.getByRole('dialog', { name: /roll call/i })
    expect(within(rollDialog).queryByText(/\d+ pts/i)).not.toBeInTheDocument()
    await user.click(within(rollDialog).getByRole('button', { name: /\+1 point/i }))
    expect(within(rollDialog).queryByText(/\d+ pts/i)).not.toBeInTheDocument()
    await user.click(within(rollDialog).getByRole('button', { name: /close dialog/i }))

    // Persists across remounts and turning Hide Points OFF restores saved Most Points sort
    firstRender.unmount()
    render(<App />)

    expect(screen.getByRole('switch', { name: /hide points/i })).toBeChecked()
    await user.click(screen.getByRole('switch', { name: /hide points/i }))
    expect((screen.getByLabelText(/sort students/i) as HTMLSelectElement).value).toBe('points')
    expect(within(screen.getByRole('region', { name: /^roster$/i })).getAllByText('1 pts')).toHaveLength(2)
  })
})
