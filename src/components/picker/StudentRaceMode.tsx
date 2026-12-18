import { useEffect, useMemo, useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

const LANE_COLORS = [
  '#2563EB', // Cobalt
  '#16A34A', // Emerald
  '#EA580C', // Orange
  '#7C3AED', // Violet
  '#E11D48', // Rose
  '#0D9488', // Teal
]

function buildRaceContenders(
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

export function StudentRaceMode({
  eligible,
  remaining,
  winner,
  phase,
  muted,
  reducedMotion,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const liveContenders = useMemo(
    () => buildRaceContenders(remaining, eligible, winner, phase !== 'idle'),
    [remaining, eligible, winner, phase],
  )
  const [lockedContenders, setLockedContenders] = useState<Student[] | null>(
    null,
  )
  const contenders =
    phase === 'idle' ? liveContenders : (lockedContenders ?? liveContenders)

  const [positions, setPositions] = useState<Record<string, number>>({})
  const rafRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete

  useEffect(() => {
    if (phase === 'idle') {
      setLockedContenders(null)
      const zero: Record<string, number> = {}
      for (const c of liveContenders) zero[c.id] = 0
      setPositions(zero)
      return
    }

    if (phase !== 'running' || !winner) return

    const active = buildRaceContenders(remaining, eligible, winner, true)
    setLockedContenders(active)
    if (active.length === 0) return

    completedRef.current = false

    if (reducedMotion) {
      const done: Record<string, number> = {}
      active.forEach((c, idx) => {
        done[c.id] = c.id === winner.id ? 100 : 72 + ((idx * 5) % 16)
      })
      setPositions(done)
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    const profiles = active.map((c) => ({
      id: c.id,
      isWinner: c.id === winner.id,
      finish: c.id === winner.id ? 100 : 81 + Math.random() * 14,
      waveFreq: 2.2 + Math.random() * 2.4,
      wavePhase: Math.random() * Math.PI * 2,
      earlyBoost: c.id === winner.id ? -3 : Math.random() * 11,
    }))

    const duration = 3700
    const startTime = performance.now()
    let lastBeat = -1

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const beat = Math.floor(t * 20)
      if (beat !== lastBeat && t < 0.98) {
        lastBeat = beat
        playPickerSound('tick', mutedRef.current, beat % 3)
      }

      const nextPos: Record<string, number> = {}
      for (const p of profiles) {
        const base =
          p.finish * (t < 0.8 ? t * 1.03 : 0.824 + ((t - 0.8) / 0.2) * 0.176)
        const midEnvelope = Math.sin(t * Math.PI)
        const wobble =
          Math.sin(t * Math.PI * p.waveFreq + p.wavePhase) * 6 * midEnvelope
        const early = p.earlyBoost * Math.sin(t * Math.PI)
        const raw = base + wobble + early
        nextPos[p.id] =
          t >= 1 ? p.finish : Math.max(0, Math.min(p.isWinner ? 100 : 96, raw))
      }

      setPositions(nextPos)

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else if (!completedRef.current) {
        completedRef.current = true
        playPickerSound('reveal', mutedRef.current)
        onRevealCompleteRef.current()
      }
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const isRevealed = phase === 'revealed' && winner !== null

  return (
    <div className="flex flex-col items-center py-2">
      <div className="w-full max-w-[860px] rounded-2xl border-[4px] border-[#111111] bg-white p-4 shadow-[8px_8px_0_#111111] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[#60A5FA] uppercase">
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Classroom Sprint · {contenders.length} Lanes
            </span>
            {isRevealed && winner && (
              <span className="rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 py-1 font-mono-num text-xs font-extrabold text-white uppercase">
                PHOTO FINISH: {firstName(winner)}!
              </span>
            )}
          </div>

          <button
            type="button"
            data-picker-trigger="true"
            onClick={onTrigger}
            disabled={isRunning || eligible.length === 0}
            className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#EA580C] px-5 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#C2410C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
          >
            {isRunning ? 'Racing to Finish…' : 'Start Race'}
          </button>
        </div>

        {/* Race Track */}
        <div className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-14 bottom-0 z-10 w-5 border-x-2 border-[#111111]"
            style={{
              backgroundImage:
                'repeating-conic-gradient(#111111 0% 25%, #FFFFFF 0% 50%)',
              backgroundSize: '12px 12px',
            }}
          />

          <div className="divide-y-2 divide-[#111111]">
            {contenders.map((student, idx) => {
              const pct = positions[student.id] ?? 0
              const laneColor = LANE_COLORS[idx % LANE_COLORS.length]
              const isChamp = isRevealed && winner?.id === student.id

              return (
                <div
                  key={student.id}
                  className={`relative flex h-16 items-center px-3 sm:h-[68px] ${
                    isChamp ? 'bg-[#EFF6FF]' : ''
                  }`}
                >
                  <span
                    className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] font-mono-num text-sm font-extrabold text-white"
                    style={{ backgroundColor: laneColor }}
                  >
                    {idx + 1}
                  </span>

                  <div className="relative mx-3 flex-1">
                    <div
                      aria-hidden="true"
                      className="h-1 w-full border-b-2 border-dashed border-[#111111]/25"
                    />

                    <div
                      className="absolute top-1/2 -translate-y-1/2"
                      style={{
                        left: `calc(${pct}% * 0.82)`,
                        transition: reducedMotion ? 'none' : undefined,
                      }}
                    >
                      <div
                        className={`flex items-center gap-2 rounded-full border-[3px] border-[#111111] bg-white py-1 pr-3 pl-1 shadow-[3px_3px_0_#111111] ${
                          isChamp ? 'ring-4 ring-[#2563EB]' : ''
                        }`}
                      >
                        <div className="overflow-hidden rounded-full border-2 border-[#111111]">
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={34}
                            bg="#FFFFFF"
                            accent={laneColor}
                          />
                        </div>
                        <span className="max-w-[90px] truncate text-sm font-extrabold text-[#111111]">
                          {firstName(student)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <p className="mt-2 font-mono-num text-xs font-bold text-neutral-600">
          Start the race or press{' '}
          <kbd className="rounded border border-[#111111] bg-[#F7F5EE] px-1.5 py-0.5 text-[#111111]">
            Space
          </kbd>
        </p>
      </div>
    </div>
  )
}
