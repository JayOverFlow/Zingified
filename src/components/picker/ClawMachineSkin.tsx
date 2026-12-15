import { useEffect, useMemo, useRef, useState } from 'react'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerSkinStageProps } from './types'

type ClawStage = 'idle' | 'gliding' | 'dropping' | 'grabbing' | 'hoisting' | 'caught'

const BIN_ACCENTS = [
  '#2563EB', // Cobalt
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#EA580C', // Orange
  '#E11D48', // Rose
  '#16A34A', // Emerald
]

function buildBinStudents(
  remaining: Student[],
  eligible: Student[],
  winner: Student | null,
  includeWinner: boolean,
): Student[] {
  const source = remaining.length > 0 ? remaining : eligible
  const picked: Student[] = []
  if (includeWinner && winner) picked.push(winner)
  for (const s of source) {
    if (picked.length >= 6) break
    if (!picked.some((p) => p.id === s.id)) {
      picked.push(s)
    }
  }
  return picked.sort((a, b) => a.id.localeCompare(b.id))
}

function slotCenterX(index: number, total: number): number {
  if (total <= 1) return 50
  const step = 76 / (total - 1)
  return 12 + index * step
}

export function ClawMachineSkin({
  eligible,
  remaining,
  winner,
  phase,
  muted,
  reducedMotion,
  onTrigger,
  onRevealComplete,
}: PickerSkinStageProps) {
  const liveBin = useMemo(
    () => buildBinStudents(remaining, eligible, winner, phase !== 'idle'),
    [remaining, eligible, winner, phase],
  )
  const [lockedBin, setLockedBin] = useState<Student[] | null>(null)
  const binStudents = phase === 'idle' ? liveBin : (lockedBin ?? liveBin)

  const [stage, setStage] = useState<ClawStage>('idle')
  const [clawX, setClawX] = useState(50)
  const [cableLen, setCableLen] = useState(28)
  const [clawsClosed, setClawsClosed] = useState(false)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete

  useEffect(() => {
    if (phase === 'idle') {
      setLockedBin(null)
      setStage('idle')
      setClawX(50)
      setCableLen(28)
      setClawsClosed(false)
      return
    }

    if (phase !== 'running' || !winner) return

    const activeBin = buildBinStudents(remaining, eligible, winner, true)
    setLockedBin(activeBin)
    const winnerIndex = Math.max(
      0,
      activeBin.findIndex((s) => s.id === winner.id),
    )

    completedRef.current = false
    const targetX = slotCenterX(winnerIndex, activeBin.length)

    if (reducedMotion) {
      setClawX(targetX)
      setCableLen(34)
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

    setStage('gliding')
    setClawsClosed(false)
    setCableLen(28)
    playPickerSound('crank', mutedRef.current)

    const tGlide = window.setTimeout(() => {
      setClawX(targetX)
    }, 60)

    const tDrop = window.setTimeout(() => {
      setStage('dropping')
      setCableLen(152)
      playPickerSound('tick', mutedRef.current, 1)
    }, 900)

    const tGrab = window.setTimeout(() => {
      setStage('grabbing')
      setClawsClosed(true)
      playPickerSound('grab', mutedRef.current)
    }, 1700)

    const tHoist = window.setTimeout(() => {
      setStage('hoisting')
      setCableLen(32)
      playPickerSound('tick', mutedRef.current, 3)
    }, 2050)

    const tDone = window.setTimeout(() => {
      setStage('caught')
      if (!completedRef.current) {
        completedRef.current = true
        playPickerSound('reveal', mutedRef.current)
        onRevealCompleteRef.current()
      }
    }, 2900)

    return () => {
      window.clearTimeout(tGlide)
      window.clearTimeout(tDrop)
      window.clearTimeout(tGrab)
      window.clearTimeout(tHoist)
      window.clearTimeout(tDone)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const isLiftingWinner =
    winner !== null &&
    (stage === 'hoisting' || stage === 'caught' || phase === 'revealed')

  return (
    <div className="flex flex-col items-center py-2">
      <div className="w-full max-w-[780px] rounded-2xl border-[4px] border-[#111111] bg-[#0D9488] p-4 shadow-[8px_8px_0_#111111] sm:p-5">
        {/* Arcade Header */}
        <div className="mb-3 flex items-center justify-between rounded-xl border-[3px] border-[#111111] bg-[#111111] px-4 py-2 text-white">
          <span className="font-mono-num text-sm font-extrabold tracking-widest text-[#60A5FA] uppercase">
            ZING-CLAW · ARCADE CRANE
          </span>
          <span className="rounded bg-[#0D9488] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase">
            {stage === 'idle' ? 'READY' : stage}
          </span>
        </div>

        {/* Glass Cabinet Window */}
        <div className="relative h-[320px] w-full overflow-hidden rounded-xl border-[4px] border-[#111111] bg-[#EFF6FF]">
          <div className="absolute top-3 right-3 left-3 h-3 rounded-full border-2 border-[#111111] bg-[#111111]" />

          {/* Moving Crane Carriage + Cable + Claw */}
          <div
            className="absolute top-1 z-20 flex -translate-x-1/2 flex-col items-center transition-[left] duration-700 ease-in-out"
            style={{ left: `${clawX}%` }}
          >
            <div className="h-7 w-14 rounded-md border-[3px] border-[#111111] bg-[#2563EB] shadow-[2px_2px_0_#111111]" />

            <div
              className="w-1.5 bg-[#111111] transition-[height] duration-700 ease-in-out"
              style={{ height: `${cableLen}px` }}
            />

            <div className="relative -mt-1 flex flex-col items-center">
              <svg
                width="74"
                height="46"
                viewBox="0 0 74 46"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="37" cy="8" r="7" fill="#111111" />
                <path
                  d={clawsClosed ? 'M33 10 L18 24 L26 42' : 'M33 10 L10 24 L14 40'}
                  stroke="#111111"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={clawsClosed ? 'M41 10 L56 24 L48 42' : 'M41 10 L64 24 L60 40'}
                  stroke="#111111"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {isLiftingWinner && winner && (
                <div className="-mt-4 flex flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-white px-4 py-2 shadow-[5px_5px_0_#2563EB]">
                  <div className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF]">
                    <DoodleAvatar
                      avatar={winner.avatar}
                      size={56}
                      bg="#EFF6FF"
                      accent="#0D9488"
                    />
                  </div>
                  <span className="mt-1 font-space text-base font-extrabold text-[#111111]">
                    {firstName(winner)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Plush Bin */}
          <div className="absolute right-0 bottom-0 left-0 flex items-end justify-around border-t-[3px] border-[#111111] bg-[#F7F5EE] px-4 pt-3 pb-3">
            {binStudents.map((student, idx) => {
              const pickedUp = isLiftingWinner && winner?.id === student.id
              const accent = BIN_ACCENTS[idx % BIN_ACCENTS.length]
              return (
                <div
                  key={student.id}
                  className={`flex flex-col items-center transition-opacity duration-200 ${
                    pickedUp ? 'opacity-15' : 'opacity-100'
                  }`}
                >
                  <div
                    className="flex flex-col items-center rounded-2xl border-[3px] border-[#111111] bg-white px-2.5 py-2 shadow-[3px_3px_0_#111111]"
                    style={{ borderTopColor: accent, borderTopWidth: '6px' }}
                  >
                    <div className="overflow-hidden rounded-full border-2 border-[#111111]">
                      <DoodleAvatar
                        avatar={student.avatar}
                        size={42}
                        bg="#FFFFFF"
                        accent={accent}
                      />
                    </div>
                    <span className="mt-1 max-w-[74px] truncate text-xs font-extrabold text-[#111111]">
                      {firstName(student)}
                    </span>
                  </div>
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
            </kbd>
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
