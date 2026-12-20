import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Clock,
  Crown,
  Dices,
  Edit3,
  FastForward,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trophy,
  Unlock,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { getLocalDateKey, getStudentStatus } from '../model/classroom'
import { prefersReducedMotion, shouldIgnoreSpaceShortcut } from '../model/dom'
import {
  GROUP_NAME_THEMES,
  TEAM_PALETTES,
  addKeepApartPair,
  adjustTeamScore,
  computeTeamLayout,
  dealTeams,
  deleteGroupPreset,
  generateTeamNames,
  getActiveRulesCount,
  getEligibleAndSkipped,
  getGroupMakerToolSlot,
  loadGroupPreset,
  moveStudentToTeam,
  removeKeepApartPair,
  renameTeam,
  rerollAllTeamNames,
  rerollSingleTeamName,
  resetTeamScores,
  saveGroupPreset,
  setTeamCaptain,
  swapTeamStudents,
  toggleBenchStudent,
  toggleLockStudent,
  togglePickCaptains,
  toggleSkipAbsent,
} from '../model/groups'
import { playGroupSound } from '../model/groupsSound'
import type {
  Classroom,
  GroupMakerToolSlot,
  GroupMode,
  GroupNameTheme,
} from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import {
  AbsentBenchDialog,
  RulesDialog,
  SavedPresetsDialog,
} from './GroupMakerModals'
import { NativeDialog } from './NativeDialog'

interface GroupMakerHeaderActionsProps {
  activeClass: Classroom
  onOpenSaved: () => void
  onOpenRules: () => void
}

export function GroupMakerHeaderActions({
  activeClass,
  onOpenSaved,
  onOpenRules,
}: GroupMakerHeaderActionsProps) {
  const slot = getGroupMakerToolSlot(activeClass)
  const activeRulesCount = getActiveRulesCount(slot)

  return (
    <>
      <button
        type="button"
        onClick={onOpenSaved}
        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <Bookmark className="h-4 w-4" aria-hidden="true" />
        <span>Saved</span>
        {slot.savedPresets.length > 0 && (
          <span className="rounded bg-[#111111] px-1.5 py-0.5 font-mono-num text-xs text-[#60A5FA]">
            {slot.savedPresets.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={onOpenRules}
        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span>Rules</span>
        {activeRulesCount > 0 && (
          <span className="rounded bg-[#2563EB] px-1.5 py-0.5 font-mono-num text-xs text-white">
            {activeRulesCount}
          </span>
        )}
      </button>
    </>
  )
}

interface GroupMakerToolProps {
  activeClass: Classroom
  muted: boolean
  rulesOpen?: boolean
  savedOpen?: boolean
  onCloseRules?: () => void
  onCloseSaved?: () => void
  onUpdateSlot: (updater: (slot: GroupMakerToolSlot) => GroupMakerToolSlot) => void
  onAwardTeamPoints: (teamName: string, studentIds: string[], amount: number) => void
}

interface DealAnimationState {
  total: number
  step: number
  revealedIds: string[]
}

// Zero-yellow geometric confetti palette matching design-system tokens.
const CONFETTI_PALETTE = [
  '#2563EB',
  '#60A5FA',
  '#16A34A',
  '#7C3AED',
  '#E11D48',
  '#0D9488',
  '#C2410C',
  '#111111',
] as const

const DIALOG_CONFETTI = [
  { tx: '-190px', ty: '-130px', rot: '-210deg', size: 12, color: CONFETTI_PALETTE[0] },
  { tx: '-135px', ty: '-175px', rot: '185deg', size: 10, color: CONFETTI_PALETTE[1] },
  { tx: '-75px', ty: '-155px', rot: '-140deg', size: 13, color: CONFETTI_PALETTE[2] },
  { tx: '-15px', ty: '-185px', rot: '260deg', size: 11, color: CONFETTI_PALETTE[3] },
  { tx: '55px', ty: '-160px', rot: '195deg', size: 12, color: CONFETTI_PALETTE[4] },
  { tx: '120px', ty: '-170px', rot: '-235deg', size: 10, color: CONFETTI_PALETTE[5] },
  { tx: '185px', ty: '-120px', rot: '220deg', size: 13, color: CONFETTI_PALETTE[6] },
  { tx: '-160px', ty: '-50px', rot: '150deg', size: 9, color: CONFETTI_PALETTE[7] },
  { tx: '165px', ty: '-45px', rot: '-170deg', size: 9, color: CONFETTI_PALETTE[0] },
  { tx: '-95px', ty: '-95px', rot: '290deg', size: 11, color: CONFETTI_PALETTE[4] },
  { tx: '105px', ty: '-90px', rot: '-260deg', size: 11, color: CONFETTI_PALETTE[2] },
  { tx: '15px', ty: '-120px', rot: '130deg', size: 12, color: CONFETTI_PALETTE[5] },
] as const

const STAGE_CONFETTI = [
  ...DIALOG_CONFETTI,
  { tx: '-260px', ty: '-165px', rot: '-280deg', size: 14, color: CONFETTI_PALETTE[2] },
  { tx: '260px', ty: '-155px', rot: '280deg', size: 14, color: CONFETTI_PALETTE[3] },
  { tx: '-220px', ty: '40px', rot: '190deg', size: 11, color: CONFETTI_PALETTE[0] },
  { tx: '220px', ty: '45px', rot: '-190deg', size: 11, color: CONFETTI_PALETTE[6] },
  { tx: '-120px', ty: '70px', rot: '-150deg', size: 10, color: CONFETTI_PALETTE[5] },
  { tx: '120px', ty: '65px', rot: '150deg', size: 10, color: CONFETTI_PALETTE[1] },
] as const

function GroupConfettiBurst({
  burstKey,
  scope,
}: {
  burstKey: number
  scope: 'dialog' | 'stage'
}) {
  if (burstKey <= 0) return null
  const particles = scope === 'stage' ? STAGE_CONFETTI : DIALOG_CONFETTI
  return (
    <div
      key={`${scope}-${burstKey}`}
      aria-hidden="true"
      data-confetti-burst={scope}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2">
        {particles.map((p, idx) => (
          <span
            key={idx}
            className="confetti-piece absolute rounded-xs border-2 border-[#111111]"
            style={
              {
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
}

function runWithViewTransition(fn: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown
  }
  if (!prefersReducedMotion() && typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(fn)
  } else {
    fn()
  }
}

export function GroupMakerTool({
  activeClass,
  muted,
  rulesOpen = false,
  savedOpen = false,
  onCloseRules = () => {},
  onCloseSaved = () => {},
  onUpdateSlot,
  onAwardTeamPoints,
}: GroupMakerToolProps) {
  const slot = useMemo(() => getGroupMakerToolSlot(activeClass), [activeClass])
  const todayKey = getLocalDateKey()
  const { eligible, absent, benched } = useMemo(
    () => getEligibleAndSkipped(activeClass, todayKey),
    [activeClass, todayKey],
  )
  const layoutPreview = useMemo(
    () =>
      computeTeamLayout(
        eligible.length,
        slot.mode,
        slot.teamCount,
        slot.teamSize,
      ),
    [eligible.length, slot.mode, slot.teamCount, slot.teamSize],
  )

  const [groupStep, setGroupStep] = useState<number>(1)
  const [selectedSwapId, setSelectedSwapId] = useState<string | null>(null)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [crownTeamId, setCrownTeamId] = useState<string | null>(null)
  const [dialogBurstKey, setDialogBurstKey] = useState(0)
  const [stageConfettiKey, setStageConfettiKey] = useState(0)
  const [benchOpen, setBenchOpen] = useState(false)
  const [lastWinningTeamId, setLastWinningTeamId] = useState<string | null>(null)
  const [dealAnim, setDealAnim] = useState<DealAnimationState | null>(null)

  const timersRef = useRef<number[]>([])
  const confettiTimerRef = useRef<number | null>(null)
  const stageConfettiCounterRef = useRef(0)
  const mutedRef = useRef(muted)
  mutedRef.current = muted

  const clearDealTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }, [])

  const clearStageConfetti = useCallback(() => {
    if (confettiTimerRef.current !== null) {
      window.clearTimeout(confettiTimerRef.current)
      confettiTimerRef.current = null
    }
    setStageConfettiKey(0)
  }, [])

  const triggerStageConfetti = useCallback(() => {
    if (confettiTimerRef.current !== null) {
      window.clearTimeout(confettiTimerRef.current)
    }
    stageConfettiCounterRef.current += 1
    setStageConfettiKey(stageConfettiCounterRef.current)
    confettiTimerRef.current = window.setTimeout(() => {
      setStageConfettiKey(0)
      confettiTimerRef.current = null
    }, 1050)
  }, [])

  useEffect(
    () => () => {
      clearDealTimers()
      if (confettiTimerRef.current !== null) {
        window.clearTimeout(confettiTimerRef.current)
      }
    },
    [clearDealTimers],
  )

  useEffect(() => {
    clearDealTimers()
    clearStageConfetti()
    setDealAnim(null)
    setSelectedSwapId(null)
    setEditingTeamId(null)
    setCrownTeamId(null)
    setDialogBurstKey(0)
    setBenchOpen(false)
    setLastWinningTeamId(null)
  }, [activeClass.id, clearDealTimers, clearStageConfetti])

  const studentById = useMemo(
    () => new Map(activeClass.students.map((s) => [s.id, s])),
    [activeClass.students],
  )
  const eligibleIds = useMemo(
    () => new Set(eligible.map((s) => s.id)),
    [eligible],
  )

  const activeLockedCount = useMemo(
    () =>
      Object.entries(slot.lockedByTeam).filter(
        ([sid, tid]) =>
          eligibleIds.has(sid) &&
          slot.teams.some((t) => t.id === tid),
      ).length,
    [eligibleIds, slot.lockedByTeam, slot.teams],
  )

  const isAnimating = dealAnim !== null
  const revealedSet = useMemo(
    () => (dealAnim ? new Set(dealAnim.revealedIds) : null),
    [dealAnim],
  )

  const crownTeam = crownTeamId
    ? slot.teams.find((t) => t.id === crownTeamId) ?? null
    : null

  const crownPresentMembers = useMemo(() => {
    if (!crownTeam) return []
    return crownTeam.memberIds
      .map((sid) => studentById.get(sid))
      .filter(
        (s): s is NonNullable<typeof s> =>
          s !== undefined && getStudentStatus(activeClass, s.id, todayKey) !== 'absent',
      )
  }, [activeClass, crownTeam, studentById, todayKey])

  const skipDealAnimation = useCallback(() => {
    clearDealTimers()
    setDealAnim(null)
    playGroupSound('complete', mutedRef.current)
  }, [clearDealTimers])

  const triggerDeal = useCallback(() => {
    if (eligible.length === 0) return
    clearDealTimers()
    clearStageConfetti()
    setSelectedSwapId(null)
    setEditingTeamId(null)
    setLastWinningTeamId(null)

    const result = dealTeams(activeClass, { dateKey: todayKey })
    onUpdateSlot((prev) => ({
      ...prev,
      teams: result.teams,
    }))

    if (prefersReducedMotion() || result.dealOrder.length === 0) {
      setDealAnim(null)
      playGroupSound('complete', mutedRef.current)
      return
    }

    const total = result.dealOrder.length
    const revealedSoFar = new Set(result.lockedKeptIds)
    setDealAnim({
      total,
      step: 0,
      revealedIds: Array.from(revealedSoFar),
    })
    playGroupSound('riffle', mutedRef.current)

    const riffleMs = 180
    const perCardMs = 120
    result.dealOrder.forEach((step, idx) => {
      const tid = window.setTimeout(() => {
        revealedSoFar.add(step.studentId)
        playGroupSound('deal', mutedRef.current, idx)
        const isLast = idx === total - 1
        if (isLast) {
          setDealAnim({
            total,
            step: total,
            revealedIds: Array.from(revealedSoFar),
          })
          const doneTid = window.setTimeout(() => {
            setDealAnim(null)
            playGroupSound('complete', mutedRef.current)
          }, 90)
          timersRef.current.push(doneTid)
        } else {
          setDealAnim({
            total,
            step: idx + 1,
            revealedIds: Array.from(revealedSoFar),
          })
        }
      }, riffleMs + idx * perCardMs)
      timersRef.current.push(tid)
    })
  }, [activeClass, clearDealTimers, clearStageConfetti, eligible.length, onUpdateSlot, todayKey])

  // Space triggers Deal / Re-Deal (or Skip if animating) when no <dialog> is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (crownTeamId !== null || document.querySelector('dialog[open]')) return

      if (e.key === 'Escape' && selectedSwapId) {
        setSelectedSwapId(null)
        return
      }

      if (shouldIgnoreSpaceShortcut(e, { allowSelector: '[data-deal-trigger]' })) {
        return
      }

      e.preventDefault()
      if (isAnimating) {
        skipDealAnimation()
      } else {
        triggerDeal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [crownTeamId, isAnimating, selectedSwapId, skipDealAnimation, triggerDeal])

  const setMode = (mode: GroupMode) => {
    onUpdateSlot((prev) => ({ ...prev, mode }))
    playGroupSound('tap', muted)
  }

  const adjustStepper = (delta: number) => {
    onUpdateSlot((prev) =>
      prev.mode === 'byTeams'
        ? { ...prev, teamCount: Math.min(8, Math.max(2, prev.teamCount + delta)) }
        : { ...prev, teamSize: Math.min(8, Math.max(2, prev.teamSize + delta)) },
    )
    playGroupSound('tap', muted)
  }

  const handleThemeChange = (nameTheme: GroupNameTheme) => {
    onUpdateSlot((prev) => {
      if (prev.teams.length === 0) {
        return { ...prev, nameTheme }
      }
      const names = generateTeamNames(nameTheme, prev.teams.length)
      return {
        ...prev,
        nameTheme,
        teams: prev.teams.map((t, i) => ({ ...t, name: names[i] ?? t.name })),
      }
    })
    playGroupSound('reroll', muted)
  }

  const handleRerollAll = () => {
    onUpdateSlot(rerollAllTeamNames)
    playGroupSound('reroll', muted)
  }

  const handleStudentClick = (studentId: string) => {
    if (isAnimating) return
    if (!selectedSwapId) {
      setSelectedSwapId(studentId)
      playGroupSound('tap', muted)
      return
    }
    if (selectedSwapId === studentId) {
      setSelectedSwapId(null)
      return
    }
    runWithViewTransition(() => {
      onUpdateSlot((prev) => swapTeamStudents(prev, selectedSwapId, studentId))
    })
    setSelectedSwapId(null)
    playGroupSound('swap', muted)
  }

  const handleMoveToTeam = (targetTeamId: string) => {
    if (!selectedSwapId || isAnimating) return
    const movingId = selectedSwapId
    runWithViewTransition(() => {
      onUpdateSlot((prev) => moveStudentToTeam(prev, movingId, targetTeamId))
    })
    setSelectedSwapId(null)
    playGroupSound('swap', muted)
  }

  const handleToggleLock = (studentId: string, teamId: string) => {
    onUpdateSlot((prev) => toggleLockStudent(prev, studentId, teamId))
    playGroupSound('lock', muted)
  }

  const startRename = (teamId: string, currentName: string) => {
    setEditingTeamId(teamId)
    setEditDraft(currentName)
  }

  const commitRename = (teamId: string) => {
    if (editDraft.trim()) {
      onUpdateSlot((prev) => renameTeam(prev, teamId, editDraft))
      playGroupSound('tap', muted)
    }
    setEditingTeamId(null)
  }

  const selectedStudent = selectedSwapId
    ? studentById.get(selectedSwapId) ?? null
    : null
  const maxGroupScore = Math.max(0, ...slot.teams.map((t) => t.score))
  const hasAnyScore = maxGroupScore > 0

  const gridColsClass =
    slot.teams.length <= 2
      ? 'grid-cols-1 md:grid-cols-2'
      : slot.teams.length === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : slot.teams.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const stepperValue = slot.mode === 'byTeams' ? slot.teamCount : slot.teamSize

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Deal Setup"
        className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Grouping mode"
              className="inline-flex rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] p-1"
            >
              <button
                type="button"
                aria-pressed={slot.mode === 'byTeams'}
                onClick={() => setMode('byTeams')}
                className={`min-h-11 rounded px-3.5 text-sm font-bold ${
                  slot.mode === 'byTeams'
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'text-[#111111] hover:bg-white'
                }`}
              >
                By # of Teams
              </button>
              <button
                type="button"
                aria-pressed={slot.mode === 'bySize'}
                onClick={() => setMode('bySize')}
                className={`min-h-11 rounded px-3.5 text-sm font-bold ${
                  slot.mode === 'bySize'
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'text-[#111111] hover:bg-white'
                }`}
              >
                By Team Size
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] px-2 py-1">
              <button
                type="button"
                onClick={() => adjustStepper(-1)}
                disabled={stepperValue <= 2}
                aria-label={
                  slot.mode === 'byTeams'
                    ? 'Decrease number of teams'
                    : 'Decrease team size'
                }
                className="tactile-press flex h-11 w-11 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="min-w-[82px] text-center">
                <div className="font-mono-num text-xl leading-none font-extrabold">
                  {stepperValue}
                </div>
                <div className="text-[11px] font-bold tracking-wide text-neutral-600 uppercase">
                  {slot.mode === 'byTeams' ? 'Teams' : 'Per Team'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => adjustStepper(1)}
                disabled={stepperValue >= 8}
                aria-label={
                  slot.mode === 'byTeams'
                    ? 'Increase number of teams'
                    : 'Increase team size'
                }
                className="tactile-press flex h-11 w-11 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="gm-name-theme"
                className="text-xs font-bold text-neutral-700 uppercase"
              >
                Names
              </label>
              <select
                id="gm-name-theme"
                value={slot.nameTheme}
                onChange={(e) => handleThemeChange(e.target.value as GroupNameTheme)}
                className="min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold text-[#111111]"
              >
                {GROUP_NAME_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleRerollAll}
                disabled={slot.teams.length === 0 || isAnimating}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>Reroll All</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAnimating ? (
              <button
                type="button"
                data-deal-trigger="true"
                onClick={skipDealAnimation}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#111111] px-5 text-base font-bold text-[#60A5FA] shadow-[4px_4px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <FastForward className="h-5 w-5" aria-hidden="true" />
                <span>
                  Dealing {dealAnim.step}/{dealAnim.total} · Skip
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-deal-trigger="true"
                disabled={eligible.length === 0}
                onClick={triggerDeal}
                className="tactile-press inline-flex min-h-12 items-center gap-2.5 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <Shuffle className="h-5 w-5" aria-hidden="true" />
                <span>
                  {activeLockedCount > 0
                    ? `Re-Deal (Keep ${activeLockedCount} Locked)`
                    : 'Shuffle & Deal'}
                </span>
                <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 font-mono-num text-xs">
                  Space
                </kbd>
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-neutral-200 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-num text-sm font-bold text-[#111111]">
              {layoutPreview.summary}
            </span>
            <button
              type="button"
              onClick={() => setBenchOpen(true)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-3.5 py-1 text-xs font-bold transition-colors ${
                absent.length > 0 || benched.length > 0
                  ? 'bg-absent-hatch border-[#DC2626] text-[#DC2626] hover:bg-[#FEE2E2]'
                  : 'border-[#111111] bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {absent.length} Absent
                {benched.length > 0 ? ` · ${benched.length} Benched` : ''}
                {' · Bench'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold tracking-wide text-neutral-700 uppercase">
              Group Tap:
            </span>
            <div
              role="group"
              aria-label="Group points per tap"
              className="flex items-center gap-1"
            >
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={groupStep === n}
                  onClick={() => setGroupStep(n)}
                  className={`min-h-11 min-w-11 rounded border-2 border-[#111111] font-mono-num text-xs font-extrabold ${
                    groupStep === n
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'bg-[#F7F5EE] text-[#111111] hover:bg-white'
                  }`}
                >
                  +{n}
                </button>
              ))}
            </div>
            {hasAnyScore && (
              <button
                type="button"
                onClick={() => {
                  onUpdateSlot(resetTeamScores)
                  playGroupSound('undo', muted)
                }}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Scores</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {!isAnimating && selectedStudent && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[3px] border-[#2563EB] bg-[#EFF6FF] px-4 py-2.5 text-sm font-bold text-[#111111] shadow-[4px_4px_0_#111111]">
          <span className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <span>
              Picked up <strong className="text-[#2563EB]">{selectedStudent.name}</strong> —
              click another Student to swap, or click &ldquo;Move here&rdquo; on any team.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedSwapId(null)}
            className="inline-flex min-h-11 items-center gap-1 rounded border-2 border-[#111111] bg-white px-3 text-xs font-bold"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel
          </button>
        </div>
      )}

      {slot.teams.length === 0 ? (
        <section
          aria-label="Teams Grid"
          className="flex flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-white p-10 text-center shadow-[4px_4px_0_#111111]"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-md border-2 border-[#111111] bg-[#EFF6FF] text-[#2563EB]">
            <Users className="h-7 w-7" aria-hidden="true" />
          </div>
          {activeClass.students.length === 0 ? (
            <>
              <h2 className="mt-4 text-2xl font-bold">No Students in this Class yet</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Add Students in Roster &amp; Attendance to deal them into teams.
              </p>
            </>
          ) : eligible.length === 0 ? (
            <>
              <h2 className="mt-4 text-2xl font-bold">All Students are marked Absent</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Mark at least one Student Present or Late in Roster &amp; Attendance to deal teams.
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-2xl font-bold">
                Ready to deal {layoutPreview.count} {layoutPreview.count === 1 ? 'team' : 'teams'}
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Click <strong>Shuffle &amp; Deal</strong> or press <kbd className="rounded border border-[#111111] bg-[#F7F5EE] px-1.5 py-0.5 font-mono-num text-xs font-bold">Space</kbd> to deal Students round-robin.
              </p>
            </>
          )}
        </section>
      ) : (
        <div className="relative">
          <GroupConfettiBurst burstKey={stageConfettiKey} scope="stage" />
          <section aria-label="Teams Grid" className={`grid gap-5 ${gridColsClass}`}>
          {slot.teams.map((team) => {
            const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
            const isCrowned = lastWinningTeamId === team.id
            const isLeader = hasAnyScore && team.score === maxGroupScore
            const isEditing = editingTeamId === team.id
            const canMoveHere =
              selectedSwapId !== null && !team.memberIds.includes(selectedSwapId)

            return (
              <article
                key={team.id}
                className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] ${
                  isCrowned
                    ? 'ring-4 ring-[#16A34A] ring-offset-2'
                    : isLeader
                      ? 'ring-3 ring-[#2563EB] ring-offset-2'
                      : ''
                }`}
              >
                <div
                  className="flex flex-col gap-2.5 rounded-t-[9px] border-b-[3px] border-[#111111] px-4 py-3.5"
                  style={{ backgroundColor: palette.bg, color: palette.ink }}
                >
                  <div className="flex items-start justify-between gap-2">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          commitRename(team.id)
                        }}
                        className="flex flex-1 items-center gap-1.5"
                      >
                        <label htmlFor={`gm-rename-${team.id}`} className="sr-only">
                          Team name
                        </label>
                        <input
                          id={`gm-rename-${team.id}`}
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingTeamId(null)
                            }
                          }}
                          autoFocus
                          className="min-h-11 w-full rounded border-2 border-[#111111] bg-white px-2.5 text-lg font-bold text-[#111111]"
                        />
                        <button
                          type="submit"
                          aria-label="Save team name"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-[#16A34A] text-white"
                        >
                          <Check className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono-num text-xs font-bold uppercase opacity-90">
                          <span>
                            {team.memberIds.length}{' '}
                            {team.memberIds.length === 1 ? 'Student' : 'Students'}
                          </span>
                          {isLeader && (
                            <span className="rounded border border-[#111111] bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                              LEAD
                            </span>
                          )}
                        </div>
                        <h2 className="truncate text-2xl font-bold tracking-tight">
                          {team.name}
                        </h2>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startRename(team.id, team.name)}
                          aria-label={`Rename ${team.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#EFF6FF]"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSlot((prev) => rerollSingleTeamName(prev, team.id))
                            playGroupSound('reroll', muted)
                          }}
                          aria-label={`Reroll name for ${team.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#EFF6FF]"
                        >
                          <Dices className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-white px-2.5 py-1.5 text-[#111111]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono-num text-2xl leading-none font-extrabold">
                        {team.score}
                      </span>
                      <span className="text-xs font-bold text-neutral-600 uppercase">
                        {team.score === 1 ? 'group pt' : 'group pts'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {team.score > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSlot((prev) => adjustTeamScore(prev, team.id, -1))
                            playGroupSound('undo', muted)
                          }}
                          aria-label={`Subtract 1 group point from ${team.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded border-2 border-[#111111] bg-[#F7F5EE] font-mono-num text-xs font-extrabold text-[#111111] hover:bg-[#FEF2F2]"
                        >
                          -1
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isAnimating}
                        onClick={() => {
                          onUpdateSlot((prev) => adjustTeamScore(prev, team.id, groupStep))
                          playGroupSound('groupScore', muted)
                        }}
                        aria-label={`Add +${groupStep} group points to ${team.name}`}
                        className="tactile-press inline-flex h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
                      >
                        +{groupStep}
                      </button>
                    </div>
                  </div>
                </div>

                <ul className="flex flex-1 flex-col gap-2.5 p-3.5">
                  {team.memberIds.map((sid) => {
                    const student = studentById.get(sid)
                    if (!student) return null
                    const isRevealed = !revealedSet || revealedSet.has(sid)
                    const isSelected = selectedSwapId === sid
                    const isLocked = slot.lockedByTeam[sid] === team.id
                    const isCaptain = slot.pickCaptains && team.captainId === sid
                    const status = getStudentStatus(activeClass, sid, todayKey)
                    const isAbsent = status === 'absent'

                    if (!isRevealed) {
                      return (
                        <li
                          key={sid}
                          className="flex h-[62px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-xs font-bold text-neutral-500"
                        >
                          Dealing card…
                        </li>
                      )
                    }

                    return (
                      <li
                        key={sid}
                        data-student-id={sid}
                        data-student-absent={isAbsent ? 'true' : 'false'}
                        className={`animate-card-land flex items-center gap-2 rounded-lg border-2 border-[#111111] pr-2 ${
                          isAbsent
                            ? 'bg-absent-hatch border-dashed border-[#DC2626] opacity-65'
                            : isSelected
                              ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB] ring-2 ring-[#2563EB]'
                              : isLocked
                                ? 'bg-[#F7F5EE] shadow-[3px_3px_0_#111111]'
                                : 'bg-white shadow-[3px_3px_0_#111111]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleStudentClick(sid)}
                          aria-pressed={isSelected}
                          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-l-md px-3 py-2 text-left"
                        >
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={42}
                            className="shrink-0 rounded-full border-2 border-[#111111]"
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`truncate text-lg leading-tight font-bold sm:text-xl ${
                                isAbsent ? 'line-through text-neutral-600' : ''
                              }`}
                            >
                              {student.name}
                            </div>
                            {(isCaptain || status === 'late' || isAbsent) && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                {isCaptain && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                                    <Crown className="h-3 w-3" aria-hidden="true" />
                                    Captain
                                  </span>
                                )}
                                {status === 'late' && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#C2410C] bg-[#FFF7ED] px-1.5 py-0.5 text-[10px] font-bold text-[#C2410C] uppercase">
                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                    Late
                                  </span>
                                )}
                                {isAbsent && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#DC2626] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#DC2626] uppercase">
                                    <X className="h-3 w-3" aria-hidden="true" />
                                    Absent
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {slot.pickCaptains && !isCaptain && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateSlot((prev) =>
                                  setTeamCaptain(prev, team.id, sid),
                                )
                                playGroupSound('tap', muted)
                              }}
                              aria-label={`Make ${student.name} captain`}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-white text-neutral-600 hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                            >
                              <Crown className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleLock(sid, team.id)}
                            aria-pressed={isLocked}
                            aria-label={
                              isLocked
                                ? `Unlock ${student.name}`
                                : `Lock ${student.name} to ${team.name}`
                            }
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] ${
                              isLocked
                                ? 'bg-[#111111] text-[#60A5FA]'
                                : 'bg-white text-neutral-600 hover:bg-[#F7F5EE]'
                            }`}
                          >
                            {isLocked ? (
                              <Lock className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Unlock className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </li>
                    )
                  })}

                  {canMoveHere && (
                    <li>
                      <button
                        type="button"
                        onClick={() => handleMoveToTeam(team.id)}
                        className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#2563EB] bg-[#EFF6FF] px-3 py-2 text-sm font-bold text-[#2563EB] hover:bg-[#DBEAFE]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Move here</span>
                      </button>
                    </li>
                  )}
                </ul>

                <div className="rounded-b-[9px] border-t-[3px] border-[#111111] bg-[#F7F5EE] p-3">
                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() => {
                      setCrownTeamId(team.id)
                      setDialogBurstKey((k) => k + 1)
                      playGroupSound('complete', muted)
                    }}
                    className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-2 border-[#111111] px-4 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40 ${
                      isCrowned
                        ? 'bg-[#16A34A] text-white'
                        : isLeader
                          ? 'bg-[#111111] text-[#60A5FA] hover:bg-neutral-800'
                          : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>Crown Final Winner</span>
                  </button>
                </div>
              </article>
            )
          })}
        </section>
        </div>
      )}

      <NativeDialog
        open={crownTeam !== null}
        onClose={() => setCrownTeamId(null)}
        labelledBy="gm-crown-title"
      >
        {crownTeam && (
          <div className="animate-winner-pop relative w-[min(92vw,600px)] rounded-xl border-[3px] border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
            <GroupConfettiBurst burstKey={dialogBurstKey} scope="dialog" />
            <div
              className="flex items-center justify-between gap-3 rounded-t-[9px] border-b-[3px] border-[#111111] px-6 py-4"
              style={{
                backgroundColor:
                  TEAM_PALETTES[crownTeam.colorIndex % TEAM_PALETTES.length].bg,
                color:
                  TEAM_PALETTES[crownTeam.colorIndex % TEAM_PALETTES.length].ink,
              }}
            >
              <div className="flex items-center gap-3">
                <Trophy className="h-8 w-8 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-mono-num text-xs font-bold tracking-wider uppercase opacity-95">
                    Final Winner · {crownTeam.score}{' '}
                    {crownTeam.score === 1 ? 'group pt' : 'group pts'}
                  </div>
                  <h2 id="gm-crown-title" className="text-3xl font-bold">
                    {crownTeam.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCrownTeamId(null)}
                aria-label="Close Final Winner modal"
                className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6">
              {crownPresentMembers.length === 0 ? (
                <p className="rounded-lg border-2 border-dashed border-[#DC2626] bg-absent-hatch p-4 text-center text-sm font-bold text-[#DC2626]">
                  No present members on this team to award.
                </p>
              ) : (
                <>
                  <p className="text-sm font-bold text-neutral-700">
                    Pick how many <strong>Student Points</strong> each present member earns:
                  </p>
                  <ul
                    aria-label="Present team members"
                    className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3"
                  >
                    {crownPresentMembers.map((st) => (
                      <li
                        key={st.id}
                        className="flex items-center gap-2.5 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-2.5"
                      >
                        <DoodleAvatar
                          avatar={st.avatar}
                          size={40}
                          className="shrink-0 rounded-full border-2 border-[#111111]"
                        />
                        <span className="truncate text-base font-bold">
                          {st.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="mt-6 grid grid-cols-4 gap-3">
                {[1, 2, 3, 5].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    disabled={crownPresentMembers.length === 0}
                    onClick={() => {
                      onAwardTeamPoints(
                        crownTeam.name,
                        crownPresentMembers.map((m) => m.id),
                        pts,
                      )
                      setLastWinningTeamId(crownTeam.id)
                      setCrownTeamId(null)
                      triggerStageConfetti()
                    }}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#16A34A] text-white shadow-[4px_4px_0_#111111] hover:bg-[#15803D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
                  >
                    <span className="font-mono-num text-2xl leading-none font-extrabold">
                      +{pts}
                    </span>
                    <span className="mt-1 text-[11px] font-bold uppercase opacity-95">
                      Each
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </NativeDialog>

      <RulesDialog
        open={rulesOpen}
        onClose={onCloseRules}
        slot={slot}
        students={activeClass.students}
        onToggleSkipAbsent={() => {
          onUpdateSlot(toggleSkipAbsent)
          playGroupSound('tap', muted)
        }}
        onTogglePickCaptains={() => {
          onUpdateSlot(togglePickCaptains)
          playGroupSound('tap', muted)
        }}
        onAddKeepApart={(a, b) => {
          onUpdateSlot((prev) => addKeepApartPair(prev, a, b))
          playGroupSound('tap', muted)
        }}
        onRemoveKeepApart={(idx) => {
          onUpdateSlot((prev) => removeKeepApartPair(prev, idx))
          playGroupSound('tap', muted)
        }}
      />

      <SavedPresetsDialog
        open={savedOpen}
        onClose={onCloseSaved}
        slot={slot}
        onSavePreset={(label) => {
          onUpdateSlot((prev) => saveGroupPreset(prev, label))
          playGroupSound('lock', muted)
        }}
        onLoadPreset={(presetId) => {
          clearDealTimers()
          clearStageConfetti()
          setDealAnim(null)
          setSelectedSwapId(null)
          setEditingTeamId(null)
          setLastWinningTeamId(null)
          onUpdateSlot((prev) => loadGroupPreset(prev, presetId))
          playGroupSound('complete', muted)
        }}
        onDeletePreset={(presetId) => {
          onUpdateSlot((prev) => deleteGroupPreset(prev, presetId))
          playGroupSound('tap', muted)
        }}
      />

      <AbsentBenchDialog
        open={benchOpen}
        onClose={() => setBenchOpen(false)}
        absent={absent}
        benched={benched}
        eligible={eligible}
        onToggleBench={(studentId) => {
          if (selectedSwapId === studentId) setSelectedSwapId(null)
          onUpdateSlot((prev) => toggleBenchStudent(prev, studentId))
          playGroupSound('tap', muted)
        }}
      />
    </div>
  )
}
