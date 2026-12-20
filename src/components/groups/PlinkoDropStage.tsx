import { useMemo } from 'react'
import { Check, FastForward, Lock, RotateCcw, Sparkles } from 'lucide-react'
import {
  TEAM_PALETTES,
  type DealResult,
  type TeamPalette,
} from '../../model/groups'
import type { GroupTeam, Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'

export function formatPlinkoCallout(
  splitMode: 'byTeams' | 'bySize',
  teamSize: number,
  teamCount: number,
): string {
  if (splitMode === 'bySize') {
    return `DROP INTO TEAMS OF ${teamSize}!`
  }
  const count = Math.max(1, teamCount)
  return count === 1 ? 'DROP INTO 1 BIN!' : `DROP INTO ${count} BINS!`
}

export interface PlinkoChoreographyState {
  phase: 'dropping' | 'celebrating' | 'completed'
  callout: string
  teams: GroupTeam[]
  dealOrder: DealResult['dealOrder']
  lockedIds: string[]
  progress: number
}

export interface PlinkoStageProps {
  anim: PlinkoChoreographyState | null
  teams: GroupTeam[]
  eligible: Student[]
  studentById: Map<string, Student>
  lockedByTeam: Record<string, string>
  layoutPreview: { count: number; sizes: number[] }
  calloutPreview: string
  durationSec: number
  projectorFocus: boolean
  onTriggerDeal: () => void
  onSkip: () => void
}

interface PlinkoBinView {
  id: string
  index: number
  name: string
  palette: TeamPalette
  targetCount: number
  seatedIds: string[]
  lockedIds: Set<string>
  isFull: boolean
}

interface PlinkoDropFlight {
  studentId: string
  student: Student
  teamIndex: number
  palette: TeamPalette
  stepIndex: number
  localT: number
  status: 'waiting' | 'falling' | 'landed'
}

interface PositionedFlight {
  flight: PlinkoDropFlight
  x: number
  y: number
  tiltDeg: number
  hitObstacleId: string | null
}

interface PlinkoPillScale {
  avatarSize: number
  pillClass: string
  nameClass: string
}

interface PlinkoStageModel {
  phase: 'ready' | 'dropping' | 'celebrating' | 'completed'
  callout: string
  bins: PlinkoBinView[]
  waiting: PlinkoDropFlight[]
  inFlight: PlinkoDropFlight[]
  landedCount: number
  totalUnlocked: number
  totalLocked: number
  pillScale: PlinkoPillScale
}

/**
 * Computes staggered wave timing bounds [startT, endT] inside normalized [0, 1] drop phase.
 * Scales smoothly from small Classes to large Classes so every Student finishes
 * bouncing before the TEAMS LOCKED! beat.
 */
export function getDropTimingBounds(
  stepIndex: number,
  totalSteps: number,
): { startT: number; endT: number } {
  const leadIn = 0.06
  const dropSpan =
    totalSteps <= 4
      ? 0.42
      : totalSteps <= 10
        ? 0.34
        : totalSteps <= 20
          ? 0.28
          : 0.24
  if (totalSteps <= 1) {
    return { startT: leadIn, endT: Math.min(0.96, leadIn + dropSpan) }
  }
  const launchWindow = Math.max(0.08, 0.98 - dropSpan - leadIn)
  const startT = leadIn + (stepIndex / (totalSteps - 1)) * launchWindow
  return { startT, endT: startT + dropSpan }
}

function getPlinkoPillScale(
  studentCount: number,
  projectorFocus: boolean,
): PlinkoPillScale {
  if (projectorFocus && studentCount <= 14) {
    return {
      avatarSize: 30,
      pillClass: 'gap-2 border-2 py-1 pr-3 pl-1 shadow-[3px_3px_0_#111111]',
      nameClass: 'max-w-[138px] text-base font-extrabold',
    }
  }
  if (studentCount <= 12) {
    return {
      avatarSize: 26,
      pillClass: 'gap-1.5 border-2 py-1 pr-2.5 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[120px] text-sm font-extrabold',
    }
  }
  if (studentCount <= 22) {
    return {
      avatarSize: 22,
      pillClass: 'gap-1.5 border-2 py-0.5 pr-2 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[104px] text-[13px] font-extrabold',
    }
  }
  return {
    avatarSize: 20,
    pillClass: 'gap-1 border-2 py-0.5 pr-2 pl-0.5 shadow-[1px_1px_0_#111111]',
    nameClass: 'max-w-[88px] text-xs leading-tight font-extrabold',
  }
}

function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

function getLaneCenterPct(index: number, count: number): number {
  const safeCount = Math.max(1, count)
  return ((index + 0.5) / safeCount) * 100
}

function clampPct(v: number, min = 4, max = 96): number {
  return Math.max(min, Math.min(max, v))
}

function buildPlinkoModel(
  anim: PlinkoChoreographyState | null,
  teams: GroupTeam[],
  eligible: Student[],
  studentById: Map<string, Student>,
  lockedByTeam: Record<string, string>,
  layoutPreview: { count: number; sizes: number[] },
  calloutPreview: string,
  projectorFocus: boolean,
): PlinkoStageModel {
  const pillScale = getPlinkoPillScale(eligible.length, projectorFocus)

  if (!anim) {
    const binCount =
      layoutPreview.count > 0 ? layoutPreview.count : Math.max(1, teams.length)
    const eligibleIds = new Set(eligible.map((s) => s.id))
    const lockedPerTeam = new Map<string, string[]>()

    for (const [sid, tid] of Object.entries(lockedByTeam)) {
      if (!eligibleIds.has(sid)) continue
      const list = lockedPerTeam.get(tid) ?? []
      list.push(sid)
      lockedPerTeam.set(tid, list)
    }

    const bins: PlinkoBinView[] = Array.from({ length: binCount }, (_, idx) => {
      const existing = idx < teams.length ? teams[idx] : undefined
      const id = existing?.id ?? `preview-bin-${idx}`
      const palette =
        TEAM_PALETTES[(existing?.colorIndex ?? idx) % TEAM_PALETTES.length]
      const lockedHere = existing ? lockedPerTeam.get(existing.id) ?? [] : []
      const targetCount = layoutPreview.sizes[idx] ?? 0

      return {
        id,
        index: idx,
        name: existing?.name ?? `Team ${idx + 1}`,
        palette,
        targetCount,
        seatedIds: lockedHere,
        lockedIds: new Set(lockedHere),
        isFull: targetCount > 0 && lockedHere.length >= targetCount,
      }
    })

    const lockedAll = new Set(bins.flatMap((bin) => Array.from(bin.lockedIds)))
    const waiting: PlinkoDropFlight[] = eligible
      .filter((s) => !lockedAll.has(s.id))
      .map((student, stepIndex) => ({
        studentId: student.id,
        student,
        teamIndex: stepIndex % binCount,
        palette: bins[stepIndex % binCount].palette,
        stepIndex,
        localT: 0,
        status: 'waiting',
      }))

    return {
      phase: 'ready',
      callout: calloutPreview,
      bins,
      waiting,
      inFlight: [],
      landedCount: 0,
      totalUnlocked: waiting.length,
      totalLocked: lockedAll.size,
      pillScale,
    }
  }

  // After completion, read live teams & locks so renames/swaps/locks in Teams Grid stay reflected.
  if (anim.phase === 'completed') {
    const activeTeams = teams.length > 0 ? teams : anim.teams
    const eligibleIds = new Set(eligible.map((s) => s.id))
    let totalLocked = 0
    let totalUnlocked = 0

    const bins: PlinkoBinView[] = activeTeams.map((team, idx) => {
      const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
      const lockedHere = team.memberIds.filter(
        (sid) => lockedByTeam[sid] === team.id && eligibleIds.has(sid),
      )
      const unlockedHere = team.memberIds.filter(
        (sid) => lockedByTeam[sid] !== team.id,
      )
      totalLocked += lockedHere.length
      totalUnlocked += unlockedHere.length
      const seatedIds = [...lockedHere, ...unlockedHere]
      return {
        id: team.id,
        index: idx,
        name: team.name,
        palette,
        targetCount: team.memberIds.length,
        seatedIds,
        lockedIds: new Set(lockedHere),
        isFull:
          team.memberIds.length > 0 && seatedIds.length >= team.memberIds.length,
      }
    })

    return {
      phase: 'completed',
      callout: anim.callout,
      bins,
      waiting: [],
      inFlight: [],
      landedCount: totalUnlocked,
      totalUnlocked,
      totalLocked,
      pillScale,
    }
  }

  const lockedSet = new Set(anim.lockedIds)
  const totalSteps = anim.dealOrder.length

  const flights: PlinkoDropFlight[] = []
  for (let idx = 0; idx < totalSteps; idx++) {
    const step = anim.dealOrder[idx]
    const student = studentById.get(step.studentId)
    if (!student) continue
    const teamIndex = Math.max(0, Math.min(anim.teams.length - 1, step.teamIndex))
    const team = anim.teams[teamIndex]
    const palette =
      TEAM_PALETTES[(team?.colorIndex ?? teamIndex) % TEAM_PALETTES.length]
    const { startT, endT } = getDropTimingBounds(idx, totalSteps)
    let status: PlinkoDropFlight['status'] = 'waiting'
    let localT = 0
    if (anim.phase === 'celebrating' || anim.progress >= endT) {
      status = 'landed'
      localT = 1
    } else if (anim.progress >= startT) {
      status = 'falling'
      localT = Math.max(0, Math.min(1, (anim.progress - startT) / (endT - startT)))
    }
    flights.push({
      studentId: step.studentId,
      student,
      teamIndex,
      palette,
      stepIndex: idx,
      localT,
      status,
    })
  }

  const landedIds = new Set(
    flights.filter((f) => f.status === 'landed').map((f) => f.studentId),
  )

  const bins: PlinkoBinView[] = anim.teams.map((team, idx) => {
    const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
    const lockedHere = team.memberIds.filter((sid) => lockedSet.has(sid))
    const landedHere = team.memberIds.filter(
      (sid) => !lockedSet.has(sid) && landedIds.has(sid),
    )
    const seatedIds = [...lockedHere, ...landedHere]
    return {
      id: team.id,
      index: idx,
      name: team.name,
      palette,
      targetCount: team.memberIds.length,
      seatedIds,
      lockedIds: new Set(lockedHere),
      isFull:
        team.memberIds.length > 0 && seatedIds.length >= team.memberIds.length,
    }
  })

  return {
    phase: anim.phase,
    callout: anim.callout,
    bins,
    waiting: flights.filter((f) => f.status === 'waiting'),
    inFlight: flights.filter((f) => f.status === 'falling'),
    landedCount: landedIds.size,
    totalUnlocked: flights.length,
    totalLocked: lockedSet.size,
    pillScale,
  }
}

function StudentPuckPill({
  student,
  scale,
  accentHex,
  locked = false,
  landedPop = false,
}: {
  student: Student
  scale: PlinkoPillScale
  accentHex: string
  locked?: boolean
  landedPop?: boolean
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border-[#111111] bg-white text-[#111111] ${scale.pillClass} ${
        landedPop ? 'animate-plinko-land' : ''
      }`}
    >
      <span
        className="flex shrink-0 items-center justify-center rounded-full border-2 border-[#111111]"
        style={{ backgroundColor: accentHex }}
      >
        <DoodleAvatar
          avatar={student.avatar}
          size={scale.avatarSize}
          className="rounded-full"
        />
      </span>
      <span className={`truncate ${scale.nameClass}`}>{student.name}</span>
      {locked && (
        <span
          title="Locked pre-seated"
          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#60A5FA]"
        >
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      )}
    </span>
  )
}

function SeatedBinList({
  bin,
  phase,
  studentById,
  pillScale,
}: {
  bin: PlinkoBinView
  phase: PlinkoStageModel['phase']
  studentById: Map<string, Student>
  pillScale: PlinkoPillScale
}) {
  if (bin.seatedIds.length === 0) {
    return (
      <div className="flex w-full items-center justify-center py-3 text-center font-mono-num text-[11px] font-bold text-neutral-500">
        {phase === 'ready' ? `Bin #${bin.index + 1} ready` : 'Waiting…'}
      </div>
    )
  }

  return (
    <>
      {bin.seatedIds.map((sid) => {
        const student = studentById.get(sid)
        if (!student) return null
        const isLocked = bin.lockedIds.has(sid)
        return (
          <StudentPuckPill
            key={sid}
            student={student}
            scale={pillScale}
            accentHex={bin.palette.bg}
            locked={isLocked}
            landedPop={!isLocked && (phase === 'dropping' || phase === 'celebrating')}
          />
        )
      })}
    </>
  )
}

function collectHitColors(
  flights: readonly PositionedFlight[],
): Map<string, string> {
  const map = new Map<string, string>()
  for (const item of flights) {
    if (item.hitObstacleId) {
      map.set(item.hitObstacleId, item.flight.palette.bg)
    }
  }
  return map
}

interface PegPoint {
  id: string
  row: number
  x: number
  y: number
}

// 8 staggered circular peg rows for a longer, richer arcade pegboard chamber.
const CLASSIC_PEG_ROWS = [
  { row: 0, y: 12, count: 8 },
  { row: 1, y: 22, count: 9 },
  { row: 2, y: 32, count: 8 },
  { row: 3, y: 42, count: 9 },
  { row: 4, y: 52, count: 8 },
  { row: 5, y: 62, count: 9 },
  { row: 6, y: 72, count: 8 },
  { row: 7, y: 82, count: 9 },
] as const

const CLASSIC_PEGS: readonly PegPoint[] = CLASSIC_PEG_ROWS.flatMap(
  ({ row, y, count }) => {
    const inset = row % 2 === 0 ? 10 : 6
    const span = 100 - inset * 2
    return Array.from({ length: count }, (_, idx) => ({
      id: `peg-${row}-${idx}`,
      row,
      x: inset + (idx / (count - 1)) * span,
      y,
    }))
  },
)

function computeClassicPegPath(
  flight: PlinkoDropFlight,
  binCount: number,
): PositionedFlight {
  const seed = hashSeed(`${flight.studentId}-${flight.teamIndex}-classic`)
  const targetX = getLaneCenterPct(flight.teamIndex, binCount)
  const startJitter = ((seed % 5) - 2) * 5.5
  const startX = clampPct(50 + startJitter, 18, 82)

  // 10 vertical waypoints: drop rail -> 8 peg rows -> bin mouth
  const waypointsY = [4, 12, 22, 32, 42, 52, 62, 72, 82, 96]
  const waypointsX: number[] = [startX]
  for (let row = 0; row < CLASSIC_PEG_ROWS.length; row++) {
    const frac = (row + 1) / (CLASSIC_PEG_ROWS.length + 1)
    const idealX = startX + (targetX - startX) * frac
    const dir = ((seed >> row) & 1) === 0 ? -1 : 1
    const bounceSpread = (1 - frac * 0.55) * 6.5
    waypointsX.push(clampPct(idealX + dir * bounceSpread, 7, 93))
  }
  waypointsX.push(targetX)

  const segCount = waypointsY.length - 1
  const scaled = flight.localT * segCount
  const segIdx = Math.min(segCount - 1, Math.floor(scaled))
  const u = Math.max(0, Math.min(1, scaled - segIdx))

  const x0 = waypointsX[segIdx]
  const x1 = waypointsX[segIdx + 1]
  const y0 = waypointsY[segIdx]
  const y1 = waypointsY[segIdx + 1]

  const x = x0 + (x1 - x0) * u
  const hopLift = segIdx > 0 ? Math.sin(u * Math.PI) * 2.8 : 0
  const y = y0 + (y1 - y0) * (u * u * 0.35 + u * 0.65) - hopLift
  const tiltDeg = Math.max(-18, Math.min(18, (x1 - x0) * 1.15))

  let hitObstacleId: string | null = null
  let bestDist = 7.5
  for (const peg of CLASSIC_PEGS) {
    const dist = Math.hypot(peg.x - x, peg.y - y)
    if (dist < bestDist) {
      bestDist = dist
      hitObstacleId = peg.id
    }
  }

  return { flight, x, y, tiltDeg, hitObstacleId }
}

export function PlinkoDropStage({
  anim,
  teams,
  eligible,
  studentById,
  lockedByTeam,
  layoutPreview,
  calloutPreview,
  durationSec,
  projectorFocus,
  onTriggerDeal,
  onSkip,
}: PlinkoStageProps) {
  const model = useMemo(
    () =>
      buildPlinkoModel(
        anim,
        teams,
        eligible,
        studentById,
        lockedByTeam,
        layoutPreview,
        calloutPreview,
        projectorFocus,
      ),
    [
      anim,
      teams,
      eligible,
      studentById,
      lockedByTeam,
      layoutPreview,
      calloutPreview,
      projectorFocus,
    ],
  )

  const binCount = Math.max(1, model.bins.length)
  const isAnimating = model.phase === 'dropping' || model.phase === 'celebrating'
  const isLockedBanner =
    model.phase === 'celebrating' || model.phase === 'completed'

  const activeFlights = useMemo(
    () => model.inFlight.map((flight) => computeClassicPegPath(flight, binCount)),
    [model.inFlight, binCount],
  )

  const pegHitColors = useMemo(
    () => collectHitColors(activeFlights),
    [activeFlights],
  )

  const carriageX =
    activeFlights.length > 0 ? activeFlights[activeFlights.length - 1].x : 50

  const queuedDotsCount = Math.min(16, model.waiting.length)

  return (
    <section
      aria-label="Plinko Drop stage"
      className="overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]"
    >
      {/* Arcade Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#111111] px-4 py-3 text-white">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-white/25 bg-[#7C3AED] px-2.5 py-1 font-mono-num text-xs font-extrabold tracking-wide text-white uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Arcade Pegboard
          </span>

          {isLockedBanner ? (
            <span
              role="status"
              className="animate-stamp-slam inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#16A34A] px-3 py-1 font-mono-num text-sm font-extrabold tracking-wide text-white uppercase shadow-[3px_3px_0_#FFFFFF]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              TEAMS LOCKED!
            </span>
          ) : (
            <span className="font-mono-num text-sm font-extrabold tracking-wide text-[#60A5FA] uppercase sm:text-base">
              {model.callout}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded border border-white/20 bg-white/10 px-2.5 py-1 font-mono-num text-xs font-bold text-white">
            {model.phase === 'ready'
              ? `${model.totalUnlocked} queued · ${model.totalLocked} locked · ${durationSec}s`
              : `${model.landedCount}/${model.totalUnlocked} dropped${
                  model.totalLocked > 0 ? ` · ${model.totalLocked} locked` : ''
                }`}
          </span>

          {isAnimating && (
            <button
              type="button"
              onClick={onSkip}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-[#2563EB] px-3.5 text-xs font-extrabold text-white shadow-[2px_2px_0_#FFFFFF] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{model.phase === 'celebrating' ? 'Skip · View Teams' : 'Skip'}</span>
            </button>
          )}

          {model.phase === 'completed' && !projectorFocus && (
            <button
              type="button"
              disabled={eligible.length === 0}
              onClick={onTriggerDeal}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-[#2563EB] px-3.5 text-xs font-extrabold text-white shadow-[2px_2px_0_#FFFFFF] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Drop Again</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Arcade Drop Rail (clean — no student names) */}
      <div
        data-testid="plinko-drop-rail"
        className="relative border-b-[3px] border-[#111111] bg-[#EFF6FF] px-4 py-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border-2 border-[#111111] bg-[#111111] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#60A5FA] uppercase">
              Drop Rail
            </span>
            {model.waiting.length > 0 ? (
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-xs font-extrabold text-[#111111]">
                  {model.waiting.length}{' '}
                  {model.waiting.length === 1 ? 'puck' : 'pucks'} queued
                </span>
                <span className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: queuedDotsCount }, (_, i) => (
                    <span
                      key={i}
                      className="inline-block h-3 w-3 rounded-full border-2 border-[#111111] bg-[#2563EB]"
                    />
                  ))}
                  {model.waiting.length > queuedDotsCount && (
                    <span className="font-mono-num text-[11px] font-extrabold text-[#2563EB]">
                      +{model.waiting.length - queuedDotsCount}
                    </span>
                  )}
                </span>
              </div>
            ) : (
              <span className="font-mono-num text-xs font-bold text-[#2563EB]">
                {isLockedBanner
                  ? 'All pucks landed — TEAMS LOCKED!'
                  : 'All pucks in motion!'}
              </span>
            )}
          </div>
          <span className="font-mono-num text-[11px] font-bold text-neutral-600 uppercase">
            {binCount} {binCount === 1 ? 'Team Bin' : 'Team Bins'}
          </span>
        </div>

        {/* Sliding Drop Gate Carriage Indicator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -bottom-2.5 left-0 h-5 overflow-hidden"
        >
          <div
            className="h-full w-full will-change-transform"
            style={{
              transform: `translate3d(${carriageX.toFixed(1)}%, 0, 0)`,
            }}
          >
            <div
              className="h-4 w-10 rounded-b-md border-2 border-[#111111] bg-[#2563EB] shadow-[2px_2px_0_#111111]"
              style={{ transform: 'translateX(-50%)' }}
            />
          </div>
        </div>
      </div>

      {/* Longer Pegboard Chamber (8 staggered rows) */}
      <div
        className={`bg-paper-dots relative w-full overflow-hidden bg-[#F7F5EE] ${
          projectorFocus ? 'h-[500px]' : 'h-[430px]'
        }`}
      >
        <svg
          data-testid="plinko-pegboard-svg"
          viewBox="0 0 1000 580"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          <rect x="0" y="0" width="16" height="580" fill="#111111" />
          <rect x="984" y="0" width="16" height="580" fill="#111111" />

          {model.bins.map((bin) => {
            const laneW = 968 / binCount
            const x = 16 + bin.index * laneW
            return (
              <g key={`guide-${bin.id}`}>
                <rect
                  x={x}
                  y={490}
                  width={laneW}
                  height={90}
                  fill={bin.palette.tint}
                  fillOpacity="0.85"
                />
                {bin.index > 0 && (
                  <polygon
                    points={`${x - 7},580 ${x},496 ${x + 7},580`}
                    fill="#111111"
                  />
                )}
              </g>
            )
          })}

          {CLASSIC_PEGS.map((peg) => {
            const cx = (peg.x / 100) * 1000
            const cy = (peg.y / 100) * 580
            const hitColor = pegHitColors.get(peg.id)
            return (
              <g key={peg.id} data-plinko-peg="true">
                {hitColor && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={18}
                    fill={hitColor}
                    fillOpacity="0.28"
                  />
                )}
                <circle cx={cx + 3} cy={cy + 3} r={9} fill="#111111" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={9}
                  fill={hitColor ?? '#FFFFFF'}
                  stroke="#111111"
                  strokeWidth="3.5"
                />
                <circle
                  cx={cx - 2.5}
                  cy={cy - 2.5}
                  r={2.5}
                  fill={hitColor ? '#FFFFFF' : '#2563EB'}
                />
              </g>
            )
          })}
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          {activeFlights.map(({ flight, x, y, tiltDeg }) => (
            <div
              key={flight.studentId}
              className="pointer-events-none absolute inset-0 will-change-transform"
              style={{
                transform: `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0)`,
              }}
            >
              <div
                className="inline-flex"
                style={{
                  transform: `translate(-50%, -50%) rotate(${tiltDeg.toFixed(1)}deg)`,
                }}
              >
                <StudentPuckPill
                  student={flight.student}
                  scale={model.pillScale}
                  accentHex={flight.palette.bg}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Colored Team Bins */}
      <div className="border-t-[3px] border-[#111111] bg-[#111111] p-2.5 sm:p-3">
        <div className="overflow-x-auto pb-1">
          <div
            className="grid gap-2.5"
            style={{
              gridTemplateColumns: `repeat(${binCount}, minmax(${
                binCount >= 7 ? '138px' : '160px'
              }, 1fr))`,
            }}
          >
            {model.bins.map((bin) => (
              <div
                key={bin.id}
                data-testid={`plinko-bin-${bin.index}`}
                className={`flex flex-col rounded-t-md rounded-b-xl border-[3px] border-[#111111] bg-white shadow-[3px_3px_0_#2563EB] ${
                  bin.isFull ? 'ring-3 ring-[#16A34A]' : ''
                }`}
              >
                <div
                  className="flex items-center justify-between gap-1.5 border-b-[3px] border-[#111111] px-2.5 py-2"
                  style={{
                    backgroundColor: bin.palette.bg,
                    color: bin.palette.ink,
                  }}
                >
                  <span className="truncate text-xs font-extrabold uppercase">
                    {bin.name}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded border-2 border-[#111111] bg-white px-1.5 font-mono-num text-[11px] font-extrabold text-[#111111]">
                    {bin.isFull && (
                      <Check
                        className="h-3 w-3 text-[#16A34A]"
                        aria-hidden="true"
                      />
                    )}
                    {bin.seatedIds.length}/{bin.targetCount}
                  </span>
                </div>

                <div
                  className="flex min-h-28 flex-1 flex-wrap content-start gap-1.5 rounded-b-[9px] p-2"
                  style={{ backgroundColor: bin.palette.tint }}
                >
                  <SeatedBinList
                    bin={bin}
                    phase={model.phase}
                    studentById={studentById}
                    pillScale={model.pillScale}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
