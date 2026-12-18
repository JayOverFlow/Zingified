import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './model/types'

describe('<App /> — App Shell, Class Management, Manage Roster & Local Persistence', () => {
  it('boots with the collapsible rail, six Tool keys, first-run Class state, and global Mute (M)', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Header shows active Tool heading and 0/0 HERE when no Classes exist
    const header = screen.getByRole('banner')
    expect(within(header).getByRole('heading', { name: /roster & attendance/i })).toBeInTheDocument()
    expect(within(header).getByText('0/0 HERE')).toBeInTheDocument()

    // First-run state invites Teacher to create their first Class
    expect(screen.getByRole('button', { name: /create first class/i })).toBeInTheDocument()

    // Rail starts collapsed and can expand/collapse
    const dock = screen.getByRole('complementary', { name: /tool dock/i })
    expect(dock).toHaveClass('w-[84px]')
    await user.click(within(dock).getByRole('button', { name: /expand tool dock/i }))
    expect(dock).toHaveClass('w-56')
    await user.click(within(dock).getByRole('button', { name: /collapse tool dock/i }))
    expect(dock).toHaveClass('w-[84px]')

    // All six Tool keys exist and render their real interfaces (no Coming Soon placeholder)
    const tools = [
      'Roster & Attendance',
      'Name Picker',
      'Group Maker',
      'Timer',
      'Leaderboard',
      'Lesson Hooks',
    ]
    for (const toolName of tools) {
      expect(within(dock).getByRole('button', { name: new RegExp(toolName, 'i') })).toBeInTheDocument()
    }

    await user.click(within(dock).getByRole('button', { name: /timer/i }))
    expect(within(header).getByRole('heading', { name: /timer/i })).toBeInTheDocument()
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: /countdown stage/i })).toBeInTheDocument()

    await user.click(within(dock).getByRole('button', { name: /lesson hooks/i }))
    expect(within(header).getByRole('heading', { name: /lesson hooks/i })).toBeInTheDocument()
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument()

    // Mute toggles via rail button and via M key
    const muteBtn = within(dock).getByRole('button', { name: /mute/i })
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false')
    await user.click(muteBtn)
    expect(muteBtn).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('m')
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false')
    await user.keyboard('M')
    expect(muteBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('creates, switches, renames, and two-step permanently deletes Classes with Cancel autofocused', async () => {
    const user = userEvent.setup()
    render(<App />)

    // First-run Create First Class opens native <dialog>
    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    const nameInput = within(createDialog).getByLabelText(/class name/i)

    // Inline validation on empty submit
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))
    expect(within(createDialog).getByRole('alert')).toHaveTextContent(/enter a class name/i)

    // Typing 'm' inside input does NOT toggle Mute
    const muteBtn = screen.getByRole('button', { name: /mute/i })
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false')
    await user.type(nameInput, 'Math 101')
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false')

    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))
    expect(screen.queryByRole('dialog', { name: /create class/i })).not.toBeInTheDocument()

    // Class switcher appears in header and selects Math 101
    const classSelect = screen.getByLabelText(/active class/i) as HTMLSelectElement
    expect(
      within(classSelect).getByRole<HTMLOptionElement>('option', { name: 'Math 101' }).selected,
    ).toBe(true)

    // Open Manage Classes to create a second Class and rename the first
    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const managerDialog = screen.getByRole('dialog', { name: /manage classes/i })

    await user.type(within(managerDialog).getByLabelText(/new class name/i), 'Science 202')
    await user.click(within(managerDialog).getByRole('button', { name: /add class/i }))

    // Rename Math 101 -> Algebra 101
    await user.click(within(managerDialog).getByRole('button', { name: /rename math 101/i }))
    const renameInput = within(managerDialog).getByLabelText(/rename class/i)
    await user.clear(renameInput)
    await user.type(renameInput, 'Algebra 101')
    await user.click(within(managerDialog).getByRole('button', { name: /save name/i }))
    expect(within(managerDialog).getByText('Algebra 101')).toBeInTheDocument()

    // Trigger Delete on Science 202 -> opens destructive dialog autofocused on Cancel
    await user.click(within(managerDialog).getByRole('button', { name: /delete science 202/i }))
    const confirmDialog = screen.getByRole('dialog', { name: /delete class/i })
    const cancelBtn = within(confirmDialog).getByRole('button', { name: /^cancel$/i })
    expect(cancelBtn).toHaveFocus()

    // Two-step permanent delete keeps focus on Cancel on Step 2
    await user.click(within(confirmDialog).getByRole('button', { name: /continue/i }))
    expect(within(confirmDialog).getByRole('button', { name: /^cancel$/i })).toHaveFocus()
    expect(
      within(confirmDialog).getByText(/permanently delete science 202/i),
    ).toBeInTheDocument()
    await user.click(
      within(confirmDialog).getByRole('button', { name: /yes, delete permanently/i }),
    )
    expect(screen.queryByRole('dialog', { name: /delete class/i })).not.toBeInTheDocument()
    expect(within(managerDialog).queryByText('Science 202')).not.toBeInTheDocument()

    // Close Manage Classes dialog; Algebra 101 remains persisted with schemaVersion
    await user.click(within(managerDialog).getByRole('button', { name: /done/i }))
    expect(within(screen.getByLabelText(/active class/i)).getByRole('option', { name: 'Algebra 101' })).toBeInTheDocument()
  })

  it('adds, edits, and two-step permanently deletes Students in Manage Roster mode and updates X/Y HERE', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Create a Class first
    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    await user.type(within(createDialog).getByLabelText(/class name/i), 'Homeroom 5A')
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))

    const header = screen.getByRole('banner')
    expect(within(header).getByText('0/0 HERE')).toBeInTheDocument()

    // In Classroom mode, Add/Edit/Delete controls are hidden
    expect(screen.queryByRole('button', { name: /add student/i })).not.toBeInTheDocument()

    // Switch to Manage Roster mode
    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))

    // Add a Student with inline validation + avatar picker
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog = screen.getByRole('dialog', { name: /add student/i })
    expect(within(addDialog).getByText(/select avatar/i)).toBeInTheDocument()
    expect(within(addDialog).queryByText(/hand-drawn avatar/i)).not.toBeInTheDocument()
    expect(within(addDialog).queryByText('Beanie')).not.toBeInTheDocument()
    expect(within(addDialog).queryByText('Glasses')).not.toBeInTheDocument()
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
    expect(within(addDialog).getByRole('alert')).toHaveTextContent(/enter a student name/i)

    await user.type(within(addDialog).getByLabelText(/student name/i), 'Maya Lin')
    await user.click(within(addDialog).getByRole('button', { name: /glasses/i }))
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
    expect(screen.queryByRole('dialog', { name: /add student/i })).not.toBeInTheDocument()

    expect(screen.getByText('Maya Lin')).toBeInTheDocument()
    expect(within(header).getByText('1/1 HERE')).toBeInTheDocument()

    // Add second Student
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog2 = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(addDialog2).getByLabelText(/student name/i), 'Leo Park')
    await user.click(within(addDialog2).getByRole('button', { name: /cap/i }))
    await user.click(within(addDialog2).getByRole('button', { name: /add to roster/i }))
    expect(within(header).getByText('2/2 HERE')).toBeInTheDocument()

    // Edit Maya Lin -> Maya Chen
    await user.click(screen.getByRole('button', { name: /edit maya lin/i }))
    const editDialog = screen.getByRole('dialog', { name: /edit student/i })
    const studentNameInput = within(editDialog).getByLabelText(/student name/i)
    await user.clear(studentNameInput)
    await user.type(studentNameInput, 'Maya Chen')
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }))
    expect(screen.getByText('Maya Chen')).toBeInTheDocument()

    // Two-step permanently delete Leo Park inside native <dialog> autofocused on Cancel
    await user.click(screen.getByRole('button', { name: /edit leo park/i }))
    const editLeoDialog = screen.getByRole('dialog', { name: /edit student/i })
    await user.click(within(editLeoDialog).getByRole('button', { name: /delete student/i }))

    const deleteStudentDialog = screen.getByRole('dialog', { name: /delete student/i })
    expect(within(deleteStudentDialog).getByRole('button', { name: /^cancel$/i })).toHaveFocus()
    await user.click(within(deleteStudentDialog).getByRole('button', { name: /continue/i }))
    await user.click(
      within(deleteStudentDialog).getByRole('button', { name: /yes, delete permanently/i }),
    )

    expect(screen.queryByText('Leo Park')).not.toBeInTheDocument()
    expect(within(header).getByText('1/1 HERE')).toBeInTheDocument()

    // Switching back to Classroom mode hides Add/Edit controls
    await user.click(screen.getByRole('button', { name: /^classroom$/i }))
    expect(screen.queryByRole('button', { name: /add student/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit maya chen/i })).not.toBeInTheDocument()
    expect(screen.getByText('Maya Chen')).toBeInTheDocument()
  })

  it('rejects duplicate Student names on Add/Edit and bulk-adds via Paste Students with live preview', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    await user.type(within(createDialog).getByLabelText(/class name/i), 'Homeroom 5B')
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))

    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))

    // Add Maya Lin and Leo Park
    for (const name of ['Maya Lin', 'Leo Park']) {
      await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
      const addDialog = screen.getByRole('dialog', { name: /add student/i })
      await user.type(within(addDialog).getByLabelText(/student name/i), name)
      await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
    }

    // Adding case-insensitive duplicate fails inline
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const dupAddDialog = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(dupAddDialog).getByLabelText(/student name/i), '  maya   lin ')
    await user.click(within(dupAddDialog).getByRole('button', { name: /add to roster/i }))
    expect(within(dupAddDialog).getByRole('alert')).toHaveTextContent(/already in this class/i)
    await user.click(within(dupAddDialog).getByRole('button', { name: /cancel/i }))

    // Editing Leo Park to Maya Lin fails inline; casing-only edit on Maya Lin succeeds
    await user.click(screen.getByRole('button', { name: /edit leo park/i }))
    const editLeoDialog = screen.getByRole('dialog', { name: /edit student/i })
    const leoInput = within(editLeoDialog).getByLabelText(/student name/i)
    await user.clear(leoInput)
    await user.type(leoInput, 'MAYA LIN')
    await user.click(within(editLeoDialog).getByRole('button', { name: /save changes/i }))
    expect(within(editLeoDialog).getByRole('alert')).toHaveTextContent(/already in this class/i)
    await user.click(within(editLeoDialog).getByRole('button', { name: /cancel/i }))

    await user.click(screen.getByRole('button', { name: /edit maya lin/i }))
    const editMayaDialog = screen.getByRole('dialog', { name: /edit student/i })
    const mayaInput = within(editMayaDialog).getByLabelText(/student name/i)
    await user.clear(mayaInput)
    await user.type(mayaInput, 'maya lin')
    await user.click(within(editMayaDialog).getByRole('button', { name: /save changes/i }))
    expect(screen.queryByRole('dialog', { name: /edit student/i })).not.toBeInTheDocument()

    // Quick Paste Students: shows prompt, joins tabs, keeps commas, skips duplicates with preview
    await user.click(screen.getByRole('button', { name: /paste students/i }))
    const pasteDialog = screen.getByRole('dialog', { name: /paste students/i })
    expect(within(pasteDialog).getByText(/paste one student name per line/i)).toBeInTheDocument()
    expect(within(pasteDialog).getByRole('button', { name: /add students/i })).toBeDisabled()

    await user.type(
      within(pasteDialog).getByLabelText(/student names/i),
      'Maya Lin\nAria\tChen\nSmith, Alex\n\naria chen\nZoe Diaz',
    )
    expect(within(pasteDialog).getByText(/3 students ready to add/i)).toBeInTheDocument()
    expect(within(pasteDialog).getByText(/2 duplicate.*skipped/i)).toBeInTheDocument()
    await user.click(within(pasteDialog).getByRole('button', { name: /add 3 students/i }))
    expect(screen.queryByRole('dialog', { name: /paste students/i })).not.toBeInTheDocument()

    expect(screen.getByText('Aria Chen')).toBeInTheDocument()
    expect(screen.getByText('Smith, Alex')).toBeInTheDocument()
    expect(screen.getByText('Zoe Diaz')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('5/5 HERE')).toBeInTheDocument()
  })

  it('persists across remounts, syncs on storage events, switches Classes cleanly, and warns on quota failure', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    // Create Class A with 1 Student, Class B with 0 Students, and mute sound
    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    await user.type(within(createDialog).getByLabelText(/class name/i), 'Class A')
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))

    await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(addDialog).getByLabelText(/student name/i), 'Sam Rivera')
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))

    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const manager = screen.getByRole('dialog', { name: /manage classes/i })
    await user.type(within(manager).getByLabelText(/new class name/i), 'Class B')
    await user.click(within(manager).getByRole('button', { name: /add class/i }))
    await user.click(within(manager).getByRole('button', { name: /done/i }))

    // Class B is active with 0/0 HERE; switching to Class A shows Sam Rivera and 1/1 HERE
    const switcher = screen.getByLabelText(/active class/i)
    await user.selectOptions(switcher, within(switcher).getByRole('option', { name: 'Class A' }))
    expect(screen.getByText('Sam Rivera')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('1/1 HERE')).toBeInTheDocument()

    await user.keyboard('m')
    expect(screen.getByRole('button', { name: /unmute sound effects/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Verify stored document carries schemaVersion and reload restores it
    const savedRaw = localStorage.getItem(STORAGE_KEY)
    expect(savedRaw).toBeTruthy()
    expect(JSON.parse(savedRaw!).schemaVersion).toBe(1)

    firstRender.unmount()
    render(<App />)

    expect(screen.getByText('Sam Rivera')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('1/1 HERE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /unmute sound effects/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Cross-tab storage event reloads state from another tab
    const remoteDoc = JSON.stringify({
      schemaVersion: 1,
      classes: [
        {
          id: 'cls_remote',
          name: 'Remote Tab Class',
          students: [{ id: 'stu_remote', name: 'Nora Vance', avatar: 'stars' }],
          attendanceByDate: {},
          pointAwards: [],
          toolSlots: {},
        },
      ],
      hooks: [],
      settings: { muted: false, lastSelectedClassId: 'cls_remote', lastBackupAt: null },
    })
    fireEvent(
      window,
      new StorageEvent('storage', {
        key: STORAGE_KEY,
        newValue: remoteDoc,
      }),
    )

    expect(screen.getByText('Nora Vance')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByText('1/1 HERE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mute sound effects/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    // Quota failure boundary shows blocking alert
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      })
    try {
      await user.keyboard('m')
      expect(screen.getByRole('alert')).toHaveTextContent(/storage is full/i)
    } finally {
      setItemSpy.mockRestore()
    }
  })
})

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

describe('<App /> — Shared Point-Award Pipeline, Celebration Toast & Roster +1 / Undo', () => {
  it('awards +1 from a Student card, updates tabular Points badge, persists pointAwards, and shows Celebration Toast', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Room 204', ['Maya Lin', 'Leo Park'])

    expect(screen.getAllByText('0 pts')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))

    expect(screen.getByText('1 pts')).toBeInTheDocument()
    expect(screen.getByText('0 pts')).toBeInTheDocument()

    const toast = screen.getByRole('region', { name: /point notifications/i })
    expect(within(toast).getByText('+1 · Maya Lin')).toBeInTheDocument()
    expect(within(toast).getByRole('button', { name: /^undo$/i })).toBeInTheDocument()
    expect(within(toast).getByRole('button', { name: /close/i })).toBeInTheDocument()
    expect(within(toast).queryByText(/pts/i)).not.toBeInTheDocument()
    expect(within(toast).queryByText(/#1/)).not.toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(1)
    expect(saved.classes[0].pointAwards[0]).toMatchObject({
      amount: 1,
      studentId: saved.classes[0].students[0].id,
    })
    expect(typeof saved.classes[0].pointAwards[0].at).toBe('string')

    firstRender.unmount()
    render(<App />)

    expect(screen.getByText('1 pts')).toBeInTheDocument()
  })

  it('plays Web Audio chimes on +1 and silences them when global Mute is active', async () => {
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
    const AudioContextStub = vi.fn(() => ({
      currentTime: 0,
      state: 'running',
      destination: {},
      resume: vi.fn().mockResolvedValue(undefined),
      createOscillator,
      createGain,
    }))
    vi.stubGlobal('AudioContext', AudioContextStub)

    try {
      const user = userEvent.setup()
      render(<App />)
      await setupClassWithStudents(user, 'Room 204', ['Maya Lin'])

      // Unmuted +1 triggers Web Audio chime
      await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
      expect(AudioContextStub).toHaveBeenCalledTimes(1)
      expect(createOscillator).toHaveBeenCalledTimes(2)

      // Mute via M key silences subsequent +1 chimes while still awarding Points
      await user.keyboard('m')
      createOscillator.mockClear()
      await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
      expect(createOscillator).not.toHaveBeenCalled()
      expect(screen.getByText('2 pts')).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('closes Celebration Toast on Close, auto-dismisses on timer, and promotes to top layer above overlays', async () => {
    const showPopover = vi.fn()
    const origShowPopover = HTMLElement.prototype.showPopover
    HTMLElement.prototype.showPopover = showPopover
    try {
      const user = userEvent.setup()
      render(<App />)
      await setupClassWithStudents(user, 'Room 204', ['Maya Lin', 'Leo Park'])

      await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
      const toast = screen.getByRole('region', { name: /point notifications/i })
      expect(toast).toHaveAttribute('popover', 'manual')
      expect(toast).toHaveClass('fixed', 'right-5', 'bottom-5', 'z-[100]')
      expect(showPopover).toHaveBeenCalledTimes(1)

      // Clicking Close dismisses immediately
      await user.click(within(toast).getByRole('button', { name: /close/i }))
      expect(
        screen.queryByRole('region', { name: /point notifications/i }),
      ).not.toBeInTheDocument()

      // Auto-dismisses after 4000ms, and a second award resets the timer
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        fireEvent.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
        act(() => {
          vi.advanceTimersByTime(3000)
        })
        expect(
          screen.getByRole('region', { name: /point notifications/i }),
        ).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: /award \+1 point to leo park/i }))
        expect(
          within(screen.getByRole('region', { name: /point notifications/i })).getByText(
            '+1 · Leo Park',
          ),
        ).toBeInTheDocument()

        act(() => {
          vi.advanceTimersByTime(2000)
        })
        expect(
          screen.getByRole('region', { name: /point notifications/i }),
        ).toBeInTheDocument()

        act(() => {
          vi.advanceTimersByTime(2500)
        })
        expect(
          screen.queryByRole('region', { name: /point notifications/i }),
        ).not.toBeInTheDocument()
      } finally {
        vi.useRealTimers()
      }
    } finally {
      HTMLElement.prototype.showPopover = origShowPopover
    }
  })

  it('undoes the latest Point award via Toast Undo and Roster header Undo +1 and persists', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Room 204', ['Maya Lin', 'Leo Park'])
    const header = screen.getByRole('banner')

    // Undo +1 is hidden before any Points are awarded
    expect(within(header).queryByRole('button', { name: /undo \+1/i })).not.toBeInTheDocument()

    // Award Maya Lin then Leo Park
    await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
    await user.click(screen.getByRole('button', { name: /award \+1 point to leo park/i }))

    expect(screen.getAllByText('1 pts')).toHaveLength(2)
    expect(within(header).getByRole('button', { name: /^undo \+1$/i })).toBeInTheDocument()

    // Toast Undo removes Leo Park's latest award and closes the toast
    const toast = screen.getByRole('region', { name: /point notifications/i })
    await user.click(within(toast).getByRole('button', { name: /^undo$/i }))
    expect(
      screen.queryByRole('region', { name: /point notifications/i }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('1 pts')).toBeInTheDocument()
    expect(screen.getByText('0 pts')).toBeInTheDocument()

    // Header Undo +1 removes Maya Lin's award and hides Undo +1 when empty
    await user.click(within(header).getByRole('button', { name: /^undo \+1$/i }))
    expect(screen.getAllByText('0 pts')).toHaveLength(2)
    expect(within(header).queryByRole('button', { name: /undo \+1/i })).not.toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(0)

    // Verify Undo persists across remount
    await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
    await user.click(within(header).getByRole('button', { name: /^undo \+1$/i }))
    firstRender.unmount()
    render(<App />)

    expect(screen.getAllByText('0 pts')).toHaveLength(2)
    expect(
      within(screen.getByRole('banner')).queryByRole('button', { name: /undo \+1/i }),
    ).not.toBeInTheDocument()
  })
})
