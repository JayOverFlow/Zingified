// Plan: Three radically different UI variants of the Timer Tool (issue #9),
// switchable via ?variant=A|B|C (or ← / → keys) on the throwaway prototype route.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PrototypeSwitcher,
  type VariantMeta,
} from './prototype/PrototypeSwitcher'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'
import {
  alarmEffectForStyle,
  playTimerSound,
  type AlarmStyle,
} from './prototype/sound'
import {
  createInitialClasses,
  formatShortDuration,
  getTimerZone,
  type ClassDemo,
  type TimerContext,
  type TimerStatus,
} from './prototype/timerData'

const VARIANTS: VariantMeta[] = [
  {
    key: 'A',
    name: 'Big Countdown Stage',
    subtitle: 'Monumental flip digits, draining fuse bar, 1/3/5/10m + custom',
  },
  {
    key: 'B',
    name: 'Visual Meter + Deck',
    subtitle: 'Dial / Flip / Blocks + named Class presets & overtime',
  },
  {
    key: 'C',
    name: 'Routine & Marquee',
    subtitle: 'Multi-phase routines, stopwatch & floating mini-timer',
  },
  {
    key: 'D',
    name: 'A + C Hybrid (Proposed Spec)',
    subtitle: 'Big Countdown Stage + Flip & Fuse + Time’s Up! + Mini-Timer Pill',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  const param = new URLSearchParams(window.location.search).get('variant')
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') {
    return param
  }
  return 'D'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(() =>
    readVariantFromUrl(),
  )
  const [classes, setClasses] = useState<ClassDemo[]>(() =>
    createInitialClasses(),
  )
  const [activeClassId, setActiveClassId] = useState<string>('cls-5a')

  const activeClass = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0],
    [classes, activeClassId],
  )
  const slot = activeClass.timerSlot
  const activeRoutine = useMemo(
    () =>
      slot.routines.find((r) => r.id === slot.activeRoutineId) ??
      slot.routines[0],
    [slot.routines, slot.activeRoutineId],
  )

  const [status, setStatus] = useState<TimerStatus>('idle')
  const [totalMs, setTotalMs] = useState<number>(slot.durationSec * 1000)
  const [remainingMs, setRemainingMs] = useState<number>(slot.durationSec * 1000)
  const [overtimeMs, setOvertimeMs] = useState<number>(0)
  const [activePhaseIndex, setActivePhaseIndex] = useState<number>(0)
  const [shakeKey, setShakeKey] = useState<number>(0)
  const [muted, setMuted] = useState<boolean>(false)
  const [fastPreview, setFastPreview] = useState<boolean>(false)
  const [projectorFocus, setProjectorFocus] = useState<boolean>(false)
  const [lastEvent, setLastEvent] = useState<string>(
    'Ready — press Space to start or click "Test 0:08 → 0" to preview final 10s + alarm',
  )

  // Keep refs fresh for requestAnimationFrame loop
  const statusRef = useRef(status)
  statusRef.current = status
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const fastRef = useRef(fastPreview)
  fastRef.current = fastPreview
  const slotRef = useRef(slot)
  slotRef.current = slot
  const variantRef = useRef(variant)
  variantRef.current = variant
  const activeRoutineRef = useRef(activeRoutine)
  activeRoutineRef.current = activeRoutine
  const activePhaseIndexRef = useRef(activePhaseIndex)
  activePhaseIndexRef.current = activePhaseIndex

  const remainingRef = useRef(remainingMs)
  remainingRef.current = remainingMs
  const lastWholeSecRef = useRef<number>(Math.ceil(remainingMs / 1000))

  const updateVariant = useCallback((next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
  }, [])

  useEffect(() => {
    const onPop = () => setVariant(readVariantFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const updateSlot = useCallback(
    (updater: (prev: ClassDemo['timerSlot']) => ClassDemo['timerSlot']) => {
      setClasses((prev) =>
        prev.map((cls) =>
          cls.id === activeClassId
            ? { ...cls, timerSlot: updater(cls.timerSlot) }
            : cls,
        ),
      )
    },
    [activeClassId],
  )

  // Smooth high-resolution timer loop (60fps fuse drain, drift-free delta)
  useEffect(() => {
    if (status !== 'running' && status !== 'overtime') return

    let rafId = 0
    let lastTime = performance.now()

    const step = (now: number) => {
      const rawDt = Math.min(200, now - lastTime)
      lastTime = now
      const dt = rawDt * (fastRef.current ? 10 : 1)

      if (statusRef.current === 'overtime') {
        setOvertimeMs((prev) => prev + dt)
        rafId = requestAnimationFrame(step)
        return
      }

      const nextMs = Math.max(0, remainingRef.current - dt)
      remainingRef.current = nextMs
      setRemainingMs(nextMs)

      const nextWholeSec = Math.ceil(nextMs / 1000)
      if (
        nextWholeSec < lastWholeSecRef.current &&
        nextWholeSec > 0 &&
        nextWholeSec <= 10 &&
        slotRef.current.finalTicks
      ) {
        playTimerSound(
          nextWholeSec <= 3 ? 'tickUrgent' : 'tick',
          mutedRef.current,
        )
      }
      lastWholeSecRef.current = nextWholeSec

      if (nextMs <= 0) {
        // Check auto-advance for Variant C routine mode
        const routine = activeRoutineRef.current
        const pIdx = activePhaseIndexRef.current
        if (
          variantRef.current === 'C' &&
          routine.autoAdvance &&
          pIdx < routine.phases.length - 1
        ) {
          const nextIdx = pIdx + 1
          const nextPhase = routine.phases[nextIdx]
          playTimerSound('phase', mutedRef.current)
          setActivePhaseIndex(nextIdx)
          const phaseMs = nextPhase.seconds * 1000
          setTotalMs(phaseMs)
          remainingRef.current = phaseMs
          lastWholeSecRef.current = nextPhase.seconds
          setRemainingMs(phaseMs)
          setLastEvent(
            `Auto-advanced to Phase ${nextIdx + 1}: ${nextPhase.label}`,
          )
          rafId = requestAnimationFrame(step)
          return
        }

        playTimerSound(
          alarmEffectForStyle(slotRef.current.alarmSound),
          mutedRef.current,
        )
        setShakeKey((k) => k + 1)

        if (variantRef.current === 'B' && slotRef.current.overtimeCountUp) {
          setStatus('overtime')
          setOvertimeMs(0)
          setLastEvent("Time's up! Alarm sounded — counting overtime")
          rafId = requestAnimationFrame(step)
          return
        } else {
          setStatus('alarm')
          setLastEvent("Time's up! Alarm sounded with bounded stage shake")
          return
        }
      }

      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [status])

  const setDuration = useCallback(
    (seconds: number, labelHint?: string) => {
      const clamped = Math.max(5, Math.min(5999, Math.round(seconds)))
      playTimerSound('tap', mutedRef.current)
      updateSlot((prev) => ({ ...prev, durationSec: clamped }))
      setStatus('idle')
      setTotalMs(clamped * 1000)
      remainingRef.current = clamped * 1000
      lastWholeSecRef.current = clamped
      setRemainingMs(clamped * 1000)
      setOvertimeMs(0)
      setLastEvent(
        `Set timer to ${formatShortDuration(clamped)}${labelHint ? ` (${labelHint})` : ''}`,
      )
    },
    [updateSlot],
  )

  const startOrPause = useCallback(() => {
    if (statusRef.current === 'running') {
      playTimerSound('pause', mutedRef.current)
      setStatus('paused')
      setLastEvent('Timer paused')
    } else if (statusRef.current === 'overtime') {
      playTimerSound('pause', mutedRef.current)
      setStatus('alarm')
      setLastEvent('Stopped overtime counter')
    } else if (statusRef.current === 'alarm') {
      playTimerSound('reset', mutedRef.current)
      const ms = slotRef.current.durationSec * 1000
      setStatus('idle')
      setTotalMs(ms)
      remainingRef.current = ms
      lastWholeSecRef.current = slotRef.current.durationSec
      setRemainingMs(ms)
      setOvertimeMs(0)
      setLastEvent('Alarm dismissed & timer reset')
    } else {
      playTimerSound('start', mutedRef.current)
      if (remainingRef.current <= 0) {
        const ms = slotRef.current.durationSec * 1000
        setTotalMs(ms)
        remainingRef.current = ms
        lastWholeSecRef.current = slotRef.current.durationSec
        setRemainingMs(ms)
      }
      setStatus('running')
      setLastEvent('Timer running')
    }
  }, [])

  const reset = useCallback(() => {
    playTimerSound('reset', mutedRef.current)
    const ms = slotRef.current.durationSec * 1000
    setStatus('idle')
    setTotalMs(ms)
    remainingRef.current = ms
    lastWholeSecRef.current = slotRef.current.durationSec
    setRemainingMs(ms)
    setOvertimeMs(0)
    setLastEvent(`Reset to ${formatShortDuration(slotRef.current.durationSec)}`)
  }, [])

  const adjustTime = useCallback((deltaSeconds: number) => {
    const deltaMs = deltaSeconds * 1000
    if (statusRef.current === 'alarm' || statusRef.current === 'overtime') {
      if (deltaSeconds <= 0) return
      playTimerSound('addTime', mutedRef.current)
      setTotalMs(deltaMs)
      remainingRef.current = deltaMs
      lastWholeSecRef.current = deltaSeconds
      setRemainingMs(deltaMs)
      setOvertimeMs(0)
      setStatus('running')
      setLastEvent(`Added +${formatShortDuration(deltaSeconds)} extra time`)
      return
    }

    const next = Math.max(5_000, remainingRef.current + deltaMs)
    playTimerSound(deltaSeconds > 0 ? 'addTime' : 'tap', mutedRef.current)
    remainingRef.current = next
    lastWholeSecRef.current = Math.ceil(next / 1000)
    setRemainingMs(next)
    setTotalMs((prev) => Math.max(prev, next))
    setLastEvent(
      deltaSeconds > 0
        ? `Added +${deltaSeconds}s live`
        : `Trimmed ${deltaSeconds}s live`,
    )
  }, [])

  const jumpToEightSeconds = useCallback(() => {
    playTimerSound('start', mutedRef.current)
    const eightMs = 8_000
    setTotalMs(Math.max(totalMs, 60_000))
    remainingRef.current = eightMs
    lastWholeSecRef.current = 8
    setRemainingMs(eightMs)
    setOvertimeMs(0)
    setStatus('running')
    setLastEvent('Jumped to 00:08 — watch final ticks, fuse drain & alarm shake')
  }, [totalMs])

  const loadRoutinePhase = useCallback(
    (index: number, autoStart = false) => {
      const phase = activeRoutine.phases[index]
      if (!phase) return
      playTimerSound(autoStart ? 'phase' : 'tap', mutedRef.current)
      setActivePhaseIndex(index)
      updateSlot((prev) => ({ ...prev, durationSec: phase.seconds }))
      const ms = phase.seconds * 1000
      setTotalMs(ms)
      remainingRef.current = ms
      lastWholeSecRef.current = phase.seconds
      setRemainingMs(ms)
      setOvertimeMs(0)
      setStatus(autoStart ? 'running' : 'idle')
      setLastEvent(
        `Loaded Phase ${index + 1}: ${phase.label} (${formatShortDuration(phase.seconds)})`,
      )
    },
    [activeRoutine.phases, updateSlot],
  )

  // Global keyboard shortcuts (disabled while typing or in modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.code === 'Space') {
        e.preventDefault()
        startOrPause()
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        reset()
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        setMuted((m) => !m)
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        setProjectorFocus((f) => !f)
      } else if (e.key === 'Escape') {
        if (statusRef.current === 'alarm') {
          reset()
        } else if (projectorFocus) {
          setProjectorFocus(false)
        }
      } else if (e.key === '1') {
        setDuration(60, '1 min')
      } else if (e.key === '3') {
        setDuration(180, '3 min')
      } else if (e.key === '5') {
        setDuration(300, '5 min')
      } else if (e.key === '0') {
        setDuration(600, '10 min')
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        adjustTime(60)
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        adjustTime(-30)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [startOrPause, reset, setDuration, adjustTime, projectorFocus])

  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0
  const zone = getTimerZone(remainingMs, totalMs, status)

  const ctx: TimerContext = {
    classes,
    activeClass,
    slot,
    status,
    remainingMs,
    totalMs,
    overtimeMs,
    zone,
    progress,
    shakeKey,
    muted,
    fastPreview,
    projectorFocus,
    lastEvent,
    activeRoutine,
    activePhaseIndex,
    actions: {
      selectClass: (id) => {
        const nextCls = classes.find((c) => c.id === id)
        if (!nextCls) return
        playTimerSound('tap', muted)
        setActiveClassId(id)
        const ms = nextCls.timerSlot.durationSec * 1000
        setStatus('idle')
        setTotalMs(ms)
        remainingRef.current = ms
        lastWholeSecRef.current = nextCls.timerSlot.durationSec
        setRemainingMs(ms)
        setOvertimeMs(0)
        setActivePhaseIndex(0)
        setLastEvent(`Switched to ${nextCls.name}`)
      },
      toggleMute: () => {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global sound muted' : 'Global sound unmuted')
          return next
        })
      },
      toggleFastPreview: () => {
        setFastPreview((prev) => {
          const next = !prev
          setLastEvent(
            next
              ? '10× evaluation speed ON (countdown runs 10× faster)'
              : 'Returned to 1× real-time pace',
          )
          return next
        })
      },
      toggleProjectorFocus: () => {
        setProjectorFocus((prev) => {
          const next = !prev
          setLastEvent(
            next
              ? 'Projector Focus ON — chrome hidden for back-row visibility'
              : 'Exited Projector Focus',
          )
          return next
        })
      },
      setDuration,
      startOrPause,
      reset,
      adjustTime,
      jumpToEightSeconds,
      dismissAlarm: reset,
      setActivityLabel: (label) => {
        updateSlot((prev) => ({ ...prev, activityLabel: label }))
        setLastEvent(
          label ? `Updated prompt to "${label}"` : 'Cleared activity prompt',
        )
      },
      setAlarmSound: (style: AlarmStyle) => {
        updateSlot((prev) => ({ ...prev, alarmSound: style }))
        setLastEvent(`Alarm style set to ${style}`)
      },
      previewAlarm: (style?: AlarmStyle) => {
        const chosen = style ?? slot.alarmSound
        playTimerSound(alarmEffectForStyle(chosen), muted)
        setShakeKey((k) => k + 1)
        setLastEvent(`Previewed "${chosen}" alarm sound`)
      },
      toggleFinalTicks: () => {
        updateSlot((prev) => ({ ...prev, finalTicks: !prev.finalTicks }))
        setLastEvent(
          !slot.finalTicks
            ? 'Final 10-second ticks enabled'
            : 'Final 10-second ticks muted',
        )
      },
      toggleOvertimeCountUp: () => {
        updateSlot((prev) => ({
          ...prev,
          overtimeCountUp: !prev.overtimeCountUp,
        }))
        setLastEvent(
          !slot.overtimeCountUp
            ? 'At zero: count up overtime (+00:01)'
            : 'At zero: stop and hold alarm',
        )
      },
      saveCustomPreset: (label, seconds) => {
        const id = `custom-${Date.now()}`
        updateSlot((prev) => ({
          ...prev,
          presets: [...prev.presets, { id, label, seconds }],
        }))
        playTimerSound('addTime', muted)
        setLastEvent(
          `Saved "${label}" (${formatShortDuration(seconds)}) to ${activeClass.name}`,
        )
      },
      deletePreset: (id) => {
        updateSlot((prev) => ({
          ...prev,
          presets: prev.presets.filter((p) => p.id !== id),
        }))
        setLastEvent('Removed custom preset')
      },
      setActiveRoutine: (routineId) => {
        const found = slot.routines.find((r) => r.id === routineId)
        if (!found) return
        updateSlot((prev) => ({
          ...prev,
          activeRoutineId: routineId,
          durationSec: found.phases[0]?.seconds ?? prev.durationSec,
        }))
        setActivePhaseIndex(0)
        const ms = (found.phases[0]?.seconds ?? 60) * 1000
        setStatus('idle')
        setTotalMs(ms)
        remainingRef.current = ms
        lastWholeSecRef.current = Math.ceil(ms / 1000)
        setRemainingMs(ms)
        setOvertimeMs(0)
        setLastEvent(`Selected routine: ${found.name}`)
      },
      loadRoutinePhase,
      nextRoutinePhase: () => {
        if (activePhaseIndex < activeRoutine.phases.length - 1) {
          loadRoutinePhase(activePhaseIndex + 1, true)
        }
      },
      toggleRoutineAutoAdvance: () => {
        updateSlot((prev) => ({
          ...prev,
          routines: prev.routines.map((r) =>
            r.id === activeRoutine.id
              ? { ...r, autoAdvance: !r.autoAdvance }
              : r,
          ),
        }))
        setLastEvent(
          !activeRoutine.autoAdvance
            ? 'Routine auto-advance enabled'
            : 'Routine switched to manual advance',
        )
      },
      addRoutinePhase: (label, seconds) => {
        const accents = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C']
        const accent = accents[activeRoutine.phases.length % accents.length]
        updateSlot((prev) => ({
          ...prev,
          routines: prev.routines.map((r) =>
            r.id === activeRoutine.id
              ? {
                  ...r,
                  phases: [
                    ...r.phases,
                    { id: `ph-${Date.now()}`, label, seconds, accent },
                  ],
                }
              : r,
          ),
        }))
        setLastEvent(`Added phase "${label}" (${formatShortDuration(seconds)})`)
      },
      removeRoutinePhase: (phaseId) => {
        updateSlot((prev) => ({
          ...prev,
          routines: prev.routines.map((r) =>
            r.id === activeRoutine.id
              ? { ...r, phases: r.phases.filter((p) => p.id !== phaseId) }
              : r,
          ),
        }))
        setActivePhaseIndex(0)
        setLastEvent('Removed routine phase')
      },
      resetDemo: () => {
        const fresh = createInitialClasses()
        setClasses(fresh)
        setActiveClassId('cls-5a')
        const ms = fresh[0].timerSlot.durationSec * 1000
        setStatus('idle')
        setTotalMs(ms)
        remainingRef.current = ms
        lastWholeSecRef.current = fresh[0].timerSlot.durationSec
        setRemainingMs(ms)
        setOvertimeMs(0)
        setActivePhaseIndex(0)
        setFastPreview(false)
        setProjectorFocus(false)
        setLastEvent('Demo reset to default Timer state')
      },
    },
  }

  return (
    <>
      {variant === 'A' && <VariantA ctx={ctx} />}
      {variant === 'B' && <VariantB ctx={ctx} />}
      {variant === 'C' && <VariantC ctx={ctx} />}
      {variant === 'D' && <VariantD ctx={ctx} />}

      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        onChange={updateVariant}
      />
    </>
  )
}
