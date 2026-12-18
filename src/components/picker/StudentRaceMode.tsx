import { useEffect, useMemo, useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import { clampSuspenseDuration } from '../../model/picker'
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

const COUNTDOWN_SET_MS = 533
const COUNTDOWN_GO_MS = 1066
const COUNTDOWN_TOTAL_MS = 1600

type CountdownCue = 'Ready' | 'Set' | 'Go!'

interface PillScale {
  avatarSize: number
  pillClass: string
  textClass: string
}

function getPillScale(count: number): PillScale {
  if (count <= 8) {
    return {
      avatarSize: 32,
      pillClass:
        'gap-1.5 border-[3px] py-1 pr-2.5 pl-1 shadow-[3px_3px_0_#111111]',
      textClass: 'max-w-[96px] text-sm',
    }
  }
  if (count <= 16) {
    return {
      avatarSize: 24,
      pillClass:
        'gap-1.5 border-2 py-0.5 pr-2 pl-0.5 shadow-[2px_2px_0_#111111]',
      textClass: 'max-w-[82px] text-xs',
    }
  }
  if (count <= 28) {
    return {
      avatarSize: 20,
      pillClass:
        'gap-1 border-2 py-0.5 pr-1.5 pl-0.5 shadow-[2px_2px_0_#111111]',
      textClass: 'max-w-[72px] text-[11px] leading-tight',
    }
  }
  return {
    avatarSize: 16,
    pillClass: 'gap-1 border-2 py-0 pr-1.5 pl-0.5 shadow-[1px_1px_0_#111111]',
    textClass: 'max-w-[64px] text-[10px] leading-tight',
  }
}

function getCountdownBadgeClass(cue: CountdownCue): string {
  switch (cue) {
    case 'Ready':
      return 'bg-[#111111] text-[#60A5FA]'
    case 'Set':
      return 'bg-[#2563EB] text-white'
    case 'Go!':
      return 'bg-[#16A34A] text-white'
  }
}

function buildRaceContenders(
  remaining: Student[],
  eligible: Student[],
  winner: Student | null,
  includeWinner: boolean,
): Student[] {
  const source = remaining.length > 0 ? remaining : eligible
  const picked: Student[] = []
  const seen = new Set<string>()
  if (includeWinner && winner) {
    picked.push(winner)
    seen.add(winner.id)
  }
  for (const student of source) {
    if (!seen.has(student.id)) {
      seen.add(student.id)
      picked.push(student)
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
  suspenseDurationSec,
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
  const [countdown, setCountdown] = useState<CountdownCue | null>(null)
  const rafRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec

  useEffect(() => {
    if (phase === 'idle') {
      setCountdown(null)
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
      setCountdown(null)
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

    const zero: Record<string, number> = {}
    for (const c of active) zero[c.id] = 0
    setPositions(zero)

    const profiles = active.map((c) => ({
      id: c.id,
      isWinner: c.id === winner.id,
      finish: c.id === winner.id ? 100 : 81 + Math.random() * 14,
      waveFreq: 2.2 + Math.random() * 2.4,
      wavePhase: Math.random() * Math.PI * 2,
      earlyBoost: c.id === winner.id ? -3 : Math.random() * 11,
    }))

    const sprintDurationMs =
      clampSuspenseDuration(suspenseDurationSecRef.current) * 1000

    setCountdown('Ready')
    playPickerSound('tick', mutedRef.current, 0)

    const tSet = window.setTimeout(() => {
      setCountdown('Set')
      playPickerSound('tick', mutedRef.current, 2)
    }, COUNTDOWN_SET_MS)

    const tGo = window.setTimeout(() => {
      setCountdown('Go!')
      playPickerSound('clunk', mutedRef.current, 3)
    }, COUNTDOWN_GO_MS)

    const tSprint = window.setTimeout(() => {
      setCountdown(null)
      const startTime = performance.now()
      let lastBeat = -1

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / sprintDurationMs)
        const beat = Math.floor(t * 20)
        if (beat !== lastBeat && t < 0.98) {
          lastBeat = beat
          playPickerSound('tick', mutedRef.current, beat % 3)
        }

        const nextPos: Record<string, number> = {}
        for (const p of profiles) {
          const base =
            p.finish *
            (t < 0.8 ? t * 1.03 : 0.824 + ((t - 0.8) / 0.2) * 0.176)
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
    }, COUNTDOWN_TOTAL_MS)

    return () => {
      window.clearTimeout(tSet)
      window.clearTimeout(tGo)
      window.clearTimeout(tSprint)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const isRevealed = phase === 'revealed' && winner !== null
  const pillScale = getPillScale(contenders.length)
  const guideBandCount = Math.min(8, Math.max(4, contenders.length))

  return (
    <div className="flex flex-col items-center py-2">
      <div className="w-full max-w-[860px] rounded-2xl border-[4px] border-[#111111] bg-white p-4 shadow-[8px_8px_0_#111111] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[#60A5FA] uppercase">
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Classroom Sprint · {contenders.length}{' '}
              {contenders.length === 1 ? 'Student' : 'Students'}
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

        {/* Fixed-Height Open Pack-Sprint Track */}
        <div className="relative h-[340px] overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] sm:h-[380px]">
          {/* Subtle track lane guide bands */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col"
          >
            {Array.from({ length: guideBandCount }, (_, bandIdx) => (
              <div
                key={bandIdx}
                className={`flex-1 border-b border-dashed border-[#111111]/15 last:border-b-0 ${
                  bandIdx % 2 === 1 ? 'bg-[#EFF6FF]/60' : ''
                }`}
              />
            ))}
          </div>

          {/* Start line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-3 z-[4] border-l-2 border-dashed border-[#2563EB]/45"
          />

          {/* Checkered Finish Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-12 bottom-0 z-[5] w-5 border-x-2 border-[#111111] sm:right-14"
            style={{
              backgroundImage:
                'repeating-conic-gradient(#111111 0% 25%, #FFFFFF 0% 50%)',
              backgroundSize: '12px 12px',
            }}
          />

          {/* Ready / Set / Go! Countdown Overlay */}
          {countdown !== null && (
            <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-[#111111]/15">
              <div
                role="status"
                aria-live="polite"
                className={`rounded-2xl border-[4px] border-[#111111] px-8 py-4 font-space text-3xl font-extrabold tracking-wider uppercase shadow-[6px_6px_0_#111111] sm:text-5xl ${getCountdownBadgeClass(
                  countdown,
                )}`}
              >
                {countdown}
              </div>
            </div>
          )}

          {/* Competing Students */}
          {contenders.map((student, idx) => {
            const pct = positions[student.id] ?? 0
            const laneColor = LANE_COLORS[idx % LANE_COLORS.length]
            const isChamp = isRevealed && winner?.id === student.id
            const topPct =
              contenders.length === 1
                ? 50
                : ((idx + 0.5) / contenders.length) * 88 + 6
            // Front-runners (higher progress) render on top so leaders stay readable
            const zIndex = isChamp ? 300 : 20 + Math.round(pct * 2)

            return (
              <div
                key={student.id}
                className="absolute -translate-y-1/2"
                style={{
                  top: `${topPct}%`,
                  left: `calc(10px + (100% - 148px) * ${(pct / 100).toFixed(4)})`,
                  zIndex,
                  transition: reducedMotion ? 'none' : undefined,
                }}
              >
                <div
                  className={`flex items-center rounded-full border-[#111111] bg-white ${
                    pillScale.pillClass
                  } ${isChamp ? 'ring-4 ring-[#2563EB]' : ''}`}
                >
                  <div
                    className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111]"
                    style={{ borderColor: laneColor }}
                  >
                    <DoodleAvatar
                      avatar={student.avatar}
                      size={pillScale.avatarSize}
                      bg="#FFFFFF"
                      accent={laneColor}
                    />
                  </div>
                  <span
                    className={`truncate font-extrabold text-[#111111] ${pillScale.textClass}`}
                  >
                    {firstName(student)}
                  </span>
                </div>
              </div>
            )
          })}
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
