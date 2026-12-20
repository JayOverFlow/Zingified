import { useEffect, useId, useMemo, useState } from 'react'
import {
  Check,
  FastForward,
  Lock,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react'
import {
  TEAM_PALETTES,
  type DealResult,
  type TeamPalette,
} from '../../model/groups'
import type { GroupMode, GroupTeam, Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import type { GroupDealAnimationState } from './GroupModeShared'

// Zero-yellow Arcade Foil header stub palette matching MysteryCardMode.
const ARCADE_STUB_PALETTE = [
  { bg: '#2563EB', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#60A5FA' },
  { bg: '#111111', ink: '#60A5FA', badgeBg: '#2563EB', badgeInk: '#FFFFFF' },
  { bg: '#0D9488', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#7C3AED', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#16A34A', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#E11D48', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
] as const

export function formatCardDealCallout(
  splitMode: GroupMode,
  teamSize: number,
  teamCount: number,
): string {
  if (splitMode === 'bySize') {
    return `DEAL INTO TEAMS OF ${teamSize}!`
  }
  const count = Math.max(1, teamCount)
  return count === 1 ? 'DEAL INTO 1 TEAM!' : `DEAL INTO ${count} TEAMS!`
}

export function getDealerDeckFlightBounds(
  stepIndex: number,
  totalSteps: number,
): { startT: number; endT: number } {
  const leadIn = 0.04
  const flightSpan =
    totalSteps <= 4
      ? 0.34
      : totalSteps <= 12
        ? 0.24
        : totalSteps <= 22
          ? 0.18
          : 0.14
  if (totalSteps <= 1) {
    return { startT: leadIn, endT: Math.min(0.95, leadIn + flightSpan) }
  }
  const launchWindow = Math.max(0.08, 0.97 - flightSpan - leadIn)
  const startT = leadIn + (stepIndex / (totalSteps - 1)) * launchWindow
  return { startT, endT: startT + flightSpan }
}

function getSurroundingAnchors(count: number): { x: number; y: number }[] {
  if (count <= 1) return [{ x: 50, y: 20 }]
  if (count === 2) {
    return [
      { x: 18, y: 50 },
      { x: 82, y: 50 },
    ]
  }
  const topCount = Math.ceil(count / 2)
  const bottomCount = count - topCount
  const anchors: { x: number; y: number }[] = []

  for (let i = 0; i < topCount; i++) {
    anchors.push({ x: ((i + 0.5) / topCount) * 100, y: 19 })
  }
  for (let j = 0; j < bottomCount; j++) {
    anchors.push({ x: ((j + 0.5) / bottomCount) * 100, y: 81 })
  }
  return anchors
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return 1 - (1 - clamped) ** 3
}

interface CardEntry {
  student: Student
  locked: boolean
  orderNum: number
}

interface CardZoneView {
  id: string
  index: number
  name: string
  palette: TeamPalette
  targetCount: number
  lockedIds: string[]
  unlockedSteps: { student: Student; stepIndex: number }[]
}

/**
 * Arcade Foil card back adapted from MysteryCardMode (zero yellow).
 */
function ArcadeFoilCardBack({
  stubIndex,
  headerLabel,
  badgeText,
  heroText,
  footerLabel,
  compact = false,
  customStub,
}: {
  stubIndex: number
  headerLabel: string
  badgeText: string
  heroText: string
  footerLabel: string
  compact?: boolean
  customStub?: { bg: string; ink: string; badgeBg: string; badgeInk: string }
}) {
  const foilId = useId()
  const stub =
    customStub ?? ARCADE_STUB_PALETTE[stubIndex % ARCADE_STUB_PALETTE.length]

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden rounded-lg border-[3px] border-[#111111] bg-white ${
        compact
          ? 'shadow-[3px_3px_0_#111111]'
          : 'shadow-[5px_5px_0_#111111]'
      }`}
    >
      {/* Top Color-Block Header Stub */}
      <div
        className={`relative flex items-center justify-between ${
          compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
        style={{ backgroundColor: stub.bg, color: stub.ink }}
      >
        <div className="flex items-center gap-1">
          <Zap
            className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} fill-current`}
            aria-hidden="true"
          />
          <span
            className={`font-mono-num font-extrabold tracking-wide uppercase ${
              compact ? 'text-[10px]' : 'text-[11px]'
            }`}
          >
            {headerLabel}
          </span>
        </div>
        <span
          className={`rounded px-1.5 py-0.5 font-mono-num font-extrabold tracking-wide uppercase ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
          style={{ backgroundColor: stub.badgeBg, color: stub.badgeInk }}
        >
          {badgeText}
        </span>
      </div>

      {/* Perforation Tear-Line + Side Punch Notches */}
      <div className="relative flex items-center bg-white">
        <span
          aria-hidden="true"
          className={`absolute rounded-full border-[2.5px] border-[#111111] bg-[#F7F5EE] ${
            compact ? '-left-2 h-3.5 w-3.5' : '-left-2.5 h-4 w-4'
          }`}
        />
        <div className="w-full border-t-2 border-dashed border-[#111111]" />
        <span
          aria-hidden="true"
          className={`absolute rounded-full border-[2.5px] border-[#111111] bg-[#F7F5EE] ${
            compact ? '-right-2 h-3.5 w-3.5' : '-right-2.5 h-4 w-4'
          }`}
        />
      </div>

      {/* Main Foil Hatch Body + Hero Counter + Barcode */}
      <div
        className={`relative flex flex-1 flex-col justify-between overflow-hidden bg-white ${
          compact ? 'px-2 py-1.5' : 'px-3 py-2'
        }`}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={foilId}
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="12"
                stroke="#2563EB"
                strokeOpacity="0.12"
                strokeWidth="3.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${foilId})`} />
        </svg>

        <div className="relative z-10 flex flex-1 items-center justify-between gap-1.5">
          <span
            className={`font-mono-num leading-none font-extrabold tracking-tighter text-[#111111] ${
              compact ? 'text-xl' : 'text-4xl'
            }`}
          >
            {heroText}
          </span>
          <div
            className={`flex shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#EFF6FF] shadow-[2px_2px_0_#111111] ${
              compact ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            <Zap
              className={`fill-[#2563EB] text-[#111111] ${
                compact ? 'h-4 w-4' : 'h-5 w-5'
              }`}
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t-2 border-[#111111]/15 pt-1">
          <span
            className={`font-mono-num font-extrabold tracking-wider text-neutral-700 uppercase ${
              compact ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            {footerLabel}
          </span>
          <svg
            viewBox="0 0 54 12"
            className={compact ? 'h-2.5 w-10' : 'h-2.5 w-12'}
            aria-hidden="true"
          >
            <rect x="0" y="0" width="3" height="12" fill="#111111" />
            <rect x="5" y="0" width="1.5" height="12" fill="#111111" />
            <rect x="9" y="0" width="4" height="12" fill="#111111" />
            <rect x="15" y="0" width="2" height="12" fill="#2563EB" />
            <rect x="19" y="0" width="3.5" height="12" fill="#111111" />
            <rect x="25" y="0" width="1.5" height="12" fill="#111111" />
            <rect x="29" y="0" width="4" height="12" fill="#2563EB" />
            <rect x="35" y="0" width="2" height="12" fill="#111111" />
            <rect x="39" y="0" width="3" height="12" fill="#111111" />
            <rect x="44" y="0" width="1.5" height="12" fill="#111111" />
            <rect x="48" y="0" width="5" height="12" fill="#111111" />
          </svg>
        </div>
      </div>
    </div>
  )
}

/**
 * Solitaire-stacked student card styled after RevealedCardFront:
 * top header strip (DoodleAvatar + bold name + lock/card badge) stays visible
 * while subsequent cards overlap only the lower card body.
 */
function SolitaireStudentCard({
  entry,
  stackIndex,
  palette,
  compact,
  projectorFocus,
  animateIn,
}: {
  entry: CardEntry
  stackIndex: number
  palette: TeamPalette
  compact: boolean
  projectorFocus: boolean
  animateIn: boolean
}) {
  const overlapClass =
    stackIndex === 0 ? '' : compact ? '-mt-4' : '-mt-5'

  return (
    <li
      data-student-card={entry.student.id}
      style={{ zIndex: stackIndex + 1 }}
      className={`relative rounded-lg border-2 border-[#111111] shadow-[3px_3px_0_#111111] ${overlapClass} ${
        entry.locked ? 'bg-[#EFF6FF]' : 'bg-white'
      } ${animateIn ? 'animate-card-pop-in' : ''}`}
    >
      {/* Always-visible top solitaire header strip: avatar + name + badge */}
      <div
        className={`flex items-center justify-between gap-2 ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-[#EFF6FF]">
            <DoodleAvatar
              avatar={entry.student.avatar}
              size={projectorFocus ? 32 : compact ? 22 : 26}
              bg="#EFF6FF"
              accent="#2563EB"
            />
          </div>
          <span
            className={`truncate font-extrabold text-[#111111] ${
              projectorFocus
                ? 'text-lg'
                : compact
                  ? 'text-xs'
                  : 'text-sm'
            }`}
          >
            {entry.student.name}
          </span>
        </div>

        {entry.locked ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#111111] bg-[#111111] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-[#60A5FA] uppercase">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
            Lock
          </span>
        ) : (
          <span
            className="shrink-0 rounded border border-[#111111] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold"
            style={{ backgroundColor: palette.bg, color: palette.ink }}
          >
            #{entry.orderNum}
          </span>
        )}
      </div>

      {/* Lower card body (tucked underneath the next card in the solitaire stack) */}
      <div
        aria-hidden="true"
        className={`flex items-center justify-between border-t border-[#111111]/15 px-2.5 ${
          compact ? 'h-5' : 'h-6'
        }`}
      >
        <span
          className="h-1.5 w-10 rounded-full border border-[#111111]"
          style={{ backgroundColor: palette.bg }}
        />
        <span className="font-mono-num text-[9px] font-extrabold tracking-wider text-neutral-500 uppercase">
          CARD-{String(entry.orderNum).padStart(2, '0')}
        </span>
      </div>
    </li>
  )
}

function SurroundingTeamZoneCard({
  zone,
  entries,
  isTarget,
  isComplete,
  compact,
  projectorFocus,
  animating,
}: {
  zone: CardZoneView
  entries: CardEntry[]
  isTarget: boolean
  isComplete: boolean
  compact: boolean
  projectorFocus: boolean
  animating: boolean
}) {
  return (
    <div
      className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] transition-shadow ${
        isTarget
          ? 'ring-4 ring-[#2563EB] ring-offset-2'
          : isComplete
            ? 'ring-3 ring-[#16A34A] ring-offset-1'
            : ''
      }`}
    >
      <div
        className="flex items-center justify-between gap-2 rounded-t-[9px] border-b-[3px] border-[#111111] px-3 py-2"
        style={{ backgroundColor: zone.palette.bg, color: zone.palette.ink }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`truncate font-extrabold tracking-tight ${
              projectorFocus ? 'text-lg' : 'text-sm sm:text-base'
            }`}
          >
            {zone.name}
          </span>
          {isTarget && (
            <span className="shrink-0 rounded border border-[#111111] bg-white px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-[#111111] uppercase">
              INCOMING
            </span>
          )}
          {isComplete && !isTarget && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#111111] bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-white uppercase">
              <Check className="h-3 w-3" aria-hidden="true" />
              READY
            </span>
          )}
        </div>
        <span className="shrink-0 rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
          {entries.length}/{zone.targetCount}
        </span>
      </div>

      <div className="min-h-[88px] p-2.5">
        {entries.length === 0 ? (
          <div className="flex min-h-[68px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-[11px] font-bold text-neutral-500">
            Drop zone · {zone.targetCount}{' '}
            {zone.targetCount === 1 ? 'card' : 'cards'}
          </div>
        ) : (
          <ul
            aria-label={`${zone.name} card stack`}
            data-solitaire-stack="true"
            className="flex flex-col"
          >
            {entries.map((entry, idx) => (
              <SolitaireStudentCard
                key={entry.student.id}
                entry={entry}
                stackIndex={idx}
                palette={zone.palette}
                compact={compact}
                projectorFocus={projectorFocus}
                animateIn={animating && !entry.locked}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export interface CardDealStageProps {
  anim: GroupDealAnimationState | null
  teams: GroupTeam[]
  eligible: Student[]
  studentById: Map<string, Student>
  lockedByTeam: Record<string, string>
  splitMode: GroupMode
  teamSize: number
  layoutPreview: { count: number; sizes: number[] }
  durationSec: number
  projectorFocus: boolean
  onTriggerDeal: () => void
  onSkip: () => void
}

export function CardDealStage({
  anim,
  teams,
  eligible,
  studentById,
  lockedByTeam,
  splitMode,
  teamSize,
  layoutPreview,
  durationSec,
  projectorFocus,
  onTriggerDeal,
  onSkip,
}: CardDealStageProps) {
  const isAnimating = anim !== null
  const [rafProgress, setRafProgress] = useState<number | null>(null)

  // Smooth 60fps flight progress while dealing; resets to null when idle/dealt.
  useEffect(() => {
    if (!anim || anim.mode !== 'card-deal' || anim.total === 0) {
      setRafProgress(null)
      return
    }
    if (anim.phase === 'celebrating') {
      setRafProgress(1)
      return
    }

    const totalBudgetMs = durationSec * 1000
    const activeWindowMs = Math.max(400, totalBudgetMs - 160 - 140)
    const startTime = performance.now()
    let lastUpdate = 0
    let rafId: number | null = null

    const tick = (now: number) => {
      const elapsed = now - startTime
      const p = Math.min(1, Math.max(0, elapsed / activeWindowMs))
      if (now - lastUpdate >= 30 || p >= 1) {
        lastUpdate = now
        setRafProgress(p)
      }
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [anim?.mode, anim?.phase, anim?.total, durationSec])

  const phase: 'ready' | 'dealing' | 'celebrating' | 'dealt' = anim
    ? anim.phase === 'celebrating'
      ? 'celebrating'
      : 'dealing'
    : teams.length > 0
      ? 'dealt'
      : 'ready'

  const callout = formatCardDealCallout(
    splitMode,
    teamSize,
    teams.length > 0 ? teams.length : layoutPreview.count,
  )

  // Build zones from active deal result (animating or dealt) or layoutPreview (ready).
  const { zones, dealOrder, totalUnlocked, totalLocked } = useMemo(() => {
    if (teams.length === 0) {
      const previewCount = Math.max(1, layoutPreview.count)
      const builtZones: CardZoneView[] = Array.from(
        { length: previewCount },
        (_, idx) => ({
          id: `preview-team-${idx}`,
          index: idx,
          name: `Team ${idx + 1}`,
          palette: TEAM_PALETTES[idx % TEAM_PALETTES.length],
          targetCount: layoutPreview.sizes[idx] ?? 0,
          lockedIds: [],
          unlockedSteps: [],
        }),
      )
      return {
        zones: builtZones,
        dealOrder: [] as DealResult['dealOrder'],
        totalUnlocked: eligible.length,
        totalLocked: 0,
      }
    }

    const lockedSet = anim
      ? new Set(anim.lockedIds)
      : new Set(
          teams.flatMap((t) =>
            t.memberIds.filter((sid) => lockedByTeam[sid] === t.id),
          ),
        )

    const order: DealResult['dealOrder'] =
      anim?.dealOrder ??
      teams.flatMap((t, teamIndex) =>
        t.memberIds
          .filter((sid) => !lockedSet.has(sid))
          .map((studentId) => ({ studentId, teamIndex })),
      )

    const unlockedByTeam = new Map<number, CardZoneView['unlockedSteps']>()
    order.forEach((step, stepIndex) => {
      const st = studentById.get(step.studentId)
      if (!st) return
      const list = unlockedByTeam.get(step.teamIndex) ?? []
      list.push({ student: st, stepIndex })
      unlockedByTeam.set(step.teamIndex, list)
    })

    const builtZones: CardZoneView[] = teams.map((team, idx) => ({
      id: team.id,
      index: idx,
      name: team.name,
      palette: TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length],
      targetCount: team.memberIds.length,
      lockedIds: team.memberIds.filter((sid) => lockedSet.has(sid)),
      unlockedSteps: unlockedByTeam.get(idx) ?? [],
    }))

    const lockedCount = builtZones.reduce((sum, z) => sum + z.lockedIds.length, 0)
    return {
      zones: builtZones,
      dealOrder: order,
      totalUnlocked: order.length,
      totalLocked: lockedCount,
    }
  }, [anim, eligible.length, layoutPreview.count, layoutPreview.sizes, lockedByTeam, studentById, teams])

  const anchors = useMemo(
    () => getSurroundingAnchors(zones.length),
    [zones.length],
  )

  const flightState = useMemo(() => {
    if (phase === 'ready') {
      return {
        launchedCount: 0,
        landedSet: new Set<string>(),
        inFlight: [] as {
          studentId: string
          stepIndex: number
          palette: TeamPalette
          x: number
          y: number
          rotDeg: number
          scale: number
        }[],
        activeTargetIds: new Set<string>(),
      }
    }

    if (phase === 'celebrating' || phase === 'dealt') {
      return {
        launchedCount: totalUnlocked,
        landedSet: new Set(dealOrder.map((s) => s.studentId)),
        inFlight: [],
        activeTargetIds: new Set<string>(),
      }
    }

    const revealedSet = new Set(anim?.revealedIds ?? [])
    // If rAF hasn't ticked yet (e.g., setTimeout-only tests), use step progress.
    if (rafProgress === null) {
      const landedSet = new Set(
        dealOrder
          .filter((s) => revealedSet.has(s.studentId))
          .map((s) => s.studentId),
      )
      return {
        launchedCount: landedSet.size,
        landedSet,
        inFlight: [],
        activeTargetIds: new Set<string>(),
      }
    }

    let launchedCount = 0
    const landedSet = new Set<string>()
    const activeTargetIds = new Set<string>()
    const inFlight: {
      studentId: string
      stepIndex: number
      palette: TeamPalette
      x: number
      y: number
      rotDeg: number
      scale: number
    }[] = []

    dealOrder.forEach((step, idx) => {
      const { startT, endT } = getDealerDeckFlightBounds(idx, totalUnlocked)
      if (rafProgress >= startT) launchedCount += 1
      if (rafProgress >= endT) {
        landedSet.add(step.studentId)
        return
      }
      if (rafProgress >= startT && rafProgress < endT) {
        const zone = zones[step.teamIndex]
        const target = anchors[step.teamIndex] ?? { x: 50, y: 20 }
        if (!zone) return

        const rawT = (rafProgress - startT) / Math.max(0.001, endT - startT)
        const eased = easeOutCubic(rawT)
        const midX = (50 + target.x) / 2 + (idx % 2 === 0 ? -4 : 4)
        const midY = (50 + target.y) / 2 - 9
        const inv = 1 - eased
        const x =
          inv * inv * 50 + 2 * inv * eased * midX + eased * eased * target.x
        const y =
          inv * inv * 50 + 2 * inv * eased * midY + eased * eased * target.y

        const dirSign = target.x >= 50 ? 1 : -1
        const rotDeg =
          dirSign * (1 - eased) * 24 + Math.sin(rawT * Math.PI) * 8 * dirSign
        const scale = 0.8 + Math.sin(rawT * Math.PI) * 0.24

        activeTargetIds.add(zone.id)
        inFlight.push({
          studentId: step.studentId,
          stepIndex: idx,
          palette: zone.palette,
          x,
          y,
          rotDeg,
          scale,
        })
      }
    })

    return { launchedCount, landedSet, inFlight, activeTargetIds }
  }, [anchors, anim?.revealedIds, dealOrder, phase, rafProgress, totalUnlocked, zones])

  const remainingInDeck =
    phase === 'ready'
      ? totalUnlocked
      : Math.max(0, totalUnlocked - flightState.launchedCount)
  const deckStackLayers =
    remainingInDeck === 0 ? 0 : Math.min(4, Math.ceil(remainingInDeck / 3))

  const isTwoTeamLayout = zones.length === 2
  const topCount = isTwoTeamLayout ? 0 : Math.ceil(zones.length / 2)
  const topZones = isTwoTeamLayout ? [] : zones.slice(0, topCount)
  const bottomZones = isTwoTeamLayout ? [] : zones.slice(topCount)
  const compactCards = zones.length >= 5 || eligible.length >= 16

  const buildZoneEntries = (zone: CardZoneView): CardEntry[] => {
    const lockedEntries: CardEntry[] = zone.lockedIds
      .map((sid, idx) => {
        const st = studentById.get(sid)
        if (!st) return null
        return { student: st, locked: true, orderNum: idx + 1 }
      })
      .filter((e): e is CardEntry => e !== null)

    const unlockedEntries: CardEntry[] = zone.unlockedSteps
      .filter(
        (step) =>
          phase === 'celebrating' ||
          phase === 'dealt' ||
          flightState.landedSet.has(step.student.id),
      )
      .map((step) => ({
        student: step.student,
        locked: false,
        orderNum: step.stepIndex + 1,
      }))

    return [...lockedEntries, ...unlockedEntries]
  }

  const renderDeckCenterpiece = () => (
    <div
      data-testid="central-dealer-deck"
      className="relative z-10 flex flex-col items-center justify-center py-2"
    >
      <div className="relative flex h-[156px] w-[124px] items-center justify-center">
        {Array.from({ length: deckStackLayers }, (_, layerIdx) => {
          const offset = (deckStackLayers - layerIdx) * 4
          return (
            <div
              key={layerIdx}
              aria-hidden="true"
              className="absolute inset-0 rounded-lg border-[3px] border-[#111111] bg-white"
              style={{
                transform: `translate3d(${offset}px, ${offset}px, 0)`,
              }}
            />
          )
        })}

        {remainingInDeck > 0 ? (
          <div
            className="relative h-full w-full transition-transform duration-150"
            style={{
              transform:
                flightState.inFlight.length > 0
                  ? 'rotate(-2deg) scale(1.03)'
                  : 'rotate(0deg)',
            }}
          >
            <ArcadeFoilCardBack
              stubIndex={0}
              headerLabel="DECK"
              badgeText={`${durationSec}s`}
              heroText={String(remainingInDeck)}
              footerLabel={`DECK-${String(remainingInDeck).padStart(2, '0')}`}
            />
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border-[3px] border-dashed border-[#111111] bg-[#EFF6FF] p-3 text-center">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111111] bg-[#16A34A] text-white">
              <Check className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-2 font-mono-num text-xs font-extrabold text-[#111111] uppercase">
              Deck Empty!
            </span>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <section
      aria-label="Card Deal stage"
      className="overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]"
    >
      {/* Top Cobalt Table Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3.5 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[#60A5FA] uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Central Dealer Deck
          </span>
          <div>
            <div className="font-mono-num text-xs font-bold text-[#DBEAFE] uppercase">
              {phase === 'dealt' || phase === 'celebrating'
                ? `DECK DEALT · ${durationSec}s${totalLocked > 0 ? ` · ${totalLocked} LOCKED` : ''}`
                : phase === 'dealing'
                  ? `${flightState.landedSet.size}/${totalUnlocked} LANDED · ${remainingInDeck} IN DECK`
                  : `${durationSec}s DURATION · ${totalUnlocked} CARDS READY${totalLocked > 0 ? ` · ${totalLocked} LOCKED` : ''}`}
            </div>
            <h3
              className={`font-extrabold tracking-tight uppercase ${
                projectorFocus ? 'text-2xl' : 'text-lg'
              }`}
            >
              {phase === 'celebrating' || phase === 'dealt'
                ? 'DECK DEALT!'
                : callout}
            </h3>
          </div>
        </div>

        {isAnimating ? (
          <button
            type="button"
            onClick={onSkip}
            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-4 text-sm font-extrabold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <FastForward className="h-4 w-4" aria-hidden="true" />
            <span>Skip</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={eligible.length === 0}
            onClick={onTriggerDeal}
            className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{phase === 'dealt' ? 'Deal Again' : 'Deal from Deck'}</span>
          </button>
        )}
      </div>

      {/* Radial Tabletop Arena */}
      <div
        className={`bg-paper-dots relative overflow-hidden bg-[#F7F5EE] p-5 ${
          projectorFocus ? 'min-h-[520px]' : 'min-h-[440px]'
        }`}
      >
        {/* Subtle SVG radial deal-trajectory lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {zones.map((zone, idx) => {
            const anchor = anchors[idx] ?? { x: 50, y: 20 }
            const isHot = flightState.activeTargetIds.has(zone.id)
            return (
              <line
                key={zone.id}
                x1="50"
                y1="50"
                x2={anchor.x}
                y2={anchor.y}
                stroke={isHot ? zone.palette.bg : '#111111'}
                strokeWidth={isHot ? '0.75' : '0.35'}
                strokeDasharray="1.8 1.6"
                strokeOpacity={isHot ? '0.85' : '0.22'}
              />
            )
          })}
        </svg>

        {isTwoTeamLayout ? (
          <div className="relative z-10 grid min-h-[380px] grid-cols-1 items-center gap-5 md:grid-cols-[1fr_190px_1fr]">
            <SurroundingTeamZoneCard
              zone={zones[0]}
              entries={buildZoneEntries(zones[0])}
              isTarget={flightState.activeTargetIds.has(zones[0].id)}
              isComplete={phase === 'celebrating' || phase === 'dealt'}
              compact={compactCards}
              projectorFocus={projectorFocus}
              animating={phase === 'dealing'}
            />
            {renderDeckCenterpiece()}
            <SurroundingTeamZoneCard
              zone={zones[1]}
              entries={buildZoneEntries(zones[1])}
              isTarget={flightState.activeTargetIds.has(zones[1].id)}
              isComplete={phase === 'celebrating' || phase === 'dealt'}
              compact={compactCards}
              projectorFocus={projectorFocus}
              animating={phase === 'dealing'}
            />
          </div>
        ) : (
          <div className="relative z-10 grid min-h-[420px] grid-rows-[auto_auto_auto] items-center gap-5">
            <div
              className="grid items-start gap-4"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, topZones.length)}, minmax(0, 1fr))`,
              }}
            >
              {topZones.map((zone) => (
                <SurroundingTeamZoneCard
                  key={zone.id}
                  zone={zone}
                  entries={buildZoneEntries(zone)}
                  isTarget={flightState.activeTargetIds.has(zone.id)}
                  isComplete={phase === 'celebrating' || phase === 'dealt'}
                  compact={compactCards}
                  projectorFocus={projectorFocus}
                  animating={phase === 'dealing'}
                />
              ))}
            </div>

            {renderDeckCenterpiece()}

            {bottomZones.length > 0 ? (
              <div
                className="grid items-end gap-4"
                style={{
                  gridTemplateColumns: `repeat(${bottomZones.length}, minmax(0, 1fr))`,
                }}
              >
                {bottomZones.map((zone) => (
                  <SurroundingTeamZoneCard
                    key={zone.id}
                    zone={zone}
                    entries={buildZoneEntries(zone)}
                    isTarget={flightState.activeTargetIds.has(zone.id)}
                    isComplete={phase === 'celebrating' || phase === 'dealt'}
                    compact={compactCards}
                    projectorFocus={projectorFocus}
                    animating={phase === 'dealing'}
                  />
                ))}
              </div>
            ) : (
              <div aria-hidden="true" />
            )}
          </div>
        )}

        {/* Mid-flight Arcade Foil card backs arcing from central deck to team zones */}
        {flightState.inFlight.length > 0 && (
          <div
            aria-hidden="true"
            data-testid="flying-cards-layer"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {flightState.inFlight.map((card) => (
              <div
                key={card.studentId}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${card.x}%`,
                  top: `${card.y}%`,
                }}
              >
                <div
                  className="h-[104px] w-[86px]"
                  style={{
                    transform: `rotate(${card.rotDeg.toFixed(1)}deg) scale(${card.scale.toFixed(3)})`,
                  }}
                >
                  <ArcadeFoilCardBack
                    compact
                    stubIndex={card.stepIndex}
                    headerLabel="CARD"
                    badgeText={`#${card.stepIndex + 1}`}
                    heroText={`#${card.stepIndex + 1}`}
                    footerLabel={`CARD-${String(card.stepIndex + 1).padStart(2, '0')}`}
                    customStub={{
                      bg: card.palette.bg,
                      ink: card.palette.ink,
                      badgeBg: '#111111',
                      badgeInk: '#60A5FA',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
