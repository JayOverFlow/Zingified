import { useEffect, useRef, useState } from 'react'
import { Shuffle, Sparkles } from 'lucide-react'
import { playPickerSound } from '../../model/pickerSound'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

const CARD_ACCENTS = [
  '#2563EB', // Cobalt
  '#7C3AED', // Violet
  '#16A34A', // Emerald
  '#EA580C', // Orange
  '#0D9488', // Teal
  '#E11D48', // Rose
]

export function MysteryCardMode({
  eligible,
  winner,
  phase,
  muted,
  reducedMotion,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const [selectedCard, setSelectedCard] = useState<number | null>(null)
  const [shuffling, setShuffling] = useState(false)
  const [cardOrder, setCardOrder] = useState<number[]>([0, 1, 2, 3, 4, 5])
  const [flippedIndex, setFlippedIndex] = useState<number | null>(null)
  const requestedCardRef = useRef<number | null>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete

  useEffect(() => {
    if (phase === 'idle') {
      setFlippedIndex(null)
      setSelectedCard(null)
      setShuffling(false)
      requestedCardRef.current = null
      return
    }

    if (phase !== 'running' || !winner) return

    completedRef.current = false
    const targetSlot =
      requestedCardRef.current !== null
        ? requestedCardRef.current
        : Math.floor(Math.random() * 6)
    requestedCardRef.current = null
    setSelectedCard(targetSlot)

    if (reducedMotion) {
      setShuffling(false)
      setFlippedIndex(targetSlot)
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    setFlippedIndex(null)
    setShuffling(true)
    let swaps = 0
    let revealTimer: number | null = null

    const interval = window.setInterval(() => {
      swaps += 1
      playPickerSound('tick', mutedRef.current, swaps % 5)
      setCardOrder((prev) => {
        const copy = [...prev]
        const a = Math.floor(Math.random() * copy.length)
        const b =
          (a + 1 + Math.floor(Math.random() * (copy.length - 1))) % copy.length
        ;[copy[a], copy[b]] = [copy[b], copy[a]]
        return copy
      })
      if (swaps >= 7) {
        window.clearInterval(interval)
        setShuffling(false)
        playPickerSound('flip', mutedRef.current)
        setFlippedIndex(targetSlot)
        revealTimer = window.setTimeout(() => {
          if (!completedRef.current) {
            completedRef.current = true
            playPickerSound('reveal', mutedRef.current)
            onRevealCompleteRef.current()
          }
        }, 560)
      }
    }, 145)

    return () => {
      window.clearInterval(interval)
      if (revealTimer !== null) window.clearTimeout(revealTimer)
    }
  }, [phase, winner, reducedMotion])

  const handleCardClick = (slotIndex: number) => {
    if (phase === 'running' || eligible.length === 0) return
    requestedCardRef.current = slotIndex
    onTrigger()
  }

  const isRunning = phase === 'running'

  return (
    <div className="flex flex-col items-center py-2">
      <div className="mb-4 flex w-full max-w-[760px] flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-neutral-700">
          Ask the class to pick a card{' '}
          <span className="font-mono-num text-[#2563EB]">#1–#6</span>, or press{' '}
          <kbd className="rounded border border-[#111111] bg-[#F7F5EE] px-1.5 py-0.5 font-mono-num text-xs text-[#111111]">
            Space
          </kbd>
          .
        </p>
        <button
          type="button"
          data-picker-trigger="true"
          onClick={() => {
            requestedCardRef.current = null
            onTrigger()
          }}
          disabled={isRunning || eligible.length === 0}
          className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#7C3AED] px-5 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#6D28D9] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
          {isRunning ? 'Shuffling Deck…' : 'Shuffle & Flip'}
        </button>
      </div>

      <div className="grid w-full max-w-[760px] grid-cols-2 gap-4 sm:grid-cols-3">
        {cardOrder.map((cardId, visualIndex) => {
          const isFlipped = flippedIndex === visualIndex && winner !== null
          const isDimmed = flippedIndex !== null && flippedIndex !== visualIndex
          const accent = CARD_ACCENTS[cardId % CARD_ACCENTS.length]

          return (
            <button
              key={cardId}
              type="button"
              onClick={() => handleCardClick(visualIndex)}
              disabled={isRunning || eligible.length === 0}
              aria-label={`Mystery card #${visualIndex + 1}`}
              className={`perspective-1000 group relative h-[185px] min-h-11 w-full text-left transition-transform duration-200 sm:h-[210px] ${
                shuffling ? 'scale-[0.97]' : ''
              } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
            >
              <div
                className="preserve-3d relative h-full w-full transition-transform duration-500"
                style={{
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Card Back */}
                <div
                  className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] p-4 text-white shadow-[6px_6px_0_#111111] transition-transform group-hover:-translate-y-1"
                  style={{ backgroundColor: accent }}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-sm font-extrabold text-[#111111]">
                      #{visualIndex + 1}
                    </span>
                    <Sparkles className="h-5 w-5 text-white/90" aria-hidden="true" />
                  </div>

                  <div className="flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#111111] font-mono-num text-4xl font-extrabold text-white shadow-[3px_3px_0_rgba(255,255,255,0.35)]">
                      ?
                    </span>
                  </div>

                  <span className="text-center font-mono-num text-xs font-extrabold tracking-widest uppercase">
                    {shuffling
                      ? 'SHUFFLING…'
                      : selectedCard === visualIndex
                        ? 'FLIPPING!'
                        : 'TAP TO FLIP'}
                  </span>
                </div>

                {/* Card Front (Revealed Winner) */}
                <div
                  className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-[4px] border-[#111111] bg-white p-4 text-center shadow-[6px_6px_0_#2563EB]"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  {winner && (
                    <>
                      <span className="mb-1 rounded border-2 border-[#111111] bg-[#111111] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#60A5FA] uppercase">
                        Card #{visualIndex + 1} Winner
                      </span>
                      <div className="my-1.5 overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#EFF6FF]">
                        <DoodleAvatar
                          avatar={winner.avatar}
                          size={72}
                          bg="#EFF6FF"
                          accent="#2563EB"
                        />
                      </div>
                      <div className="w-full truncate text-2xl font-extrabold text-[#111111]">
                        {firstName(winner)}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
