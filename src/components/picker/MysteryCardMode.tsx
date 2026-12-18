import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Shuffle, Sparkles, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import { clampSuspenseDuration } from '../../model/picker'
import { playPickerSound } from '../../model/pickerSound'
import type { Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

const CARD_SLOTS = [0, 1, 2, 3, 4, 5] as const
const FLIP_LAND_MS = 520

// Zero-yellow high-contrast Arcade Foil palette so shuffling is unmistakable.
const TICKET_STUB_PALETTE = [
  { bg: '#2563EB', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#60A5FA' },
  { bg: '#111111', ink: '#60A5FA', badgeBg: '#2563EB', badgeInk: '#FFFFFF' },
  { bg: '#0D9488', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#7C3AED', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#16A34A', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
  { bg: '#E11D48', ink: '#FFFFFF', badgeBg: '#111111', badgeInk: '#FFFFFF' },
] as const

function getShuffleRiffleStyle(
  shuffling: boolean,
  shuffleStep: number,
  visualIndex: number,
  reducedMotion: boolean,
): { translate: string; rotateDeg: number } {
  if (!shuffling || reducedMotion) return { translate: '0px 0px', rotateDeg: 0 }
  const direction = (visualIndex + shuffleStep) % 2 === 0 ? 1 : -1
  return {
    translate: `${direction * 6}px ${direction * -4}px`,
    rotateDeg: direction * 2.4,
  }
}

function ArcadeCardBack({
  cardId,
  visualIndex,
  foilId,
  isFocusedStyle = false,
}: {
  cardId: number
  visualIndex: number
  foilId: string
  isFocusedStyle?: boolean
}) {
  const stub = TICKET_STUB_PALETTE[cardId % TICKET_STUB_PALETTE.length]

  return (
    <div
      className={`backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-lg border-[3px] border-[#111111] bg-white transition-[translate,box-shadow] duration-150 ${
        isFocusedStyle
          ? 'shadow-[8px_8px_0_#2563EB] ring-4 ring-[#2563EB]'
          : 'translate-y-0 shadow-[4px_4px_0_#111111] group-hover:translate-y-[-4px] group-hover:shadow-[6px_6px_0_#111111]'
      }`}
    >
      {/* Top Color-Block Header Stub */}
      <div
        className="relative flex items-center justify-between px-3 py-2.5"
        style={{ backgroundColor: stub.bg, color: stub.ink }}
      >
        <div className="flex items-center gap-1.5">
          <Zap className="h-4 w-4 fill-current" aria-hidden="true" />
          <span className="font-mono-num text-[13px] font-extrabold tracking-wide uppercase">
            MYSTERY
          </span>
        </div>
        <span
          className="rounded px-2 py-0.5 font-mono-num text-[13px] font-extrabold tracking-wide uppercase"
          style={{ backgroundColor: stub.badgeBg, color: stub.badgeInk }}
        >
          #{visualIndex + 1}
        </span>
      </div>

      {/* Perforation Tear-Line + Side Punch Notches */}
      <div className="relative flex items-center bg-white">
        <span
          aria-hidden="true"
          className="absolute -left-2.5 h-5 w-5 rounded-full border-[3px] border-[#111111] bg-[#F7F5EE]"
        />
        <div className="w-full border-t-[2.5px] border-dashed border-[#111111]" />
        <span
          aria-hidden="true"
          className="absolute -right-2.5 h-5 w-5 rounded-full border-[3px] border-[#111111] bg-[#F7F5EE]"
        />
      </div>

      {/* Main Card Body with Cobalt Foil Hatch + Giant Hero Number */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-white px-4 py-3">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={foilId}
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="14"
                stroke="#2563EB"
                strokeOpacity="0.11"
                strokeWidth="4"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${foilId})`} />
        </svg>

        {/* Giant Projector-Readable Card Number */}
        <div className="relative z-10 flex flex-1 items-center justify-between gap-2">
          <div className="flex items-baseline gap-0.5">
            <span className="font-mono-num text-2xl font-extrabold text-[#2563EB]">
              #
            </span>
            <span className="font-mono-num text-5xl leading-none font-extrabold tracking-tighter text-[#111111] sm:text-6xl">
              {visualIndex + 1}
            </span>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#EFF6FF] shadow-[2px_2px_0_#111111]">
            <Zap
              className="h-6 w-6 fill-[#2563EB] text-[#111111]"
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Card Serial + Mini Barcode Footer */}
        <div className="relative z-10 flex items-center justify-between border-t-2 border-[#111111]/15 pt-2">
          <span className="font-mono-num text-[13px] font-extrabold tracking-wider text-neutral-700 uppercase">
            CARD-0{visualIndex + 1}
          </span>
          <svg viewBox="0 0 54 12" className="h-3 w-14" aria-hidden="true">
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

function RevealedCardFront({
  visualIndex,
  winner,
}: {
  visualIndex: number
  winner: Student | null
}) {
  return (
    <div
      className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-lg border-[3px] border-[#111111] bg-white p-4 text-center shadow-[6px_6px_0_#2563EB]"
      style={{ transform: 'rotateY(180deg)' }}
    >
      {winner && (
        <>
          <span className="mb-2 rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-[13px] font-extrabold text-[#60A5FA] uppercase">
            Card #{visualIndex + 1} Winner
          </span>
          <div className="my-2 overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF]">
            <DoodleAvatar
              avatar={winner.avatar}
              size={72}
              bg="#EFF6FF"
              accent="#2563EB"
            />
          </div>
          <div className="mt-1.5 w-full truncate text-2xl font-extrabold text-[#111111]">
            {firstName(winner)}
          </div>
        </>
      )}
    </div>
  )
}

export function MysteryCardMode({
  eligible,
  winner,
  phase,
  muted,
  reducedMotion,
  suspenseDurationSec,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const [cardOrder, setCardOrder] = useState<number[]>([...CARD_SLOTS])
  const [focusedSlot, setFocusedSlot] = useState<number | null>(null)
  const [returningSlot, setReturningSlot] = useState<number | null>(null)
  const [flippedSlot, setFlippedSlot] = useState<number | null>(null)
  const [shuffling, setShuffling] = useState(false)
  const [shuffleStep, setShuffleStep] = useState(0)
  const [rockDeg, setRockDeg] = useState(0)
  const [pulseScale, setPulseScale] = useState(1)

  const uid = useId()
  const focusedSlotRef = useRef<number | null>(null)
  focusedSlotRef.current = focusedSlot
  const shuffleTimerRef = useRef<number | null>(null)
  const returnTimerRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const suspenseDurationRef = useRef(suspenseDurationSec)
  suspenseDurationRef.current = suspenseDurationSec
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete

  const clearShuffleTimer = useCallback(() => {
    if (shuffleTimerRef.current !== null) {
      window.clearInterval(shuffleTimerRef.current)
      shuffleTimerRef.current = null
    }
  }, [])

  const clearReturnTimer = useCallback(() => {
    if (returnTimerRef.current !== null) {
      window.clearTimeout(returnTimerRef.current)
      returnTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearShuffleTimer()
      clearReturnTimer()
    }
  }, [clearShuffleTimer, clearReturnTimer])

  useEffect(() => {
    if (eligible.length === 0) {
      setFocusedSlot(null)
    }
  }, [eligible.length])

  useEffect(() => {
    if (phase === 'idle') {
      setFocusedSlot(null)
      setFlippedSlot(null)
      setRockDeg(0)
      setPulseScale(1)
      return
    }

    if (phase !== 'running' || !winner) return

    clearShuffleTimer()
    clearReturnTimer()
    setShuffling(false)
    setReturningSlot(null)
    completedRef.current = false

    const targetSlot = focusedSlotRef.current ?? 0
    setFocusedSlot(targetSlot)
    setFlippedSlot(null)

    if (reducedMotion) {
      setRockDeg(0)
      setPulseScale(1)
      setFlippedSlot(targetSlot)
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    const totalMs = clampSuspenseDuration(suspenseDurationRef.current) * 1000
    const buildupMs = Math.max(480, totalMs - FLIP_LAND_MS)
    const startTime = performance.now()
    let rafId: number | null = null
    let revealTimer: number | null = null
    let tickCount = 0
    let nextTickAt = 0

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / buildupMs)

      if (elapsed >= nextTickAt && progress < 0.96) {
        playPickerSound('tick', mutedRef.current, Math.min(8, tickCount % 9))
        tickCount += 1
        // Accelerate heartbeat ticks as suspense builds toward the flip.
        const intervalMs = Math.max(95, 320 - progress * 215)
        nextTickAt = elapsed + intervalMs
      }

      const freq = 9 + progress * 14
      const amp = 1.6 + progress * 3.2
      setRockDeg(Math.sin((elapsed / 1000) * freq * Math.PI) * amp)
      setPulseScale(1.03 + progress * 0.045)

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step)
        return
      }

      setRockDeg(0)
      setPulseScale(1.04)
      playPickerSound('flip', mutedRef.current)
      setFlippedSlot(targetSlot)

      revealTimer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, FLIP_LAND_MS)
    }

    rafId = window.requestAnimationFrame(step)

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (revealTimer !== null) window.clearTimeout(revealTimer)
    }
  }, [phase, winner, reducedMotion, clearShuffleTimer, clearReturnTimer])

  const isRunning = phase === 'running'
  const isBusy = isRunning || shuffling || eligible.length === 0

  const handleCardPick = (visualIndex: number) => {
    if (isBusy || focusedSlot !== null) return
    clearReturnTimer()
    setReturningSlot(null)
    setFocusedSlot(visualIndex)
    playPickerSound('clunk', mutedRef.current)
  }

  const handleChooseOtherCard = useCallback(() => {
    if (isRunning || flippedSlot !== null || focusedSlot === null) return
    const prev = focusedSlot
    setFocusedSlot(null)
    playPickerSound('tap', mutedRef.current)
    if (!reducedMotion) {
      clearReturnTimer()
      setReturningSlot(prev)
      returnTimerRef.current = window.setTimeout(() => {
        setReturningSlot(null)
      }, 320)
    }
  }, [isRunning, flippedSlot, focusedSlot, reducedMotion, clearReturnTimer])

  const handleRevealCard = () => {
    if (isBusy || focusedSlot === null || flippedSlot !== null) return
    playPickerSound('clunk', mutedRef.current)
    onTrigger()
  }

  const handleShuffle = () => {
    if (isBusy || focusedSlot !== null) return
    if (reducedMotion) {
      setCardOrder((prev) => {
        const copy = [...prev]
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[copy[i], copy[j]] = [copy[j], copy[i]]
        }
        return copy
      })
      playPickerSound('tap', mutedRef.current)
      return
    }

    setShuffling(true)
    let swaps = 0
    shuffleTimerRef.current = window.setInterval(() => {
      swaps += 1
      setShuffleStep(swaps)
      playPickerSound('tick', mutedRef.current, swaps % 5)
      setCardOrder((prev) => {
        const copy = [...prev]
        const a = Math.floor(Math.random() * copy.length)
        const b =
          (a + 1 + Math.floor(Math.random() * (copy.length - 1))) % copy.length
        ;[copy[a], copy[b]] = [copy[b], copy[a]]
        return copy
      })
      if (swaps >= 5) {
        clearShuffleTimer()
        setShuffling(false)
        setShuffleStep(0)
      }
    }, 105)
  }

  useEffect(() => {
    if (focusedSlot === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRunning && flippedSlot === null) {
        e.preventDefault()
        handleChooseOtherCard()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [focusedSlot, isRunning, flippedSlot, handleChooseOtherCard])

  const focusedCardId = focusedSlot !== null ? cardOrder[focusedSlot] : null
  const isFocusedFlipped =
    focusedSlot !== null && flippedSlot === focusedSlot && winner !== null

  return (
    <div className="flex flex-col items-center py-2">
      {/* Dark Arcade Marquee Bar */}
      <div className="mb-4 flex w-full max-w-[740px] flex-wrap items-center justify-between gap-3 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-4 py-2.5 text-white shadow-[4px_4px_0_#2563EB]">
        <div className="flex items-center gap-2.5">
          <span className="rounded bg-[#2563EB] px-2.5 py-0.5 font-mono-num text-[13px] font-extrabold tracking-wider text-white uppercase">
            #1–#6
          </span>
          <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
            Pick a card
          </span>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          disabled={isBusy || focusedSlot !== null}
          className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
          {shuffling ? 'Shuffling…' : 'Shuffle'}
        </button>
      </div>

      {/* 3x2 Deck Grid — tall playing-card proportions */}
      <div className="grid w-full max-w-[740px] grid-cols-2 gap-4 sm:grid-cols-3">
        {cardOrder.map((cardId, visualIndex) => {
          const isPickedToModal = focusedSlot === visualIndex
          const isReturning = returningSlot === visualIndex
          const foilId = `${uid}-foil-${cardId}`
          const riffle = getShuffleRiffleStyle(
            shuffling,
            shuffleStep,
            visualIndex,
            reducedMotion,
          )

          return (
            <button
              key={cardId}
              type="button"
              onClick={() => handleCardPick(visualIndex)}
              disabled={isBusy || focusedSlot !== null}
              aria-label={`Mystery card #${visualIndex + 1}`}
              className={`perspective-1000 group relative h-[256px] min-h-11 w-full text-left transition-[opacity,transform] duration-200 sm:h-[296px] ${
                isPickedToModal ? 'opacity-25' : 'opacity-100'
              } ${
                isReturning
                  ? '-translate-y-2 scale-[1.04] rounded-lg ring-4 ring-[#2563EB]'
                  : ''
              }`}
              style={{
                translate: riffle.translate,
                rotate: `${riffle.rotateDeg}deg`,
                scale: shuffling ? '0.96' : '1',
              }}
            >
              <div className="preserve-3d relative h-full w-full">
                <ArcadeCardBack
                  cardId={cardId}
                  visualIndex={visualIndex}
                  foilId={foilId}
                />
              </div>
            </button>
          )
        })}
      </div>

      {/* Step 2 & 3 Focus Modal Overlay */}
      {focusedSlot !== null && focusedCardId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Focused mystery card #${focusedSlot + 1}`}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/45 p-4"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.78, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="flex flex-col items-center gap-5"
          >
            <div
              className="perspective-1000 h-[320px] w-[240px] sm:h-[364px] sm:w-[272px]"
              style={
                isRunning && !isFocusedFlipped && !reducedMotion
                  ? {
                      rotate: `${rockDeg.toFixed(2)}deg`,
                      scale: `${pulseScale.toFixed(3)}`,
                    }
                  : undefined
              }
            >
              <div
                className="preserve-3d relative h-full w-full transition-transform duration-500"
                style={{
                  transform: isFocusedFlipped
                    ? 'rotateY(180deg)'
                    : 'rotateY(0deg)',
                }}
              >
                <ArcadeCardBack
                  cardId={focusedCardId}
                  visualIndex={focusedSlot}
                  foilId={`${uid}-modal-foil-${focusedCardId}`}
                  isFocusedStyle
                />
                <RevealedCardFront visualIndex={focusedSlot} winner={winner} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                autoFocus
                onClick={handleRevealCard}
                disabled={isRunning || isFocusedFlipped}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                {isRunning ? 'Revealing…' : 'Reveal Card'}
              </button>

              <button
                type="button"
                onClick={handleChooseOtherCard}
                disabled={isRunning || isFocusedFlipped}
                className="tactile-press inline-flex min-h-12 items-center rounded-lg border-[3px] border-[#111111] bg-white px-5 text-base font-extrabold text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                Choose Other Card
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
