import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Star, UserX } from 'lucide-react'
import {
  PICKER_SKINS,
  getPickerPoolSnapshot,
  getPickerToolSlot,
  getSkinDef,
  type PickHistoryItem,
  type PickOutcome,
} from '../model/picker'
import { playPickerSound } from '../model/pickerSound'
import { createId } from '../model/storage'
import type {
  Classroom,
  PickerSkinId,
  PickerToolSlot,
  Student,
} from '../model/types'
import { FairnessPoolRail } from './picker/FairnessPoolRail'
import { SkinThumb } from './picker/SkinThumb'
import { SlotMachineSkin, type PickerPhase } from './picker/SlotMachineSkin'
import { WinnerSpotlightDialog } from './picker/WinnerSpotlightDialog'

interface NamePickerToolProps {
  activeClass: Classroom
  muted: boolean
  onAwardPoints: (studentId: string, amount: number) => void
  onUpdateSlot: (patch: Partial<PickerToolSlot>) => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function NamePickerTool({
  activeClass,
  muted,
  onAwardPoints,
  onUpdateSlot,
}: NamePickerToolProps) {
  const [view, setView] = useState<'grid' | 'stage'>('grid')
  const [activeSkin, setActiveSkin] = useState<PickerSkinId>('slot')
  const [phase, setPhase] = useState<PickerPhase>('idle')
  const [currentWinner, setCurrentWinner] = useState<Student | null>(null)
  const [outcomeRecorded, setOutcomeRecorded] = useState<PickOutcome | null>(
    null,
  )
  const [history, setHistory] = useState<PickHistoryItem[]>([])
  const [reducedMotion, setReducedMotion] = useState<boolean>(readReducedMotion)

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
  const skinDef = getSkinDef(activeSkin)

  const openStage = (skinId: PickerSkinId) => {
    const def = getSkinDef(skinId)
    if (!def.implemented) return
    setActiveSkin(skinId)
    setPhase('idle')
    setCurrentWinner(null)
    setOutcomeRecorded(null)
    setView('stage')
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
        skin: activeSkin,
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
    activeSkin,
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

  // Space triggers Spin/Draw (or Pick Next inside Winner Spotlight) when no other <dialog> is open
  useEffect(() => {
    if (view !== 'stage') return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      if (isEditableTarget(e.target)) return
      const openDialog = document.querySelector('dialog[open]')
      if (openDialog && !openDialog.querySelector('[data-picker-spotlight="true"]')) {
        return
      }
      const interactive =
        e.target instanceof HTMLElement
          ? e.target.closest('button, a, input, select, textarea, [role="switch"]')
          : null
      const isDisabledButton =
        interactive instanceof HTMLButtonElement && interactive.disabled
      if (
        interactive &&
        !isDisabledButton &&
        !interactive.hasAttribute('data-picker-trigger') &&
        !interactive.hasAttribute('data-pick-next')
      ) {
        return
      }
      e.preventDefault()
      startPick()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [view, startPick])

  if (view === 'grid') {
    return (
      <div className="mx-auto max-w-[1220px]">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Choose a Name Picker Skin
          </h2>
          <p className="mt-1 text-sm font-medium text-neutral-700">
            All 6 skins share the same fair no-repeat pool for{' '}
            <span className="font-bold text-[#111111]">{activeClass.name}</span>.
            Star a default skin for this Class.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PICKER_SKINS.map((skin) => {
            const isDefault = slot.defaultSkin === skin.id
            return (
              <article
                key={skin.id}
                className={`flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111] ${
                  isDefault ? 'ring-4 ring-[#2563EB]' : ''
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md border-2 border-[#111111] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase"
                        style={{ backgroundColor: skin.accentHex }}
                      >
                        {skin.vibeTag}
                      </span>
                      {!skin.implemented && (
                        <span className="rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111] uppercase">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-pressed={isDefault}
                      aria-label={`Set ${skin.name} as default`}
                      onClick={() => onUpdateSlot({ defaultSkin: skin.id })}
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
                    <SkinThumb skin={skin.id} />
                  </div>

                  <h3 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                    {skin.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-neutral-600">
                    {skin.tagline}
                  </p>
                  <p className="mt-2 font-mono-num text-xs font-bold text-neutral-500">
                    Pacing: {skin.paceLabel}
                  </p>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    disabled={!skin.implemented}
                    onClick={() => openStage(skin.id)}
                    className="tactile-press inline-flex min-h-11 w-full items-center justify-center rounded-md border-2 border-[#111111] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] hover:opacity-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:bg-neutral-200 disabled:text-neutral-500 disabled:shadow-none"
                    style={
                      skin.implemented
                        ? { backgroundColor: skin.accentHex }
                        : undefined
                    }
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
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={phase === 'running'}
          onClick={() => {
            setPhase('idle')
            setCurrentWinner(null)
            setView('grid')
          }}
          className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All 6 Skins
        </button>

        <button
          type="button"
          onClick={() => onUpdateSlot({ defaultSkin: activeSkin })}
          disabled={slot.defaultSkin === activeSkin}
          className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-xs font-extrabold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
            slot.defaultSkin === activeSkin
              ? 'bg-[#EFF6FF] text-[#2563EB]'
              : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
          }`}
        >
          <Star
            className={`h-3.5 w-3.5 ${
              slot.defaultSkin === activeSkin ? 'fill-current' : ''
            }`}
            aria-hidden="true"
          />
          {slot.defaultSkin === activeSkin
            ? 'Default Skin for Class'
            : `Set ${skinDef.shortName} Default`}
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_390px]">
        <section
          aria-label={`${skinDef.name} stage`}
          className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111] sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111]/15 pb-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl">
                {skinDef.name}
              </h2>
              <p className="text-sm font-medium text-neutral-600">
                {skinDef.tagline}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 font-mono-num text-xs font-extrabold">
                {skinDef.paceLabel}
              </span>
              <span
                className="rounded border-2 border-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-white"
                style={{ backgroundColor: skinDef.accentHex }}
              >
                {skinDef.vibeTag}
              </span>
            </div>
          </div>

          {pool.eligible.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] p-8 text-center">
              <UserX className="h-10 w-10 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-lg font-extrabold">No eligible Students</p>
              <p className="text-sm text-neutral-600">
                Un-bench a Student or toggle Skip Absent in Fairness Rules.
              </p>
            </div>
          ) : (
            <SlotMachineSkin
              eligible={pool.eligible}
              winner={currentWinner}
              phase={phase}
              muted={muted}
              reducedMotion={reducedMotion}
              onTrigger={startPick}
              onRevealComplete={completeReveal}
            />
          )}
        </section>

        <FairnessPoolRail
          activeClass={activeClass}
          slot={slot}
          pool={pool}
          history={history}
          onResetRound={resetRound}
          onToggleFairNoRepeat={toggleFairNoRepeat}
          onToggleSkipAbsent={toggleSkipAbsent}
          onToggleSkipCountsAsPicked={toggleSkipCountsAsPicked}
          onToggleStudentExcluded={toggleStudentExcluded}
          onReturnStudentToPool={returnStudentToPool}
        />
      </div>

      <WinnerSpotlightDialog
        open={view === 'stage' && phase === 'revealed' && currentWinner !== null}
        winner={currentWinner}
        outcomeRecorded={outcomeRecorded}
        skipCountsAsPicked={slot.skipCountsAsPicked}
        onRecordOutcome={recordOutcome}
        onPickNext={startPick}
        onClose={dismissReveal}
      />
    </div>
  )
}
