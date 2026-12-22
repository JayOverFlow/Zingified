import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { getLocalDateKey } from './model/classroom'
import { STORAGE_KEY } from './model/types'

describe('<App /> — Lesson Hooks Hub, Authoring Wizard, Theater & First Guesser', () => {
  it('authors a Clue Drop hook via the 3-step wizard, validates required fields, reorders clues, and persists Teacher-wide across Class switches and remount', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)

    // Create two Classes first so we can verify Hooks are Teacher-wide across Class switches
    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    await user.type(within(createDialog).getByLabelText(/class name/i), 'Period 1 Science')
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))

    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const manager = screen.getByRole('dialog', { name: /manage classes/i })
    await user.type(within(manager).getByLabelText(/new class name/i), 'Period 2 Math')
    await user.click(within(manager).getByRole('button', { name: /add class/i }))
    await user.click(within(manager).getByRole('button', { name: /done/i }))

    // Navigate to Lesson Hooks tool
    const dock = screen.getByRole('complementary', { name: /tool dock/i })
    await user.click(within(dock).getByRole('button', { name: /lesson hooks/i }))

    expect(
      within(screen.getByRole('banner')).getByRole('heading', { name: /lesson hooks/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/no hooks yet/i)).toBeInTheDocument()

    // Open 3-step authoring <dialog>
    await user.click(screen.getByRole('button', { name: /new hook/i }))
    const wizard = screen.getByRole('dialog', { name: /create lesson hook/i })

    // Step 1: aria-current="step" and focus moved to step heading
    const step1NavBtn = within(wizard).getByRole('button', { name: /1\. format/i })
    expect(step1NavBtn).toHaveAttribute('aria-current', 'step')
    expect(within(wizard).getByRole('heading', { name: /choose a hook format/i })).toHaveFocus()

    // Select Clue Drop, fill starter example, open custom Subject dropdown (+ Add Subject at top), add a custom Subject & verify it selects
    await user.click(within(wizard).getByRole('radio', { name: /clue drop/i }))
    await user.click(within(wizard).getByRole('button', { name: /fill starter example/i }))
    await user.click(within(wizard).getByRole('button', { name: /^subject$/i }))
    const subjectListbox = within(wizard).getByRole('listbox', { name: /^subject$/i })
    expect(within(subjectListbox).getByRole('button', { name: /add subject/i })).toBeInTheDocument()
    await user.click(within(subjectListbox).getByRole('button', { name: /add subject/i }))
    await user.type(within(subjectListbox).getByLabelText(/new subject name/i), 'Robotics')
    await user.click(within(subjectListbox).getByRole('button', { name: /^add$/i }))
    expect(within(wizard).getByRole('button', { name: /^subject$/i })).toHaveTextContent('Robotics')
    const labelInput = within(wizard).getByLabelText(/spoiler-free card label/i)
    await user.clear(labelInput)
    await user.type(labelInput, 'Monday Opener')

    // Advance to Step 2 -> focus moves to Step 2 heading & aria-current updates
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))
    expect(within(wizard).getByRole('button', { name: /2\. teaser content/i })).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(within(wizard).getByRole('heading', { name: /build teaser/i })).toHaveFocus()

    // Reorder clues with keyboard-accessible Move Up / Move Down buttons
    const clue1Input = within(wizard).getByRole('textbox', { name: /clue 1/i }) as HTMLInputElement
    const clue2Input = within(wizard).getByRole('textbox', { name: /clue 2/i }) as HTMLInputElement
    const originalFirst = clue1Input.value
    const originalSecond = clue2Input.value
    await user.click(within(wizard).getByRole('button', { name: /move clue 2 up/i }))
    expect((within(wizard).getByRole('textbox', { name: /clue 1/i }) as HTMLInputElement).value).toBe(
      originalSecond,
    )
    expect((within(wizard).getByRole('textbox', { name: /clue 2/i }) as HTMLInputElement).value).toBe(
      originalFirst,
    )

    // Advance to Step 3 -> focus moves to Step 3 heading
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))
    expect(within(wizard).getByRole('button', { name: /3\. secret reveal/i })).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(
      within(wizard).getByRole('heading', { name: /set the secret lesson reveal/i }),
    ).toHaveFocus()

    // Validate required Lesson Title
    const titleInput = within(wizard).getByLabelText(/secret lesson title/i)
    await user.clear(titleInput)
    await user.click(within(wizard).getByRole('button', { name: /save to library/i }))
    expect(within(wizard).getByRole('alert')).toHaveTextContent(/lesson title/i)

    await user.type(titleInput, 'Gravity & Orbits')
    const introInput = within(wizard).getByLabelText(/one-line lesson intro/i)
    await user.clear(introInput)
    await user.type(introInput, 'How invisible forces keep planets moving.')
    await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

    expect(screen.queryByRole('dialog', { name: /create lesson hook/i })).not.toBeInTheDocument()

    // Card displays custom Subject badge, step count, spoiler-free preview, and always-visible Lesson Title
    const card = screen.getByRole('article')
    expect(within(card).getByText('Robotics')).toBeInTheDocument()
    expect(within(card).getByText(/4 steps/i)).toBeInTheDocument()
    expect(within(card).getByText('Monday Opener')).toBeInTheDocument()
    expect(within(card).getByRole('heading', { name: 'Gravity & Orbits' })).toBeInTheDocument()
    expect(within(card).getByText(originalSecond)).toBeInTheDocument()

    // Deleting the custom Subject is non-destructive (existing Hook keeps "Robotics")
    await user.click(screen.getByRole('button', { name: /new hook/i }))
    const wizardForDel = screen.getByRole('dialog', { name: /create lesson hook/i })
    await user.click(within(wizardForDel).getByRole('button', { name: /^subject$/i }))
    await user.click(
      within(wizardForDel).getByRole('button', { name: /delete custom subject robotics/i }),
    )
    await user.click(within(wizardForDel).getByRole('button', { name: /close dialog/i }))
    expect(screen.getByText('Robotics')).toBeInTheDocument()

    // Switching Classes keeps the Hook available Teacher-wide
    await user.selectOptions(screen.getByLabelText(/active class/i), 'Period 1 Science')
    expect(screen.getByRole('heading', { name: 'Gravity & Orbits' })).toBeInTheDocument()

    // Persisted in localStorage and survives remount
    const raw = localStorage.getItem(STORAGE_KEY)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw!).hooks).toHaveLength(1)

    unmount()
    render(<App />)
    await user.click(
      within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
        name: /lesson hooks/i,
      }),
    )
    expect(screen.getByRole('heading', { name: 'Gravity & Orbits' })).toBeInTheDocument()
  })

  it('authors Emoji Rebus, Odd One Out, and Would You Rather hooks, filters by format & search, edits, duplicates, and two-step deletes', { timeout: 15000 }, async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
        name: /lesson hooks/i,
      }),
    )

    // 1. Author Emoji Rebus (curated bank + custom entry + All-at-once + hint)
    await user.click(screen.getByRole('button', { name: /create hook/i }))
    let wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
    await user.click(within(wizard).getByRole('radio', { name: /emoji rebus/i }))
    const label1 = within(wizard).getByLabelText(/spoiler-free card label/i)
    await user.clear(label1)
    await user.type(label1, 'Plant Fuel')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    // Clear starter emojis, pick from curated bank + custom tile
    for (let i = 0; i < 4; i++) {
      const removeBtns = within(wizard).getAllByRole('button', { name: /remove tile/i })
      await user.click(removeBtns[0])
    }
    await user.click(within(wizard).getByRole('button', { name: 'Add emoji ☀️' }))
    await user.click(within(wizard).getByRole('button', { name: 'Add emoji 💧' }))
    await user.type(within(wizard).getByLabelText(/custom emoji/i), '🌱')
    await user.click(within(wizard).getByRole('button', { name: /add tile/i }))
    await user.selectOptions(within(wizard).getByLabelText(/reveal pacing/i), 'all-at-once')
    await user.type(within(wizard).getByLabelText(/optional bonus hint/i), 'Green leaves do this!')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    const titleInput = within(wizard).getByLabelText(/secret lesson title/i)
    await user.clear(titleInput)
    await user.type(titleInput, 'Photosynthesis')
    await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

    // 2. Author Odd One Out (4 tiles + odd index + whyNote)
    await user.click(screen.getByRole('button', { name: /new hook/i }))
    wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
    await user.click(within(wizard).getByRole('radio', { name: /odd one out/i }))
    const label2 = within(wizard).getByLabelText(/spoiler-free card label/i)
    await user.clear(label2)
    await user.type(label2, 'Space Oddity')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    await user.click(within(wizard).getByRole('button', { name: /odd one out \(4 tiles\)/i }))
    const promptInput = within(wizard).getByLabelText(/prompt question/i)
    await user.clear(promptInput)
    await user.type(promptInput, 'Which one is not a rocky planet?')
    const options = ['Mercury', 'Venus', 'Jupiter', 'Mars']
    for (let i = 0; i < 4; i++) {
      const optInput = within(wizard).getByLabelText(new RegExp(`option ${String.fromCharCode(65 + i)}`, 'i'))
      await user.clear(optInput)
      await user.type(optInput, options[i])
    }
    const oddRadios = within(wizard).getAllByRole('radio', { name: /odd one/i })
    await user.click(oddRadios[2])
    const whyInput = within(wizard).getByLabelText(/connection note/i)
    await user.clear(whyInput)
    await user.type(whyInput, 'Jupiter is a gas giant!')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    const oddTitle = within(wizard).getByLabelText(/secret lesson title/i)
    await user.clear(oddTitle)
    await user.type(oddTitle, 'Inner vs Outer Planets')
    await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

    // 3. Author Would You Rather (2 choices)
    await user.click(screen.getByRole('button', { name: /new hook/i }))
    wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
    await user.click(within(wizard).getByRole('radio', { name: /odd one out/i }))
    const label3 = within(wizard).getByLabelText(/spoiler-free card label/i)
    await user.clear(label3)
    await user.type(label3, 'Habitat Vote')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    await user.click(within(wizard).getByRole('button', { name: /would you rather/i }))
    const wyrPrompt = within(wizard).getByLabelText(/prompt question/i)
    await user.clear(wyrPrompt)
    await user.type(wyrPrompt, 'Would you rather live...')
    await user.clear(within(wizard).getByLabelText(/option a/i))
    await user.type(within(wizard).getByLabelText(/option a/i), 'On Mars')
    await user.clear(within(wizard).getByLabelText(/option b/i))
    await user.type(within(wizard).getByLabelText(/option b/i), 'Under the Ocean')
    await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

    const wyrTitle = within(wizard).getByLabelText(/secret lesson title/i)
    await user.clear(wyrTitle)
    await user.type(wyrTitle, 'Extreme Habitats')
    await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

    // Format filter chips show counts
    const filterGroup = screen.getByRole('group', { name: /filter hooks by format/i })
    expect(within(filterGroup).getByRole('button', { name: /all \(3\)/i })).toBeInTheDocument()
    expect(within(filterGroup).getByRole('button', { name: /emoji rebus \(1\)/i })).toBeInTheDocument()
    expect(within(filterGroup).getByRole('button', { name: /clue drop \(0\)/i })).toBeInTheDocument()
    expect(within(filterGroup).getByRole('button', { name: /odd \/ wyr \(2\)/i })).toBeInTheDocument()

    // Filter by Emoji Rebus -> only Photosynthesis shows
    await user.click(within(filterGroup).getByRole('button', { name: /emoji rebus \(1\)/i }))
    expect(screen.getByRole('heading', { name: 'Photosynthesis' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Inner vs Outer Planets' })).not.toBeInTheDocument()

    // Back to All, search by text
    await user.click(within(filterGroup).getByRole('button', { name: /all \(3\)/i }))
    await user.type(screen.getByLabelText(/search hooks/i), 'Habitats')
    expect(screen.getByRole('heading', { name: 'Extreme Habitats' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Photosynthesis' })).not.toBeInTheDocument()
    await user.clear(screen.getByLabelText(/search hooks/i))

    // Duplicate Plant Fuel
    await user.click(screen.getByRole('button', { name: /duplicate plant fuel/i }))
    expect(within(filterGroup).getByRole('button', { name: /all \(4\)/i })).toBeInTheDocument()
    expect(screen.getByText('Plant Fuel (Copy)')).toBeInTheDocument()

    // Edit Plant Fuel (Copy) -> jumps to Step 2, update title on Step 3
    await user.click(screen.getByRole('button', { name: /edit plant fuel \(copy\)/i }))
    const editDialog = screen.getByRole('dialog', { name: /edit lesson hook/i })
    await user.click(within(editDialog).getByRole('button', { name: /3\. secret reveal/i }))
    const editTitle = within(editDialog).getByLabelText(/secret lesson title/i)
    await user.clear(editTitle)
    await user.type(editTitle, 'Plant Energy Lab')
    await user.click(within(editDialog).getByRole('button', { name: /save to library/i }))
    expect(screen.getByRole('heading', { name: 'Plant Energy Lab' })).toBeInTheDocument()

    // Two-step Delete with Cancel autofocused on both steps
    await user.click(screen.getByRole('button', { name: /delete plant fuel \(copy\)/i }))
    const delDialog = screen.getByRole('dialog', { name: /delete lesson hook/i })
    expect(within(delDialog).getByRole('button', { name: /^cancel$/i })).toHaveFocus()
    await user.click(within(delDialog).getByRole('button', { name: /continue/i }))
    expect(within(delDialog).getByRole('button', { name: /^cancel$/i })).toHaveFocus()
    await user.click(within(delDialog).getByRole('button', { name: /yes, delete permanently/i }))
    expect(screen.queryByRole('heading', { name: 'Plant Energy Lab' })).not.toBeInTheDocument()
  })

  it('plays Emoji Rebus, Odd One Out, and Would You Rather in Full-Stage Theater with Space, Back, Guess Beat, Reveal, Exit, and Mute', async () => {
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

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )

      // Save & Play Now with Emoji Rebus (4 starter emojis one-by-one + hint)
      await user.click(screen.getByRole('button', { name: /create hook/i }))
      const wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
      await user.click(within(wizard).getByRole('radio', { name: /emoji rebus/i }))
      await user.click(within(wizard).getByRole('button', { name: /fill starter example/i }))
      await user.click(within(wizard).getByRole('button', { name: /3\. secret reveal/i }))
      await user.click(within(wizard).getByRole('button', { name: /save & play now/i }))

      const theater = screen.getByRole('dialog', { name: /physics emoji teaser/i })
      expect(within(theater).queryByText(/skip to reveal/i)).not.toBeInTheDocument()

      // Step 1 shows first emoji and 3 hidden tiles
      expect(within(theater).getByRole('img', { name: /clue emoji 1/i })).toBeInTheDocument()
      expect(within(theater).getByLabelText('Hidden emoji 2')).toBeInTheDocument()

      // Variant A Reveal button skips remaining steps -> Snare Drumroll -> pure Lesson poster
      await user.click(within(theater).getByRole('button', { name: /^reveal$/i }))
      expect(within(theater).getByRole('status')).toHaveTextContent(/drumroll\.\.\./i)
      expect(
        await within(theater).findByRole(
          'heading',
          { name: 'Electricity & Circuits' },
          { timeout: 3000 },
        ),
      ).toBeInTheDocument()
      // Back after skipping returns to exact step skipped from (Step 1: hidden emoji 2)
      await user.click(within(theater).getByRole('button', { name: /^back$/i }))
      expect(within(theater).getByLabelText('Hidden emoji 2')).toBeInTheDocument()

      // Space advances through remaining emojis + bonus hint -> Guess Beat -> Drumroll -> Reveal
      await user.keyboard(' ')
      expect(within(theater).getByRole('img', { name: /clue emoji 2/i })).toBeInTheDocument()
      await user.keyboard(' ')
      await user.keyboard(' ')
      await user.keyboard(' ')
      expect(within(theater).getByText(/hint: break the loop/i)).toBeInTheDocument()

      // Back steps backward, Advance steps forward again
      await user.click(within(theater).getByRole('button', { name: /^back$/i }))
      expect(within(theater).queryByText(/hint: break the loop/i)).not.toBeInTheDocument()
      await user.click(within(theater).getByRole('button', { name: /next step/i }))
      expect(within(theater).getByText(/hint: break the loop/i)).toBeInTheDocument()

      // Next Space triggers "Guess the Lesson!" suspense beat
      await user.keyboard(' ')
      expect(within(theater).getByText(/guess the lesson!/i)).toBeInTheDocument()
      expect(within(theater).queryByRole('button', { name: /^reveal$/i })).not.toBeInTheDocument()

      // Next Space triggers Drumroll then Reveal with Lesson Title & fanfare
      const callsBeforeReveal = createOscillator.mock.calls.length
      await user.keyboard(' ')
      expect(
        await within(theater).findByRole(
          'heading',
          { name: 'Electricity & Circuits' },
          { timeout: 3000 },
        ),
      ).toBeInTheDocument()
      expect(createOscillator.mock.calls.length).toBeGreaterThan(callsBeforeReveal)

      // Exit Stage closes Theater
      await user.click(within(theater).getByRole('button', { name: /exit stage/i }))
      expect(screen.queryByRole('dialog', { name: /physics emoji teaser/i })).not.toBeInTheDocument()

      // Mute with M and play Odd One Out -> no Web Audio calls, click-to-eliminate works, Show Hook reveals Odd One & whyNote
      await user.keyboard('m')
      createOscillator.mockClear()

      await user.click(screen.getByRole('button', { name: /new hook/i }))
      const oddWiz = screen.getByRole('dialog', { name: /create lesson hook/i })
      await user.click(within(oddWiz).getByRole('radio', { name: /odd one out/i }))
      await user.click(within(oddWiz).getByRole('button', { name: /fill starter example/i }))
      await user.click(within(oddWiz).getByRole('button', { name: /3\. secret reveal/i }))
      await user.click(within(oddWiz).getByRole('button', { name: /save & play now/i }))

      const oddTheater = screen.getByRole('dialog', { name: /shape debate opener/i })
      const triangleTile = within(oddTheater).getByRole('button', { name: /triangle/i })
      await user.click(triangleTile)
      expect(triangleTile).toHaveAttribute('aria-pressed', 'true')

      // Advance via button (since focus was on Triangle tile) -> Guess Beat -> Drumroll -> Reveal
      await user.click(within(oddTheater).getByRole('button', { name: /guess the lesson!/i }))
      await user.click(within(oddTheater).getByRole('button', { name: /reveal lesson!/i }))
      expect(
        await within(oddTheater).findByRole(
          'heading',
          { name: 'Polygons & Curved Shapes' },
          { timeout: 3000 },
        ),
      ).toBeInTheDocument()
      // Hook elements are hidden on Reveal by default
      expect(within(oddTheater).queryByText(/^odd one$/i)).not.toBeInTheDocument()
      // Toggle Show Hook to reveal Odd One & whyNote in-place
      await user.click(within(oddTheater).getByRole('button', { name: /show hook/i }))
      expect(within(oddTheater).getByText(/^odd one$/i)).toBeInTheDocument()
      expect(
        within(oddTheater).getByText(/circle has zero straight sides/i),
      ).toBeInTheDocument()
      expect(createOscillator).not.toHaveBeenCalled()
      await user.click(within(oddTheater).getByRole('button', { name: /exit stage/i }))

      // Would You Rather 1-tap tally
      await user.click(screen.getByRole('button', { name: /new hook/i }))
      const wyrWiz = screen.getByRole('dialog', { name: /create lesson hook/i })
      await user.click(within(wyrWiz).getByRole('radio', { name: /odd one out/i }))
      await user.click(within(wyrWiz).getByRole('button', { name: /^next$/i }))
      await user.click(within(wyrWiz).getByRole('button', { name: /would you rather/i }))
      await user.click(within(wyrWiz).getByRole('button', { name: /3\. secret reveal/i }))
      const wyrTitle = within(wyrWiz).getByLabelText(/secret lesson title/i)
      await user.clear(wyrTitle)
      await user.type(wyrTitle, 'Debate Topic')
      await user.click(within(wyrWiz).getByRole('button', { name: /save & play now/i }))

      const wyrTheater = screen.getByRole('dialog')
      const optABtn = within(wyrTheater).getByRole('button', { name: /option a/i })
      await user.click(optABtn)
      await user.click(optABtn)
      expect(within(optABtn).getByText('2 hands')).toBeInTheDocument()
      await user.click(within(wyrTheater).getByRole('button', { name: /exit stage/i }))

      // Space on Hub (when no control is focused) opens Create Lesson Hook wizard
      ;(document.activeElement as HTMLElement | null)?.blur()
      await user.keyboard(' ')
      expect(screen.getByRole('dialog', { name: /create lesson hook/i })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('wires Reveal First Guesser strip to active Class Present + Late Students (hiding Absent live, no totals) and awards via shared Point pipeline', async () => {
    const showPopoverSpy = vi.fn()
    const origShowPopover = HTMLElement.prototype.showPopover
    HTMLElement.prototype.showPopover = showPopoverSpy

    const todayKey = getLocalDateKey()
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        classes: [
          {
            id: 'cls_1',
            name: 'Science 5A',
            students: [
              { id: 'stu_1', name: 'Amara Patel', avatar: 'glasses' },
              { id: 'stu_2', name: 'Noah Brooks', avatar: 'beanie' },
              { id: 'stu_3', name: 'Samir Haddad', avatar: 'cap' },
            ],
            attendanceByDate: {
              [todayKey]: {
                stu_2: 'late',
                stu_3: 'absent',
              },
            },
            pointAwards: [{ studentId: 'stu_1', amount: 5, at: '2026-12-15T00:00:00Z' }],
            toolSlots: {},
          },
        ],
        hooks: [
          {
            id: 'hook_1',
            format: 'clue-drop',
            subject: 'Science',
            teaserLabel: 'Quick Opener',
            lessonTitle: 'Water Cycle',
            revealSubtext: 'Evaporation and rain.',
            createdAt: '2026-12-15T00:00:00Z',
            timesPlayed: 0,
            clues: ['Starts with the Sun.', 'Falls as rain.'],
          },
        ],
        settings: { muted: false, lastSelectedClassId: 'cls_1', lastBackupAt: null },
      }),
    )

    try {
      const user = userEvent.setup()
      render(<App />)

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )

      await user.click(screen.getByRole('button', { name: /play hook/i }))
      const theater = screen.getByRole('dialog', { name: /quick opener/i })

      // Advance Clue 1 -> Clue 2 -> Guess Beat -> Drumroll -> Reveal
      await user.keyboard(' ')
      await user.keyboard(' ')
      await user.keyboard(' ')
      expect(
        await within(theater).findByRole('heading', { name: 'Water Cycle' }, { timeout: 3000 }),
      ).toBeInTheDocument()

      // Reveal stage is pure poster: NO Student names shown on stage
      expect(within(theater).queryByText(/amara patel/i)).not.toBeInTheDocument()
      expect(within(theater).queryByText(/noah brooks/i)).not.toBeInTheDocument()

      // Open fixed-size Award Points native <dialog>
      await user.click(within(theater).getByRole('button', { name: /award points/i }))
      const awardModal = within(theater).getByRole('dialog', { name: /award points/i })
      expect(awardModal.tagName).toBe('DIALOG')

      // Empty search renders ZERO Student names
      expect(within(awardModal).queryByText(/amara patel/i)).not.toBeInTheDocument()
      expect(within(awardModal).queryByText(/noah brooks/i)).not.toBeInTheDocument()
      expect(within(awardModal).queryByText(/samir haddad/i)).not.toBeInTheDocument()

      // Search "Noah" shows Late Student Noah Brooks (hiding Absent Samir & non-matching Amara, no Point totals)
      const searchInput = within(awardModal).getByLabelText(/search present students/i)
      await user.type(searchInput, 'Noah')
      expect(within(awardModal).getByText('Noah Brooks')).toBeInTheDocument()
      expect(within(awardModal).queryByText('Amara Patel')).not.toBeInTheDocument()
      expect(within(awardModal).queryByText('Samir Haddad')).not.toBeInTheDocument()
      expect(within(awardModal).queryByText('5')).not.toBeInTheDocument()

      // Award +2 directly -> clears search immediately & shows awarded chip
      await user.click(within(awardModal).getByRole('button', { name: /award \+2 to noah brooks/i }))
      expect((searchInput as HTMLInputElement).value).toBe('')
      expect(within(awardModal).getByText(/noah brooks \+2/i)).toBeInTheDocument()

      // Shared Point pipeline fires Celebration Toast & promotes top layer
      const toast = screen.getByRole('region', { name: /point notifications/i })
      expect(within(toast).getByText(/\+2 · noah brooks/i)).toBeInTheDocument()
      expect(showPopoverSpy).toHaveBeenCalled()

      // Undo on Celebration Toast removes the chip from Award Points and clears the badge count
      await user.click(within(toast).getByRole('button', { name: /undo/i }))
      expect(within(awardModal).queryByText(/noah brooks \+2/i)).not.toBeInTheDocument()
      expect(within(awardModal).getByText(/no awards yet this round/i)).toBeInTheDocument()

      // Re-award +2 so downstream Roster check still sees 2 pts
      await user.type(searchInput, 'Noah')
      await user.click(within(awardModal).getByRole('button', { name: /award \+2 to noah brooks/i }))
      expect(within(awardModal).getByText(/noah brooks \+2/i)).toBeInTheDocument()

      await user.click(within(awardModal).getByRole('button', { name: /^done$/i }))
      expect(within(theater).getByRole('button', { name: /award points 1/i })).toBeInTheDocument()
      await user.click(within(theater).getByRole('button', { name: /exit stage/i }))

      // Switch to Roster: Noah now has 2 Points; mark Noah Absent and verify Award Points hides Noah live
      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /roster & attendance/i,
        }),
      )
      const noahCard = screen
        .getByRole('button', { name: /noah brooks: late/i })
        .closest('[data-student-name]')!
      expect(within(noahCard as HTMLElement).getByText('2 pts')).toBeInTheDocument()
      // Cycle Noah from Late -> Absent
      await user.click(screen.getByRole('button', { name: /noah brooks: late/i }))

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )
      await user.click(screen.getByRole('button', { name: /play hook/i }))
      const theater2 = screen.getByRole('dialog', { name: /quick opener/i })
      await user.click(within(theater2).getByRole('button', { name: /^reveal$/i }))
      expect(
        await within(theater2).findByRole('heading', { name: 'Water Cycle' }, { timeout: 3000 }),
      ).toBeInTheDocument()
      await user.click(within(theater2).getByRole('button', { name: /award points/i }))
      const awardModal2 = within(theater2).getByRole('dialog', { name: /award points/i })
      await user.type(within(awardModal2).getByLabelText(/search present students/i), 'Noah')
      expect(within(awardModal2).queryByText('Noah Brooks')).not.toBeInTheDocument()
      expect(within(awardModal2).getByText(/no matching present student found/i)).toBeInTheDocument()
    } finally {
      HTMLElement.prototype.showPopover = origShowPopover
    }
  })
})
