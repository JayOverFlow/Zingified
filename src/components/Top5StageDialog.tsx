import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Crown,
  Eye,
  HelpCircle,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import type { RankedStudent } from '../model/leaderboard'
import {
  playLeaderboardTap,
  playStageChampion,
  playStageReveal,
} from '../model/leaderboardSound'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'

interface Top5StageDialogProps {
  open: boolean
  onClose: () => void
  classNameLabel: string
  termLabel: string
  topFive: RankedStudent[]
  muted: boolean
}

const PLATFORM_THEME: Record<
  1 | 2 | 3 | 4 | 5,
  {
    bg: string
    tint: string
    stepHeight: string
    label: string
  }
> = {
  1: {
    bg: '#2563EB', // Electric Cobalt (zero yellow)
    tint: '#EFF6FF',
    stepHeight: 'h-36 sm:h-44',
    label: '1ST',
  },
  2: {
    bg: '#7C3AED', // Violet
    tint: '#F5F3FF',
    stepHeight: 'h-28 sm:h-34',
    label: '2ND',
  },
  3: {
    bg: '#0D9488', // Teal
    tint: '#F0FDFA',
    stepHeight: 'h-24 sm:h-28',
    label: '3RD',
  },
  4: {
    bg: '#16A34A', // Emerald
    tint: '#F0FDF4',
    stepHeight: 'h-18 sm:h-22',
    label: '4TH',
  },
  5: {
    bg: '#E11D48', // Rose
    tint: '#FFF1F2',
    stepHeight: 'h-14 sm:h-16',
    label: '5TH',
  },
}

const CARD_CONFETTI = [
  { tx: '-88px', ty: '-78px', rot: '-160deg', color: '#2563EB', size: 'h-3 w-3' },
  { tx: '-52px', ty: '-105px', rot: '130deg', color: '#7C3AED', size: 'h-2.5 w-5' },
  { tx: '-14px', ty: '-115px', rot: '-85deg', color: '#16A34A', size: 'h-3 w-3 rounded-full' },
  { tx: '24px', ty: '-112px', rot: '175deg', color: '#0D9488', size: 'h-2.5 w-4' },
  { tx: '64px', ty: '-95px', rot: '-140deg', color: '#E11D48', size: 'h-3 w-3' },
  { tx: '92px', ty: '-68px', rot: '190deg', color: '#60A5FA', size: 'h-2.5 w-5' },
  { tx: '-74px', ty: '-25px', rot: '110deg', color: '#0D9488', size: 'h-2.5 w-4' },
  { tx: '76px', ty: '-22px', rot: '-115deg', color: '#2563EB', size: 'h-3 w-3 rounded-full' },
]

const CHAMPION_EXTRA_CONFETTI = [
  { tx: '-185px', ty: '-125px', rot: '-210deg', color: '#60A5FA', size: 'h-3.5 w-6' },
  { tx: '-130px', ty: '-155px', rot: '185deg', color: '#16A34A', size: 'h-3.5 w-3.5 rounded-full' },
  { tx: '0px', ty: '-165px', rot: '-120deg', color: '#2563EB', size: 'h-3.5 w-6' },
  { tx: '130px', ty: '-150px', rot: '220deg', color: '#7C3AED', size: 'h-3.5 w-3.5' },
  { tx: '185px', ty: '-120px', rot: '-190deg', color: '#E11D48', size: 'h-3.5 w-6' },
  { tx: '-150px', ty: '25px', rot: '140deg', color: '#0D9488', size: 'h-3 w-5' },
  { tx: '155px', ty: '20px', rot: '-150deg', color: '#60A5FA', size: 'h-3 w-5' },
]

/** Symmetrical stadium platform order: 4th | 2nd | 1ST (center tallest) | 3rd | 5th */
const VISUAL_ORDER: Array<1 | 2 | 3 | 4 | 5> = [4, 2, 1, 3, 5]

export function Top5StageDialog({
  open,
  onClose,
  classNameLabel,
  termLabel,
  topFive,
  muted,
}: Top5StageDialogProps) {
  const [revealedCount, setRevealedCount] = useState(0)
  const [burstTick, setBurstTick] = useState(0)
  const [latestSlotIndex, setLatestSlotIndex] = useState<number | null>(null)
  const revealBtnRef = useRef<HTMLButtonElement>(null)
  const doneBtnRef = useRef<HTMLButtonElement>(null)

  const totalSlots = Math.min(5, topFive.length)

  useEffect(() => {
    if (open) {
      setRevealedCount(0)
      setLatestSlotIndex(null)
      setBurstTick(0)
    }
  }, [open])

  const nextIndexToReveal =
    revealedCount < totalSlots ? totalSlots - 1 - revealedCount : null

  const allRevealed = totalSlots > 0 && revealedCount >= totalSlots

  useEffect(() => {
    if (!open) return
    if (allRevealed) {
      doneBtnRef.current?.focus()
    } else {
      revealBtnRef.current?.focus()
    }
  }, [open, allRevealed])

  const isSlotRevealed = (zeroBasedIndex: number) => {
    if (zeroBasedIndex >= totalSlots) return false
    const revealOrderPosition = totalSlots - 1 - zeroBasedIndex
    return revealOrderPosition < revealedCount
  }

  const handleRevealNext = useCallback(() => {
    if (nextIndexToReveal === null) return
    const nextCount = revealedCount + 1
    setRevealedCount(nextCount)
    setLatestSlotIndex(nextIndexToReveal)
    setBurstTick((t) => t + 1)

    if (nextIndexToReveal === 0) {
      playStageChampion(muted)
    } else {
      playStageReveal(muted, revealedCount)
    }
  }, [nextIndexToReveal, revealedCount, muted])

  useEffect(() => {
    if (!open || allRevealed || nextIndexToReveal === null) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select, textarea') &&
        !e.target.hasAttribute('data-stage-reveal')
      ) {
        return
      }
      e.preventDefault()
      handleRevealNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, allRevealed, nextIndexToReveal, handleRevealNext])

  const handleRevealAll = () => {
    if (totalSlots === 0) return
    setRevealedCount(totalSlots)
    setLatestSlotIndex(0)
    setBurstTick((t) => t + 1)
    playStageChampion(muted)
  }

  const handleResetStage = () => {
    setRevealedCount(0)
    setLatestSlotIndex(null)
    playLeaderboardTap(muted)
  }

  const nextPlaceLabel =
    nextIndexToReveal !== null ? `#${nextIndexToReveal + 1}` : null

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      labelledBy="top5-stage-title"
      className="w-[min(1180px,96vw)] !max-w-[min(1180px,96vw)]"
    >
      <div className="bg-paper-dots overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#F7F5EE] shadow-[10px_10px_0_#111111]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#111111] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-white bg-[#2563EB] text-white shadow-[3px_3px_0_#60A5FA]">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1
                id="top5-stage-title"
                className="text-2xl font-bold tracking-tight uppercase sm:text-3xl"
              >
                Top 5 Spotlight Stage
              </h1>
              <p className="text-xs font-semibold text-[#60A5FA]">
                {classNameLabel} · {termLabel} · Reveal one by one (#5 → #1)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-md border-2 border-white/30 bg-white/10 px-3 py-1 font-mono-num text-xs font-bold text-white">
              {revealedCount} / {totalSlots} REVEALED
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Top 5 Stage"
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-white px-3.5 text-xs font-bold text-[#111111] hover:bg-[#EFF6FF]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close (Esc)</span>
            </button>
          </div>
        </div>

        <div className="px-4 pt-10 pb-6 sm:px-8 sm:pt-12">
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {latestSlotIndex !== null && topFive[latestSlotIndex]
              ? `Revealed number ${latestSlotIndex + 1}: ${topFive[latestSlotIndex].student.name} with ${topFive[latestSlotIndex].points} Points.`
              : 'Top 5 Stage ready. Activate Reveal Top 5 to reveal from fifth place to first.'}
          </div>

          {totalSlots === 0 ? (
            <div className="rounded-xl border-[3px] border-dashed border-[#111111] bg-white p-10 text-center">
              <p className="text-lg font-bold">No Students on this Roster yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-5 md:gap-3">
              {VISUAL_ORDER.map((place) => {
                const idx = place - 1
                const entry = topFive[idx]
                if (!entry) return <div key={place} className="hidden md:block" />

                const theme = PLATFORM_THEME[place]
                const revealed = isSlotRevealed(idx)
                const isLatest = latestSlotIndex === idx
                const isChampion = place === 1
                const rankDisplay = entry.tied ? `T${entry.rank}` : `#${entry.rank}`

                return (
                  <div
                    key={entry.student.id}
                    data-testid={`podium-slot-${place}`}
                    className={`relative flex flex-col items-center ${
                      isChampion ? 'order-first md:order-none' : ''
                    }`}
                  >
                    {revealed && isLatest && (
                      <div
                        key={`burst-${place}-${burstTick}`}
                        className="pointer-events-none absolute top-14 left-1/2 z-30"
                        aria-hidden="true"
                      >
                        {CARD_CONFETTI.map((c, ci) => (
                          <span
                            key={ci}
                            className={`confetti-piece absolute border border-[#111111] ${c.size}`}
                            style={
                              {
                                backgroundColor: c.color,
                                '--tx': c.tx,
                                '--ty': c.ty,
                                '--rot': c.rot,
                              } as CSSProperties
                            }
                          />
                        ))}
                        {isChampion &&
                          CHAMPION_EXTRA_CONFETTI.map((c, ci) => (
                            <span
                              key={`champ-${ci}`}
                              className={`confetti-piece absolute border border-[#111111] ${c.size}`}
                              style={
                                {
                                  backgroundColor: c.color,
                                  '--tx': c.tx,
                                  '--ty': c.ty,
                                  '--rot': c.rot,
                                } as CSSProperties
                              }
                            />
                          ))}
                      </div>
                    )}

                    <div
                      className={`mb-2.5 flex w-full flex-col items-center rounded-xl border-[3px] border-[#111111] p-3.5 text-center transition-all ${
                        revealed
                          ? `${isLatest ? 'animate-stamp-slam' : ''} ${
                              isChampion
                                ? 'bg-[#2563EB] text-white shadow-[6px_6px_0_#111111]'
                                : 'bg-white text-[#111111] shadow-[5px_5px_0_#111111]'
                            }`
                          : 'bg-white/85 text-neutral-500 shadow-[4px_4px_0_#111111]'
                      }`}
                    >
                      {revealed ? (
                        <>
                          {isChampion && (
                            <span className="mb-1.5 inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-[#111111] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#60A5FA]">
                              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                              Champion
                            </span>
                          )}
                          <DoodleAvatar
                            avatar={entry.student.avatar}
                            size={isChampion ? 82 : 64}
                            bg={theme.tint}
                            accent={theme.bg}
                            className="rounded-full border-[3px] border-[#111111] shadow-[3px_3px_0_#111111]"
                          />
                          <div
                            className={`mt-2.5 w-full truncate font-bold tracking-tight ${
                              isChampion ? 'text-xl sm:text-2xl' : 'text-lg'
                            }`}
                          >
                            {entry.student.name}
                          </div>
                          <div
                            className={`mt-1 inline-flex items-center gap-1 rounded border-2 border-[#111111] px-2 py-0.5 font-mono-num text-xs font-extrabold ${
                              isChampion
                                ? 'bg-[#111111] text-[#60A5FA]'
                                : 'bg-[#F7F5EE] text-[#111111]'
                            }`}
                          >
                            <span>{entry.points} PTS</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] text-[#111111]">
                            <HelpCircle className="h-8 w-8" aria-hidden="true" />
                          </div>
                          <div className="mt-2.5 text-sm font-bold uppercase tracking-wide text-neutral-600">
                            Sealed
                          </div>
                          <div className="mt-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
                            {entry.points} PTS
                          </div>
                        </>
                      )}
                    </div>

                    <div
                      className={`flex w-full flex-col items-center justify-center rounded-t-xl border-[3px] border-[#111111] px-2 text-center shadow-[5px_5px_0_#111111] transition-colors ${theme.stepHeight}`}
                      style={{
                        backgroundColor: revealed ? theme.bg : '#111111',
                        color: revealed ? '#FFFFFF' : '#60A5FA',
                      }}
                    >
                      <span className="font-mono-num text-2xl leading-none font-extrabold tracking-tight sm:text-3xl">
                        {revealed ? rankDisplay : `#${place}`}
                      </span>
                      <span className="mt-1 text-[11px] font-bold uppercase tracking-widest opacity-90">
                        {theme.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-white px-6 py-4">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-600">
            {allRevealed ? (
              <span className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#F0FDF4] px-3 py-1 text-sm font-extrabold text-[#16A34A]">
                <PartyPopper className="h-4 w-4" aria-hidden="true" />
                All Top {totalSlots} Revealed!
              </span>
            ) : (
              <span>
                Press <strong>Space</strong> or click to reveal each platform one by one.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {revealedCount > 0 && (
              <button
                type="button"
                onClick={handleResetStage}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Replay</span>
              </button>
            )}

            {!allRevealed && totalSlots > 1 && (
              <button
                type="button"
                onClick={handleRevealAll}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Reveal All</span>
              </button>
            )}

            {!allRevealed ? (
              <button
                ref={revealBtnRef}
                type="button"
                autoFocus
                data-stage-reveal="true"
                onClick={handleRevealNext}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                <span>
                  {revealedCount === 0
                    ? `Reveal Top ${totalSlots} (Start at ${nextPlaceLabel})`
                    : nextIndexToReveal === 0
                      ? 'Reveal #1 Champion!'
                      : `Reveal ${nextPlaceLabel}`}
                </span>
              </button>
            ) : (
              <button
                ref={doneBtnRef}
                type="button"
                autoFocus
                onClick={onClose}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#111111] px-6 text-base font-extrabold text-[#60A5FA] shadow-[4px_4px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <span>Done — Back to Race</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </NativeDialog>
  )
}
