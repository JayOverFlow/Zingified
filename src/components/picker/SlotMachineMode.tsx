import { useEffect, useRef, useState } from 'react'
import { clampSuspenseDuration } from '../../model/picker'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'

import type { PickerModeStageProps } from './types'

export type { PickerPhase } from './types'

const FALLBACK_STUDENT: Student = {
  id: 'empty',
  name: 'No Students',
  avatar: 'stars',
}

function getTriplet(
  centerIdx: number,
  pool: Student[],
): [Student, Student, Student] {
  const len = pool.length
  if (len === 0) return [FALLBACK_STUDENT, FALLBACK_STUDENT, FALLBACK_STUDENT]
  const prev = pool[(centerIdx - 1 + len) % len]
  const curr = pool[((centerIdx % len) + len) % len]
  const next = pool[(centerIdx + 1) % len]
  return [prev, curr, next]
}

export function SlotMachineMode({
  eligible,
  winner,
  phase,
  muted,
  reducedMotion,
  suspenseDurationSec,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const [rows, setRows] = useState<[Student, Student, Student]>(() =>
    getTriplet(1, eligible.length > 0 ? eligible : [FALLBACK_STUDENT]),
  )
  const [stepPulse, setStepPulse] = useState(0)
  const [leverPulled, setLeverPulled] = useState(false)
  const completedRef = useRef(false)
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const eligibleRef = useRef(eligible)
  eligibleRef.current = eligible
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec

  useEffect(() => {
    if (phase === 'idle') {
      const pool = eligible.length > 0 ? eligible : [FALLBACK_STUDENT]
      setRows(getTriplet(1, pool))
    }
  }, [phase, eligible])

  useEffect(() => {
    if (phase !== 'running' || !winner) return

    completedRef.current = false
    if (!reducedMotion) {
      setLeverPulled(true)
    }
    playPickerSound('lever', mutedRef.current)

    const leverTimer = window.setTimeout(() => setLeverPulled(false), 320)
    const pool =
      eligibleRef.current.length > 0 ? eligibleRef.current : [winner]
    const foundIndex = pool.findIndex((s) => s.id === winner.id)
    const winnerIndex = foundIndex >= 0 ? foundIndex : 0

    if (reducedMotion) {
      setRows(getTriplet(winnerIndex, pool))
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => {
        window.clearTimeout(leverTimer)
        window.clearTimeout(t)
      }
    }

    const clampedSec = clampSuspenseDuration(suspenseDurationSecRef.current)
    const totalSteps = Math.round(18 + clampedSec * 4)
    const rawDelays = Array.from(
      { length: totalSteps },
      (_, i) => 45 + Math.pow((i + 1) / totalSteps, 3) * 240,
    )
    const rawTotal = rawDelays.reduce((sum, d) => sum + d, 0)
    const targetMs = clampedSec * 1000
    const revealDelay = 80
    const scale = targetMs / rawTotal
    const startIndex =
      (((winnerIndex - totalSteps) % pool.length) + pool.length) % pool.length
    const timers: number[] = []
    let cumulativeRaw = 0

    for (let step = 1; step <= totalSteps; step++) {
      cumulativeRaw += rawDelays[step - 1]
      const scheduledMs = Math.round(cumulativeRaw * scale)

      const t = window.setTimeout(() => {
        const idx = (startIndex + step) % pool.length
        setRows(getTriplet(idx, pool))
        setStepPulse((p) => p + 1)

        if (step < totalSteps) {
          playPickerSound('tick', mutedRef.current, step % 5)
        } else {
          playPickerSound('clunk', mutedRef.current, 2)
          const revealTimer = window.setTimeout(() => {
            if (!completedRef.current) {
              completedRef.current = true
              playPickerSound('reveal', mutedRef.current)
              onRevealCompleteRef.current()
            }
          }, revealDelay)
          timers.push(revealTimer)
        }
      }, scheduledMs)

      timers.push(t)
    }

    return () => {
      window.clearTimeout(leverTimer)
      for (const t of timers) window.clearTimeout(t)
    }
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const isRevealed = phase === 'revealed' && winner !== null
  const leverTransition = leverPulled
    ? 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)'
    : 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1)'

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="flex w-full max-w-[740px] items-center justify-center gap-0">
        {/* Main Arcade Cabinet */}
        <div className="relative z-10 w-full max-w-[620px] rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111] sm:p-6">
          {/* Marquee Top */}
          <div className="mb-4 flex items-center justify-between rounded-xl border-[3px] border-[#111111] bg-[#111111] px-4 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <span
                className={`h-3 w-3 rounded-full border border-white/50 ${
                  isRevealed ? 'bg-[#16A34A]' : 'bg-[#60A5FA]'
                }`}
                aria-hidden="true"
              />
              <span className="font-mono-num text-sm font-extrabold tracking-widest text-[#60A5FA] uppercase sm:text-base">
                ZING-777 · 3-ROW PAYLINE
              </span>
            </div>
            <span className="rounded bg-[#2563EB] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase">
              {isRunning ? 'ROLLING…' : isRevealed ? 'LOCKED!' : 'READY'}
            </span>
          </div>

          {/* 3-Row Vertical Drum Window (PREV / PAYLINE / NEXT) */}
          <div className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] p-3 sm:p-4">
            <div className="flex flex-col gap-2.5">
              {rows.map((student, rowIndex) => {
                const isMiddle = rowIndex === 1
                const isWinnerLocked = isMiddle && isRevealed

                return (
                  <div
                    key={`${rowIndex}-${student.id}-${isMiddle ? stepPulse : 0}`}
                    className={`relative flex items-center justify-between rounded-xl border-[3px] px-4 transition-colors ${
                      isMiddle
                        ? isWinnerLocked
                          ? 'min-h-[96px] border-[#111111] bg-[#EFF6FF] py-3.5 shadow-[4px_4px_0_#2563EB] ring-4 ring-[#2563EB]/30'
                          : 'min-h-[96px] border-[#111111] bg-white py-3.5 shadow-[4px_4px_0_#111111]'
                        : 'min-h-[62px] border-[#111111]/30 bg-white/70 py-2 opacity-55'
                    }`}
                  >
                    {isMiddle && (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 -left-3.5 -translate-y-1/2 rounded-r border-[3px] border-[#111111] bg-[#2563EB] px-1 py-1.5 font-mono-num text-xs font-extrabold text-white"
                        >
                          ▶
                        </span>
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 -right-3.5 -translate-y-1/2 rounded-l border-[3px] border-[#111111] bg-[#2563EB] px-1 py-1.5 font-mono-num text-xs font-extrabold text-white"
                        >
                          ◀
                        </span>
                      </>
                    )}

                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`shrink-0 overflow-hidden rounded-full border-[#111111] bg-white ${
                          isMiddle ? 'border-[3px]' : 'border-2'
                        }`}
                      >
                        <DoodleAvatar
                          avatar={student.avatar}
                          size={isMiddle ? 62 : 40}
                          bg={isWinnerLocked ? '#EFF6FF' : '#FFFFFF'}
                          accent="#2563EB"
                        />
                      </div>

                      <div className="min-w-0">
                        <div
                          className={`truncate font-extrabold tracking-tight text-[#111111] ${
                            isMiddle
                              ? 'text-2xl sm:text-4xl'
                              : 'text-base sm:text-lg'
                          }`}
                        >
                          {student.name}
                        </div>
                        {isMiddle && (
                          <div className="font-mono-num text-xs font-bold text-[#2563EB] uppercase">
                            {isWinnerLocked
                              ? 'Center Payline Winner'
                              : isRunning
                                ? 'Spinning payline…'
                                : 'Middle row gets picked'}
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded border-2 px-2.5 py-1 font-mono-num text-xs font-extrabold uppercase ${
                        isMiddle
                          ? isWinnerLocked
                            ? 'border-[#111111] bg-[#16A34A] text-white'
                            : 'border-[#111111] bg-[#111111] text-[#60A5FA]'
                          : 'border-transparent bg-transparent text-neutral-500'
                      }`}
                    >
                      {isMiddle
                        ? isWinnerLocked
                          ? 'PICKED'
                          : 'PAYLINE'
                        : rowIndex === 0
                          ? 'PREV'
                          : 'NEXT'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bottom Cabinet Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-neutral-600">
              Pull the lever or press{' '}
              <kbd className="rounded border border-[#111111] bg-[#F7F5EE] px-1.5 py-0.5 text-[#111111]">
                Space
              </kbd>
            </span>

            <button
              type="button"
              data-picker-trigger="true"
              onClick={onTrigger}
              disabled={isRunning || eligible.length === 0}
              className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
            >
              {isRunning ? 'Rolling Drum…' : 'Pull Lever'}
            </button>
          </div>
        </div>

        {/* Pullable Mechanical Lever on Vertical Cabinet Slot Track */}
        <div className="hidden flex-col items-center sm:flex">
          <button
            type="button"
            data-picker-trigger="true"
            data-lever-pulled={leverPulled ? 'true' : 'false'}
            onClick={onTrigger}
            disabled={isRunning || eligible.length === 0}
            aria-label="Pull slot machine lever"
            className="group relative flex h-[264px] min-h-11 w-16 min-w-11 flex-col items-center justify-center focus-visible:outline-offset-4 disabled:opacity-60"
            style={{ perspective: '280px' }}
          >
            {/* Cabinet Side Bracket + Vertical Recessed Slot Track */}
            <div
              aria-hidden="true"
              data-lever-track="vertical"
              className="absolute top-[96px] left-0 flex h-[156px] w-14 items-start justify-center rounded-r-xl border-y-[3px] border-r-[3px] border-[#111111] bg-[#2563EB] py-3 shadow-[4px_4px_0_#111111]"
            >
              {/* Recessed Vertical Slot Groove */}
              <div className="relative h-full w-4 rounded-full border-2 border-[#111111] bg-[#111111] shadow-[inset_0_2px_0_rgba(255,255,255,0.18)]">
                {/* Sliding Track Carriage */}
                <div
                  className="absolute top-1 left-1/2 h-6 w-7 -translate-x-1/2 rounded border-2 border-[#111111] bg-[#EFF6FF] shadow-[2px_2px_0_#111111]"
                  style={{
                    transform: leverPulled
                      ? 'translateY(96px)'
                      : 'translateY(0px)',
                    transition: leverTransition,
                  }}
                />
              </div>
            </div>

            {/* 2.5D Foreshortened Lever Arm + Knob (pulls straight down toward viewer, no sideways Z rotation) */}
            <div
              aria-hidden="true"
              data-lever-arm="true"
              className="pointer-events-none absolute top-2 left-7 flex -translate-x-1/2 flex-col items-center"
              style={{
                transformOrigin: 'center 124px',
                transform: leverPulled
                  ? 'translateY(96px) rotateX(-54deg) scale(1.16)'
                  : 'translateY(0px) rotateX(0deg) scale(1)',
                transition: leverTransition,
              }}
            >
              <div
                className="h-14 w-14 rounded-full border-[3px] border-[#111111] bg-[#DC2626] transition-transform duration-150 group-hover:scale-105"
                style={{
                  boxShadow: leverPulled
                    ? '6px 8px 0 #111111'
                    : '4px 4px 0 #111111',
                }}
              >
                <div className="mt-2 ml-2.5 h-3 w-3 rounded-full bg-white/75" />
              </div>
              <div
                className="-mt-1 w-3.5 origin-bottom border-x-[3px] border-[#111111] bg-neutral-300"
                style={{
                  height: '58px',
                  transform: leverPulled ? 'scaleY(0.68)' : 'scaleY(1)',
                  transition: leverTransition,
                }}
              />
              <div className="-mt-1 h-6 w-6 rounded-full border-[3px] border-[#111111] bg-[#111111]" />
            </div>
          </button>
          <span className="mt-1 font-mono-num text-[11px] font-extrabold tracking-wider text-[#111111] uppercase">
            PULL!
          </span>
        </div>
      </div>
    </div>
  )
}
