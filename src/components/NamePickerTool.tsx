import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Maximize2, Minimize2, Star, UserX } from 'lucide-react'
import { prefersReducedMotion, shouldIgnoreSpaceShortcut } from '../model/dom'
import {
  PICKER_MODES,
  clampSuspenseDuration,
  getModeDef,
  getPickerPoolSnapshot,
  getPickerToolSlot,
  type PickHistoryItem,
  type PickOutcome,
} from '../model/picker'
import { playPickerSound } from '../model/pickerSound'
import { createId } from '../model/storage'
import type {
  Classroom,
  PickerModeId,
  PickerToolSlot,
  PointAward,
  Student,
} from '../model/types'
import { FairnessPoolRail } from './picker/FairnessPoolRail'
import { ModeStage } from './picker/ModeStage'
import { ModeThumb } from './picker/ModeThumb'
import type { PickerPhase } from './picker/types'
import { WinnerSpotlightDialog } from './picker/WinnerSpotlightDialog'

interface NamePickerHeaderActionsProps {
  projectorFocus: boolean
  onToggleProjectorFocus: () => void
}

export function NamePickerHeaderActions({
  projectorFocus,
  onToggleProjectorFocus,
}: NamePickerHeaderActionsProps) {
  return (
    <button
      type="button"
      onClick={onToggleProjectorFocus}
      aria-pressed={projectorFocus}
      className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
        projectorFocus
          ? 'bg-[#111111] text-[#60A5FA]'
          : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
      }`}
    >
      {projectorFocus ? (
        <Minimize2 className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Maximize2 className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{projectorFocus ? 'Exit Focus' : 'Projector Focus'}</span>
    </button>
  )
}

interface NamePickerToolProps {
  activeClass: Classroom
  muted: boolean
  projectorFocus: boolean
  onStageOpenChange: (open: boolean) => void
  latestAward: PointAward | null
  onAwardPoints: (studentId: string, amount: number) => void
  onUndoLastPoint: () => void
  onUpdateSlot: (patch: Partial<PickerToolSlot>) => void
}

export function NamePickerTool({
  activeClass,
  muted,
  projectorFocus,
  onStageOpenChange,
  latestAward,
  onAwardPoints,
  onUndoLastPoint,
  onUpdateSlot,
}: NamePickerToolProps) {
  const [view, setView] = useState<'grid' | 'stage'>('grid')
  const [activeMode, setActiveMode] = useState<PickerModeId>('slot')
  const [phase, setPhase] = useState<PickerPhase>('idle')
  const [currentWinner, setCurrentWinner] = useState<Student | null>(null)
  const [outcomeRecorded, setOutcomeRecorded] = useState<PickOutcome | null>(
    null,
  )
  const [history, setHistory] = useState<PickHistoryItem[]>([])
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    setPhase('idle')
    setCurrentWinner(null)
    setOutcomeRecorded(null)
    setHistory([])
  }, [activeClass.id])

  const slot = getPickerToolSlot(activeClass)
  const pool = getPickerPoolSnapshot(activeClass)
  const modeDef = getModeDef(activeMode)

  const openStage = (modeId: PickerModeId) => {
    setActiveMode(modeId)
    setPhase('idle')
    setCurrentWinner(null)
    setOutcomeRecorded(null)
    setView('stage')
    onStageOpenChange(true)
  }

  const startPick = useCallback(() => {
    if (phase === 'running') return
    if (pool.eligible.length === 0) return

    let candidatePool = pool.remaining
    if (candidatePool.length === 0) {
      candidatePool = pool.eligible
      onUpdateSlot({
        pickedIds: [],
        roundNumber: slot.roundNumber + 1,
      })
    }

    const chosen =
      candidatePool[Math.floor(Math.random() * candidatePool.length)]
    setCurrentWinner(chosen)
    setOutcomeRecorded(null)
    setPhase('running')
  }, [phase, pool.eligible, pool.remaining, onUpdateSlot, slot.roundNumber])

  const completeReveal = useCallback(() => {
    if (!currentWinner) return
    setPhase('revealed')
    if (slot.fairNoRepeat && !slot.pickedIds.includes(currentWinner.id)) {
      onUpdateSlot({
        pickedIds: [...slot.pickedIds, currentWinner.id],
      })
    }
    setHistory((prev) => [
      {
        id: createId('pick'),
        studentId: currentWinner.id,
        studentName: currentWinner.name,
        mode: activeMode,
        outcome: 'pending',
        pointsAwarded: 0,
        roundNumber: slot.roundNumber,
        at: new Date().toISOString(),
      },
      ...prev,
    ])
  }, [
    currentWinner,
    slot.fairNoRepeat,
    slot.pickedIds,
    slot.roundNumber,
    activeMode,
    onUpdateSlot,
  ])

  const recordOutcome = useCallback(
    (outcome: PickOutcome) => {
      if (!currentWinner || outcomeRecorded !== null) return
      setOutcomeRecorded(outcome)
      const amount = outcome === 'nailed' ? 2 : outcome === 'good' ? 1 : 0
      if (outcome === 'nailed') {
        onAwardPoints(currentWinner.id, 2)
      } else if (outcome === 'good') {
        onAwardPoints(currentWinner.id, 1)
      } else {
        playPickerSound('skip', muted)
        if (!slot.skipCountsAsPicked) {
          onUpdateSlot({
            pickedIds: slot.pickedIds.filter((id) => id !== currentWinner.id),
          })
        }
      }
      setHistory((prev) => {
        if (prev.length === 0) return prev
        const [first, ...rest] = prev
        if (first.studentId !== currentWinner.id || first.outcome !== 'pending') {
          return prev
        }
        return [{ ...first, outcome, pointsAwarded: amount }, ...rest]
      })
    },
    [
      currentWinner,
      outcomeRecorded,
      onAwardPoints,
      muted,
      slot.skipCountsAsPicked,
      slot.pickedIds,
      onUpdateSlot,
    ],
  )

  const resetRound = () => {
    onUpdateSlot({
      pickedIds: [],
      roundNumber: slot.roundNumber + 1,
    })
    setPhase('idle')
    setCurrentWinner(null)
    setOutcomeRecorded(null)
    playPickerSound('reset', muted)
  }

  const toggleFairNoRepeat = () => {
    onUpdateSlot({ fairNoRepeat: !slot.fairNoRepeat })
    playPickerSound('tap', muted)
  }

  const toggleSkipAbsent = () => {
    onUpdateSlot({ skipAbsent: !slot.skipAbsent })
    playPickerSound('tap', muted)
  }

  const toggleSkipCountsAsPicked = () => {
    onUpdateSlot({ skipCountsAsPicked: !slot.skipCountsAsPicked })
    playPickerSound('tap', muted)
  }

  const setSuspenseDuration = (seconds: number) => {
    onUpdateSlot({ suspenseDurationSec: clampSuspenseDuration(seconds) })
    playPickerSound('tap', muted)
  }

  const toggleStudentExcluded = (studentId: string) => {
    const wasExcluded = slot.excludedIds.includes(studentId)
    onUpdateSlot({
      excludedIds: wasExcluded
        ? slot.excludedIds.filter((id) => id !== studentId)
        : [...slot.excludedIds, studentId],
    })
    playPickerSound('tap', muted)
  }

  const returnStudentToPool = (studentId: string) => {
    onUpdateSlot({
      pickedIds: slot.pickedIds.filter((id) => id !== studentId),
    })
    playPickerSound('undo', muted)
  }

  const dismissReveal = useCallback(() => {
    setPhase((prev) => (prev === 'revealed' ? 'idle' : prev))
  }, [])

  const handleSpotlightUndo = useCallback(() => {
    onUndoLastPoint()
    if (outcomeRecorded === 'nailed' || outcomeRecorded === 'good') {
      setOutcomeRecorded(null)
      if (currentWinner) {
        setHistory((prev) => {
          if (prev.length === 0) return prev
          const [first, ...rest] = prev
          if (first.studentId !== currentWinner.id) return prev
          return [{ ...first, outcome: 'pending', pointsAwarded: 0 }, ...rest]
        })
      }
    }
  }, [onUndoLastPoint, outcomeRecorded, currentWinner])

  // Space triggers Spin/Draw (or Pick Next inside Winner Spotlight) when no other <dialog> is open.
  // Mystery Card Flip requires direct card picking, so Space shortcut is disabled for 'cards'.
  useEffect(() => {
    if (view !== 'stage' || activeMode === 'cards') return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        shouldIgnoreSpaceShortcut(e, {
          allowSelector: '[data-picker-trigger], [data-pick-next]',
          ignoreDisabledButton: true,
        })
      ) {
        return
      }
      const openDialog = document.querySelector('dialog[open]')
      if (openDialog && !openDialog.querySelector('[data-picker-spotlight="true"]')) {
        return
      }
      e.preventDefault()
      startPick()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [view, activeMode, startPick])

  if (view === 'grid') {
    return (
      <div className="mx-auto max-w-[1220px]">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Choose a Name Picker Mode
          </h2>
          <p className="mt-1 text-sm font-medium text-neutral-700">
            All 6 Modes share the same fair no-repeat pool for{' '}
            <span className="font-bold text-[#111111]">{activeClass.name}</span>.
            Star a default Mode for this Class.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PICKER_MODES.map((mode) => {
            const isDefault = slot.defaultMode === mode.id
            return (
              <article
                key={mode.id}
                className={`flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111] ${
                  isDefault ? 'ring-4 ring-[#2563EB]' : ''
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md border-2 border-[#111111] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase"
                        style={{ backgroundColor: mode.accentHex }}
                      >
                        {mode.vibeTag}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-pressed={isDefault}
                      aria-label={`Set ${mode.name} as default`}
                      onClick={() => onUpdateSlot({ defaultMode: mode.id })}
                      className={`tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] px-2.5 text-xs font-extrabold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                        isDefault
                          ? 'bg-[#111111] text-[#60A5FA]'
                          : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${isDefault ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      {isDefault ? 'Default' : 'Set Default'}
                    </button>
                  </div>

                  <div className="my-4 rounded-xl border-2 border-[#111111] bg-[#F7F5EE] p-3">
                    <ModeThumb mode={mode.id} />
                  </div>

                  <h3 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                    {mode.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-neutral-600">
                    {mode.tagline}
                  </p>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => openStage(mode.id)}
                    className="tactile-press inline-flex min-h-11 w-full items-center justify-center rounded-md border-2 border-[#111111] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] hover:opacity-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    style={{ backgroundColor: mode.accentHex }}
                  >
                    Open Stage
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={phase === 'running'}
            onClick={() => {
              setPhase('idle')
              setCurrentWinner(null)
              setView('grid')
              onStageOpenChange(false)
            }}
            className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All 6 Modes
          </button>

          <h2 className="text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl">
            {modeDef.name}
          </h2>

          <span
            className="rounded border-2 border-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-white uppercase"
            style={{ backgroundColor: modeDef.accentHex }}
          >
            {modeDef.vibeTag}
          </span>
        </div>

        {!projectorFocus && (
          <button
            type="button"
            onClick={() => onUpdateSlot({ defaultMode: activeMode })}
            disabled={slot.defaultMode === activeMode}
            className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-xs font-extrabold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
              slot.defaultMode === activeMode
                ? 'bg-[#EFF6FF] text-[#2563EB]'
                : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                slot.defaultMode === activeMode ? 'fill-current' : ''
              }`}
              aria-hidden="true"
            />
            {slot.defaultMode === activeMode
              ? 'Default Mode for Class'
              : 'Set Default'}
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-1 items-start gap-5 ${
          projectorFocus ? '' : 'xl:grid-cols-[1fr_390px]'
        }`}
      >
        <section
          aria-label={`${modeDef.name} stage`}
          className={
            projectorFocus ? 'mx-auto w-full max-w-5xl min-w-0' : 'min-w-0'
          }
        >
          {pool.eligible.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] p-8 text-center">
              <UserX className="h-10 w-10 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-lg font-extrabold">No eligible Students</p>
              <p className="text-sm text-neutral-600">
                Un-bench a Student or toggle Skip Absent in Fairness Rules.
              </p>
            </div>
          ) : (
            <ModeStage
              mode={activeMode}
              eligible={pool.eligible}
              remaining={pool.remaining}
              winner={currentWinner}
              phase={phase}
              muted={muted}
              reducedMotion={reducedMotion}
              suspenseDurationSec={slot.suspenseDurationSec}
              onTrigger={startPick}
              onRevealComplete={completeReveal}
            />
          )}
        </section>

        {!projectorFocus && (
          <FairnessPoolRail
            activeClass={activeClass}
            slot={slot}
            pool={pool}
            history={history}
            onResetRound={resetRound}
            onToggleFairNoRepeat={toggleFairNoRepeat}
            onToggleSkipAbsent={toggleSkipAbsent}
            onToggleSkipCountsAsPicked={toggleSkipCountsAsPicked}
            onChangeSuspenseDuration={setSuspenseDuration}
            onToggleStudentExcluded={toggleStudentExcluded}
            onReturnStudentToPool={returnStudentToPool}
          />
        )}
      </div>

      <WinnerSpotlightDialog
        open={view === 'stage' && phase === 'revealed' && currentWinner !== null}
        winner={currentWinner}
        outcomeRecorded={outcomeRecorded}
        skipCountsAsPicked={slot.skipCountsAsPicked}
        latestAward={latestAward}
        onUndoLastPoint={handleSpotlightUndo}
        onRecordOutcome={recordOutcome}
        onPickNext={activeMode === 'cards' ? dismissReveal : startPick}
        onClose={dismissReveal}
      />
    </div>
  )
}
