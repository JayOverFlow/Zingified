import { useCallback, useEffect, useRef, useState } from 'react'
import { alarmEffectForStyle, playTimerSound } from './timerSound'
import type { AlarmSound, Classroom, TimerToolSlot, ToolId } from './types'

export type TimerStatus = 'idle' | 'running' | 'paused' | 'alarm'
export type TimerZone = 'normal' | 'warn' | 'danger' | 'zero'

export interface TimerPreset {
  id: string
  label: string
  seconds: number
}

export const TIMER_PRESETS: readonly TimerPreset[] = [
  { id: 'p-1', label: '1 min', seconds: 60 },
  { id: 'p-3', label: '3 min', seconds: 180 },
  { id: 'p-5', label: '5 min', seconds: 300 },
  { id: 'p-10', label: '10 min', seconds: 600 },
]

export const MIN_TIMER_SECONDS = 1
export const MAX_TIMER_SECONDS = 5999
const TICK_MS = 100
const ALARM_SOUNDS: readonly AlarmSound[] = ['bell', 'arcade', 'chime']

export const DEFAULT_TIMER_SLOT: TimerToolSlot = {
  durationSec: 180,
  activityLabel: '',
  alarmSound: 'bell',
  finalTicks: true,
}

export function clampDurationSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return DEFAULT_TIMER_SLOT.durationSec
  return Math.max(MIN_TIMER_SECONDS, Math.min(MAX_TIMER_SECONDS, Math.round(seconds)))
}

export function getTimerToolSlot(cls: Classroom | null): TimerToolSlot {
  const raw = cls?.toolSlots.timer
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const rawDuration =
    typeof record.durationSec === 'number'
      ? record.durationSec
      : typeof record.presetSeconds === 'number'
        ? record.presetSeconds
        : DEFAULT_TIMER_SLOT.durationSec
  const rawSound = record.alarmSound ?? record.soundCue
  const alarmSound = ALARM_SOUNDS.includes(rawSound as AlarmSound)
    ? (rawSound as AlarmSound)
    : DEFAULT_TIMER_SLOT.alarmSound
  const finalTicks =
    typeof record.finalTicks === 'boolean'
      ? record.finalTicks
      : typeof record.final5sBeep === 'boolean'
        ? record.final5sBeep
        : DEFAULT_TIMER_SLOT.finalTicks
  const activityLabel =
    typeof record.activityLabel === 'string'
      ? record.activityLabel.slice(0, 60)
      : ''
  return {
    durationSec: clampDurationSeconds(rawDuration),
    activityLabel,
    alarmSound,
    finalTicks,
  }
}

export function updateTimerToolSlot(
  cls: Classroom,
  patch: Partial<TimerToolSlot>,
): Classroom {
  const current = getTimerToolSlot(cls)
  const next: TimerToolSlot = {
    durationSec: clampDurationSeconds(patch.durationSec ?? current.durationSec),
    activityLabel: (patch.activityLabel ?? current.activityLabel).slice(0, 60),
    alarmSound: ALARM_SOUNDS.includes(patch.alarmSound as AlarmSound)
      ? (patch.alarmSound as AlarmSound)
      : current.alarmSound,
    finalTicks:
      typeof patch.finalTicks === 'boolean' ? patch.finalTicks : current.finalTicks,
  }
  return {
    ...cls,
    toolSlots: {
      ...cls.toolSlots,
      timer: next,
    },
  }
}

export function formatTimeParts(ms: number): {
  minutes: string
  seconds: string
  totalSeconds: number
} {
  const safeMs = Math.max(0, ms)
  const totalSeconds = Math.ceil(safeMs / 1000)
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return {
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
    totalSeconds,
  }
}

export function formatShortDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  if (m === 0) return `${s}s`
  if (s === 0) return `${m}m`
  return `${m}m ${s}s`
}

export function getTimerZone(
  remainingMs: number,
  totalMs: number,
  status: TimerStatus,
): TimerZone {
  if (status === 'alarm' || remainingMs <= 0) return 'zero'
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0
  if (remainingMs <= 10_000 || ratio < 0.1) return 'danger'
  if (ratio < 0.25) return 'warn'
  return 'normal'
}

export interface GlobalTimerState {
  slot: TimerToolSlot
  status: TimerStatus
  remainingMs: number
  totalMs: number
  zone: TimerZone
  progress: number
  shakeKey: number
  isShaking: boolean
  projectorFocus: boolean
  activePrompt: string
  showMiniPill: boolean
  setDuration: (seconds: number) => void
  startOrPause: () => void
  adjustTime: (deltaSeconds: number) => void
  dismissAlarm: () => void
  ringAgain: () => void
  setActivityLabel: (label: string) => void
  setAlarmSound: (style: AlarmSound) => void
  previewAlarm: (style?: AlarmSound) => void
  toggleFinalTicks: () => void
  toggleProjectorFocus: () => void
  hidePausedMiniPill: () => void
}

interface UseGlobalTimerArgs {
  activeClass: Classroom | null
  activeTool: ToolId
  muted: boolean
  onUpdateSlot: (patch: Partial<TimerToolSlot>) => void
}

export function useGlobalTimer({
  activeClass,
  activeTool,
  muted,
  onUpdateSlot,
}: UseGlobalTimerArgs): GlobalTimerState {
  const [fallbackSlot, setFallbackSlot] = useState<TimerToolSlot>(DEFAULT_TIMER_SLOT)
  const slot = activeClass ? getTimerToolSlot(activeClass) : fallbackSlot

  const [status, setStatus] = useState<TimerStatus>('idle')
  const [remainingMs, setRemainingMs] = useState(slot.durationSec * 1000)
  const [totalMs, setTotalMs] = useState(slot.durationSec * 1000)
  const [activePrompt, setActivePrompt] = useState(slot.activityLabel)
  const [shakeKey, setShakeKey] = useState(0)
  const [isShaking, setIsShaking] = useState(false)
  const [projectorFocus, setProjectorFocus] = useState(false)
  const [pausedOutsideTimer, setPausedOutsideTimer] = useState(false)

  const statusRef = useRef(status)
  statusRef.current = status
  const remainingRef = useRef(remainingMs)
  remainingRef.current = remainingMs
  const slotRef = useRef(slot)
  slotRef.current = slot
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const lastTickAtRef = useRef(0)

  const commitSlot = useCallback(
    (patch: Partial<TimerToolSlot>) => {
      if (activeClass) {
        onUpdateSlot(patch)
      } else {
        setFallbackSlot((prev) => ({
          ...prev,
          ...patch,
          durationSec: clampDurationSeconds(patch.durationSec ?? prev.durationSec),
        }))
      }
    },
    [activeClass, onUpdateSlot],
  )

  // Keep idle display synced with the currently selected Class's Timer slot
  useEffect(() => {
    if (statusRef.current !== 'idle') return
    const nextMs = slot.durationSec * 1000
    setTotalMs(nextMs)
    setRemainingMs(nextMs)
    setActivePrompt(slot.activityLabel)
  }, [activeClass?.id, slot.durationSec, slot.activityLabel])

  // Clear paused-outside flag when Teacher returns to Timer
  useEffect(() => {
    if (activeTool === 'timer') {
      setPausedOutsideTimer(false)
    }
  }, [activeTool])

  // Countdown tick loop (lives in App root so it keeps running & ringing across Tools/Classes)
  useEffect(() => {
    if (status !== 'running') return
    lastTickAtRef.current = Date.now()

    const intervalId = window.setInterval(() => {
      const now = Date.now()
      const delta =
        now > lastTickAtRef.current ? now - lastTickAtRef.current : TICK_MS
      lastTickAtRef.current = now

      const prevMs = remainingRef.current
      const nextMs = Math.max(0, prevMs - delta)
      const prevSec = Math.ceil(prevMs / 1000)
      const nextSec = Math.ceil(nextMs / 1000)

      if (
        nextSec < prevSec &&
        nextSec >= 1 &&
        nextSec <= 10 &&
        slotRef.current.finalTicks
      ) {
        playTimerSound(
          nextSec <= 3 ? 'tickUrgent' : 'tick',
          mutedRef.current,
        )
      }

      remainingRef.current = nextMs
      setRemainingMs(nextMs)

      if (nextMs <= 0) {
        statusRef.current = 'alarm'
        setStatus('alarm')
        setShakeKey((k) => k + 1)
        setIsShaking(true)
        playTimerSound(
          alarmEffectForStyle(slotRef.current.alarmSound),
          mutedRef.current,
        )
      }
    }, TICK_MS)

    return () => window.clearInterval(intervalId)
  }, [status])

  const setDuration = useCallback(
    (seconds: number) => {
      const clamped = clampDurationSeconds(seconds)
      const ms = clamped * 1000
      commitSlot({ durationSec: clamped })
      statusRef.current = 'idle'
      remainingRef.current = ms
      setStatus('idle')
      setIsShaking(false)
      setTotalMs(ms)
      setRemainingMs(ms)
      setActivePrompt(slotRef.current.activityLabel)
      setPausedOutsideTimer(false)
    },
    [commitSlot],
  )

  const startOrPause = useCallback(() => {
    const current = statusRef.current
    if (current === 'running') {
      statusRef.current = 'paused'
      setStatus('paused')
      if (activeTool !== 'timer') {
        setPausedOutsideTimer(true)
      }
      playTimerSound('pause', mutedRef.current)
      return
    }
    if (current === 'idle' || current === 'paused') {
      if (current === 'idle') {
        setActivePrompt(slotRef.current.activityLabel)
      }
      lastTickAtRef.current = Date.now()
      statusRef.current = 'running'
      setStatus('running')
      setPausedOutsideTimer(false)
      playTimerSound('start', mutedRef.current)
    }
  }, [activeTool])

  const adjustTime = useCallback((deltaSeconds: number) => {
    const deltaMs = deltaSeconds * 1000
    if (statusRef.current === 'alarm') {
      if (deltaMs <= 0) return
      const nextMs = Math.min(MAX_TIMER_SECONDS * 1000, deltaMs)
      lastTickAtRef.current = Date.now()
      remainingRef.current = nextMs
      statusRef.current = 'running'
      setIsShaking(false)
      setTotalMs(nextMs)
      setRemainingMs(nextMs)
      setStatus('running')
      setPausedOutsideTimer(false)
      playTimerSound('addTime', mutedRef.current)
      return
    }

    const minMs = statusRef.current === 'idle' ? 5000 : 1000
    const nextMs = Math.max(
      minMs,
      Math.min(MAX_TIMER_SECONDS * 1000, remainingRef.current + deltaMs),
    )
    remainingRef.current = nextMs
    setRemainingMs(nextMs)
    setTotalMs((prevTotal) =>
      statusRef.current === 'idle' ? nextMs : Math.max(prevTotal, nextMs),
    )
    if (deltaMs > 0) {
      playTimerSound('addTime', mutedRef.current)
    }
  }, [])

  const dismissAlarm = useCallback(() => {
    const ms = slotRef.current.durationSec * 1000
    statusRef.current = 'idle'
    remainingRef.current = ms
    setStatus('idle')
    setIsShaking(false)
    setTotalMs(ms)
    setRemainingMs(ms)
    setActivePrompt(slotRef.current.activityLabel)
    setPausedOutsideTimer(false)
  }, [])

  const ringAgain = useCallback(() => {
    setShakeKey((k) => k + 1)
    setIsShaking(false)
    window.setTimeout(() => setIsShaking(true), 0)
    playTimerSound(
      alarmEffectForStyle(slotRef.current.alarmSound),
      mutedRef.current,
    )
  }, [])

  const setActivityLabel = useCallback(
    (label: string) => {
      const trimmed = label.trim().slice(0, 60)
      commitSlot({ activityLabel: trimmed })
      setActivePrompt(trimmed)
    },
    [commitSlot],
  )

  const setAlarmSound = useCallback(
    (alarmSound: AlarmSound) => {
      commitSlot({ alarmSound })
    },
    [commitSlot],
  )

  const previewAlarm = useCallback((style?: AlarmSound) => {
    playTimerSound(
      alarmEffectForStyle(style ?? slotRef.current.alarmSound),
      mutedRef.current,
    )
  }, [])

  const toggleFinalTicks = useCallback(() => {
    commitSlot({ finalTicks: !slotRef.current.finalTicks })
  }, [commitSlot])

  const toggleProjectorFocus = useCallback(() => {
    setProjectorFocus((v) => !v)
  }, [])

  const hidePausedMiniPill = useCallback(() => {
    setPausedOutsideTimer(false)
  }, [])

  const zone = getTimerZone(remainingMs, totalMs, status)
  const progress =
    status === 'alarm'
      ? 0
      : totalMs > 0
        ? Math.max(0, Math.min(1, remainingMs / totalMs))
        : 0

  const showMiniPill =
    activeTool !== 'timer' &&
    (status === 'running' ||
      status === 'alarm' ||
      (status === 'paused' && pausedOutsideTimer))

  return {
    slot,
    status,
    remainingMs,
    totalMs,
    zone,
    progress,
    shakeKey,
    isShaking,
    projectorFocus,
    activePrompt: status === 'idle' ? slot.activityLabel : activePrompt,
    showMiniPill,
    setDuration,
    startOrPause,
    adjustTime,
    dismissAlarm,
    ringAgain,
    setActivityLabel,
    setAlarmSound,
    previewAlarm,
    toggleFinalTicks,
    toggleProjectorFocus,
    hidePausedMiniPill,
  }
}
