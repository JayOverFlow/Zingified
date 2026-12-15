import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Award,
  Check,
  HelpCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import { getStudentStatus } from '../model/classroom'
import { getHookStepCount } from '../model/hooks'
import { playHookSound } from '../model/hooksSound'
import type { Classroom, HookRecord } from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import { HookFormatBadge } from './HookWizardDialog'
import { MysteryZoomCanvas } from './MysteryZoomCanvas'
import { NativeDialog } from './NativeDialog'

// Geometric confetti palette — strictly zero yellow
const CONFETTI_PARTICLES = [
  { tx: '-160px', ty: '-120px', rot: '-210deg', color: '#2563EB', size: 12 },
  { tx: '-110px', ty: '-160px', rot: '180deg', color: '#60A5FA', size: 10 },
  { tx: '-60px', ty: '-140px', rot: '-140deg', color: '#16A34A', size: 13 },
  { tx: '0px', ty: '-170px', rot: '260deg', color: '#7C3AED', size: 11 },
  { tx: '65px', ty: '-145px', rot: '190deg', color: '#E11D48', size: 12 },
  { tx: '125px', ty: '-155px', rot: '-230deg', color: '#0D9488', size: 10 },
  { tx: '170px', ty: '-110px', rot: '220deg', color: '#2563EB', size: 13 },
  { tx: '-140px', ty: '-55px', rot: '150deg', color: '#111111', size: 9 },
  { tx: '145px', ty: '-50px', rot: '-170deg', color: '#111111', size: 9 },
  { tx: '-85px', ty: '-95px', rot: '290deg', color: '#E11D48', size: 11 },
  { tx: '95px', ty: '-90px', rot: '-260deg', color: '#60A5FA', size: 11 },
  { tx: '-25px', ty: '-115px', rot: '120deg', color: '#0D9488', size: 12 },
]

function ConfettiBurst({ burstKey }: { burstKey: number }) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2">
        {CONFETTI_PARTICLES.map((p, idx) => (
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
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
}

interface HookTheaterDialogProps {
  hook: HookRecord | null
  activeClass: Classroom | null
  muted: boolean
  onClose: () => void
  onAwardPoints: (studentId: string, amount: number) => void
}

type PlayPhase = 'stepping' | 'guess' | 'revealed'

export function HookTheaterDialog({
  hook,
  activeClass,
  muted,
  onClose,
  onAwardPoints,
}: HookTheaterDialogProps) {
  const titleId = useId()
  const advanceButtonRef = useRef<HTMLButtonElement>(null)
  const [playPhase, setPlayPhase] = useState<PlayPhase>('stepping')
  const [stepIdx, setStepIdx] = useState(0)
  const [burstKey, setBurstKey] = useState(0)
  const [eliminatedTiles, setEliminatedTiles] = useState<number[]>([])
  const [wyrVotes, setWyrVotes] = useState<[number, number]>([0, 0])
  const [awardSearch, setAwardSearch] = useState('')
  const [selectedGuesserId, setSelectedGuesserId] = useState<string | null>(null)
  const [awardedMessage, setAwardedMessage] = useState<string | null>(null)

  const totalSteps = hook ? getHookStepCount(hook) : 1

  // Reset stage state whenever a different Hook is opened
  const hookId = hook?.id ?? null
  useEffect(() => {
    if (!hookId) return
    setPlayPhase('stepping')
    setStepIdx(0)
    setEliminatedTiles([])
    setWyrVotes([0, 0])
    setAwardSearch('')
    setSelectedGuesserId(null)
    setAwardedMessage(null)
    advanceButtonRef.current?.focus()
  }, [hookId])

  const presentStudents = useMemo(() => {
    if (!activeClass) return []
    return activeClass.students.filter(
      (s) => getStudentStatus(activeClass, s.id) !== 'absent',
    )
  }, [activeClass])

  // Clear selected guesser if they become Absent live
  useEffect(() => {
    if (
      selectedGuesserId &&
      !presentStudents.some((s) => s.id === selectedGuesserId)
    ) {
      setSelectedGuesserId(null)
    }
  }, [presentStudents, selectedGuesserId])

  const filteredAwardStudents = useMemo(() => {
    const q = awardSearch.trim().toLowerCase()
    if (!q) return presentStudents
    return presentStudents.filter((s) => s.name.toLowerCase().includes(q))
  }, [presentStudents, awardSearch])

  const advancePlay = useCallback(() => {
    if (!hook) return
    if (playPhase === 'stepping') {
      if (stepIdx < totalSteps - 1) {
        const next = stepIdx + 1
        setStepIdx(next)
        playHookSound('step', muted, next)
      } else {
        setPlayPhase('guess')
        playHookSound('guessBeat', muted)
      }
    } else if (playPhase === 'guess') {
      setPlayPhase('revealed')
      setBurstKey((k) => k + 1)
      playHookSound('reveal', muted)
    }
  }, [hook, playPhase, stepIdx, totalSteps, muted])

  const stepBackPlay = useCallback(() => {
    if (!hook) return
    if (playPhase === 'revealed') {
      setPlayPhase('guess')
      playHookSound('tap', muted)
    } else if (playPhase === 'guess') {
      setPlayPhase('stepping')
      playHookSound('tap', muted)
    } else if (stepIdx > 0) {
      setStepIdx((s) => s - 1)
      playHookSound('tap', muted)
    }
  }, [hook, playPhase, stepIdx, muted])

  // Space advances Theater steps when Full-Stage Theater <dialog> is open
  useEffect(() => {
    if (!hook || playPhase === 'revealed') return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select, textarea') &&
        !e.target.hasAttribute('data-theater-advance')
      ) {
        return
      }
      e.preventDefault()
      advancePlay()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hook, playPhase, advancePlay])

  const handleRestart = () => {
    setStepIdx(0)
    setPlayPhase('stepping')
    setEliminatedTiles([])
    setWyrVotes([0, 0])
    setAwardedMessage(null)
    setSelectedGuesserId(null)
    playHookSound('tap', muted)
  }

  return (
    <NativeDialog
      open={Boolean(hook)}
      onClose={onClose}
      labelledBy={titleId}
      lightDismiss={false}
      className="hook-theater-dialog"
    >
      {hook && (
        <div className="flex h-full w-full flex-col bg-[#F7F5EE] text-[#111111]">
          {/* Theater Top Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-6 py-3 text-white">
            <div className="flex flex-wrap items-center gap-3">
              <HookFormatBadge format={hook.format} />
              <span className="rounded border-2 border-[#111111] bg-white px-2.5 py-0.5 text-xs font-bold text-[#111111] uppercase">
                {hook.subject}
              </span>
              <h2 id={titleId} className="text-sm font-bold text-blue-100 sm:text-base">
                {hook.teaserLabel}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-xs font-bold text-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restart
              </button>
              <button
                type="button"
                onClick={() => {
                  playHookSound('tap', muted)
                  onClose()
                }}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-4 text-xs font-bold text-[#60A5FA] shadow-[2px_2px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Exit Stage (Esc)
              </button>
            </div>
          </div>

          {/* Theater Center Stage */}
          <div className="bg-paper-dots relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-6">
            {playPhase === 'revealed' && <ConfettiBurst burstKey={burstKey} />}

            <div className="w-full max-w-4xl space-y-5">
              {/* MYSTERY ZOOM STAGE */}
              {hook.format === 'mystery-zoom' && (
                <div className="mx-auto max-w-3xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold uppercase">
                    <span className="font-mono-num rounded border-2 border-[#111111] bg-white px-2.5 py-1">
                      {playPhase === 'revealed'
                        ? '1x FULL CLARITY'
                        : `ZOOM STEP ${stepIdx + 1} OF ${totalSteps}`}
                    </span>
                    <span className="rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-neutral-800">
                      Mode:{' '}
                      {hook.zoomMode === 'both'
                        ? 'Zoom + Pixelate'
                        : hook.zoomMode === 'zoom'
                          ? 'Zoom Only'
                          : 'Pixelate Only'}
                    </span>
                  </div>
                  <MysteryZoomCanvas
                    image={hook.image}
                    zoomMode={hook.zoomMode}
                    focalX={hook.focalX}
                    focalY={hook.focalY}
                    stepIndex={stepIdx}
                    totalSteps={totalSteps}
                    revealed={playPhase === 'revealed'}
                    heightClass="h-72 sm:h-[420px]"
                  />
                </div>
              )}

              {/* CLUE DROP STAGE */}
              {hook.format === 'clue-drop' && (
                <div className="space-y-3">
                  {hook.clues.slice(0, stepIdx + 1).map((clue, idx) => {
                    const isLatest = idx === stepIdx && playPhase === 'stepping'
                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-4 rounded-xl border-[3px] border-[#111111] p-4 sm:p-5 ${
                          isLatest
                            ? 'bg-white shadow-[6px_6px_0_#2563EB]'
                            : 'bg-white/95 shadow-[3px_3px_0_#111111]'
                        }`}
                      >
                        <span className="font-mono-num flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#0D9488] text-xl font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <p className="text-xl font-bold leading-snug sm:text-3xl">
                          {clue}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* EMOJI REBUS STAGE */}
              {hook.format === 'emoji-rebus' && (
                <div className="space-y-5 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                    {hook.emojis.map((em, idx) => {
                      const shown =
                        hook.revealMode === 'all-at-once' ||
                        playPhase !== 'stepping' ||
                        idx <= stepIdx
                      return (
                        <div key={idx} className="flex items-center gap-3">
                          <div
                            className={`flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-[#111111] text-5xl shadow-[5px_5px_0_#111111] sm:h-32 sm:w-32 sm:text-7xl ${
                              shown ? 'bg-white' : 'bg-[#111111] text-[#60A5FA]'
                            }`}
                          >
                            {shown ? (
                              <span role="img" aria-label={`Clue emoji ${idx + 1}: ${em}`}>
                                {em}
                              </span>
                            ) : (
                              <span
                                aria-label={`Hidden emoji ${idx + 1}`}
                                className="font-mono-num text-4xl font-extrabold"
                              >
                                ?
                              </span>
                            )}
                          </div>
                          {idx < hook.emojis.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="font-mono-num text-3xl font-extrabold text-neutral-600"
                            >
                              +
                            </span>
                          )}
                        </div>
                      )
                    })}
                    <span
                      aria-hidden="true"
                      className="font-mono-num text-3xl font-extrabold text-neutral-600"
                    >
                      =
                    </span>
                    <div
                      aria-hidden="true"
                      className="font-mono-num flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#7C3AED] text-5xl font-extrabold text-white shadow-[5px_5px_0_#111111] sm:h-32 sm:w-32"
                    >
                      ?
                    </div>
                  </div>

                  {hook.hint.trim() &&
                    (playPhase !== 'stepping' ||
                      (hook.revealMode === 'all-at-once'
                        ? stepIdx >= 1
                        : stepIdx >= hook.emojis.length)) && (
                      <div className="mx-auto inline-flex items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#F5F3FF] px-5 py-3 text-lg font-bold shadow-[4px_4px_0_#111111]">
                        <HelpCircle
                          className="h-5 w-5 text-[#7C3AED]"
                          aria-hidden="true"
                        />
                        <span>Hint: {hook.hint}</span>
                      </div>
                    )}
                </div>
              )}

              {/* ODD ONE OUT / WOULD YOU RATHER STAGE */}
              {hook.format === 'odd-wyr' && (
                <div className="space-y-4">
                  <h3 className="text-center text-3xl font-bold sm:text-4xl">
                    {hook.prompt}
                  </h3>

                  {hook.subMode === 'odd-one-out' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {hook.options.map((opt, idx) => {
                        const isOdd =
                          playPhase === 'revealed' && hook.oddIndex === idx
                        const isEliminated = eliminatedTiles.includes(idx)
                        return (
                          <button
                            key={idx}
                            type="button"
                            aria-pressed={isEliminated}
                            onClick={() => {
                              setEliminatedTiles((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((i) => i !== idx)
                                  : [...prev, idx],
                              )
                              playHookSound('tap', muted)
                            }}
                            className={`tactile-press flex min-h-28 items-center justify-between gap-4 rounded-xl border-[3px] border-[#111111] p-5 text-left shadow-[5px_5px_0_#111111] ${
                              isOdd
                                ? 'bg-[#16A34A] text-white'
                                : isEliminated
                                  ? 'bg-neutral-200 text-neutral-600 line-through opacity-75'
                                  : 'bg-white hover:bg-[#EFF6FF]'
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span className="font-mono-num flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#111111] text-2xl font-extrabold text-[#60A5FA]">
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span className="text-2xl font-bold sm:text-3xl">
                                {opt}
                              </span>
                            </div>
                            {isOdd && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-extrabold text-[#16A34A] uppercase">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Odd One
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {hook.options.slice(0, 2).map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setWyrVotes((prev) =>
                              idx === 0
                                ? [prev[0] + 1, prev[1]]
                                : [prev[0], prev[1] + 1],
                            )
                            playHookSound('vote', muted, idx)
                          }}
                          className={`tactile-press flex min-h-48 flex-col items-center justify-between rounded-xl border-[3px] border-[#111111] p-6 text-center shadow-[6px_6px_0_#111111] ${
                            idx === 0
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#E11D48] text-white'
                          }`}
                        >
                          <span className="rounded border-2 border-[#111111] bg-white px-3 py-0.5 text-xs font-extrabold text-[#111111] uppercase">
                            Option {idx === 0 ? 'A' : 'B'} · Tap to count hands
                          </span>
                          <span className="my-3 text-2xl font-bold sm:text-3xl">
                            {opt}
                          </span>
                          <span className="font-mono-num rounded-md border-2 border-[#111111] bg-[#111111] px-4 py-1 text-xl font-extrabold text-white">
                            {wyrVotes[idx]} hands
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {playPhase === 'revealed' && hook.whyNote && (
                    <p className="rounded-lg border-2 border-[#111111] bg-white px-4 py-3 text-center text-lg font-bold">
                      {hook.whyNote}
                    </p>
                  )}
                </div>
              )}

              {/* GUESS THE LESSON SUSPENSE BEAT */}
              {playPhase === 'guess' && (
                <div className="animate-stamp-slam rounded-2xl border-[4px] border-[#111111] bg-[#2563EB] p-6 text-center text-white shadow-[8px_8px_0_#111111]">
                  <p className="font-mono-num text-sm font-bold tracking-widest text-blue-100 uppercase">
                    All Clues Out — Hands Up!
                  </p>
                  <p className="mt-1 text-4xl font-extrabold tracking-tight uppercase sm:text-6xl">
                    Guess the Lesson!
                  </p>
                </div>
              )}

              {/* REVEAL FINALE CARD + FIRST GUESSER STRIP */}
              {playPhase === 'revealed' && (
                <div className="animate-stamp-slam space-y-4 rounded-2xl border-[4px] border-[#111111] bg-[#111111] p-6 text-center text-white shadow-[8px_8px_0_#2563EB] sm:p-8">
                  <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#60A5FA] bg-[#2563EB] px-4 py-1 text-xs font-extrabold tracking-widest uppercase">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Today’s Lesson Is...
                  </div>
                  <h3 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
                    {hook.lessonTitle}
                  </h3>
                  {hook.revealSubtext && (
                    <p className="mx-auto max-w-2xl text-lg font-medium text-blue-100 sm:text-xl">
                      {hook.revealSubtext}
                    </p>
                  )}

                  {/* First Guesser Strip */}
                  <section
                    aria-label="First Guesser awards"
                    className="mt-4 rounded-xl border-2 border-white/25 bg-white/10 p-4 text-left"
                  >
                    {!activeClass ? (
                      <p className="text-sm font-semibold text-blue-100">
                        Create or select a Class to award First Guesser Points.
                      </p>
                    ) : presentStudents.length === 0 ? (
                      <p className="text-sm font-semibold text-blue-100">
                        No present Students in {activeClass.name} right now.
                      </p>
                    ) : awardedMessage ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-base font-bold text-[#86EFAC]">
                          <Check className="h-5 w-5" aria-hidden="true" />
                          {awardedMessage}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setAwardedMessage(null)
                              setSelectedGuesserId(null)
                            }}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-4 text-sm font-bold text-[#111111]"
                          >
                            Award Another
                          </button>
                          <button
                            type="button"
                            onClick={onClose}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111]"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#60A5FA] uppercase">
                            <Award className="h-4 w-4" aria-hidden="true" />
                            First Guesser ({activeClass.name})
                          </span>
                          <input
                            type="search"
                            aria-label="Filter present Students"
                            value={awardSearch}
                            onChange={(e) => setAwardSearch(e.target.value)}
                            placeholder="Filter student..."
                            className="min-h-11 rounded border border-white/40 bg-[#111111] px-3 text-xs text-white placeholder:text-neutral-400"
                          />
                        </div>

                        <div
                          className="flex flex-wrap gap-2"
                          role="group"
                          aria-label="Present Students"
                        >
                          {filteredAwardStudents.map((st) => {
                            const selected = selectedGuesserId === st.id
                            return (
                              <button
                                key={st.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setSelectedGuesserId(st.id)}
                                className={`flex min-h-11 items-center gap-2 rounded-md border-2 px-3 py-1.5 text-xs font-bold ${
                                  selected
                                    ? 'border-white bg-[#2563EB] text-white'
                                    : 'border-white/30 bg-[#1E293B] text-white hover:border-white'
                                }`}
                              >
                                <DoodleAvatar
                                  avatar={st.avatar}
                                  size={24}
                                  className="rounded-full border border-[#111111]"
                                />
                                <span>{st.name}</span>
                              </button>
                            )
                          })}
                        </div>

                        {selectedGuesserId && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {[
                              { pts: 1, label: 'Good Try +1' },
                              { pts: 2, label: 'First Guesser +2' },
                              { pts: 3, label: 'Brilliant +3' },
                            ].map((opt) => (
                              <button
                                key={opt.pts}
                                type="button"
                                onClick={() => {
                                  const st = presentStudents.find(
                                    (s) => s.id === selectedGuesserId,
                                  )
                                  if (!st) return
                                  onAwardPoints(st.id, opt.pts)
                                  setAwardedMessage(
                                    `Awarded +${opt.pts} Point${opt.pts > 1 ? 's' : ''} to ${st.name}!`,
                                  )
                                }}
                                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#16A34A] px-4 text-xs font-extrabold text-white shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              )}
            </div>
          </div>

          {/* Theater Bottom Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-white px-6 py-3.5">
            <div className="flex items-center gap-1.5" aria-label="Hook progress">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-8 rounded-sm border-2 border-[#111111] ${
                    playPhase !== 'stepping' || i <= stepIdx
                      ? 'bg-[#2563EB]'
                      : 'bg-[#F7F5EE]'
                  }`}
                />
              ))}
              <span
                className={`h-3.5 w-8 rounded-sm border-2 border-[#111111] ${
                  playPhase === 'revealed'
                    ? 'bg-[#16A34A]'
                    : playPhase === 'guess'
                      ? 'bg-[#111111]'
                      : 'bg-[#F7F5EE]'
                }`}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={playPhase === 'stepping' && stepIdx === 0}
                onClick={stepBackPlay}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>

              {playPhase !== 'revealed' && (
                <button
                  ref={advanceButtonRef}
                  type="button"
                  data-theater-advance="true"
                  onClick={advancePlay}
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span>
                    {playPhase === 'guess'
                      ? 'REVEAL LESSON!'
                      : stepIdx < totalSteps - 1
                        ? `Next Step (${stepIdx + 2}/${totalSteps})`
                        : 'Guess the Lesson!'}
                  </span>
                  <kbd className="font-mono-num rounded bg-[#111111] px-1.5 py-0.5 text-[11px] text-[#60A5FA]">
                    Space
                  </kbd>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </NativeDialog>
  )
}
