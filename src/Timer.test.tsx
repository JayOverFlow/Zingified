import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './model/types'

function stubAudioContext() {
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
  return { AudioContextStub, createOscillator }
}

async function createClassAndOpenTimer(
  user: ReturnType<typeof userEvent.setup>,
  className = 'Room 101',
) {
  await user.click(screen.getByRole('button', { name: /create first class/i }))
  const createDialog = screen.getByRole('dialog', { name: /create class/i })
  await user.type(within(createDialog).getByLabelText(/class name/i), className)
  await user.click(within(createDialog).getByRole('button', { name: /create class/i }))
  const dock = screen.getByRole('complementary', { name: /tool dock/i })
  await user.click(within(dock).getByRole('button', { name: /^timer$/i }))
}

describe('<App /> — Timer Stage, Fuse Bar, Settings & Global Mini-Timer Pill', () => {
  it('renders Big Countdown Stage with READY badge, Fuse Bar, presets, no Reset button, and persists Activity Prompt & preset duration', async () => {
    const user = userEvent.setup()
    const first = render(<App />)
    await createClassAndOpenTimer(user)

    const stage = screen.getByRole('region', { name: /countdown stage/i })
    expect(within(stage).getByText('03:00')).toBeInTheDocument()
    expect(within(stage).getByRole('status')).toHaveTextContent('READY')

    const fuse = within(stage).getByRole('progressbar', { name: /time remaining/i })
    expect(fuse).toHaveAttribute('aria-valuenow', '100')

    // No Reset button exists anywhere
    expect(screen.queryByRole('button', { name: /reset/i })).not.toBeInTheDocument()

    // Core preset chips + Custom button
    const presets = screen.getByRole('region', { name: /duration presets/i })
    for (const label of ['1 min', '3 min', '5 min', '10 min']) {
      expect(within(presets).getByRole('button', { name: label })).toBeInTheDocument()
    }
    expect(within(presets).getByRole('button', { name: /custom/i })).toBeInTheDocument()

    // Edit inline Activity Prompt
    await user.click(
      within(stage).getByRole('button', { name: /add activity prompt/i }),
    )
    const promptInput = within(stage).getByLabelText(/activity prompt/i)
    await user.type(promptInput, 'Exit Ticket')
    await user.click(within(stage).getByRole('button', { name: /^save$/i }))
    expect(within(stage).getByText('Exit Ticket')).toBeInTheDocument()

    // Select 5 min preset
    await user.click(within(presets).getByRole('button', { name: '5 min' }))
    expect(within(stage).getByText('05:00')).toBeInTheDocument()

    // Persisted in toolSlots.timer
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.classes[0].toolSlots.timer).toEqual({
      durationSec: 300,
      activityLabel: 'Exit Ticket',
      alarmSound: 'bell',
      finalTicks: true,
    })

    // Survives remount
    first.unmount()
    render(<App />)
    const dock = screen.getByRole('complementary', { name: /tool dock/i })
    await user.click(within(dock).getByRole('button', { name: /^timer$/i }))

    const stageAfter = screen.getByRole('region', { name: /countdown stage/i })
    expect(within(stageAfter).getByText('05:00')).toBeInTheDocument()
    expect(within(stageAfter).getByText('Exit Ticket')).toBeInTheDocument()
    expect(within(stageAfter).getByRole('status')).toHaveTextContent('READY')
  })

  it('operates Start/Pause (Space), nudges, hatched warning/danger zones, final 10s ticks, and Time\'s Up! controls', async () => {
    const { createOscillator } = stubAudioContext()
    try {
      const user = userEvent.setup()
      render(<App />)
      await createClassAndOpenTimer(user)

      // Choose 1 min preset -> 01:00
      await user.click(screen.getByRole('button', { name: '1 min' }))
      const stage = screen.getByRole('region', { name: /countdown stage/i })
      expect(within(stage).getByText('01:00')).toBeInTheDocument()

      // Nudges while idle: +30s -> 01:30, -30s -> 01:00, +1m -> 02:00, -30s -> 01:30, -30s -> 01:00
      await user.click(within(stage).getByRole('button', { name: '+30s' }))
      expect(within(stage).getByText('01:30')).toBeInTheDocument()
      await user.click(within(stage).getByRole('button', { name: '-30s' }))
      expect(within(stage).getByText('01:00')).toBeInTheDocument()

      // Space starts Timer when no dialog is open (move focus off button first to test global Space)
      ;(document.activeElement as HTMLElement | null)?.blur()
      await user.keyboard(' ')
      expect(within(stage).getByRole('status')).toHaveTextContent('RUNNING')

      // Space pauses when active
      await user.keyboard(' ')
      expect(within(stage).getByRole('status')).toHaveTextContent('PAUSED')

      // Space does NOT toggle Timer when a <dialog> is open
      await user.click(screen.getByRole('button', { name: /manage classes/i }))
      expect(screen.getByRole('dialog', { name: /manage classes/i })).toBeInTheDocument()
      await user.keyboard(' ')
      expect(within(stage).getByRole('status')).toHaveTextContent('PAUSED')
      await user.click(screen.getByRole('button', { name: /done/i }))

      // Run countdown with fake timers into Warning (<25%), Danger (<=10s), and Time's Up!
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
      try {
        fireEvent.click(within(stage).getByRole('button', { name: /resume/i }))
        expect(within(stage).getByRole('status')).toHaveTextContent('RUNNING')

        // 60s total: advance 46s -> 14s remaining (< 25%) => WRAPPING UP + bg-warn-hatch
        act(() => {
          vi.advanceTimersByTime(46_000)
        })
        expect(within(stage).getByText('00:14')).toBeInTheDocument()
        expect(within(stage).getByRole('status')).toHaveTextContent('WRAPPING UP')
        expect(within(stage).getByTestId('fuse-fill')).toHaveClass('bg-warn-hatch')

        // Advance 4s -> 10s remaining => FINAL 10s + bg-danger-hatch + tick sound
        createOscillator.mockClear()
        act(() => {
          vi.advanceTimersByTime(4_000)
        })
        expect(within(stage).getByText('00:10')).toBeInTheDocument()
        expect(within(stage).getByRole('status')).toHaveTextContent('FINAL 10s')
        expect(within(stage).getByTestId('fuse-fill')).toHaveClass('bg-danger-hatch')
        expect(createOscillator).toHaveBeenCalled()

        // Advance remaining 10s -> 00:00 => TIME'S UP!, stage shake, alarm sound, Ring Again & +1 min Extra
        createOscillator.mockClear()
        act(() => {
          vi.advanceTimersByTime(10_000)
        })
        expect(within(stage).getByText('00:00')).toBeInTheDocument()
        expect(within(stage).getByRole('status')).toHaveTextContent("TIME'S UP!")
        expect(stage).toHaveClass('animate-stage-shake')
        expect(createOscillator).toHaveBeenCalled()

        // Ring Again replays alarm (and respects Mute)
        createOscillator.mockClear()
        fireEvent.click(within(stage).getByRole('button', { name: /ring again/i }))
        expect(createOscillator).toHaveBeenCalled()

        fireEvent.keyDown(window, { key: 'm' })
        createOscillator.mockClear()
        fireEvent.click(within(stage).getByRole('button', { name: /ring again/i }))
        expect(createOscillator).not.toHaveBeenCalled()

        // +1 min Extra starts 01:00 running again
        fireEvent.click(within(stage).getByRole('button', { name: /\+1 min extra/i }))
        expect(within(stage).getByText('01:00')).toBeInTheDocument()
        expect(within(stage).getByRole('status')).toHaveTextContent('RUNNING')
      } finally {
        vi.useRealTimers()
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('edits exact MM:SS, previews alarms, toggles Final 10-second ticks in Timer Settings <dialog>, and toggles Projector Focus', async () => {
    const { createOscillator } = stubAudioContext()
    try {
      const user = userEvent.setup()
      const first = render(<App />)
      await createClassAndOpenTimer(user)

      // Projector Focus hides presets and toggles back
      const focusBtn = screen.getByRole('button', { name: /projector focus/i })
      expect(screen.getByRole('region', { name: /duration presets/i })).toBeInTheDocument()
      await user.click(focusBtn)
      expect(focusBtn).toHaveAttribute('aria-pressed', 'true')
      expect(screen.queryByRole('region', { name: /duration presets/i })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /exit focus/i }))
      expect(screen.getByRole('region', { name: /duration presets/i })).toBeInTheDocument()

      // Open Timer Settings <dialog>
      await user.click(screen.getByRole('button', { name: /timer settings/i }))
      const dialog = screen.getByRole('dialog', { name: /timer settings/i })

      // Inline validation on 00:00
      const minInput = within(dialog).getByLabelText(/minutes/i)
      const secInput = within(dialog).getByLabelText(/seconds/i)
      await user.clear(minInput)
      await user.type(minInput, '0')
      await user.clear(secInput)
      await user.type(secInput, '0')
      await user.click(within(dialog).getByRole('button', { name: /set timer/i }))
      expect(within(dialog).getByRole('alert')).toHaveTextContent(/at least 1 second/i)

      // Set 00:12, preview Arcade alarm, toggle Final 10-second ticks OFF
      await user.clear(secInput)
      await user.type(secInput, '12')

      createOscillator.mockClear()
      await user.click(within(dialog).getByRole('button', { name: /^arcade$/i }))
      expect(createOscillator).toHaveBeenCalled()
      expect(within(dialog).getByRole('button', { name: /^arcade$/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      )

      const ticksSwitch = within(dialog).getByRole('switch', {
        name: /final 10-second ticks/i,
      })
      expect(ticksSwitch).toHaveAttribute('aria-checked', 'true')
      await user.click(ticksSwitch)
      expect(ticksSwitch).toHaveAttribute('aria-checked', 'false')

      await user.click(within(dialog).getByRole('button', { name: /set timer/i }))
      expect(screen.queryByRole('dialog', { name: /timer settings/i })).not.toBeInTheDocument()

      const stage = screen.getByRole('region', { name: /countdown stage/i })
      expect(within(stage).getByText('00:12')).toBeInTheDocument()

      // Persists in localStorage and remounts cleanly
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      expect(saved.classes[0].toolSlots.timer).toEqual({
        durationSec: 12,
        activityLabel: '',
        alarmSound: 'arcade',
        finalTicks: false,
      })

      // Final 10s ticks stay silent when toggled off
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
      try {
        fireEvent.click(within(stage).getByRole('button', { name: /^start$/i }))
        createOscillator.mockClear()
        act(() => {
          vi.advanceTimersByTime(4_000)
        })
        expect(within(stage).getByText('00:08')).toBeInTheDocument()
        expect(createOscillator).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }

      // Active countdown is memory-only (cleared on remount)
      first.unmount()
      render(<App />)
      await user.click(screen.getByRole('button', { name: /^timer$/i }))
      const remountStage = screen.getByRole('region', { name: /countdown stage/i })
      expect(within(remountStage).getByText('00:12')).toBeInTheDocument()
      expect(within(remountStage).getByRole('status')).toHaveTextContent('READY')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('shows Mini-Timer Pill across Tool & Class switches and layers above overlays alongside CelebrationToast', async () => {
    stubAudioContext()
    const showPopover = vi.fn()
    const origShowPopover = HTMLElement.prototype.showPopover
    HTMLElement.prototype.showPopover = showPopover

    try {
      const user = userEvent.setup()
      render(<App />)
      await createClassAndOpenTimer(user, 'Room 101')

      // Add a second Class and a Student in Room 202 for Class-switch & Toast tests
      await user.click(screen.getByRole('button', { name: /manage classes/i }))
      const manager = screen.getByRole('dialog', { name: /manage classes/i })
      await user.type(within(manager).getByLabelText(/new class name/i), 'Room 202')
      await user.click(within(manager).getByRole('button', { name: /add class/i }))
      await user.click(within(manager).getByRole('button', { name: /done/i }))

      const dock = screen.getByRole('complementary', { name: /tool dock/i })
      await user.click(within(dock).getByRole('button', { name: /roster & attendance/i }))
      await user.click(screen.getByRole('button', { name: /^manage roster$/i }))
      await user.click(screen.getAllByRole('button', { name: /add student/i })[0])
      const addDialog = screen.getByRole('dialog', { name: /add student/i })
      await user.type(within(addDialog).getByLabelText(/student name/i), 'Maya Lin')
      await user.click(within(addDialog).getByRole('button', { name: /add to roster/i }))
      await user.click(screen.getByRole('button', { name: /^classroom$/i }))

      // Start Timer with Activity Prompt
      await user.click(within(dock).getByRole('button', { name: /^timer$/i }))
      const stage = screen.getByRole('region', { name: /countdown stage/i })
      await user.click(within(stage).getByRole('button', { name: /add activity prompt/i }))
      await user.type(within(stage).getByLabelText(/activity prompt/i), 'Quiet Reading')
      await user.click(within(stage).getByRole('button', { name: /^save$/i }))
      await user.click(within(stage).getByRole('button', { name: /^start$/i }))

      // Mini-Timer Pill is NOT shown while on Timer
      expect(screen.queryByRole('region', { name: /mini-timer/i })).not.toBeInTheDocument()

      // Switch to Roster -> Mini-Timer Pill appears with popover="manual" & showPopover()
      showPopover.mockClear()
      await user.click(within(dock).getByRole('button', { name: /roster & attendance/i }))
      const pill = screen.getByRole('region', { name: /mini-timer/i })
      expect(pill).toHaveAttribute('popover', 'manual')
      expect(pill).toHaveClass('bottom-28', 'right-5')
      expect(showPopover).toHaveBeenCalled()
      expect(within(pill).getByText('Quiet Reading')).toBeInTheDocument()

      // Switch Class -> Pill and countdown persist undisturbed
      await user.selectOptions(screen.getByLabelText(/active class/i), 'Room 101')
      expect(screen.getByRole('region', { name: /mini-timer/i })).toBeInTheDocument()
      await user.selectOptions(screen.getByLabelText(/active class/i), 'Room 202')

      // Award +1 on Roster -> CelebrationToast renders at bottom-5 without overlapping Pill at bottom-28
      await user.click(screen.getByRole('button', { name: /award \+1 point to maya lin/i }))
      const toast = screen.getByRole('region', { name: /point notifications/i })
      expect(toast).toHaveClass('bottom-5', 'right-5')
      expect(screen.getByRole('region', { name: /mini-timer/i })).toBeInTheDocument()

      // Opening a <dialog> re-promotes Mini-Timer Pill above the overlay
      showPopover.mockClear()
      await user.click(screen.getByRole('button', { name: /manage classes/i }))
      expect(screen.getByRole('dialog', { name: /manage classes/i })).toBeInTheDocument()
      expect(showPopover).toHaveBeenCalled()
    } finally {
      HTMLElement.prototype.showPopover = origShowPopover
      vi.unstubAllGlobals()
    }
  }, 15_000)

  it('supports Pause/Resume, +1m, and ringing anywhere on the Mini-Timer Pill', async () => {
    const { createOscillator } = stubAudioContext()
    try {
      const user = userEvent.setup()
      render(<App />)
      await createClassAndOpenTimer(user, 'Room 101')

      const stage = screen.getByRole('region', { name: /countdown stage/i })
      await user.click(screen.getByRole('button', { name: /timer settings/i }))
      const settingsDialog = screen.getByRole('dialog', { name: /timer settings/i })
      await user.clear(within(settingsDialog).getByLabelText(/minutes/i))
      await user.type(within(settingsDialog).getByLabelText(/minutes/i), '0')
      await user.clear(within(settingsDialog).getByLabelText(/seconds/i))
      await user.type(within(settingsDialog).getByLabelText(/seconds/i), '5')
      await user.click(within(settingsDialog).getByRole('button', { name: /set timer/i }))
      await user.click(within(stage).getByRole('button', { name: /^start$/i }))

      const dock = screen.getByRole('complementary', { name: /tool dock/i })
      await user.click(within(dock).getByRole('button', { name: /roster & attendance/i }))
      const pill = screen.getByRole('region', { name: /mini-timer/i })

      // Pause & Resume on Pill
      await user.click(within(pill).getByRole('button', { name: /pause timer/i }))
      expect(within(pill).getByRole('button', { name: /resume timer/i })).toBeInTheDocument()

      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
      try {
        fireEvent.click(within(pill).getByRole('button', { name: /resume timer/i }))
        createOscillator.mockClear()
        act(() => {
          vi.advanceTimersByTime(5_000)
        })
        expect(within(pill).getByText("Time's Up!")).toBeInTheDocument()
        expect(within(pill).getByText('00:00')).toBeInTheDocument()
        expect(createOscillator).toHaveBeenCalled()

        // +1m from ringing Mini-Timer Pill starts 01:00 running again
        fireEvent.click(within(pill).getByRole('button', { name: /add 1 minute/i }))
        expect(within(pill).getByText('01:00')).toBeInTheDocument()

        // Pause & Hide from Pill
        fireEvent.click(within(pill).getByRole('button', { name: /pause timer/i }))
        fireEvent.click(within(pill).getByRole('button', { name: /hide mini-timer/i }))
        expect(screen.queryByRole('region', { name: /mini-timer/i })).not.toBeInTheDocument()
      } finally {
        vi.useRealTimers()
      }
    } finally {
      vi.unstubAllGlobals()
    }
  }, 15_000)
})
