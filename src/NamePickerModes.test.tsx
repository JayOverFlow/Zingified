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

async function openModeStage(
  user: ReturnType<typeof userEvent.setup>,
  modeName: string,
) {
  const dock = screen.getByRole('complementary', { name: /tool dock/i })
  await user.click(within(dock).getByRole('button', { name: /name picker/i }))
  const card = screen.getByRole('heading', { name: modeName }).closest('article')!
  await user.click(within(card).getByRole('button', { name: /open stage/i }))
  return screen.getByRole('region', { name: new RegExp(`${modeName} stage`, 'i') })
}

function seedClassWithStudents(
  students: Student[],
  options?: { absentIds?: string[]; lateIds?: string[] },
) {
  const today = new Date()
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const attendanceDay: Record<string, 'late' | 'absent'> = {}
  for (const id of options?.absentIds ?? []) attendanceDay[id] = 'absent'
  for (const id of options?.lateIds ?? []) attendanceDay[id] = 'late'

  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [
      {
        id: 'cls-wheel-large',
        name: 'Period 5 — Biology',
        students,
        attendanceByDate: Object.keys(attendanceDay).length > 0 ? { [dateKey]: attendanceDay } : {},
        pointAwards: [],
        toolSlots: {},
      },
    ],
    hooks: [],
    settings: {
      muted: false,
      lastSelectedClassId: 'cls-wheel-large',
      lastBackupAt: null,
    },
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
}

describe('<App /> — Name Picker Remaining Five Modes (#20)', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('Spin Wheel renders unpicked eligible Students, spins with ticks/Mute, removes picked winner from wheel, and supports reduced motion', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
      'Zoe Diaz',
    ])

    // Mark Leo Patel Late (stays eligible) and Zoe Diaz Absent (excluded)
    await user.click(screen.getByRole('button', { name: /leo patel: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: late/i }))

    const stage = await openModeStage(user, 'Spin Wheel')
    const wheelImg = within(stage).getByRole('img', {
      name: /spin wheel showing 3/i,
    })
    expect(within(wheelImg).getByText('Maya')).toBeInTheDocument()
    expect(within(wheelImg).getByText('Leo')).toBeInTheDocument()
    expect(within(wheelImg).getByText('Amara')).toBeInTheDocument()
    expect(within(wheelImg).queryByText('Zoe')).not.toBeInTheDocument()

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    // Trigger via Space
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    expect(within(stage).getByRole('button', { name: /spinning wheel/i })).toBeDisabled()

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(createOscillator).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    const spotlight = screen.getByRole('dialog', { name: /selected student/i })
    const winner1 = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    expect(['Maya Lin', 'Leo Patel', 'Amara Okafor']).toContain(winner1)
    fireEvent.click(within(spotlight).getByRole('button', { name: /good try/i }))
    fireEvent.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    // Wheel now shows 2 remaining unpicked Students
    expect(
      within(stage).getByRole('img', { name: /spin wheel showing 2/i }),
    ).toBeInTheDocument()

    // Mute and spin via Spin Wheel button -> silent
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(within(stage).getByRole('button', { name: /spin wheel/i }))
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).classes[0].pointAwards).toHaveLength(1)
  }, 15_000)

  it('Spin Wheel reveals instantaneously when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Maya Lin', 'Leo Patel'])
    const stage = await openModeStage(user, 'Spin Wheel')

    await user.click(within(stage).getByRole('button', { name: /spin wheel/i }))
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('Spin Wheel renders >14 remaining eligible Students without truncation, shows fixed-width Under Pointer marquee, and removes picked Students', async () => {
    installAudioMock()
    installReducedMotionMock(false)
    const students: Student[] = [
      ...Array.from({ length: 18 }, (_, i) => ({
        id: `stu-${i + 1}`,
        name: `Alex${String(i + 1).padStart(2, '0')} Chen`,
        avatar: 'beanie' as const,
      })),
      { id: 'stu-19', name: 'Late19 Rivera', avatar: 'glasses' as const },
      { id: 'stu-20', name: 'Absent20 Kim', avatar: 'stars' as const },
    ]
    seedClassWithStudents(students, { lateIds: ['stu-19'], absentIds: ['stu-20'] })

    const user = userEvent.setup()
    render(<App />)

    const stage = await openModeStage(user, 'Spin Wheel')
    const wheelImg = within(stage).getByRole('img', {
      name: /spin wheel showing 19 unpicked students/i,
    })
    expect(within(wheelImg).getByText('Alex01')).toBeInTheDocument()
    expect(within(wheelImg).getByText('Alex15')).toBeInTheDocument()
    expect(within(wheelImg).getByText('Alex18')).toBeInTheDocument()
    expect(within(wheelImg).getByText('Late19')).toBeInTheDocument()
    expect(within(wheelImg).queryByText('Absent20')).not.toBeInTheDocument()

    // Fixed-width "Under Pointer" marquee stays fixed width before and during spin
    const pointerLabel = within(stage).getByText('Under Pointer')
    const marquee = pointerLabel.closest('div')!
    expect(marquee.className).toMatch(/\bw-\[\d+px\]/)
    expect(within(stage).getByText('#1/19')).toBeInTheDocument()

    // Toggling Skip Absent off includes the absent Student (20 total)
    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    const skipAbsentSwitch = within(rail).getByRole('switch', { name: /skip absent/i })
    await user.click(skipAbsentSwitch)
    const wheelImg20 = within(stage).getByRole('img', {
      name: /spin wheel showing 20 unpicked students/i,
    })
    expect(within(wheelImg20).getByText('Absent20')).toBeInTheDocument()
    await user.click(skipAbsentSwitch)

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    fireEvent.click(within(stage).getByRole('button', { name: /spin wheel/i }))
    expect(within(stage).getByText('Spinning')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4500)
    })

    const spotlight = screen.getByRole('dialog', { name: /selected student/i })
    const pickedName = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    fireEvent.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    const wheelAfter = within(stage).getByRole('img', {
      name: /spin wheel showing 18 unpicked students/i,
    })
    expect(within(wheelAfter).queryByText(pickedName.split(' ')[0])).not.toBeInTheDocument()
  }, 15_000)

  it('Spin Wheel scales spin duration by Class suspenseDurationSec (Fast 2s vs Drama 9s) and respects Mute and reduced motion', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    seedClassWithStudents([
      { id: 'stu-1', name: 'Maya Lin', avatar: 'beanie' },
      { id: 'stu-2', name: 'Leo Patel', avatar: 'glasses' },
      { id: 'stu-3', name: 'Amara Okafor', avatar: 'curly' },
    ])

    const user = userEvent.setup()
    const firstRender = render(<App />)
    const stage = await openModeStage(user, 'Spin Wheel')

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    // Fast 2s: still spinning at 1000ms, completes by 2100ms
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /spin wheel/i }))
    expect(within(stage).getByRole('button', { name: /spinning wheel/i })).toBeDisabled()

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(within(stage).getByRole('button', { name: /spinning wheel/i })).toBeDisabled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()
    expect(createOscillator).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    const spotlight1 = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s (muted): still spinning at 4500ms, completes by 9100ms with no new audio
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /spin wheel/i }))

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(within(stage).getByRole('button', { name: /spinning wheel/i })).toBeDisabled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4600)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()

    // With prefers-reduced-motion: true, Drama 9s still reveals instantaneously
    vi.useRealTimers()
    firstRender.unmount()
    installReducedMotionMock(true)
    const user2 = userEvent.setup()
    render(<App />)

    const stage2 = await openModeStage(user2, 'Spin Wheel')
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')
    await user2.click(within(stage2).getByRole('button', { name: /spin wheel/i }))
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('Mystery Card Flip renders Arcade Foil cards with "Pick a card", disables Space, supports Shuffle, 2-step focus modal (Choose Other Card / Reveal Card), duration-scaled suspense, and Mute', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    const stage = await openModeStage(user, 'Mystery Card Flip')

    // Single "Pick a card" prompt, no "Tap to flip", no "Zing"/"Admit"/"ZNG-", no auto-pick CTA
    expect(within(stage).getByText(/^pick a card$/i)).toBeInTheDocument()
    expect(within(stage).queryByText(/tap to flip/i)).not.toBeInTheDocument()
    expect(within(stage).queryByText(/zing|admit|zng-/i)).not.toBeInTheDocument()
    expect(
      within(stage).queryByRole('button', { name: /shuffle & flip/i }),
    ).not.toBeInTheDocument()

    for (let n = 1; n <= 6; n++) {
      expect(
        within(stage).getByRole('button', { name: new RegExp(`mystery card #?${n}`, 'i') }),
      ).toBeInTheDocument()
    }

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    // Pressing Space does nothing on Mystery Card Flip
    const callsBeforeSpace = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeSpace)
    expect(
      within(stage).queryByRole('button', { name: /reveal card/i }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Optional standalone Shuffle shuffles without picking a winner
    fireEvent.click(within(stage).getByRole('button', { name: /^shuffle$/i }))
    expect(within(stage).getByRole('button', { name: /shuffling/i })).toBeDisabled()
    act(() => {
      vi.advanceTimersByTime(650)
    })
    expect(within(stage).getByRole('button', { name: /^shuffle$/i })).toBeEnabled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Step 1 -> Step 2: Pick card #4 -> native <dialog> focus modal opens with Reveal Card & Choose Other Card
    fireEvent.click(within(stage).getByRole('button', { name: /mystery card #?4/i }))
    const focusModal = within(stage).getByRole('dialog', { name: /card #4/i })
    expect(focusModal.tagName).toBe('DIALOG')
    expect(focusModal.className).toMatch(/bg-black\/45/)
    const revealBtn = within(focusModal).getByRole('button', { name: /reveal card/i })
    const chooseOtherBtn = within(focusModal).getByRole('button', { name: /choose other card/i })
    expect(revealBtn.className).toMatch(/rounded-md/)
    expect(revealBtn.className).toMatch(/border-2/)
    expect(chooseOtherBtn.className).toMatch(/rounded-md/)
    expect(chooseOtherBtn.className).toMatch(/border-2/)
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Esc (native dialog cancel) returns focused card to table
    fireEvent(focusModal, new Event('cancel', { cancelable: true }))
    expect(within(stage).queryByRole('dialog', { name: /card #4/i })).not.toBeInTheDocument()

    // Choose Other Card button also returns card to table
    fireEvent.click(within(stage).getByRole('button', { name: /mystery card #?4/i }))
    const focusModalReopened = within(stage).getByRole('dialog', { name: /card #4/i })
    fireEvent.click(within(focusModalReopened).getByRole('button', { name: /choose other card/i }))
    expect(within(stage).queryByRole('dialog', { name: /card #4/i })).not.toBeInTheDocument()

    // Pick card #1 under Fast 2s suspense duration -> blocks Esc during revealing, flips & opens spotlight by 2100ms
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /mystery card #?1/i }))
    const focusModal1 = within(stage).getByRole('dialog', { name: /card #1/i })
    fireEvent.click(within(focusModal1).getByRole('button', { name: /reveal card/i }))

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    fireEvent(focusModal1, new Event('cancel', { cancelable: true }))
    expect(within(stage).getByRole('dialog', { name: /card #1/i })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()
    expect(createOscillator).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(within(stage).getByText(/card #1 winner/i)).toBeInTheDocument()
    const spotlight1 = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(spotlight1).getByRole('button', { name: /nailed it/i }))
    fireEvent.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s + Mute -> still building up at 4500ms, flips by 9100ms with zero new audio
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /mystery card #?3/i }))
    const focusModal3 = within(stage).getByRole('dialog', { name: /card #3/i })
    fireEvent.click(within(focusModal3).getByRole('button', { name: /reveal card/i }))

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4600)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(within(stage).getByText(/card #3 winner/i)).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 15_000)

  it('Mystery Card Flip reveals chosen card #2 instantaneously on Reveal Card when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Maya Lin', 'Leo Patel'])
    const stage = await openModeStage(user, 'Mystery Card Flip')

    await user.click(within(stage).getByRole('button', { name: /mystery card #?2/i }))
    const focusModal = within(stage).getByRole('dialog', { name: /card #2/i })
    await user.click(within(focusModal).getByRole('button', { name: /reveal card/i }))

    expect(await within(stage).findByText(/card #2 winner/i)).toBeInTheDocument()
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('Gacha Capsule tumbles dome capsules (no Student avatars), drops capsule down chute, shakes and cracks open with burst before Winner Spotlight, with Space trigger and Mute', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    const stage = await openModeStage(user, 'Gacha Capsule')

    // Glass dome holds decorative capsules only — zero Student avatars or names
    const dome = stage.querySelector('[data-gacha-dome="true"]') as HTMLElement
    expect(dome).not.toBeNull()
    const domeCapsules = Array.from(
      dome.querySelectorAll('[data-gacha-dome-capsule="true"]'),
    ) as HTMLElement[]
    expect(domeCapsules.length).toBeGreaterThanOrEqual(6)
    expect(dome.querySelectorAll('svg')).toHaveLength(0)
    expect(within(dome).queryByText(/maya|leo|amara/i)).not.toBeInTheDocument()
    const initialDomeTransforms = domeCapsules.map((el) => el.style.transform)

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })

    fireEvent.click(within(stage).getByRole('button', { name: /^turn crank$/i }))
    expect(within(stage).getByRole('button', { name: /turn gacha crank/i })).toBeDisabled()
    expect(within(stage).getByText(/tumbling capsules/i)).toBeInTheDocument()
    expect(createOscillator).toHaveBeenCalled()

    // Dome capsules visibly tumble while crank rotates
    act(() => {
      vi.advanceTimersByTime(160)
    })
    const tumblingDomeTransforms = domeCapsules.map((el) => el.style.transform)
    expect(tumblingDomeTransforms).not.toEqual(initialDomeTransforms)

    // Chute drop phase (~44%..68% of 4000ms default)
    act(() => {
      vi.advanceTimersByTime(1700)
    })
    expect(within(stage).getByText(/dropping down chute/i)).toBeInTheDocument()
    expect(stage.querySelector('[data-gacha-chute-capsule="true"]')).not.toBeNull()

    // Shake phase (~68%..86% of 4000ms default)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(within(stage).getByText(/cracking open/i)).toBeInTheDocument()

    // Crack-open with burst reveals winning Student BEFORE Winner Spotlight opens (~86%..100%)
    act(() => {
      vi.advanceTimersByTime(650)
    })
    expect(stage.querySelector('[data-gacha-burst="true"]')).not.toBeNull()
    expect(within(stage).getByText(/capsule opened/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Winner Spotlight opens after the crack-open beat completes at 4000ms
    act(() => {
      vi.advanceTimersByTime(600)
    })
    const spotlight = screen.getByRole('dialog', { name: /selected student/i })
    const winnerName = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    expect(within(stage).getByText(winnerName)).toBeInTheDocument()
    fireEvent.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    // Mute and trigger via Space -> silent and completes full 4s cycle
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    act(() => {
      vi.advanceTimersByTime(4100)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 15_000)

  it('Gacha Capsule scales crank-to-crack-open timeline proportionally to Suspense Duration (2s–10s)', async () => {
    installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    const stage = await openModeStage(user, 'Gacha Capsule')

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })

    // Fast 2s: still running at 1000ms, completes by 2050ms
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /turn gacha crank/i }))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1100)
    })
    const spotlight1 = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s: still running at 4500ms, completes by 9050ms
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /turn gacha crank/i }))
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(4600)
    })
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 15_000)

  it('Gacha Capsule opens capsule instantaneously when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Maya Lin', 'Leo Patel'])
    const stage = await openModeStage(user, 'Gacha Capsule')

    await user.click(within(stage).getByRole('button', { name: /turn gacha crank/i }))
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
    expect(stage.querySelector('[data-gacha-burst="true"]')).not.toBeNull()
  }, 15_000)

  it('Student Race displays >6 remaining eligible Students with visible names, runs Ready / Set / Go! countdown before sprint, and supports Mute and Space', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
      'Zoe Diaz',
      'Samir Khan',
      'Nora Wu',
      'Eli Brooks',
      'Iris Vega',
      'Noah Park',
    ])
    // Mark Leo Patel Late (stays eligible) and Zoe Diaz Absent (excluded when Skip Absent is on)
    await user.click(screen.getByRole('button', { name: /leo patel: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: present/i }))
    await user.click(screen.getByRole('button', { name: /zoe diaz: late/i }))

    const stage = await openModeStage(user, 'Student Race')
    expect(within(stage).getByText(/classroom sprint · 8 students/i)).toBeInTheDocument()
    for (const first of ['Maya', 'Leo', 'Amara', 'Samir', 'Nora', 'Eli', 'Iris', 'Noah']) {
      expect(within(stage).getByText(first)).toBeInTheDocument()
    }
    expect(within(stage).queryByText('Zoe')).not.toBeInTheDocument()

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    fireEvent.click(within(stage).getByRole('button', { name: /^start race$/i }))
    expect(within(stage).getByRole('button', { name: /racing to finish/i })).toBeDisabled()
    expect(within(stage).getByText(/^ready$/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(within(stage).getByText(/^set$/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(550)
    })
    expect(within(stage).getByText(/^go!$/i)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Countdown finishes around 1600ms; default 4s sprint is still running at 1750ms
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(createOscillator).toHaveBeenCalled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    // Sprint finishes after ~1600ms countdown + 4000ms sprint
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    const spotlight = screen.getByRole('dialog', { name: /selected student/i })
    const winnerName = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    expect(winnerName).not.toBe('Zoe Diaz')
    const winnerFirst = winnerName.split(' ')[0]
    expect(
      within(stage).getByText(new RegExp(`photo finish: ${winnerFirst}!`, 'i')),
    ).toBeInTheDocument()

    fireEvent.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))
    expect(within(stage).getByText(/classroom sprint · 7 students/i)).toBeInTheDocument()
    expect(within(stage).queryByText(winnerFirst)).not.toBeInTheDocument()

    // Mute and trigger via Space -> silent
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    act(() => {
      vi.advanceTimersByTime(5800)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 20_000)

  it('Student Race scales sprint duration with Suspense Duration after Ready / Set / Go! and renders 24+ Students with auto-scaled pills', async () => {
    installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Runner01 Alpha', 'Runner02 Beta'])
    firstRender.unmount()

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    stored.classes[0].students = Array.from({ length: 24 }, (_, idx) => ({
      id: `stu-${String(idx + 1).padStart(2, '0')}`,
      name: `Runner${String(idx + 1).padStart(2, '0')} Last`,
      avatar: 'stars',
    }))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))

    render(<App />)
    const stage = await openModeStage(user, 'Student Race')
    expect(within(stage).getByText(/classroom sprint · 24 students/i)).toBeInTheDocument()
    expect(within(stage).getByText('Runner01')).toBeInTheDocument()
    expect(within(stage).getByText('Runner12')).toBeInTheDocument()
    expect(within(stage).getByText('Runner24')).toBeInTheDocument()

    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    })

    // Fast 2s -> ~1.6s countdown + 2.0s sprint = ~3.6s total
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /^start race$/i }))

    act(() => {
      vi.advanceTimersByTime(3400)
    })
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(300)
    })
    const fastSpotlight = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(fastSpotlight).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s -> ~1.6s countdown + 9.0s sprint = ~10.6s total
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /^start race$/i }))

    act(() => {
      vi.advanceTimersByTime(6600)
    })
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4200)
    })
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 20_000)

  it('Student Race finishes instantaneously without countdown or sprint timers when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Maya Lin', 'Leo Patel'])
    const stage = await openModeStage(user, 'Student Race')

    await user.click(within(stage).getByRole('button', { name: /^start race$/i }))
    expect(within(stage).queryByText(/^ready$/i)).not.toBeInTheDocument()
    expect(within(stage).queryByText(/^set$/i)).not.toBeInTheDocument()
    expect(within(stage).queryByText(/^go!$/i)).not.toBeInTheDocument()
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('Claw Machine excludes benched Students, runs glide -> drop -> grab -> hoist with sound/Mute and Space trigger', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])
    const stage = await openModeStage(user, 'Claw Machine')

    // Bench Amara Okafor in Live Fairness Pool rail
    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    await user.click(within(rail).getByRole('button', { name: /bench amara okafor/i }))
    expect(within(stage).queryByText('Amara')).not.toBeInTheDocument()
    expect(within(stage).getByText('Maya')).toBeInTheDocument()
    expect(within(stage).getByText('Leo')).toBeInTheDocument()

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    fireEvent.click(within(stage).getByRole('button', { name: /^drop claw$/i }))
    expect(within(stage).getByText(/^gliding$/i)).toBeInTheDocument()
    expect(createOscillator).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1800)
    })
    expect(within(stage).getByText(/^dropping$/i)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(within(stage).getByText(/^grabbing$/i)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(within(stage).getByText(/^hoisting$/i)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(within(stage).getByText(/^caught$/i)).toBeInTheDocument()
    const spotlight = screen.getByRole('dialog', { name: /selected student/i })
    const winnerName = within(spotlight).getByRole('heading', { level: 3 }).textContent!.trim()
    expect(['Maya Lin', 'Leo Patel']).toContain(winnerName)

    fireEvent.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))

    // Mute and trigger via Space -> silent
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()
  }, 15_000)

  it('Claw Machine hoists caught Student instantaneously when prefers-reduced-motion is enabled', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', ['Maya Lin', 'Leo Patel'])
    const stage = await openModeStage(user, 'Claw Machine')

    await user.click(within(stage).getByRole('button', { name: /^drop claw$/i }))
    expect(await within(stage).findByText(/^caught$/i)).toBeInTheDocument()
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('Claw Machine displays >6 remaining eligible Students (20+) in a multi-row pile with visible names and excludes absent/benched/picked Students', async () => {
    installAudioMock()
    installReducedMotionMock(true)
    const students: Student[] = [
      ...Array.from({ length: 40 }, (_, i) => ({
        id: `stu-${String(i + 1).padStart(2, '0')}`,
        name: `Alex${String(i + 1).padStart(2, '0')} Chen`,
        avatar: 'beanie' as const,
      })),
      { id: 'stu-41', name: 'Late41 Rivera', avatar: 'glasses' as const },
      { id: 'stu-42', name: 'Absent42 Kim', avatar: 'stars' as const },
    ]
    seedClassWithStudents(students, { lateIds: ['stu-41'], absentIds: ['stu-42'] })

    const user = userEvent.setup()
    render(<App />)

    const stage = await openModeStage(user, 'Claw Machine')
    expect(within(stage).getByText('41 in bin')).toBeInTheDocument()
    expect(within(stage).getByText('Alex01')).toBeInTheDocument()
    expect(within(stage).getByText('Alex15')).toBeInTheDocument()
    expect(within(stage).getByText('Alex40')).toBeInTheDocument()
    expect(within(stage).getByText('Late41')).toBeInTheDocument()
    expect(within(stage).queryByText('Absent42')).not.toBeInTheDocument()

    // Bench Alex02 Chen -> excluded from bin
    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    await user.click(within(rail).getByRole('button', { name: /bench alex02 chen/i }))
    expect(within(stage).queryByText('Alex02')).not.toBeInTheDocument()

    // Toggle Skip Absent off -> Absent42 appears; toggle back on -> excluded
    const skipAbsentSwitch = within(rail).getByRole('switch', { name: /skip absent/i })
    await user.click(skipAbsentSwitch)
    expect(within(stage).getByText('Absent42')).toBeInTheDocument()
    await user.click(skipAbsentSwitch)
    expect(within(stage).queryByText('Absent42')).not.toBeInTheDocument()

    // Pick one Student -> picked Student is excluded from bin
    await user.click(within(stage).getByRole('button', { name: /^drop claw$/i }))
    const spotlight = await screen.findByRole('dialog', { name: /selected student/i })
    const pickedFirst = within(spotlight)
      .getByRole('heading', { level: 3 })
      .textContent!.trim()
      .split(' ')[0]
    await user.click(within(spotlight).getByRole('button', { name: /close winner spotlight/i }))
    expect(within(stage).queryByText(pickedFirst)).not.toBeInTheDocument()
  }, 15_000)

  it('Claw Machine scales hunt-to-caught sequence by Class suspenseDurationSec (Fast 2s vs Drama 9s) and respects Mute and reduced motion', async () => {
    const { createOscillator } = installAudioMock()
    installReducedMotionMock(false)
    seedClassWithStudents([
      { id: 'stu-1', name: 'Maya Lin', avatar: 'beanie' },
      { id: 'stu-2', name: 'Leo Patel', avatar: 'glasses' },
      { id: 'stu-3', name: 'Amara Okafor', avatar: 'curly' },
      { id: 'stu-4', name: 'Samir Khan', avatar: 'braids' },
      { id: 'stu-5', name: 'Nora Wu', avatar: 'stars' },
      { id: 'stu-6', name: 'Eli Brooks', avatar: 'cap' },
    ])

    const user = userEvent.setup()
    const firstRender = render(<App />)
    const stage = await openModeStage(user, 'Claw Machine')

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    // Fast 2s: still running at 1000ms, completes by 2100ms
    fireEvent.click(screen.getByRole('button', { name: 'Fast 2s' }))
    fireEvent.click(within(stage).getByRole('button', { name: /^drop claw$/i }))
    expect(within(stage).getByRole('button', { name: /grabbing/i })).toBeDisabled()
    expect(createOscillator).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(within(stage).getByRole('button', { name: /grabbing/i })).toBeDisabled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    const spotlight1 = screen.getByRole('dialog', { name: /selected student/i })
    fireEvent.click(within(spotlight1).getByRole('button', { name: /close winner spotlight/i }))

    // Drama 9s (muted) triggered via Space: still running at 4500ms, completes by 9100ms silently
    const callsBeforeMute = createOscillator.mock.calls.length
    fireEvent.keyDown(window, { key: 'm' })
    fireEvent.click(screen.getByRole('button', { name: 'Drama 9s' }))
    fireEvent.keyDown(window, { code: 'Space', key: ' ' })

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(within(stage).getByRole('button', { name: /grabbing/i })).toBeDisabled()
    expect(screen.queryByRole('dialog', { name: /selected student/i })).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4600)
    })
    expect(createOscillator.mock.calls.length).toBe(callsBeforeMute)
    expect(screen.getByRole('dialog', { name: /selected student/i })).toBeInTheDocument()

    // With prefers-reduced-motion: true, Drama 9s still hoists instantaneously
    vi.useRealTimers()
    firstRender.unmount()
    installReducedMotionMock(true)
    const user2 = userEvent.setup()
    render(<App />)

    const stage2 = await openModeStage(user2, 'Claw Machine')
    expect(
      screen.getByRole('slider', { name: /suspense duration \(seconds\)/i }),
    ).toHaveValue('9')
    await user2.click(within(stage2).getByRole('button', { name: /^drop claw$/i }))
    expect(
      await screen.findByRole('dialog', { name: /selected student/i }),
    ).toBeInTheDocument()
  }, 15_000)

  it('shares the fair no-repeat Live Pool across Modes and persists stage Set Default across remounts', async () => {
    installReducedMotionMock(true)
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await setupClassWithStudents(user, 'Period 3 — Science', [
      'Maya Lin',
      'Leo Patel',
      'Amara Okafor',
    ])

    // Open Spin Wheel, star it as Default from stage, pick 1 Student
    const wheelStage = await openModeStage(user, 'Spin Wheel')
    await user.click(screen.getByRole('button', { name: /^set default$/i }))
    expect(
      screen.getByRole('button', { name: /default mode for class/i }),
    ).toBeDisabled()

    await user.click(within(wheelStage).getByRole('button', { name: /spin wheel/i }))
    const sp1 = await screen.findByRole('dialog', { name: /selected student/i })
    const picked1 = within(sp1).getByRole('heading', { level: 3 }).textContent!.trim()
    await user.click(within(sp1).getByRole('button', { name: /close winner spotlight/i }))

    // Switch to Claw Machine -> already-picked Student is in Picked This Round & excluded from bin
    await user.click(screen.getByRole('button', { name: /all 6 modes/i }))
    const clawCard = screen.getByRole('heading', { name: 'Claw Machine' }).closest('article')!
    await user.click(within(clawCard).getByRole('button', { name: /open stage/i }))
    const clawStage = screen.getByRole('region', { name: /claw machine stage/i })

    const picked1First = picked1.split(' ')[0]
    expect(within(clawStage).queryByText(picked1First)).not.toBeInTheDocument()

    const rail = screen.getByRole('complementary', {
      name: /live fairness pool and rules/i,
    })
    expect(within(rail).getByText(/up next · round 1 \(2\)/i)).toBeInTheDocument()
    await user.click(within(rail).getByRole('button', { name: /show all \(3\)/i }))
    expect(within(rail).getByText(/picked this round \(1\)/i)).toBeInTheDocument()

    firstRender.unmount()
    render(<App />)
    const dock = screen.getByRole('complementary', { name: /tool dock/i })
    await user.click(within(dock).getByRole('button', { name: /name picker/i }))
    expect(
      screen.getByRole('button', { name: /set spin wheel as default/i }),
    ).toHaveAttribute('aria-pressed', 'true')
  }, 15_000)
})
