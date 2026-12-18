import { useEffect, useMemo, useRef, useState } from 'react'
import { clampSuspenseDuration } from '../../model/picker'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

type ClawStage = 'idle' | 'gliding' | 'dropping' | 'grabbing' | 'hoisting' | 'caught'

// Zero-yellow neo-brutalist plushie/capsule accents.
const BIN_ACCENTS = [
  '#2563EB', // Electric Cobalt
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#EA580C', // Burnt Orange
  '#E11D48', // Hot Rose
  '#16A34A', // Emerald
] as const

const PLUSH_TILTS_DEG = [-2.5, 2, -1.5, 2.5, -2, 1.5] as const

interface PileRow {
  rowIndex: number
  students: Student[]
}

interface PileSlotPos {
  x: number
  dropCableLen: number
}

interface PileLayout {
  rows: PileRow[]
  slotsById: Map<string, PileSlotPos>
  cabinetHeightPx: number
  avatarSize: number
  cardClass: string
  nameClass: string
  rowGapClass: string
  pileGapClass: string
}

function buildBinStudents(
  remaining: Student[],
  eligible: Student[],
  winner: Student | null,
  includeWinner: boolean,
): Student[] {
  const base = remaining.length > 0 ? [...remaining] : [...eligible]
  if (includeWinner && winner && !base.some((s) => s.id === winner.id)) {
    base.push(winner)
  }
  return base
}

/**
 * Lay out all remaining eligible Students in a staggered multi-row plushie pile
 * with auto-scaling density for 1 to 40+ Students and exact crane drop targets.
 */
function computePileLayout(students: Student[]): PileLayout {
  const count = students.length
  let targetRows = 1
  let avatarSize = 44
  let cardClass = 'px-2.5 py-2 rounded-2xl border-[3px]'
  let nameClass = 'mt-1 max-w-[74px] text-xs'
  let rowGapClass = 'gap-2.5'
  let pileGapClass = 'gap-y-2'
  let cabinetHeightPx = 360
  let rowHeightPx = 80

  if (count > 40) {
    targetRows = Math.ceil(count / 10)
    avatarSize = 20
    cardClass = 'px-1 py-0.5 rounded-xl border-2'
    nameClass = 'mt-0.5 max-w-[46px] text-[10px] leading-tight'
    rowGapClass = 'gap-1'
    pileGapClass = 'gap-y-1'
    cabinetHeightPx = 440
    rowHeightPx = 42
  } else if (count > 27) {
    targetRows = 4
    avatarSize = 24
    cardClass = 'px-1.5 py-1 rounded-xl border-2'
    nameClass = 'mt-0.5 max-w-[54px] text-[10px] leading-tight'
    rowGapClass = 'gap-1'
    pileGapClass = 'gap-y-1'
    cabinetHeightPx = 420
    rowHeightPx = 48
  } else if (count > 14) {
    targetRows = 3
    avatarSize = 30
    cardClass = 'px-1.5 py-1 rounded-2xl border-[2.5px]'
    nameClass = 'mt-0.5 max-w-[60px] text-[11px] leading-tight'
    rowGapClass = 'gap-1.5'
    pileGapClass = 'gap-y-1.5'
    cabinetHeightPx = 400
    rowHeightPx = 58
  } else if (count > 6) {
    targetRows = 2
    avatarSize = 36
    cardClass = 'px-2 py-1.5 rounded-2xl border-[3px]'
    nameClass = 'mt-1 max-w-[68px] text-xs'
    rowGapClass = 'gap-2'
    pileGapClass = 'gap-y-1.5'
    cabinetHeightPx = 380
    rowHeightPx = 68
  }

  const rows: PileRow[] = []
  let cursor = 0
  for (let r = 0; r < targetRows && cursor < count; r++) {
    const remainingCount = count - cursor
    const rowsLeft = targetRows - r
    const take = Math.ceil(remainingCount / rowsLeft)
    rows.push({
      rowIndex: r,
      students: students.slice(cursor, cursor + take),
    })
    cursor += take
  }

  const maxCols = rows.reduce((m, r) => Math.max(m, r.students.length), 1)
  const slotStep = 80 / Math.max(1, maxCols)
  const pileHeight = rows.length * rowHeightPx + 18
  const pileTopY = cabinetHeightPx - pileHeight
  const slotsById = new Map<string, PileSlotPos>()

  for (const row of rows) {
    const rowSpan = (row.students.length - 1) * slotStep
    const staggerShift = rows.length > 1 ? (row.rowIndex % 2 === 1 ? 2 : -2) : 0
    const dropCableLen = Math.max(
      72,
      Math.round(pileTopY + row.rowIndex * rowHeightPx + rowHeightPx * 0.25 - 58),
    )
    row.students.forEach((student, colIdx) => {
      const rawX = 50 - rowSpan / 2 + colIdx * slotStep + staggerShift
      const x = Math.min(91, Math.max(9, Math.round(rawX * 10) / 10))
      slotsById.set(student.id, { x, dropCableLen })
    })
  }

  return {
    rows,
    slotsById,
    cabinetHeightPx,
    avatarSize,
    cardClass,
    nameClass,
    rowGapClass,
    pileGapClass,
  }
}

function pickDecoyStops(
  activeBin: Student[],
  winnerId: string,
  slotsById: Map<string, PileSlotPos>,
  targetX: number,
): number[] {
  const candidates = activeBin
    .filter((s) => s.id !== winnerId)
    .map((s) => slotsById.get(s.id)?.x ?? 50)
    .filter((x) => Math.abs(x - targetX) >= 10)

  if (candidates.length === 0) {
    return [targetX < 50 ? 78 : 22]
  }

  const sorted = [...candidates].sort((a, b) => a - b)
  const first = targetX >= 50 ? sorted[0] : sorted[sorted.length - 1]
  const second = sorted.find((x) => Math.abs(x - first) >= 14 && Math.abs(x - targetX) >= 10)
  return second !== undefined ? [first, second] : [first]
}

export function ClawMachineMode({
  eligible,
  remaining,
  winner,
  phase,
  muted,
  reducedMotion,
  suspenseDurationSec,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const liveBin = useMemo(
    () => buildBinStudents(remaining, eligible, winner, phase !== 'idle'),
    [remaining, eligible, winner, phase],
  )
  const [lockedBin, setLockedBin] = useState<Student[] | null>(null)
  const binStudents = phase === 'idle' ? liveBin : (lockedBin ?? liveBin)
  const layout = useMemo(() => computePileLayout(binStudents), [binStudents])

  const [stage, setStage] = useState<ClawStage>('idle')
  const [clawX, setClawX] = useState(50)
  const [cableLen, setCableLen] = useState(24)
  const [clawsClosed, setClawsClosed] = useState(false)
  const [timingMs, setTimingMs] = useState({
    glide: 300,
    drop: 450,
    hoist: 650,
  })

  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete
  const remainingRef = useRef(remaining)
  remainingRef.current = remaining
  const eligibleRef = useRef(eligible)
  eligibleRef.current = eligible
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec

  useEffect(() => {
    if (phase === 'idle') {
      setLockedBin(null)
      setStage('idle')
      setClawX(50)
      setCableLen(24)
      setClawsClosed(false)
      return
    }

    if (phase !== 'running' || !winner) return

    const activeBin = buildBinStudents(
      remainingRef.current,
      eligibleRef.current,
      winner,
      true,
    )
    setLockedBin(activeBin)
    const activeLayout = computePileLayout(activeBin)
    const winnerSlot = activeLayout.slotsById.get(winner.id) ?? {
      x: 50,
      dropCableLen: 180,
    }

    completedRef.current = false

    if (reducedMotion) {
      setClawX(winnerSlot.x)
      setCableLen(28)
      setClawsClosed(true)
      setStage('caught')
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    const clampedSec = clampSuspenseDuration(suspenseDurationSecRef.current)
    const totalMs = clampedSec * 1000 - 100
    setTimingMs({
      glide: Math.max(120, Math.round(totalMs * 0.11)),
      drop: Math.max(140, Math.round(totalMs * 0.16)),
      hoist: Math.max(180, Math.round(totalMs * 0.25)),
    })

    const decoys = pickDecoyStops(
      activeBin,
      winner.id,
      activeLayout.slotsById,
      winnerSlot.x,
    )

    setStage('gliding')
    setClawsClosed(false)
    setCableLen(22)
    playPickerSound('crank', mutedRef.current)

    const timers: number[] = []

    if (decoys.length >= 2) {
      timers.push(
        window.setTimeout(() => {
          setClawX(decoys[0])
          playPickerSound('tick', mutedRef.current, 0)
        }, Math.round(totalMs * 0.03)),
      )
      timers.push(
        window.setTimeout(() => {
          setClawX(decoys[1])
          playPickerSound('tick', mutedRef.current, 1)
        }, Math.round(totalMs * 0.18)),
      )
      timers.push(
        window.setTimeout(() => {
          setClawX(winnerSlot.x)
          playPickerSound('tick', mutedRef.current, 2)
        }, Math.round(totalMs * 0.32)),
      )
    } else {
      timers.push(
        window.setTimeout(() => {
          setClawX(decoys[0])
          playPickerSound('tick', mutedRef.current, 0)
        }, Math.round(totalMs * 0.04)),
      )
      timers.push(
        window.setTimeout(() => {
          setClawX(winnerSlot.x)
          playPickerSound('tick', mutedRef.current, 2)
        }, Math.round(totalMs * 0.24)),
      )
    }

    timers.push(
      window.setTimeout(() => {
        setStage('dropping')
        setCableLen(winnerSlot.dropCableLen)
        playPickerSound('tick', mutedRef.current, 1)
      }, Math.round(totalMs * 0.45)),
    )

    timers.push(
      window.setTimeout(() => {
        setStage('grabbing')
        setClawsClosed(true)
        playPickerSound('grab', mutedRef.current)
      }, Math.round(totalMs * 0.63)),
    )

    timers.push(
      window.setTimeout(() => {
        setStage('hoisting')
        setCableLen(24)
        playPickerSound('clunk', mutedRef.current, 2)
      }, Math.round(totalMs * 0.73)),
    )

    timers.push(
      window.setTimeout(() => {
        playPickerSound('tick', mutedRef.current, 3)
      }, Math.round(totalMs * 0.82)),
    )

    timers.push(
      window.setTimeout(() => {
        playPickerSound('tick', mutedRef.current, 4)
      }, Math.round(totalMs * 0.91)),
    )

    timers.push(
      window.setTimeout(() => {
        setStage('caught')
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, totalMs),
    )

    return () => {
      for (const t of timers) window.clearTimeout(t)
    }
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const isLiftingWinner =
    winner !== null &&
    (stage === 'hoisting' || stage === 'caught' || phase === 'revealed')
  const isHoisting = stage === 'hoisting' && !reducedMotion
  const carriageTransitionMs =
    stage === 'idle' ? 200 : reducedMotion ? 0 : timingMs.glide
  const cableTransitionMs =
    stage === 'idle'
      ? 200
      : reducedMotion
        ? 0
        : stage === 'dropping'
          ? timingMs.drop
          : timingMs.hoist

  const accentIndexById = useMemo(() => {
    const map = new Map<string, string>()
    binStudents.forEach((s, idx) => {
      map.set(s.id, BIN_ACCENTS[idx % BIN_ACCENTS.length])
    })
    return map
  }, [binStudents])

  return (
    <div className="flex flex-col items-center py-2">
      <div className="w-full max-w-[820px] rounded-2xl border-[4px] border-[#111111] bg-[#2563EB] p-4 shadow-[8px_8px_0_#111111] sm:p-5">
        {/* Arcade Marquee Header */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-4 py-2 text-white">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-num text-sm font-extrabold tracking-widest text-[#60A5FA] uppercase">
              ARCADE CLAW
            </span>
            <span className="rounded border border-[#60A5FA]/40 bg-[#1E3A8A] px-2 py-0.5 font-mono-num text-xs font-bold text-white">
              {binStudents.length} in bin
            </span>
          </div>
          <span
            className={`rounded px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase ${
              stage === 'caught'
                ? 'bg-[#16A34A]'
                : stage === 'hoisting'
                  ? 'bg-[#EA580C]'
                  : 'bg-[#2563EB]'
            }`}
          >
            {stage === 'idle' ? 'READY' : stage}
          </span>
        </div>

        {/* Glass Cabinet Window */}
        <div
          className="relative w-full overflow-hidden rounded-xl border-[4px] border-[#111111] bg-[#EFF6FF]"
          style={{ height: `${layout.cabinetHeightPx}px` }}
        >
          {/* Overhead Crane Gantry Rail */}
          <div className="absolute top-3 right-3 left-3 h-3 rounded-full border-2 border-[#111111] bg-[#111111]" />

          {/* Moving Crane Carriage + Cable + Claw */}
          <div
            className="absolute top-1 z-20 flex -translate-x-1/2 flex-col items-center ease-in-out"
            style={{
              left: `${clawX}%`,
              transitionProperty: 'left',
              transitionDuration: `${carriageTransitionMs}ms`,
            }}
          >
            <div className="flex h-7 w-14 items-center justify-center rounded-md border-[3px] border-[#111111] bg-[#2563EB] shadow-[2px_2px_0_#111111]">
              <div className="h-2 w-7 rounded-full bg-[#60A5FA]" />
            </div>

            <div
              className="w-1.5 bg-[#111111]"
              style={{
                height: `${cableLen}px`,
                transitionProperty: 'height',
                transitionDuration: `${cableTransitionMs}ms`,
                transitionTimingFunction:
                  stage === 'dropping'
                    ? 'cubic-bezier(0.4, 0, 1, 1)'
                    : 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            <div
              className={`relative -mt-1 flex flex-col items-center ${
                isHoisting ? 'animate-claw-strain' : ''
              }`}
            >
              <svg
                width="74"
                height="44"
                viewBox="0 0 74 44"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="37" cy="8" r="7" fill="#111111" />
                <path
                  d={clawsClosed ? 'M33 10 L18 24 L26 40' : 'M33 10 L10 24 L14 38'}
                  stroke="#111111"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={clawsClosed ? 'M41 10 L56 24 L48 40' : 'M41 10 L64 24 L60 38'}
                  stroke="#111111"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {isLiftingWinner && winner && (
                <div
                  className="-mt-3 flex flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-white px-4 py-2 shadow-[5px_5px_0_#2563EB]"
                  style={{
                    borderTopColor: accentIndexById.get(winner.id) ?? '#2563EB',
                    borderTopWidth: '6px',
                  }}
                >
                  <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF]">
                    <DoodleAvatar
                      avatar={winner.avatar}
                      size={52}
                      bg="#EFF6FF"
                      accent={accentIndexById.get(winner.id) ?? '#2563EB'}
                    />
                  </div>
                  <span className="mt-1 font-space text-base font-extrabold text-[#111111]">
                    {firstName(winner)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Staggered Multi-Row Plushie / Capsule Pile */}
          <div
            className={`absolute right-0 bottom-0 left-0 flex flex-col items-center border-t-[3px] border-[#111111] bg-[#F7F5EE] px-3 pt-2.5 pb-2.5 ${layout.pileGapClass}`}
          >
            {layout.rows.map((row) => {
              const staggerClass =
                layout.rows.length > 1
                  ? row.rowIndex % 2 === 1
                    ? 'translate-x-2'
                    : '-translate-x-2'
                  : ''
              return (
                <div
                  key={row.rowIndex}
                  className={`flex w-full items-end justify-center ${layout.rowGapClass} ${staggerClass}`}
                >
                  {row.students.map((student, colIdx) => {
                    const isWinnerSlot = winner?.id === student.id
                    const pickedUp = isLiftingWinner && isWinnerSlot
                    const beingGrabbed = stage === 'grabbing' && isWinnerSlot
                    const accent = accentIndexById.get(student.id) ?? '#2563EB'
                    const tilt = reducedMotion
                      ? 0
                      : PLUSH_TILTS_DEG[
                          (row.rowIndex * 3 + colIdx) % PLUSH_TILTS_DEG.length
                        ]

                    if (pickedUp) {
                      return (
                        <div
                          key={student.id}
                          aria-hidden="true"
                          className={`flex flex-col items-center border-dashed border-[#111111]/25 bg-white/30 opacity-40 ${layout.cardClass}`}
                        >
                          <div
                            style={{
                              width: layout.avatarSize + 4,
                              height: layout.avatarSize + 4,
                            }}
                          />
                          <span
                            className={`invisible truncate font-extrabold ${layout.nameClass}`}
                          >
                            {firstName(student)}
                          </span>
                        </div>
                      )
                    }

                    return (
                      <div
                        key={student.id}
                        className={`flex flex-col items-center bg-white shadow-[2px_2px_0_#111111] transition-transform duration-150 ${
                          beingGrabbed
                            ? 'scale-105 ring-4 ring-[#2563EB]'
                            : ''
                        } ${layout.cardClass}`}
                        style={{
                          borderColor: '#111111',
                          borderTopColor: accent,
                          borderTopWidth: layout.avatarSize <= 24 ? '4px' : '6px',
                          transform: beingGrabbed
                            ? 'rotate(0deg) scale(1.06)'
                            : `rotate(${tilt}deg)`,
                        }}
                      >
                        <div className="overflow-hidden rounded-full border-2 border-[#111111] bg-[#FFFFFF]">
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={layout.avatarSize}
                            bg="#FFFFFF"
                            accent={accent}
                          />
                        </div>
                        <span
                          className={`truncate font-extrabold text-[#111111] ${layout.nameClass}`}
                        >
                          {firstName(student)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>

        {/* Arcade Control Deck */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono-num text-xs font-extrabold text-white">
            Drop the claw or press{' '}
            <kbd className="rounded border border-white/40 bg-[#111111] px-1.5 py-0.5 text-[#60A5FA]">
              Space
            </kbd>{' '}
            · {clampSuspenseDuration(suspenseDurationSec)}s Hunt
          </span>
          <button
            type="button"
            data-picker-trigger="true"
            onClick={onTrigger}
            disabled={isRunning || eligible.length === 0}
            className="tactile-press inline-flex min-h-12 items-center rounded-md border-2 border-[#111111] bg-[#DC2626] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#B91C1C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
          >
            {isRunning ? 'Grabbing…' : 'Drop Claw'}
          </button>
        </div>
      </div>
    </div>
  )
}
