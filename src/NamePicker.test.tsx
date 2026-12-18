import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './model/types'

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
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

async function setupClassWithStudents(
  user: ReturnType<typeof userEvent.setup>,
  className: string,
  studentNames: string[],
) {
  if (screen.queryByRole('button', { name: /create first class/i })) {
    await user.click(screen.getByRole('button', { name: /create first class/i }))
    const createDialog = screen.getByRole('dialog', { name: /create class/i })
    await user.type(within(createDialog).getByLabelText(/class name/i), className)
    await user.click(within(createDialog).getByRole('button', { name: /create class/i }))
  } else {
    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const managerDialog = screen.getByRole('dialog', { name: /manage classes/i })
    await user.type(within(managerDialog).getByLabelText(/new class name/i), className)
    await user.click(within(managerDialog).getByRole('button', { name: /add class/i }))
    await user.click(within(managerDialog).getByRole('button', { name: /done/i }))
  }

  await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
  for (const name of studentNames) {
    await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
    const addDialog = screen.getByRole('dialog', { name: /add student/i })
    await user.type(within(addDialog).getByLabelText(/student name/i), name)
    await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
  }
  await user.click(screen.getByRole('button', { name: /^classroom$/i }))
}

async function openNamePicker(user: ReturnType<typeof userEvent.setup>) {
  const dock = screen.getByRole('complementary', { name: /tool dock/i })
  await user.click(within(dock).getByRole('button', { name: /name picker/i }))
}

async function openSlotStage(user: ReturnType<typeof userEvent.setup>) {
  await openNamePicker(user)
  const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
  await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))
}

describe('<App /> — Name Picker Core Stage, Fairness Rules, Live Pool & Slot Machine', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens on the 6-Mode grid with plain copy, no Pacing labels, per-Class Set Default star, unboxed stage top bar, and navigates stage <-> grid', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    await openNamePicker(user)

    expect(
      screen.getByRole('heading', { name: /choose a name picker mode/i }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/pacing:/i)).not.toBeInTheDocument()

    const modes = [
      {
        name: 'Slot Machine',
        badge: 'Classic Suspense',
        description: 'Pull the lever and spin the reels to land on a Student.',
      },
      {
        name: 'Spin Wheel',
        badge: 'Everyone Visible',
        description: 'Spin the big wheel and see who the pointer lands on.',
      },
      {
        name: 'Mystery Card Flip',
        badge: 'Class Choice',
        description: 'Let the class pick a mystery card to reveal the chosen Student.',
      },
      {
        name: 'Gacha Capsule',
        badge: 'Toy Surprise',
        description: 'Turn the crank to drop a surprise capsule and pop it open.',
      },
      {
        name: 'Student Race',
        badge: 'Crowd Energy',
        description: 'Line up the class and watch everyone sprint to the finish line.',
      },
      {
        name: 'Claw Machine',
        badge: 'Tactile Drama',
        description: 'Drop the arcade claw into the pile to hoist up a Student.',
      },
    ]
    for (const mode of modes) {
      const card = screen.getByRole('heading', { name: mode.name }).closest('article')!
      expect(within(card).queryByText(/coming soon/i)).not.toBeInTheDocument()
      expect(within(card).queryByText(/pacing:/i)).not.toBeInTheDocument()
      expect(within(card).getByText(mode.badge)).toBeInTheDocument()
      expect(within(card).getByText(mode.description)).toBeInTheDocument()
      expect(within(card).getByRole('button', { name: /open stage/i })).toBeEnabled()
    }

    // Slot Machine is initially starred as default
    const slotDefaultBtn = screen.getByRole('button', {
      name: /set slot machine as default/i,
    })
    expect(slotDefaultBtn).toHaveAttribute('aria-pressed', 'true')

    // Set Default persists per Class in toolSlots.picker.defaultMode
    const wheelDefaultBtn = screen.getByRole('button', {
      name: /set spin wheel as default/i,
    })
    await user.click(wheelDefaultBtn)
    expect(wheelDefaultBtn).toHaveAttribute('aria-pressed', 'true')
    expect(slotDefaultBtn).toHaveAttribute('aria-pressed', 'false')

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].toolSlots.picker.defaultMode).toBe('wheel')
    expect(saved.classes[0].toolSlots.picker.defaultSkin).toBeUndefined()

    // Remount persists defaultMode for Period 2 — Math
    firstRender.unmount()
    render(<App />)
    await openNamePicker(user)
    expect(
      screen.getByRole('button', { name: /set spin wheel as default/i }),
    ).toHaveAttribute('aria-pressed', 'true')

    // Every Mode opens an unboxed stage with single-row top bar and returns via <- All 6 Modes
    for (const mode of modes) {
      const card = screen.getByRole('heading', { name: mode.name }).closest('article')!
      await user.click(within(card).getByRole('button', { name: /open stage/i }))

      const stage = screen.getByRole('region', { name: new RegExp(`${mode.name} stage`, 'i') })
      expect(stage).not.toHaveClass('border-[3px]', 'bg-white', 'shadow-[4px_4px_0_#111111]')
      expect(within(stage).queryByRole('heading', { name: mode.name })).not.toBeInTheDocument()
      expect(screen.queryByText(/pacing:/i)).not.toBeInTheDocument()

      const backBtn = screen.getByRole('button', { name: /all 6 modes/i })
      const topBar = backBtn.parentElement!.parentElement!
      const leftGroup = backBtn.parentElement!
      expect(within(leftGroup).getByRole('heading', { name: mode.name })).toBeInTheDocument()
      expect(within(leftGroup).getByText(mode.badge)).toBeInTheDocument()

      const defaultActionName = mode.name === 'Spin Wheel' ? /default mode for class/i : /^set default$/i
      expect(within(topBar).getByRole('button', { name: defaultActionName })).toBeInTheDocument()

      await user.click(backBtn)
      expect(
        screen.getByRole('heading', { name: /choose a name picker mode/i }),
      ).toBeInTheDocument()
    }
  }, 15_000)

  it('runs Slot Machine 3-row drum with decelerating roll, lever/Space trigger, dialog guard, sound + Mute, and reduced-motion fallback', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    const stage = screen.getByRole('region', { name: /slot machine stage/i })
    expect(within(stage).getByText('PREV')).toBeInTheDocument()
    expect(within(stage).getByText('PAYLINE')).toBeInTheDocument()
    expect(within(stage).getByText('NEXT')).toBeInTheDocument()
    expect(within(stage).getByRole('button', { name: /pull lever/i })).toBeInTheDocument()
    const leverBtn = within(stage).getByRole('button', { name: /pull slot machine lever/i })
    expect(leverBtn).toBeInTheDocument()
    expect(stage.querySelector('[data-lever-track="vertical"]')).toBeInTheDocument()
    const leverArm = stage.querySelector('[data-lever-arm="true"]') as HTMLElement
    expect(leverArm).toBeInTheDocument()
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'false')

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    // Open Manage Classes dialog -> Space must NOT spin behind an open <dialog>
    fireEvent.click(screen.getByRole('button', { name: /manage classes/i }))
    const managerDialog = screen.getByRole('dialog', { name: /manage classes/i })
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    expect(within(stage).queryByText(/rolling/i)).not.toBeInTheDocument()
    expect(createOscillator).not.toHaveBeenCalled()
    fireEvent.click(within(managerDialog).getByRole('button', { name: /done/i }))

    // Space triggers vertical 2.5D lever pull (straight down + rotateX foreshortening, no sideways rotate) & sound
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    expect(within(stage).getByText('ROLLING…')).toBeInTheDocument()
    expect(within(stage).getByRole('button', { name: /rolling drum/i })).toBeDisabled()
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'true')
    expect(leverArm.style.transform).toContain('translateY(')
    expect(leverArm.style.transform).toContain('rotateX(')
    expect(leverArm.style.transform).not.toMatch(/\brotate\(/i)
    expect(createOscillator).toHaveBeenCalled()

    // Lever springs back while decelerating roll continues mid-spin at 1000ms, completes shortly after 4s
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'false')
    expect(within(stage).getByText('ROLLING…')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(3500)
    })
    expect(within(stage).getByText('LOCKED!')).toBeInTheDocument()
    expect(within(stage).getByText('PICKED')).toBeInTheDocument()

    // Dismiss winner spotlight if open, mute sound, pull mechanical lever -> vertical pull & silent
    const callsBeforeMute = createOscillator.mock.calls.length
    if (screen.queryByRole('dialog')) {
      fireEvent.click(screen.getByRole('button', { name: /close/i }))
    }
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(leverBtn)
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'true')
    expect(leverArm.style.transform).toContain('translateY(')
    expect(leverArm.style.transform).toContain('rotateX(')
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'false')
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(within(stage).getByText('LOCKED!')).toBeInTheDocument()
  })

  it('uses static/instant Slot Machine reveal when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
    ])
    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    const stage = screen.getByRole('region', { name: /slot machine stage/i })
    const leverBtn = within(stage).getByRole('button', { name: /pull slot machine lever/i })
    await user.click(within(stage).getByRole('button', { name: /pull lever/i }))
    expect(leverBtn).toHaveAttribute('data-lever-pulled', 'false')

    // Instant fallback completes cleanly without multi-second reel timers
    expect(await within(stage).findByText('LOCKED!')).toBeInTheDocument()
    expect(within(stage).getByText('PICKED')).toBeInTheDocument()
  })

  it('opens Winner Spotlight <dialog> without Points totals, awards +2/+1 via shared pipeline with Undo +N, and supports Pick Next (Space)', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])

    // Give every Student 1 Point in Roster first so any picked winner has an existing Points total
    for (const stamp of screen.getAllByRole('button', { name: /award \+1 point/i })) {
      await user.click(stamp)
    }

    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spotlight = await screen.findByRole('dialog', { name: /selected student/i })

    // Oversized avatar + name without cumulative Points totals
    const winnerHeading = within(spotlight).getByRole('heading', { level: 3 })
    const winner1Name = winnerHeading.textContent!.trim()
    expect(['Maya Lin', 'Leo Patel', 'Amara Okafor']).toContain(winner1Name)
    expect(spotlight.querySelector('svg[width="84"]')).toBeInTheDocument()
    expect(within(spotlight).queryByText(/\b\d+\s*pts?\b/i)).not.toBeInTheDocument()

    // Award Nailed it +2 through shared Point-award pipeline
    const oscBeforeAward = createOscillator.mock.calls.length
    await user.click(within(spotlight).getByRole('button', { name: /nailed it/i }))
    expect(createOscillator.mock.calls.length).toBeGreaterThan(oscBeforeAward)
    expect(within(spotlight).getByText(/awarded \+2/i)).toBeInTheDocument()

    const toastRegion = screen.getByRole('region', { name: /point notifications/i })
    expect(within(toastRegion).getByText(`+2 · ${winner1Name}`)).toBeInTheDocument()

    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(4)
    expect(saved.classes[0].pointAwards[3].amount).toBe(2)

    // Pick Next via Space starts the next pick
    await user.keyboard(' ')
    const spotlight2 = await screen.findByRole('dialog', { name: /selected student/i })
    const winner2Name = within(spotlight2).getByRole('heading', { level: 3 }).textContent!.trim()
    expect(winner2Name).not.toBe(winner1Name)

    // Award Good try +1
    await user.click(within(spotlight2).getByRole('button', { name: /good try/i }))
    expect(within(spotlight2).getByText(/awarded \+1/i)).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: /point notifications/i })).getByText(
        `+1 · ${winner2Name}`,
      ),
    ).toBeInTheDocument()

    // Close Winner Spotlight and use header Undo +1 then Undo +2
    await user.click(within(spotlight2).getByRole('button', { name: /close winner spotlight/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const header = screen.getByRole('banner')
    await user.click(within(header).getByRole('button', { name: /undo \+1/i }))
    await user.click(within(header).getByRole('button', { name: /undo \+2/i }))

    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(3)
  })

  it('tracks live attendance, 1-click benching, return-to-pool, and Session Pick Log', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
      'Zoe Diaz',
    ])

    // Mark Leo Patel Late and Zoe Diaz Absent in Roster & Attendance
    await user.click(screen.getByRole('button', { name: /leo patel: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: late/i }))

    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })

    // Fairness switches default ON; Late stays in Up Next; Absent goes to Skipped
    expect(within(rail).getByRole('switch', { name: /no repeats/i })).toBeChecked()
    expect(within(rail).getByRole('switch', { name: /skip absent/i })).toBeChecked()
    expect(within(rail).getByRole('switch', { name: /skip.*counts/i })).toBeChecked()

    expect(within(rail).getByText(/up next · round 1 \(2\)/i)).toBeInTheDocument()
    expect(within(rail).getByRole('button', { name: /bench maya lin/i })).toBeInTheDocument()
    expect(within(rail).getByRole('button', { name: /bench leo patel/i })).toBeInTheDocument()
    expect(within(rail).getByLabelText(/late \(eligible\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/0 picked · 1 skipped/i)).toBeInTheDocument()
    await user.click(within(rail).getByRole('button', { name: /show all \(3\)/i }))
    expect(within(rail).getByText(/skipped \(1 absent · 0 benched\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/zoe diaz \(absent\)/i)).toBeInTheDocument()

    // 1-click benching and un-benching
    await user.click(within(rail).getByRole('button', { name: /bench leo patel/i }))
    expect(within(rail).getByText(/up next · round 1 \(1\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/skipped \(1 absent · 1 benched\)/i)).toBeInTheDocument()

    await user.click(within(rail).getByRole('button', { name: /un-bench leo patel/i }))
    expect(within(rail).getByText(/up next · round 1 \(2\)/i)).toBeInTheDocument()

    // Spin once, award +2, check Picked This Round & Session Pick Log
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spotlight1 = await screen.findByRole('dialog', { name: /selected student/i })
    const winner1 = within(spotlight1).getByRole('heading', { level: 3 }).textContent!.trim()
    await user.click(within(spotlight1).getByRole('button', { name: /nailed it/i }))
    await user.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    expect(within(rail).getByText(/up next · round 1 \(1\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/picked this round \(1\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/session pick log \(1\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/\+2 nailed it/i)).toBeInTheDocument()

    // Return picked Student to pool via ↺
    await user.click(
      within(rail).getByRole('button', { name: new RegExp(`return ${winner1} to pool`, 'i') }),
    )
    expect(within(rail).getByText(/up next · round 1 \(2\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/picked this round \(0\)/i)).toBeInTheDocument()

    // Live attendance sync: mark Zoe Diaz Present in Roster -> appears in Up Next
    const dock = screen.getByRole('complementary', { name: /tool dock/i })
    await user.click(within(dock).getByRole('button', { name: /roster & attendance/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: absent/i }))
    await openNamePicker(user)
    const slotCard2 = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard2).getByRole('button', { name: /open stage/i }))
    expect(screen.getByText(/up next · round 1 \(3\)/i)).toBeInTheDocument()
  }, 15_000)

  it('auto-wraps to Round N+1 when all eligible Students are picked, resets via New Round, and persists across remounts', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel'])
    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    expect(within(rail).queryByRole('button', { name: /show all/i })).not.toBeInTheDocument()

    // Pick both eligible Students -> completes Round 1
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spA = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(spA).getByRole('button', { name: /close winner spotlight/i }))

    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spB = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(spB).getByRole('button', { name: /close winner spotlight/i }))

    expect(within(rail).getByText(/up next · round 1 \(0\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/round complete/i)).toBeInTheDocument()

    // Next pick auto-wraps to Round 2
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spC = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(spC).getByRole('button', { name: /close winner spotlight/i }))

    expect(within(rail).getByText(/up next · round 2 \(1\)/i)).toBeInTheDocument()
    await user.click(within(rail).getByRole('button', { name: /show all \(2\)/i }))
    expect(within(rail).getByText(/picked this round \(1\)/i)).toBeInTheDocument()

    // Manual New Round resets to Round 3
    await user.click(within(rail).getByRole('button', { name: /new round/i }))
    expect(within(rail).getByText(/up next · round 3 \(2\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/picked this round \(0\)/i)).toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].toolSlots.picker.roundNumber).toBe(3)

    firstRender.unmount()
    render(<App />)
    await openNamePicker(user)
    const slotCard2 = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard2).getByRole('button', { name: /open stage/i }))
    expect(screen.getByText(/up next · round 3 \(2\)/i)).toBeInTheDocument()
  }, 15_000)

  it('obeys skipCountsAsPicked and Skip Absent fairness toggles', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel'])
    // Mark Leo Patel Absent
    await user.click(screen.getByRole('button', { name: /leo patel: present/i }))
    await user.click(screen.getByRole('button', { name: /leo patel: late/i }))

    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))
    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })

    // With skipCountsAsPicked ON: Skip marks Maya Lin picked
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const sp1 = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(sp1).getByRole('button', { name: /^skip/i }))
    expect(within(sp1).getByText(/skipped \(marked picked\)/i)).toBeInTheDocument()
    await user.click(within(sp1).getByRole('button', { name: /close winner spotlight/i }))
    expect(within(rail).getByText(/up next · round 1 \(0\)/i)).toBeInTheDocument()

    // Toggle skipCountsAsPicked OFF: Skip returns Student to remaining pool
    await user.click(within(rail).getByRole('switch', { name: /skip.*counts/i }))
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const sp2 = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(sp2).getByRole('button', { name: /^skip/i }))
    expect(within(sp2).getByText(/skipped \(returned to pool\)/i)).toBeInTheDocument()
    await user.click(within(sp2).getByRole('button', { name: /close winner spotlight/i }))
    expect(within(rail).getByText(/up next · round 2 \(1\)/i)).toBeInTheDocument()

    // Toggle Skip Absent OFF: Absent Leo Patel joins eligible pool
    await user.click(within(rail).getByRole('switch', { name: /skip absent/i }))
    expect(within(rail).getByText(/up next · round 2 \(2\)/i)).toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].toolSlots.picker).toMatchObject({
      skipAbsent: false,
      skipCountsAsPicked: false,
      roundNumber: 2,
    })
  })

  it('reverts the award when clicking Undo +2 inside the Winner Spotlight <dialog> header', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel'])
    await openNamePicker(user)
    const slotCard = screen.getByRole('heading', { name: 'Slot Machine' }).closest('article')!
    await user.click(within(slotCard).getByRole('button', { name: /open stage/i }))

    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spotlight = await screen.findByRole('dialog', { name: /selected student/i })

    expect(within(spotlight).queryByRole('button', { name: /undo \+/i })).not.toBeInTheDocument()

    await user.click(within(spotlight).getByRole('button', { name: /nailed it/i }))
    expect(within(spotlight).getByText(/awarded \+2/i)).toBeInTheDocument()

    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(1)

    const undoBtn = within(spotlight).getByRole('button', { name: /undo \+2/i })
    await user.click(undoBtn)

    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].pointAwards).toHaveLength(0)
    expect(within(spotlight).queryByRole('button', { name: /undo \+/i })).not.toBeInTheDocument()
  })

  it('supports Suspense Duration presets, fine slider/stepper (2s–10s), and clamps invalid stored values', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel'])
    await openSlotStage(user)

    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    expect(within(rail).queryByRole('button', { name: /show all/i })).not.toBeInTheDocument()

    // Defaults to Normal 4s
    const normalBtn = within(rail).getByRole('button', { name: 'Normal 4s' })
    expect(normalBtn).toHaveAttribute('aria-pressed', 'true')
    const slider = within(rail).getByRole('slider', {
      name: /suspense duration \(seconds\)/i,
    })
    expect(slider).toHaveValue('4')
    expect(within(rail).getByText('4s')).toBeInTheDocument()

    // Presets update active button, slider, and readout
    for (const preset of ['Fast 2s', 'Suspense 6s', 'Drama 9s']) {
      const btn = within(rail).getByRole('button', { name: preset })
      await user.click(btn)
      expect(btn).toHaveAttribute('aria-pressed', 'true')
      const expectedSec = preset.match(/(\d+)s/)![1]
      expect(slider).toHaveValue(expectedSec)
      expect(within(rail).getByText(`${expectedSec}s`)).toBeInTheDocument()
    }

    // Fine stepper clamps at 10s (max) and 2s (min)
    const incBtn = within(rail).getByRole('button', { name: /increase suspense duration/i })
    const decBtn = within(rail).getByRole('button', { name: /decrease suspense duration/i })

    await user.click(incBtn) // 9 -> 10
    expect(slider).toHaveValue('10')
    expect(within(rail).getByText('10s')).toBeInTheDocument()
    expect(incBtn).toBeDisabled()

    // Slider input adjusts directly
    fireEvent.change(slider, { target: { value: '3' } })
    expect(slider).toHaveValue('3')
    expect(within(rail).getByText('3s')).toBeInTheDocument()

    await user.click(decBtn) // 3 -> 2
    expect(slider).toHaveValue('2')
    expect(within(rail).getByText('2s')).toBeInTheDocument()
    expect(decBtn).toBeDisabled()
    expect(within(rail).getByRole('button', { name: 'Fast 2s' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Invalid persisted values in localStorage clamp to 2s–10s on load
    firstRender.unmount()
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    stored.classes[0].toolSlots.picker.suspenseDurationSec = 99
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))

    const secondRender = render(<App />)
    await openSlotStage(user)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('10')

    secondRender.unmount()
    stored.classes[0].toolSlots.picker.suspenseDurationSec = 0
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))

    render(<App />)
    await openSlotStage(user)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('2')
  }, 15_000)

  it('persists Suspense Duration per Class across Class switches and remounts', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel'])
    await setupClassWithStudents(user, 'Period 4 — History', ['Samir Khan', 'Nora Wu'])

    const classSelect = screen.getByLabelText(/active class/i)
    const period2Id = Array.from(classSelect.querySelectorAll('option')).find((o) =>
      o.textContent?.includes('Period 2'),
    )!.value
    const period4Id = Array.from(classSelect.querySelectorAll('option')).find((o) =>
      o.textContent?.includes('Period 4'),
    )!.value

    // Set Period 2 -> Drama 9s
    await user.selectOptions(classSelect, period2Id)
    await openSlotStage(user)
    await user.click(screen.getByRole('button', { name: 'Drama 9s' }))
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')

    // Switch to Period 4 -> defaults to 4s, set Fast 2s
    await user.selectOptions(screen.getByLabelText(/active class/i), period4Id)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('4')
    await user.click(screen.getByRole('button', { name: 'Fast 2s' }))
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('2')

    // Switch back to Period 2 -> retains 9s
    await user.selectOptions(screen.getByLabelText(/active class/i), period2Id)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')

    // Remount -> both Classes retain their persisted Suspense Duration
    firstRender.unmount()
    render(<App />)
    await openSlotStage(user)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')

    await user.selectOptions(screen.getByLabelText(/active class/i), period4Id)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('2')
  }, 15_000)

  it('scales Slot Machine roll completion by Suspense Duration and still reveals instantly under prefers-reduced-motion', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', ['Maya Lin', 'Leo Patel', 'Zoe Diaz'])
    await openSlotStage(user)

    const stage = screen.getByRole('region', { name: /slot machine stage/i })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    // Fast 2s: still running at 1950ms, completes shortly after 2s (by 2100ms) with ticks + clunk + reveal
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    const callsBeforeFast = createOscillator.mock.calls.length
    fireEvent.click(within(stage).getByRole('button', { name: /pull lever/i }))
    expect(within(stage).getByText('ROLLING…')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1950)
    })
    expect(within(stage).getByText('ROLLING…')).toBeInTheDocument()
    const callsMidFast = createOscillator.mock.calls.length
    expect(callsMidFast).toBeGreaterThan(callsBeforeFast)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(within(stage).getByText('LOCKED!')).toBeInTheDocument()
    expect(createOscillator.mock.calls.length).toBeGreaterThan(callsMidFast)
    const spotlight1 = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s: still running at 8950ms, completes shortly after 9s (by 9100ms)
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    const callsBeforeDrama = createOscillator.mock.calls.length
    fireEvent.click(within(stage).getByRole('button', { name: /pull lever/i }))

    act(() => {
      vi.advanceTimersByTime(8950)
    })
    expect(within(stage).getByText('ROLLING…')).toBeInTheDocument()
    const callsMidDrama = createOscillator.mock.calls.length
    expect(callsMidDrama).toBeGreaterThan(callsBeforeDrama)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(within(stage).getByText('LOCKED!')).toBeInTheDocument()
    expect(createOscillator.mock.calls.length).toBeGreaterThan(callsMidDrama)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()

    // With prefers-reduced-motion: true, Drama 9s still reveals instantaneously without lever pull
    vi.useRealTimers()
    firstRender.unmount()
    installReducedMotionMock(true)
    const user2 = userEvent.setup()
    render(<App />)

    await openSlotStage(user2)
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')
    await user2.click(screen.getByRole('button', { name: /pull lever/i }))
    expect(await screen.findByText('LOCKED!')).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 15_000)

  it('collapses Live Pool card to first 5 Up Next Students by default with summary counts and expands/collapses cleanly', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    const roster = [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
      'Zoe Diaz',
      'Samir Khan',
      'Nora Wu',
      'Eli Brooks',
      'Tessa Vance',
    ]
    await setupClassWithStudents(user, 'Period 5 — Biology', roster)
    await openSlotStage(user)

    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })

    // Collapsed by default: shows Up Next header count (8), first 5 Students only, compact summary, and Show all (8)
    expect(within(rail).getByText(/up next · round 1 \(8\)/i)).toBeInTheDocument()
    for (const name of roster.slice(0, 5)) {
      expect(
        within(rail).getByRole('button', { name: new RegExp(`bench ${name}`, 'i') }),
      ).toBeInTheDocument()
    }
    for (const name of roster.slice(5)) {
      expect(
        within(rail).queryByRole('button', { name: new RegExp(`bench ${name}`, 'i') }),
      ).not.toBeInTheDocument()
    }
    expect(within(rail).getByText(/0 picked · 0 skipped/i)).toBeInTheDocument()
    expect(within(rail).queryByText(/picked this round/i)).not.toBeInTheDocument()

    const showAllBtn = within(rail).getByRole('button', { name: /show all \(8\)/i })
    expect(showAllBtn).toHaveAttribute('aria-expanded', 'false')

    // Expand -> reveals all 8 Up Next Students + Picked This Round section
    await user.click(showAllBtn)
    const showLessBtn = within(rail).getByRole('button', { name: /show less/i })
    expect(showLessBtn).toHaveAttribute('aria-expanded', 'true')
    for (const name of roster) {
      expect(
        within(rail).getByRole('button', { name: new RegExp(`bench ${name}`, 'i') }),
      ).toBeInTheDocument()
    }
    expect(within(rail).getByText(/picked this round \(0\)/i)).toBeInTheDocument()

    // Bench Tessa Vance, then collapse -> back to 5-Student compact view with 0 picked · 1 skipped
    await user.click(within(rail).getByRole('button', { name: /bench tessa vance/i }))
    await user.click(within(rail).getByRole('button', { name: /show less/i }))

    expect(within(rail).getByText(/up next · round 1 \(7\)/i)).toBeInTheDocument()
    expect(
      within(rail).queryByRole('button', { name: /bench nora wu/i }),
    ).not.toBeInTheDocument()
    expect(within(rail).getByText(/0 picked · 1 skipped/i)).toBeInTheDocument()
    expect(within(rail).queryByText(/skipped \(0 absent/i)).not.toBeInTheDocument()

    // Pick 1 Student while collapsed -> summary updates to 1 picked · 1 skipped, still max 5 Up Next chips
    await user.click(screen.getByRole('button', { name: /pull lever/i }))
    const spotlight = await screen.findByRole('dialog', { name: /selected student/i })
    const winnerName = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    await user.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    expect(within(rail).getByText(/up next · round 1 \(6\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/1 picked · 1 skipped/i)).toBeInTheDocument()
    expect(within(rail).getAllByRole('button', { name: /^bench /i })).toHaveLength(5)

    // Expand -> full Picked This Round & Skipped sections with working 1-click return & un-bench
    await user.click(within(rail).getByRole('button', { name: /show all \(8\)/i }))
    expect(within(rail).getByText(/picked this round \(1\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/skipped \(0 absent · 1 benched\)/i)).toBeInTheDocument()
    expect(within(rail).getAllByRole('button', { name: /^bench /i })).toHaveLength(6)

    await user.click(
      within(rail).getByRole('button', { name: new RegExp(`return ${winnerName} to pool`, 'i') }),
    )
    await user.click(within(rail).getByRole('button', { name: /un-bench tessa vance/i }))
    expect(within(rail).getByText(/up next · round 1 \(8\)/i)).toBeInTheDocument()
    expect(within(rail).getByText(/picked this round \(0\)/i)).toBeInTheDocument()

    // Collapse again -> returns to compact 5-Student summary view
    await user.click(within(rail).getByRole('button', { name: /show less/i }))
    expect(within(rail).getAllByRole('button', { name: /^bench /i })).toHaveLength(5)
    expect(within(rail).getByText(/0 picked · 0 skipped/i)).toBeInTheDocument()
  }, 15_000)

  it('toggles Projector Focus from the header only on a Mode stage, hiding/restoring the right rail and Set Default while picking still works', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 2 — Math', [
      'Maya Lin',
      'Leo Patel',
      'Zoe Diaz',
    ])
    await openNamePicker(user)

    // 6-Mode grid view must NOT show Projector Focus in header
    expect(
      screen.queryByRole('button', { name: /projector focus/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /exit focus/i }),
    ).not.toBeInTheDocument()

    // Open Spin Wheel stage (not default, so stage top bar shows "Set Default")
    const wheelCard = screen.getByRole('heading', { name: 'Spin Wheel' }).closest('article')!
    await user.click(within(wheelCard).getByRole('button', { name: /open stage/i }))

    const header = screen.getByRole('banner')
    const focusBtn = within(header).getByRole('button', { name: /projector focus/i })
    expect(focusBtn).toHaveAttribute('aria-pressed', 'false')

    expect(
      screen.getByRole('complementary', { name: /live fairness pool and rules/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^set default$/i })).toBeInTheDocument()

    // Turn Projector Focus on
    await user.click(focusBtn)
    const exitBtn = within(header).getByRole('button', { name: /exit focus/i })
    expect(exitBtn).toHaveAttribute('aria-pressed', 'true')

    expect(
      screen.queryByRole('complementary', { name: /live fairness pool and rules/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^set default$/i }),
    ).not.toBeInTheDocument()

    // Navigation, Mode title, category badge, and centered stage remain visible & working
    expect(screen.getByRole('button', { name: /all 6 modes/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Spin Wheel' })).toBeInTheDocument()
    expect(screen.getByText('Everyone Visible')).toBeInTheDocument()
    const stage = screen.getByRole('region', { name: /spin wheel stage/i })
    expect(stage).toBeInTheDocument()

    // Picking still works in Projector Focus mode
    await user.click(within(stage).getByRole('button', { name: /spin wheel/i }))
    const spotlight = await screen.findByRole('dialog', { name: /selected student/i })
    await user.click(within(spotlight).getByRole('button', { name: /good try/i }))
    await user.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    // Click Exit Focus -> restores rail (with the recorded pick) and Set Default
    await user.click(exitBtn)
    const restoredFocusBtn = within(header).getByRole('button', {
      name: /projector focus/i,
    })
    expect(restoredFocusBtn).toHaveAttribute('aria-pressed', 'false')
    const restoredRail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    expect(restoredRail).toBeInTheDocument()
    expect(within(restoredRail).getByText(/session pick log \(1\)/i)).toBeInTheDocument()
    expect(within(restoredRail).getByText('+1 Good try')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^set default$/i })).toBeInTheDocument()

    // Returning to 6-Mode grid hides the Projector Focus toggle again
    await user.click(screen.getByRole('button', { name: /all 6 modes/i }))
    expect(
      screen.queryByRole('button', { name: /projector focus/i }),
    ).not.toBeInTheDocument()
  }, 15_000)
})
