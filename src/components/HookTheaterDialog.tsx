import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Award,
  Check,
  Eye,
  HelpCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { prefersReducedMotion, shouldIgnoreSpaceShortcut } from '../model/dom'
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
      className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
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

function SnareDrumroll() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center rounded-2xl border-[4px] border-[#111111] bg-[#111111] px-6 py-8 text-center text-white shadow-[8px_8px_0_#2563EB] sm:py-10"
    >
      <svg
        viewBox="0 0 320 205"
        aria-hidden="true"
        className="h-44 w-72 overflow-visible sm:h-52 sm:w-80"
      >
        {/* Expanding impact rings on drumhead */}
        <ellipse
          cx="160"
          cy="104"
          rx="62"
          ry="18"
          fill="none"
          stroke="#60A5FA"
          strokeWidth="4"
          className="animate-drum-impact"
        />
        <ellipse
          cx="160"
          cy="104"
          rx="48"
          ry="13"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          className="animate-drum-impact-delayed"
        />

        {/* Snare drum body */}
        <g className="animate-snare-thump">
          {/* Hard drop shadow ellipse */}
          <ellipse cx="164" cy="176" rx="88" ry="20" fill="#2563EB" opacity="0.45" />

          {/* Bottom metal rim */}
          <ellipse
            cx="160"
            cy="168"
            rx="84"
            ry="22"
            fill="#E2E8F0"
            stroke="#111111"
            strokeWidth="4"
          />

          {/* Cobalt drum shell */}
          <path
            d="M 76 106 L 76 168 A 84 22 0 0 0 244 168 L 244 106 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Center stripe */}
          <path
            d="M 76 132 A 84 20 0 0 0 244 132 L 244 146 A 84 20 0 0 1 76 146 Z"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="3"
          />

          {/* Tension rods & chrome lugs */}
          {[96, 128, 160, 192, 224].map((x) => {
            const yOffset = x === 160 ? 6 : x === 128 || x === 192 ? 4 : 0
            return (
              <g key={x}>
                <line
                  x1={x}
                  y1={116 + yOffset}
                  x2={x}
                  y2={176 + yOffset}
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                />
                <rect
                  x={x - 5}
                  y={131 + yOffset}
                  width="10"
                  height="18"
                  rx="2.5"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="2.5"
                />
              </g>
            )
          })}

          {/* Top metal hoop */}
          <ellipse
            cx="160"
            cy="104"
            rx="86"
            ry="23"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="4"
          />

          {/* Warm paper drumhead */}
          <ellipse
            cx="160"
            cy="103"
            rx="78"
            ry="18"
            fill="#F7F5EE"
            stroke="#111111"
            strokeWidth="3"
          />

          {/* Subtle strike target ring on head */}
          <ellipse
            cx="160"
            cy="103"
            rx="38"
            ry="8.5"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        </g>

        {/* Left drumstick */}
        <g className="animate-drumstick-left">
          <line
            x1="34"
            y1="48"
            x2="146"
            y2="100"
            stroke="#111111"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <line
            x1="34"
            y1="48"
            x2="146"
            y2="100"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="148"
            cy="101"
            r="7"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="3"
          />
        </g>

        {/* Right drumstick */}
        <g className="animate-drumstick-right">
          <line
            x1="286"
            y1="48"
            x2="174"
            y2="100"
            stroke="#111111"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <line
            x1="286"
            y1="48"
            x2="174"
            y2="100"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="172"
            cy="101"
            r="7"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="3"
          />
        </g>
      </svg>

      <p className="mt-2 text-4xl font-extrabold tracking-widest uppercase sm:text-5xl">
        DRUMROLL...
      </p>
      <p className="mt-2 text-sm font-bold tracking-wide text-[#60A5FA] uppercase">
        Get ready for today’s lesson!
      </p>
    </div>
  )
}

interface AwardedEntry {
  id: string
  studentName: string
  amount: number
}

interface HookTheaterDialogProps {
  hook: HookRecord | null
  activeClass: Classroom | null
  muted: boolean
  onClose: () => void
  onAwardPoints: (studentId: string, amount: number) => void
}

type PlayPhase = 'stepping' | 'guess' | 'drumroll' | 'revealed'

export function HookTheaterDialog({
  hook,
  activeClass,
  muted,
  onClose,
  onAwardPoints,
}: HookTheaterDialogProps) {
  const titleId = useId()
  const awardTitleId = useId()
  const awardSearchId = useId()
  const advanceButtonRef = useRef<HTMLButtonElement>(null)
  const awardSearchRef = useRef<HTMLInputElement>(null)
  const drumrollTimerRef = useRef<number | null>(null)
  const pendingFocusAdvanceRef = useRef(false)
  const returnPointRef = useRef<{ phase: 'stepping' | 'guess'; stepIdx: number }>({
    phase: 'stepping',
    stepIdx: 0,
  })

  const [playPhase, setPlayPhase] = useState<PlayPhase>('stepping')
  const [stepIdx, setStepIdx] = useState(0)
  const [burstKey, setBurstKey] = useState(0)
  const [eliminatedTiles, setEliminatedTiles] = useState<number[]>([])
  const [wyrVotes, setWyrVotes] = useState<[number, number]>([0, 0])
  const [showHookOnReveal, setShowHookOnReveal] = useState(false)
  const [awardModalOpen, setAwardModalOpen] = useState(false)
  const [awardSearch, setAwardSearch] = useState('')
  const [roundStartAwardCount, setRoundStartAwardCount] = useState(
    () => activeClass?.pointAwards.length ?? 0,
  )

  const totalSteps = hook ? getHookStepCount(hook) : 1

  const clearDrumrollTimer = useCallback(() => {
    if (drumrollTimerRef.current !== null) {
      window.clearTimeout(drumrollTimerRef.current)
      drumrollTimerRef.current = null
    }
  }, [])

  useEffect(() => clearDrumrollTimer, [clearDrumrollTimer])

  // Reset stage state synchronously when switching Hooks so the previous Hook's phase never flashes
  const hookId = hook?.id ?? null
  const [prevHookId, setPrevHookId] = useState<string | null>(hookId)
  const currentAwardCount = activeClass?.pointAwards.length ?? 0
  if (hookId !== prevHookId) {
    setPrevHookId(hookId)
    if (hookId) {
      setPlayPhase('stepping')
      setStepIdx(0)
      setEliminatedTiles([])
      setWyrVotes([0, 0])
      setShowHookOnReveal(false)
      setAwardModalOpen(false)
      setAwardSearch('')
      setRoundStartAwardCount(currentAwardCount)
    }
  } else if (currentAwardCount < roundStartAwardCount) {
    setRoundStartAwardCount(currentAwardCount)
  }

  useEffect(() => {
    clearDrumrollTimer()
    returnPointRef.current = { phase: 'stepping', stepIdx: 0 }
    if (hookId) {
      advanceButtonRef.current?.focus()
    }
  }, [hookId, clearDrumrollTimer])

  useEffect(() => {
    if (awardModalOpen) {
      awardSearchRef.current?.focus()
    }
  }, [awardModalOpen])

  useEffect(() => {
    if (
      pendingFocusAdvanceRef.current &&
      (playPhase === 'stepping' || playPhase === 'guess')
    ) {
      pendingFocusAdvanceRef.current = false
      advanceButtonRef.current?.focus()
    }
  }, [playPhase, stepIdx])

  const presentStudents = useMemo(() => {
    if (!activeClass) return []
    return activeClass.students.filter(
      (s) => getStudentStatus(activeClass, s.id) !== 'absent',
    )
  }, [activeClass])

  const filteredAwardStudents = useMemo(() => {
    const q = awardSearch.trim().toLowerCase()
    if (!q) return []
    return presentStudents.filter((s) => s.name.toLowerCase().includes(q))
  }, [presentStudents, awardSearch])

  const awardedThisRound = useMemo<AwardedEntry[]>(() => {
    if (!activeClass) return []
    const byId = new Map(activeClass.students.map((s) => [s.id, s.name]))
    return activeClass.pointAwards
      .slice(roundStartAwardCount)
      .map((award, idx) => ({
        id: `${roundStartAwardCount + idx}-${award.at}-${award.studentId}`,
        studentName: byId.get(award.studentId) ?? 'Student',
        amount: award.amount,
      }))
      .reverse()
  }, [activeClass, roundStartAwardCount])

  const finishReveal = useCallback(() => {
    drumrollTimerRef.current = null
    setPlayPhase('revealed')
    setBurstKey((k) => k + 1)
    playHookSound('reveal', muted)
  }, [muted])

  const triggerReveal = useCallback(() => {
    if (!hook || playPhase === 'drumroll' || playPhase === 'revealed') return
    returnPointRef.current = {
      phase: playPhase === 'guess' ? 'guess' : 'stepping',
      stepIdx,
    }
    setShowHookOnReveal(false)
    setAwardModalOpen(false)

    if (prefersReducedMotion()) {
      finishReveal()
      return
    }

    clearDrumrollTimer()
    setPlayPhase('drumroll')
    playHookSound('drumroll', muted)
    drumrollTimerRef.current = window.setTimeout(finishReveal, 1200)
  }, [hook, playPhase, stepIdx, muted, clearDrumrollTimer, finishReveal])

  const advancePlay = useCallback(() => {
    if (!hook || playPhase === 'drumroll' || playPhase === 'revealed') return
    if (playPhase === 'stepping') {
      if (stepIdx < totalSteps - 1) {
        const next = stepIdx + 1
        setStepIdx(next)
        playHookSound('step', muted, next)
      } else {
        setPlayPhase('guess')
        playHookSound('guessBeat', muted)
      }
      return
    }
    triggerReveal()
  }, [hook, playPhase, stepIdx, totalSteps, muted, triggerReveal])

  const stepBackPlay = useCallback(() => {
    if (!hook || playPhase === 'drumroll') return
    if (playPhase === 'revealed') {
      clearDrumrollTimer()
      setShowHookOnReveal(false)
      setAwardModalOpen(false)
      pendingFocusAdvanceRef.current = returnPointRef.current.stepIdx === 0
      setPlayPhase(returnPointRef.current.phase)
      setStepIdx(returnPointRef.current.stepIdx)
      playHookSound('tap', muted)
    } else if (playPhase === 'guess') {
      setPlayPhase('stepping')
      playHookSound('tap', muted)
    } else if (stepIdx > 0) {
      pendingFocusAdvanceRef.current = stepIdx === 1
      setStepIdx((s) => s - 1)
      playHookSound('tap', muted)
    }
  }, [hook, playPhase, stepIdx, muted, clearDrumrollTimer])

  const handleCloseTheater = useCallback(() => {
    clearDrumrollTimer()
    setAwardModalOpen(false)
    onClose()
  }, [clearDrumrollTimer, onClose])

  const handleAward = useCallback(
    (student: Classroom['students'][number], pts: number) => {
      onAwardPoints(student.id, pts)
      setAwardSearch('')
      awardSearchRef.current?.focus()
    },
    [onAwardPoints],
  )

  // Space advances Theater steps when Full-Stage Theater <dialog> is open
  useEffect(() => {
    if (!hook || playPhase === 'drumroll' || playPhase === 'revealed' || awardModalOpen) {
      return
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        shouldIgnoreSpaceShortcut(e, {
          allowSelector: '[data-theater-advance]',
          ignoreDisabledButton: true,
        })
      ) {
        return
      }
      e.preventDefault()
      advancePlay()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hook, playPhase, awardModalOpen, advancePlay])

  // Intercept Esc while nested Award Points modal is open so Theater stays open
  const handleDialogCancel = useCallback(
    (e: Event) => {
      if (awardModalOpen) {
        e.preventDefault()
        setAwardModalOpen(false)
      }
    },
    [awardModalOpen],
  )

  return (
    <NativeDialog
      open={Boolean(hook)}
      onClose={handleCloseTheater}
      onCancel={handleDialogCancel}
      labelledBy={titleId}
      lightDismiss={false}
      className="hook-theater-dialog"
    >
      {hook && (
        <div className="flex h-full w-full flex-col bg-[#F7F5EE] text-[#111111]">
          {/* Theater Top Strip — unchanged across all formats */}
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
                onClick={() => {
                  playHookSound('tap', muted)
                  handleCloseTheater()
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

            {/* STEPPING / GUESS STAGES */}
            {(playPhase === 'stepping' || playPhase === 'guess') && (
              <div className="w-full max-w-4xl space-y-5">
                {hook.format === 'mystery-zoom' && (
                  <div className="mx-auto max-w-3xl space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold uppercase">
                      <span className="font-mono-num rounded border-2 border-[#111111] bg-white px-2.5 py-1">
                        {`ZOOM STEP ${stepIdx + 1} OF ${totalSteps}`}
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
                      revealed={false}
                      heightClass="h-72 sm:h-[420px]"
                    />
                  </div>
                )}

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
                              <span className="font-mono-num text-3xl font-extrabold text-[#111111]">
                                +
                              </span>
                            )}
                          </div>
                        )
                      })}
                      <span className="font-mono-num text-3xl font-extrabold text-[#111111]">
                        =
                      </span>
                      <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#7C3AED] text-4xl font-extrabold text-white shadow-[5px_5px_0_#111111] sm:h-32 sm:w-32 sm:text-5xl">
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

                {hook.format === 'odd-wyr' && (
                  <div className="space-y-4">
                    <h3 className="text-center text-3xl font-bold sm:text-4xl">
                      {hook.prompt}
                    </h3>

                    {hook.subMode === 'odd-one-out' ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {hook.options.map((opt, idx) => {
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
                                isEliminated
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
                  </div>
                )}

                {playPhase === 'guess' && (
                  <div className="animate-stamp-slam rounded-2xl border-[4px] border-[#111111] bg-[#2563EB] p-6 text-center text-white shadow-[8px_8px_0_#111111] motion-reduce:animate-none">
                    <p className="font-mono-num text-sm font-bold tracking-widest text-blue-100 uppercase">
                      All Clues Out — Hands Up!
                    </p>
                    <p className="mt-1 text-4xl font-extrabold tracking-tight uppercase sm:text-6xl">
                      Guess the Lesson!
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* SNARE DRUMROLL BEAT */}
            {playPhase === 'drumroll' && <SnareDrumroll />}

            {/* REVEALED: Variant C Pure Poster OR In-Place Hook Review */}
            {playPhase === 'revealed' && !showHookOnReveal && (
              <div className="animate-stamp-slam mx-auto w-full max-w-4xl px-4 text-center motion-reduce:animate-none">
                <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#2563EB] px-5 py-1.5 text-xs font-extrabold tracking-widest text-white uppercase shadow-[3px_3px_0_#111111]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Today’s Lesson Is...
                </div>
                <h3 className="mt-6 text-5xl font-extrabold tracking-tight text-[#111111] sm:text-7xl">
                  {hook.lessonTitle}
                </h3>
                {hook.revealSubtext && (
                  <p className="mx-auto mt-5 max-w-2xl text-xl font-medium text-neutral-700 sm:text-2xl">
                    {hook.revealSubtext}
                  </p>
                )}
              </div>
            )}

            {playPhase === 'revealed' && showHookOnReveal && (
              <div className="w-full max-w-4xl space-y-4 rounded-2xl border-[3px] border-[#111111] bg-white p-6 shadow-[6px_6px_0_#111111]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111]/15 pb-3">
                  <span className="text-xs font-extrabold tracking-wider text-neutral-600 uppercase">
                    Hook Review · {hook.teaserLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHookOnReveal(false)}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-4 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to Lesson
                  </button>
                </div>

                {hook.format === 'mystery-zoom' && (
                  <div className="mx-auto max-w-2xl space-y-2">
                    <span className="font-mono-num inline-block rounded border-2 border-[#111111] bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold uppercase">
                      1x FULL CLARITY
                    </span>
                    <MysteryZoomCanvas
                      image={hook.image}
                      zoomMode={hook.zoomMode}
                      focalX={hook.focalX}
                      focalY={hook.focalY}
                      stepIndex={totalSteps - 1}
                      totalSteps={totalSteps}
                      revealed={true}
                      heightClass="h-64 sm:h-96"
                    />
                  </div>
                )}

                {hook.format === 'clue-drop' && (
                  <div className="space-y-2.5">
                    {hook.clues.map((clue, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3.5 shadow-[3px_3px_0_#111111]"
                      >
                        <span className="font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-[#0D9488] text-base font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <p className="text-lg font-bold text-[#111111] sm:text-xl">{clue}</p>
                      </div>
                    ))}
                  </div>
                )}

                {hook.format === 'emoji-rebus' && (
                  <div className="space-y-4 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {hook.emojis.map((em, idx) => (
                        <div key={idx} className="flex items-center gap-2.5">
                          <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#F7F5EE] text-5xl shadow-[3px_3px_0_#111111]">
                            <span role="img" aria-label={`Clue emoji ${idx + 1}: ${em}`}>
                              {em}
                            </span>
                          </div>
                          {idx < hook.emojis.length - 1 && (
                            <span className="font-mono-num text-2xl font-extrabold">+</span>
                          )}
                        </div>
                      ))}
                    </div>
                    {hook.hint.trim() && (
                      <div className="mx-auto inline-flex items-center gap-2 rounded-md border-2 border-[#111111] bg-[#F5F3FF] px-4 py-2 text-sm font-bold">
                        <HelpCircle
                          className="h-4 w-4 text-[#7C3AED]"
                          aria-hidden="true"
                        />
                        <span>Hint: {hook.hint}</span>
                      </div>
                    )}
                  </div>
                )}

                {hook.format === 'odd-wyr' && (
                  <div className="space-y-3">
                    <h4 className="text-center text-2xl font-bold">{hook.prompt}</h4>
                    {hook.subMode === 'odd-one-out' ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {hook.options.map((opt, idx) => {
                          const isOdd = hook.oddIndex === idx
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between gap-3 rounded-lg border-2 border-[#111111] p-4 font-bold shadow-[3px_3px_0_#111111] ${
                                isOdd ? 'bg-[#16A34A] text-white' : 'bg-[#F7F5EE]'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-[#111111] text-base font-extrabold text-[#60A5FA]">
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span className="text-lg">{opt}</span>
                              </div>
                              {isOdd && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#16A34A] uppercase">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  Odd One
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {hook.options.slice(0, 2).map((opt, idx) => (
                          <div
                            key={idx}
                            className={`flex flex-col items-center gap-2 rounded-lg border-2 border-[#111111] p-5 text-center text-white shadow-[3px_3px_0_#111111] ${
                              idx === 0 ? 'bg-[#2563EB]' : 'bg-[#E11D48]'
                            }`}
                          >
                            <span className="text-xl font-bold">{opt}</span>
                            <span className="font-mono-num rounded border border-[#111111] bg-[#111111] px-3 py-0.5 text-sm font-extrabold">
                              {wyrVotes[idx]} hands
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {hook.whyNote && (
                      <p className="rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-4 py-3 text-center text-base font-bold">
                        {hook.whyNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Theater Bottom Transport Bar — Variant A pips + Reveal button, Variant C Award Points on Reveal */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-white px-6 py-3.5">
            <div className="flex items-center gap-2" aria-label="Hook progress">
              {Array.from({ length: totalSteps }).map((_, i) => {
                const filled =
                  playPhase === 'revealed' ||
                  playPhase === 'drumroll' ||
                  playPhase === 'guess' ||
                  i <= stepIdx
                return (
                  <span
                    key={i}
                    className={`h-3.5 w-3.5 rounded-full border-2 border-[#111111] ${
                      filled ? 'bg-[#2563EB]' : 'bg-[#EFF6FF]'
                    }`}
                  />
                )
              })}
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#111111] ${
                  playPhase === 'revealed'
                    ? 'bg-[#16A34A] text-white'
                    : playPhase === 'drumroll'
                      ? 'bg-[#60A5FA] text-[#111111]'
                      : 'bg-white text-[#111111]'
                }`}
                title="Lesson reveal"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={(playPhase === 'stepping' && stepIdx === 0) || playPhase === 'drumroll'}
                onClick={stepBackPlay}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>

              {(playPhase === 'stepping' || playPhase === 'guess') && (
                <>
                  {playPhase === 'stepping' && (
                    <button
                      type="button"
                      onClick={triggerReveal}
                      className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-4 text-sm font-extrabold text-[#2563EB] shadow-[2px_2px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Reveal
                    </button>
                  )}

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
                </>
              )}

              {playPhase === 'revealed' && (
                <>
                  <button
                    type="button"
                    aria-expanded={showHookOnReveal}
                    onClick={() => {
                      playHookSound('tap', muted)
                      setShowHookOnReveal((v) => !v)
                    }}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {showHookOnReveal ? 'Back to Lesson' : 'Show Hook'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playHookSound('tap', muted)
                      setAwardModalOpen(true)
                    }}
                    className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <Award className="h-4 w-4" aria-hidden="true" />
                    <span>Award Points</span>
                    {awardedThisRound.length > 0 && (
                      <span className="font-mono-num rounded-full border border-[#111111] bg-[#16A34A] px-2 py-0.5 text-xs font-extrabold text-white">
                        {awardedThisRound.length}
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Fixed-Size Teacher Award Desk Modal */}
          <NativeDialog
            open={playPhase === 'revealed' && awardModalOpen}
            onClose={() => setAwardModalOpen(false)}
            labelledBy={awardTitleId}
            lightDismiss={true}
            className="w-[min(520px,calc(100vw-2rem))]"
          >
            <div className="flex h-[500px] max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#111111] text-white shadow-[8px_8px_0_#2563EB]">
              {/* Modal header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-white/15 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
                  <h3 id={awardTitleId} className="text-lg font-extrabold tracking-tight">
                    Award Points
                  </h3>
                  {activeClass && (
                    <span className="rounded border border-white/25 bg-white/10 px-2 py-0.5 text-xs font-bold text-[#60A5FA]">
                      {activeClass.name}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close Award Points"
                  onClick={() => setAwardModalOpen(false)}
                  className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-white/30 bg-[#1E293B] text-white hover:border-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Search bar */}
              <div className="shrink-0 px-5 pt-4 pb-3">
                <div className="relative">
                  <label htmlFor={awardSearchId} className="sr-only">
                    Search present Students
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-600"
                    aria-hidden="true"
                  />
                  <input
                    id={awardSearchId}
                    ref={awardSearchRef}
                    type="search"
                    value={awardSearch}
                    onChange={(e) => setAwardSearch(e.target.value)}
                    placeholder="Type student name..."
                    className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] pr-3 pl-9 text-sm font-semibold text-[#111111] placeholder:text-neutral-600 focus:border-[#60A5FA]"
                  />
                </div>
              </div>

              {/* Fixed-height scrollable results area */}
              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
                {!activeClass ? (
                  <div className="flex h-full items-center justify-center text-center text-sm font-semibold text-blue-100">
                    Create or select a Class to award Points.
                  </div>
                ) : presentStudents.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-center text-sm font-semibold text-blue-100">
                    No present Students in {activeClass.name} right now.
                  </div>
                ) : !awardSearch.trim() ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm font-semibold text-neutral-300">
                    <Search className="h-7 w-7 text-[#60A5FA]" aria-hidden="true" />
                    <p>Type a Student’s name to search — Roster stays hidden.</p>
                  </div>
                ) : filteredAwardStudents.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-center text-sm font-semibold text-neutral-300">
                    No matching present Student found.
                  </div>
                ) : (
                  <ul className="space-y-2" aria-label="Matching present Students">
                    {filteredAwardStudents.map((st) => (
                      <li
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-white/20 bg-[#1E293B] px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <DoodleAvatar
                            avatar={st.avatar}
                            size={32}
                            className="shrink-0 rounded-full border border-[#111111]"
                          />
                          <span className="truncate text-sm font-bold text-white">
                            {st.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {[1, 2, 3].map((pts) => (
                            <button
                              key={pts}
                              type="button"
                              aria-label={`Award +${pts} to ${st.name}`}
                              onClick={() => handleAward(st, pts)}
                              className="tactile-press font-mono-num min-h-11 min-w-11 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 text-sm font-extrabold text-white shadow-[2px_2px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                            >
                              +{pts}
                            </button>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Footer: awarded this round ledger + Done */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-white/15 bg-white/5 px-5 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
                  {awardedThisRound.length === 0 ? (
                    <span className="text-xs font-semibold text-neutral-400">
                      No awards yet this round
                    </span>
                  ) : (
                    awardedThisRound.map((entry) => (
                      <span
                        key={entry.id}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[#16A34A] bg-[#16A34A]/20 px-2 py-0.5 text-xs font-bold text-[#86EFAC]"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {entry.studentName} +{entry.amount}
                      </span>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setAwardModalOpen(false)}
                  className="tactile-press min-h-11 shrink-0 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111]"
                >
                  Done
                </button>
              </div>
            </div>
          </NativeDialog>
        </div>
      )}
    </NativeDialog>
  )
}
