import { useMemo } from 'react'
import { Anchor, Check, FastForward, Lock, Waves } from 'lucide-react'
import {
  TEAM_PALETTES,
  type DealResult,
  type TeamPalette,
} from '../../model/groups'
import type { GroupMode, GroupTeam, Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'

export function formatBoatCallout(
  splitMode: GroupMode,
  teamSize: number,
  teamCount: number,
): string {
  if (splitMode === 'bySize') {
    return `THE BOAT IS SINKING! GROUP YOURSELVES INTO ${teamSize}!`
  }
  const count = Math.max(1, teamCount)
  return count === 1 ? '1 LIFEBOAT!' : `${count} LIFEBOATS!`
}

export interface BoatChoreographyState {
  phase: 'scrambling' | 'celebrating'
  callout: string
  teams: GroupTeam[]
  dealOrder: DealResult['dealOrder']
  lockedIds: string[]
  progress: number
  durationSec: number
}

export interface BoatStageProps {
  anim: BoatChoreographyState | null
  completed: boolean
  teams: GroupTeam[]
  eligible: Student[]
  studentById: Map<string, Student>
  lockedByTeam: Record<string, string>
  layoutPreview: { count: number; sizes: number[]; summary: string }
  calloutPreview: string
  durationSec: number
  projectorFocus: boolean
  onSkip: () => void
}

interface LifeboatView {
  id: string
  index: number
  name: string
  palette: TeamPalette
  targetCount: number
  seatedIds: string[]
  lockedIds: Set<string>
  isFull: boolean
}

interface SwimmerFlight {
  studentId: string
  student: Student
  stepIndex: number
  teamIndex: number
  decoyTeamIndex: number | null
  startT: number
  endT: number
  localT: number
  status: 'waiting' | 'flying' | 'landed'
}

interface PillScale {
  avatarSize: number
  pillClass: string
  nameClass: string
}

function getBoatPillScale(count: number, projectorFocus: boolean): PillScale {
  if (projectorFocus && count <= 18) {
    return {
      avatarSize: 30,
      pillClass: 'gap-2 border-2 py-1 pr-3 pl-1 shadow-[3px_3px_0_#111111]',
      nameClass: 'max-w-[140px] text-base font-extrabold',
    }
  }
  if (count <= 14) {
    return {
      avatarSize: 26,
      pillClass: 'gap-1.5 border-2 py-1 pr-2.5 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[124px] text-sm font-extrabold',
    }
  }
  if (count <= 24) {
    return {
      avatarSize: 22,
      pillClass: 'gap-1.5 border-2 py-0.5 pr-2 pl-1 shadow-[2px_2px_0_#111111]',
      nameClass: 'max-w-[106px] text-[13px] font-extrabold',
    }
  }
  return {
    avatarSize: 20,
    pillClass: 'gap-1 border-2 py-0.5 pr-2 pl-0.5 shadow-[1px_1px_0_#111111]',
    nameClass: 'max-w-[92px] text-xs leading-tight font-extrabold',
  }
}

/**
 * Simultaneous departure bounds: all unlocked Students launch together near t = 0.04..0.12
 * and swim concurrently to land across t = 0.80..0.96 of the scramble window.
 */
export function getBoatFlightTimingBounds(
  stepIndex: number,
  totalSteps: number,
): { startT: number; endT: number } {
  if (totalSteps <= 1) {
    return { startT: 0.05, endT: 0.92 }
  }
  const ratio = stepIndex / (totalSteps - 1)
  const startT = 0.04 + ratio * 0.08
  const endT = 0.8 + ratio * 0.16
  return { startT, endT }
}

function easeInOutQuad(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - (-2 * clamped + 2) ** 2 / 2
}

function getDockTargetCoords(
  teamIndex: number,
  totalTeams: number,
): { x: number; y: number } {
  const splitIdx = Math.ceil(totalTeams / 2)
  const isPort = teamIndex < splitIdx
  const sideIdx = isPort ? teamIndex : teamIndex - splitIdx
  const sideCount = isPort ? splitIdx : Math.max(1, totalTeams - splitIdx)
  return {
    x: isPort ? 16 : 84,
    y: sideCount <= 1 ? 50 : 18 + (sideIdx / (sideCount - 1)) * 64,
  }
}

/**
 * Computes swimmer position & current target team for simultaneous swimming
 * with deterministic mid-way mind-change switches on alternating swimmers.
 */
function computeSwimmerPose(
  flight: SwimmerFlight,
  teams: GroupTeam[],
): {
  x: number
  y: number
  currentTeamIndex: number
  switchedMidWay: boolean
} {
  const totalTeams = Math.max(1, teams.length)
  const finalTarget = getDockTargetCoords(flight.teamIndex, totalTeams)
  const laneSpread = ((flight.stepIndex % 5) - 2) * 2.4
  const startX = 50 + ((flight.stepIndex % 3) - 1) * 3
  const startY = 48 + laneSpread * 0.5
  const endY = finalTarget.y + laneSpread * 0.4
  const waveArc = Math.sin(flight.localT * Math.PI * 3) * 3.8

  if (flight.decoyTeamIndex === null || flight.decoyTeamIndex === flight.teamIndex) {
    const eased = easeInOutQuad(flight.localT)
    return {
      x: startX + (finalTarget.x - startX) * eased,
      y: startY + (endY - startY) * eased + waveArc,
      currentTeamIndex: flight.teamIndex,
      switchedMidWay: false,
    }
  }

  const switchT = 0.48
  const decoyTarget = getDockTargetCoords(flight.decoyTeamIndex, totalTeams)
  const midX = startX + (decoyTarget.x - startX) * 0.72
  const midY = startY + (decoyTarget.y - startY) * 0.72 + laneSpread * 0.7

  if (flight.localT <= switchT) {
    const u = easeInOutQuad(flight.localT / switchT)
    return {
      x: startX + (midX - startX) * u,
      y: startY + (midY - startY) * u + waveArc,
      currentTeamIndex: flight.decoyTeamIndex,
      switchedMidWay: false,
    }
  }

  const v = easeInOutQuad((flight.localT - switchT) / (1 - switchT))
  const turnCurve = Math.sin(v * Math.PI) * 5.5
  return {
    x: midX + (finalTarget.x - midX) * v,
    y: midY + (endY - midY) * v + turnCurve + waveArc * 0.6,
    currentTeamIndex: flight.teamIndex,
    switchedMidWay: true,
  }
}

function StudentBadgePill({
  student,
  scale,
  locked = false,
  accentHex,
  animateLand = false,
}: {
  student: Student
  scale: PillScale
  locked?: boolean
  accentHex?: string
  animateLand?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border-[#111111] bg-white text-[#111111] select-none ${
        scale.pillClass
      } ${animateLand ? 'animate-boat-board-pop' : ''} ${
        locked ? 'ring-2 ring-[#2563EB]' : ''
      }`}
      style={
        accentHex
          ? { boxShadow: `2px 2px 0 #111111, 0 0 0 2px ${accentHex}` }
          : undefined
      }
    >
      <DoodleAvatar avatar={student.avatar} size={scale.avatarSize} />
      <span className={`truncate ${scale.nameClass}`}>{student.name}</span>
      {locked && (
        <Lock
          className="h-3 w-3 shrink-0 text-[#2563EB]"
          aria-label="Locked pre-seated"
        />
      )}
    </span>
  )
}

export function BoatSinkingStage(props: BoatStageProps) {
  const {
    anim,
    completed,
    teams,
    eligible,
    studentById,
    lockedByTeam,
    layoutPreview,
    calloutPreview,
    durationSec,
    projectorFocus,
    onSkip,
  } = props

  const model = useMemo(() => {
    const pillScale = getBoatPillScale(eligible.length, projectorFocus)
    const eligibleSet = new Set(eligible.map((s) => s.id))

    if (anim) {
      const lockedSet = new Set(anim.lockedIds)
      const totalSteps = anim.dealOrder.length
      const teamCount = anim.teams.length

      const flights: SwimmerFlight[] = anim.dealOrder.map((step, idx) => {
        const st = studentById.get(step.studentId)
        const { startT, endT } = getBoatFlightTimingBounds(idx, totalSteps)
        const rawT =
          anim.phase === 'celebrating'
            ? 1
            : (anim.progress - startT) / Math.max(0.001, endT - startT)
        const status: SwimmerFlight['status'] =
          rawT <= 0 ? 'waiting' : rawT >= 1 ? 'landed' : 'flying'

        // Deterministic mid-way mind-change for alternating unlocked swimmers when >= 2 boats exist
        const switchesMind = teamCount >= 2 && idx % 2 === 1
        const decoyTeamIndex = switchesMind
          ? (step.teamIndex + Math.ceil(teamCount / 2)) % teamCount
          : null

        return {
          studentId: step.studentId,
          student: st!,
          stepIndex: idx,
          teamIndex: step.teamIndex,
          decoyTeamIndex:
            decoyTeamIndex !== null && decoyTeamIndex !== step.teamIndex
              ? decoyTeamIndex
              : null,
          startT,
          endT,
          localT: Math.max(0, Math.min(1, rawT)),
          status,
        }
      })

      const landedIds = new Set(anim.lockedIds)
      const waitingStudents: Student[] = []
      const inFlight: SwimmerFlight[] = []

      for (const f of flights) {
        if (!f.student) continue
        if (f.status === 'landed') {
          landedIds.add(f.studentId)
        } else if (f.status === 'flying') {
          inFlight.push(f)
        } else {
          waitingStudents.push(f.student)
        }
      }

      const boats: LifeboatView[] = anim.teams.map((team, idx) => {
        const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
        const lockedInTeam = team.memberIds.filter((id) => lockedSet.has(id))
        const unlockedInTeam = team.memberIds.filter(
          (id) => !lockedSet.has(id) && landedIds.has(id),
        )
        const seatedIds = [...lockedInTeam, ...unlockedInTeam]
        return {
          id: team.id,
          index: idx,
          name: team.name,
          palette,
          targetCount: team.memberIds.length,
          seatedIds,
          lockedIds: new Set(lockedInTeam),
          isFull:
            seatedIds.length >= team.memberIds.length &&
            team.memberIds.length > 0,
        }
      })

      return {
        phase: anim.phase as 'scrambling' | 'celebrating',
        callout: anim.phase === 'celebrating' ? 'ALL ABOARD!' : anim.callout,
        boats,
        waitingStudents,
        inFlight,
        aboardCount: landedIds.size,
        totalCount: eligible.length,
        progress: anim.phase === 'celebrating' ? 1 : anim.progress,
        pillScale,
      }
    }

    if (completed && teams.length > 0) {
      const boats: LifeboatView[] = teams.map((team, idx) => {
        const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
        const lockedInTeam = team.memberIds.filter(
          (id) => lockedByTeam[id] === team.id,
        )
        const unlockedInTeam = team.memberIds.filter(
          (id) => lockedByTeam[id] !== team.id,
        )
        const seatedIds = [...lockedInTeam, ...unlockedInTeam]
        return {
          id: team.id,
          index: idx,
          name: team.name,
          palette,
          targetCount: team.memberIds.length,
          seatedIds,
          lockedIds: new Set(lockedInTeam),
          isFull: seatedIds.length >= team.memberIds.length && team.memberIds.length > 0,
        }
      })
      const aboardCount = boats.reduce((sum, b) => sum + b.seatedIds.length, 0)
      return {
        phase: 'completed' as const,
        callout: 'ALL ABOARD!',
        boats,
        waitingStudents: [] as Student[],
        inFlight: [] as SwimmerFlight[],
        aboardCount,
        totalCount: aboardCount,
        progress: 1,
        pillScale,
      }
    }

    // Idle / ready state: match layoutPreview.count and pre-seat locked Students on matching teams
    const desiredCount = Math.max(1, layoutPreview.count)
    const activePreviewTeams = teams.slice(0, desiredCount)
    const validTeamIds = new Set(activePreviewTeams.map((t) => t.id))
    const preSeatedByTeam = new Map<string, string[]>()
    const preSeatedIds = new Set<string>()
    for (const [sid, tid] of Object.entries(lockedByTeam)) {
      if (!eligibleSet.has(sid) || !validTeamIds.has(tid)) continue
      const list = preSeatedByTeam.get(tid) ?? []
      list.push(sid)
      preSeatedByTeam.set(tid, list)
      preSeatedIds.add(sid)
    }

    const boats: LifeboatView[] = Array.from(
      { length: desiredCount },
      (_, idx) => {
        const existing = activePreviewTeams[idx]
        const lockedInTeam = existing
          ? (preSeatedByTeam.get(existing.id) ?? [])
          : []
        const targetCount = Math.max(
          layoutPreview.sizes[idx] ?? 0,
          lockedInTeam.length,
        )
        return {
          id: existing?.id ?? `preview-boat-${idx + 1}`,
          index: idx,
          name: existing?.name ?? `Lifeboat ${idx + 1}`,
          palette:
            TEAM_PALETTES[
              (existing?.colorIndex ?? idx) % TEAM_PALETTES.length
            ],
          targetCount,
          seatedIds: lockedInTeam,
          lockedIds: new Set(lockedInTeam),
          isFull: false,
        }
      },
    )

    const waitingStudents = eligible.filter((s) => !preSeatedIds.has(s.id))

    return {
      phase: 'ready' as const,
      callout: calloutPreview,
      boats,
      waitingStudents,
      inFlight: [] as SwimmerFlight[],
      aboardCount: preSeatedIds.size,
      totalCount: eligible.length,
      progress: 0,
      pillScale,
    }
  }, [
    anim,
    calloutPreview,
    completed,
    eligible,
    layoutPreview,
    lockedByTeam,
    projectorFocus,
    studentById,
    teams,
  ])

  if (eligible.length === 0) {
    return (
      <section
        aria-label="The Boat Is Sinking stage"
        className="flex flex-col items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#EFF6FF] p-10 text-center shadow-[5px_5px_0_#111111]"
      >
        <Anchor className="h-10 w-10 text-[#2563EB]" aria-hidden="true" />
        <h3 className="mt-3 text-2xl font-extrabold text-[#111111]">
          No eligible Students aboard
        </h3>
        <p className="mt-1 text-sm font-medium text-neutral-700">
          Un-bench a Student or turn off Skip Absent in Rules to launch The Boat Is Sinking.
        </p>
      </section>
    )
  }

  const splitIdx = Math.ceil(model.boats.length / 2)
  const portBoats = model.boats.slice(0, splitIdx)
  const starboardBoats = model.boats.slice(splitIdx)
  const isDonePhase =
    model.phase === 'celebrating' || model.phase === 'completed'

  const shipTiltDeg = isDonePhase
    ? -18
    : model.phase === 'scrambling'
      ? -4 - model.progress * 15
      : -3
  const shipSinkPx = isDonePhase
    ? 18
    : model.phase === 'scrambling'
      ? model.progress * 16
      : 0

  const renderDockedBoat = (boat: LifeboatView, side: 'port' | 'starboard') => (
    <div
      key={boat.id}
      data-boat-id={boat.id}
      className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] transition-colors ${
        boat.isFull ? 'ring-4 ring-[#16A34A]' : ''
      }`}
    >
      <div
        className="flex items-center justify-between gap-2 rounded-t-[9px] border-b-[3px] border-[#111111] px-3 py-2"
        style={{ backgroundColor: boat.palette.bg, color: boat.palette.ink }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="rounded border-2 border-[#111111] bg-white px-1.5 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
            {side === 'port' ? 'P' : 'S'}
            {boat.index + 1}
          </span>
          <span className="truncate text-sm font-extrabold">{boat.name}</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
          {boat.isFull && (
            <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
          )}
          {boat.seatedIds.length}/{boat.targetCount}
        </span>
      </div>

      <div
        className="flex min-h-20 flex-wrap content-start gap-1.5 rounded-b-[9px] p-2.5"
        style={{ backgroundColor: boat.palette.tint }}
      >
        {boat.seatedIds.length === 0 ? (
          <span className="self-center px-1 font-mono-num text-xs font-bold text-neutral-600 uppercase">
            {model.phase === 'ready' ? 'Docked & ready' : 'Waiting for crew…'}
          </span>
        ) : (
          boat.seatedIds.map((sid) => {
            const st = studentById.get(sid)
            if (!st) return null
            const isLocked = boat.lockedIds.has(sid)
            return (
              <StudentBadgePill
                key={sid}
                student={st}
                scale={model.pillScale}
                locked={isLocked}
                animateLand={!isLocked && model.phase !== 'ready'}
              />
            )
          })
        )}
      </div>
    </div>
  )

  return (
    <section
      aria-label="The Boat Is Sinking stage"
      className="overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#1E3A8A] shadow-[6px_6px_0_#111111]"
    >
      {/* Top Storm Announcement Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] px-5 py-3.5 text-white ${
          isDonePhase ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#111111] text-[#60A5FA]">
            <Anchor className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-xs font-extrabold tracking-wider text-[#DBEAFE] uppercase">
              <span>The Boat Is Sinking · {durationSec}s</span>
              <span>·</span>
              <span>
                {model.aboardCount} / {model.totalCount} Aboard
              </span>
            </div>
            <h3
              key={model.callout}
              className={`font-extrabold tracking-tight uppercase ${
                isDonePhase ? 'animate-stamp-slam' : ''
              } ${projectorFocus ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}
            >
              {model.callout}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[#60A5FA] sm:inline-block">
            ZERO ELIMINATIONS
          </span>
          {(model.phase === 'scrambling' || model.phase === 'celebrating') && (
            <button
              type="button"
              onClick={onSkip}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <FastForward className="h-4 w-4" aria-hidden="true" />
              {model.phase === 'celebrating' ? 'View Teams' : 'Skip'}
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Stormy Harbor Arena */}
      <div
        className={`relative grid grid-cols-[minmax(185px,1fr)_minmax(230px,1.15fr)_minmax(185px,1fr)] gap-4 p-4 lg:p-5 ${
          projectorFocus ? 'min-h-[540px]' : 'min-h-[450px]'
        }`}
      >
        {/* Choppy Cobalt Waves Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#172554] via-[#1E40AF] to-[#2563EB]" />
          <svg
            viewBox="0 0 1200 220"
            preserveAspectRatio="none"
            className="animate-boat-wave-drift-slow absolute right-[-60px] bottom-20 left-[-60px] h-40 w-[calc(100%+120px)] opacity-55"
          >
            <path
              d="M0 95 Q 75 40, 150 95 T 300 95 T 450 95 T 600 95 T 750 95 T 900 95 T 1050 95 T 1200 95 L 1200 220 L 0 220 Z"
              fill="#2563EB"
              stroke="#111111"
              strokeWidth="4"
            />
          </svg>
          <svg
            viewBox="0 0 1200 200"
            preserveAspectRatio="none"
            className="animate-boat-wave-drift absolute right-[-60px] bottom-0 left-[-60px] h-32 w-[calc(100%+120px)]"
          >
            <path
              d="M0 80 Q 60 32, 120 80 T 240 80 T 360 80 T 480 80 T 600 80 T 720 80 T 840 80 T 960 80 T 1080 80 T 1200 80 L 1200 200 L 0 200 Z"
              fill="#60A5FA"
              stroke="#111111"
              strokeWidth="4"
            />
          </svg>
        </div>

        {/* Port Dock (Left) */}
        <div className="relative z-10 flex flex-col justify-center gap-3 rounded-xl border-[3px] border-[#111111] bg-[#111111]/35 p-3 backdrop-blur-[1px]">
          <div className="flex items-center justify-between font-mono-num text-xs font-extrabold tracking-wider text-[#BFDBFE] uppercase">
            <span>Port Dock</span>
            <span>
              {portBoats.length} {portBoats.length === 1 ? 'Boat' : 'Boats'}
            </span>
          </div>
          {portBoats.map((boat) => renderDockedBoat(boat, 'port'))}
        </div>

        {/* Stormy Ship Center */}
        <div className="relative z-10 flex flex-col items-center justify-between gap-4 py-2">
          <div className="flex w-full flex-col items-center">
            <div
              className={
                model.phase === 'ready'
                  ? 'animate-boat-ship-rock w-full max-w-[300px]'
                  : 'w-full max-w-[300px]'
              }
              style={
                model.phase !== 'ready'
                  ? {
                      transform: `translate3d(0, ${shipSinkPx}px, 0) rotate(${shipTiltDeg}deg)`,
                      transition: 'transform 120ms linear',
                    }
                  : undefined
              }
            >
              <svg
                viewBox="0 0 320 170"
                className="h-auto w-full"
                aria-hidden="true"
              >
                <circle
                  cx="195"
                  cy="22"
                  r="10"
                  fill="#DBEAFE"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <circle
                  cx="218"
                  cy="14"
                  r="12"
                  fill="#EFF6FF"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <rect
                  x="168"
                  y="34"
                  width="28"
                  height="36"
                  rx="4"
                  fill="#E11D48"
                  stroke="#111111"
                  strokeWidth="4"
                />
                <rect
                  x="168"
                  y="44"
                  width="28"
                  height="9"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <rect
                  x="108"
                  y="54"
                  width="96"
                  height="38"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="4"
                />
                <rect
                  x="120"
                  y="65"
                  width="18"
                  height="14"
                  rx="2"
                  fill="#60A5FA"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <rect
                  x="147"
                  y="65"
                  width="18"
                  height="14"
                  rx="2"
                  fill="#60A5FA"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <rect
                  x="174"
                  y="65"
                  width="18"
                  height="14"
                  rx="2"
                  fill="#60A5FA"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <path
                  d="M32 92 H288 L262 146 H58 Z"
                  fill="#111111"
                  stroke="#111111"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 108 H278 L272 122 H48 Z"
                  fill="#2563EB"
                  stroke="#111111"
                  strokeWidth="3"
                />
                <circle
                  cx="96"
                  cy="115"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <circle
                  cx="140"
                  cy="115"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <circle
                  cx="184"
                  cy="115"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <circle
                  cx="228"
                  cy="115"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <path
                  d="M16 146 Q 48 130, 80 146 T 144 146 T 208 146 T 272 146 T 308 146"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="w-full rounded-xl border-[3px] border-[#111111] bg-[#EFF6FF]/95 p-3 shadow-[4px_4px_0_#111111]">
            <div className="mb-2 flex items-center justify-between font-mono-num text-[11px] font-extrabold text-[#1E3A8A] uppercase">
              <span className="flex items-center gap-1.5">
                <Waves className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                {isDonePhase
                  ? 'Deck Cleared!'
                  : model.phase === 'scrambling'
                    ? `On Deck (${model.waitingStudents.length} left)`
                    : `Ready on Deck (${model.waitingStudents.length})`}
              </span>
              {model.inFlight.length > 0 && (
                <span className="rounded bg-[#2563EB] px-1.5 py-0.5 text-white">
                  {model.inFlight.length} swimming
                </span>
              )}
            </div>

            {isDonePhase ? (
              <div className="animate-stamp-slam flex min-h-20 flex-col items-center justify-center rounded-lg border-2 border-[#111111] bg-[#16A34A] px-3 py-3 text-center text-white shadow-[3px_3px_0_#111111]">
                <span className="text-xl font-extrabold tracking-tight uppercase">
                  ALL ABOARD!
                </span>
                <span className="font-mono-num text-xs font-bold text-[#F0FDF4]">
                  {model.totalCount} Students safely docked across {model.boats.length}{' '}
                  {model.boats.length === 1 ? 'lifeboat' : 'lifeboats'}
                </span>
              </div>
            ) : model.waitingStudents.length === 0 ? (
              <div className="flex min-h-16 items-center justify-center rounded-lg border-2 border-dashed border-[#2563EB] bg-white px-3 py-2 font-mono-num text-xs font-extrabold text-[#2563EB] uppercase">
                {model.inFlight.length > 0
                  ? 'Everyone swimming toward lifeboats…'
                  : 'All Students pre-seated!'}
              </div>
            ) : (
              <div className="flex max-h-48 flex-wrap content-start gap-1.5 overflow-y-auto">
                {model.waitingStudents.map((s) => (
                  <StudentBadgePill
                    key={s.id}
                    student={s}
                    scale={model.pillScale}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Starboard Dock (Right) */}
        <div className="relative z-10 flex flex-col justify-center gap-3 rounded-xl border-[3px] border-[#111111] bg-[#111111]/35 p-3 backdrop-blur-[1px]">
          <div className="flex items-center justify-between font-mono-num text-xs font-extrabold tracking-wider text-[#BFDBFE] uppercase">
            <span>Starboard Dock</span>
            <span>
              {starboardBoats.length}{' '}
              {starboardBoats.length === 1 ? 'Boat' : 'Boats'}
            </span>
          </div>
          {starboardBoats.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-[#60A5FA]/60 p-4 text-center font-mono-num text-xs font-bold text-[#DBEAFE] uppercase">
              Single lifeboat moored at Port Dock
            </div>
          ) : (
            starboardBoats.map((boat) => renderDockedBoat(boat, 'starboard'))
          )}
        </div>

        {/* Compositor-driven Swimmers Overlay (simultaneous swim + mid-way mind-change switches) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          {model.inFlight.map((flight) => {
            const pose = computeSwimmerPose(flight, anim?.teams ?? [])
            const activeTeam = anim?.teams[pose.currentTeamIndex]
            const activePalette =
              TEAM_PALETTES[
                (activeTeam?.colorIndex ?? pose.currentTeamIndex) %
                  TEAM_PALETTES.length
              ]

            return (
              <div
                key={flight.studentId}
                data-boat-swimmer={flight.studentId}
                data-boat-target-team={activeTeam?.id ?? ''}
                data-boat-switched={pose.switchedMidWay ? 'true' : 'false'}
                className="pointer-events-none absolute inset-0 will-change-transform"
                style={{
                  transform: `translate3d(${pose.x.toFixed(2)}%, ${pose.y.toFixed(2)}%, 0)`,
                }}
              >
                <div className="inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1">
                  <StudentBadgePill
                    student={flight.student}
                    scale={model.pillScale}
                    accentHex={activePalette.bg}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
