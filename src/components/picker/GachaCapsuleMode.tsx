import { useEffect, useRef, useState } from 'react'
import { clampSuspenseDuration } from '../../model/picker'
import { playPickerSound } from '../../model/pickerSound'
import { DoodleAvatar } from '../DoodleAvatar'
import { firstName, type PickerModeStageProps } from './types'

const CAPSULE_COLORS = [
  '#2563EB', // Cobalt
  '#E11D48', // Rose
  '#16A34A', // Emerald
  '#7C3AED', // Violet
  '#EA580C', // Orange
  '#0D9488', // Teal
]

const DOME_CAPSULES = [
  { x: 14, y: 58, color: '#2563EB', rot: -18 },
  { x: 35, y: 63, color: '#E11D48', rot: 22 },
  { x: 56, y: 60, color: '#16A34A', rot: -12 },
  { x: 76, y: 56, color: '#7C3AED', rot: 14 },
  { x: 24, y: 34, color: '#EA580C', rot: 30 },
  { x: 48, y: 36, color: '#0D9488', rot: -26 },
  { x: 70, y: 32, color: '#2563EB', rot: 10 },
  { x: 38, y: 16, color: '#E11D48', rot: -8 },
  { x: 60, y: 18, color: '#7C3AED', rot: 25 },
]

const BURST_RAYS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]

type GachaStage = 'idle' | 'tumbling' | 'chute' | 'shaking' | 'open'

function getCapsuleColor(studentId: string): string {
  const hash = studentId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return CAPSULE_COLORS[hash % CAPSULE_COLORS.length]
}

/**
 * Gacha capsule dispenser with tumbling dome capsules, chute drop, shake, and burst reveal.
 */
export function GachaCapsuleMode({
  eligible,
  winner,
  phase,
  muted,
  reducedMotion,
  suspenseDurationSec,
  onTrigger,
  onRevealComplete,
}: PickerModeStageProps) {
  const [stage, setStage] = useState<GachaStage>('idle')
  const [crankAngle, setCrankAngle] = useState(0)
  const [crankSpinMs, setCrankSpinMs] = useState(700)
  const [capsuleColor, setCapsuleColor] = useState('#2563EB')
  const [tumbleTick, setTumbleTick] = useState(0)
  const [chuteProgress, setChuteProgress] = useState(0)
  const [shakeTick, setShakeTick] = useState(0)

  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const onRevealCompleteRef = useRef(onRevealComplete)
  onRevealCompleteRef.current = onRevealComplete
  const suspenseDurationSecRef = useRef(suspenseDurationSec)
  suspenseDurationSecRef.current = suspenseDurationSec

  useEffect(() => {
    if (phase === 'idle') {
      setStage('idle')
      setTumbleTick(0)
      setChuteProgress(0)
      setShakeTick(0)
      return
    }
    if (phase !== 'running' || !winner) return

    completedRef.current = false
    setCapsuleColor(getCapsuleColor(winner.id))

    if (reducedMotion) {
      setCrankSpinMs(0)
      setCrankAngle((a) => a + 360)
      setStage('open')
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playPickerSound('reveal', mutedRef.current)
          onRevealCompleteRef.current()
        }
      }, 20)
      return () => window.clearTimeout(t)
    }

    const targetMs = clampSuspenseDuration(suspenseDurationSecRef.current) * 1000
    const tumbleMs = Math.round(targetMs * 0.44)
    const chuteMs = Math.round(targetMs * 0.24)
    const shakeMs = Math.round(targetMs * 0.18)
    const chuteAt = tumbleMs
    const shakeAt = tumbleMs + chuteMs
    const openAt = tumbleMs + chuteMs + shakeMs
    const turns = Math.max(1, Math.round(targetMs / 2000))

    setStage('tumbling')
    setTumbleTick(0)
    setChuteProgress(0)
    setShakeTick(0)
    setCrankSpinMs(tumbleMs)
    setCrankAngle((a) => a + 360 * turns)
    playPickerSound('crank', mutedRef.current)

    let tumbleCount = 0
    let chuteInterval: number | null = null
    let shakeInterval: number | null = null

    const tumbleInterval = window.setInterval(() => {
      tumbleCount += 1
      setTumbleTick(tumbleCount)
      if (tumbleCount % 4 === 0) {
        playPickerSound('tick', mutedRef.current, tumbleCount % 4)
      }
    }, 75)

    const chuteTimer = window.setTimeout(() => {
      window.clearInterval(tumbleInterval)
      setStage('chute')
      setChuteProgress(12)
      playPickerSound('clunk', mutedRef.current, 1)

      const stepMs = Math.max(30, Math.round(chuteMs / 8))
      let step = 1
      chuteInterval = window.setInterval(() => {
        step += 1
        setChuteProgress(Math.min(100, Math.round((step / 8) * 100)))
      }, stepMs)
    }, chuteAt)

    const shakeTimer = window.setTimeout(() => {
      if (chuteInterval !== null) window.clearInterval(chuteInterval)
      setChuteProgress(100)
      setStage('shaking')
      setShakeTick(1)
      playPickerSound('tick', mutedRef.current, 4)

      let shakeCount = 1
      shakeInterval = window.setInterval(() => {
        shakeCount += 1
        setShakeTick(shakeCount)
        if (shakeCount % 2 === 0) {
          playPickerSound('tick', mutedRef.current, 5)
        }
      }, 65)
    }, shakeAt)

    const openTimer = window.setTimeout(() => {
      if (shakeInterval !== null) window.clearInterval(shakeInterval)
      setStage('open')
      playPickerSound('flip', mutedRef.current)
    }, openAt)

    const doneTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true
        playPickerSound('reveal', mutedRef.current)
        onRevealCompleteRef.current()
      }
    }, targetMs)

    return () => {
      window.clearInterval(tumbleInterval)
      if (chuteInterval !== null) window.clearInterval(chuteInterval)
      if (shakeInterval !== null) window.clearInterval(shakeInterval)
      window.clearTimeout(chuteTimer)
      window.clearTimeout(shakeTimer)
      window.clearTimeout(openTimer)
      window.clearTimeout(doneTimer)
    }
  }, [phase, winner, reducedMotion])

  const isRunning = phase === 'running'
  const showOpen = stage === 'open' || (phase === 'revealed' && winner !== null)
  const clampedSec = clampSuspenseDuration(suspenseDurationSec)

  const shakeOffsetX = stage === 'shaking' ? (shakeTick % 2 === 0 ? -7 : 7) : 0
  const shakeRotate = stage === 'shaking' ? (shakeTick % 2 === 0 ? -10 : 10) : 0

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="grid w-full max-w-[780px] grid-cols-1 items-center gap-6 md:grid-cols-[320px_1fr]">
        {/* Dispenser Machine */}
        <div className="mx-auto flex w-full max-w-[320px] flex-col items-center">
          {/* Clear Glass Dome — decorative capsules only, never Student avatars */}
          <div
            data-gacha-dome="true"
            className="relative h-48 w-64 overflow-hidden rounded-t-[56px] border-[4px] border-b-0 border-[#111111] bg-[#EFF6FF] shadow-[6px_0_0_#111111]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-4 z-10 h-28 w-4 rounded-full bg-white/80"
            />
            {DOME_CAPSULES.map((cap, idx) => {
              const angle = tumbleTick * 0.65 + idx * 0.9
              const offsetX =
                stage === 'tumbling' ? Math.round(Math.sin(angle) * 22) : 0
              const offsetY =
                stage === 'tumbling'
                  ? Math.round(Math.cos(angle * 1.3 + idx) * 18 - 10)
                  : 0
              const spinRot =
                stage === 'tumbling'
                  ? (idx % 2 === 0 ? 1 : -1) * ((tumbleTick * 40) % 360)
                  : 0
              return (
                <div
                  key={idx}
                  data-gacha-dome-capsule="true"
                  aria-hidden="true"
                  className="absolute h-11 w-11 overflow-hidden rounded-full border-[3px] border-[#111111] bg-white transition-transform duration-100 ease-linear"
                  style={{
                    left: `${cap.x}%`,
                    top: `${cap.y}%`,
                    transform: `translate(${offsetX}px, ${offsetY}px) rotate(${cap.rot + spinRot}deg)`,
                  }}
                >
                  <div
                    className="h-1/2 w-full border-b-[3px] border-[#111111]"
                    style={{ backgroundColor: cap.color }}
                  />
                </div>
              )
            })}
          </div>

          {/* Machine Body with Coin Crank & Visible Dispense Chute */}
          <div className="flex w-72 flex-col items-center rounded-2xl border-[4px] border-[#111111] bg-[#E11D48] p-4 shadow-[8px_8px_0_#111111]">
            <div className="mb-3 flex w-full items-center justify-between rounded-lg border-[3px] border-[#111111] bg-[#111111] px-3 py-1 text-white">
              <span className="font-mono-num text-xs font-extrabold tracking-widest uppercase">
                ZING-PON GACHA
              </span>
              <span className="rounded bg-[#2563EB] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
                {clampedSec}s
              </span>
            </div>

            <button
              type="button"
              data-picker-trigger="true"
              onClick={onTrigger}
              disabled={isRunning || eligible.length === 0}
              aria-label="Turn gacha crank"
              className="group relative flex h-24 w-24 min-h-11 min-w-11 items-center justify-center rounded-full border-[4px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] disabled:opacity-70"
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#111111] bg-[#F7F5EE] transition-transform ease-in-out"
                style={{
                  transform: `rotate(${crankAngle}deg)`,
                  transitionDuration: reducedMotion ? '0ms' : `${crankSpinMs}ms`,
                }}
              >
                <div className="h-4 w-14 rounded-full border-[3px] border-[#111111] bg-[#2563EB]" />
              </div>
            </button>

            <span className="mt-2 font-mono-num text-xs font-extrabold text-white uppercase">
              {isRunning ? 'Dispensing…' : 'Click Crank or Space'}
            </span>

            {/* Physical Dispense Chute Track */}
            <div
              data-gacha-chute="true"
              className="mt-3 flex w-44 flex-col items-center gap-1.5 rounded-xl border-[3px] border-[#111111] bg-[#111111] p-2"
            >
              <div className="relative flex h-14 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-[#111111] bg-[#EFF6FF]">
                <span
                  aria-hidden="true"
                  className="font-mono-num text-[10px] font-extrabold tracking-widest text-[#2563EB]/50 uppercase"
                >
                  ▼ CHUTE ▼
                </span>
                {stage === 'chute' && (
                  <div
                    data-gacha-chute-capsule="true"
                    aria-hidden="true"
                    className="absolute left-1/2 h-9 w-9 -translate-x-1/2 overflow-hidden rounded-full border-[3px] border-[#111111] bg-white shadow-[2px_2px_0_#111111] transition-[top] duration-75 ease-linear"
                    style={{ top: `${Math.round((chuteProgress / 100) * 38)}%` }}
                  >
                    <div
                      className="h-1/2 w-full border-b-[2px] border-[#111111]"
                      style={{ backgroundColor: capsuleColor }}
                    />
                  </div>
                )}
              </div>
              <span className="font-mono-num text-[11px] font-bold text-[#60A5FA] uppercase">
                {stage === 'tumbling'
                  ? '● TUMBLING'
                  : stage === 'chute'
                    ? '● CHUTE DROP'
                    : stage === 'shaking'
                      ? '● CRACKING'
                      : showOpen
                        ? '● OPENED!'
                        : 'DISPENSE CHUTE'}
              </span>
            </div>
          </div>
        </div>

        {/* Reveal Tray */}
        <div className="relative flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-2xl border-[4px] border-[#111111] bg-white p-6 text-center shadow-[8px_8px_0_#111111]">
          {stage === 'idle' && phase === 'idle' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-28 w-28 flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white shadow-[5px_5px_0_#2563EB]">
                <div className="h-1/2 w-full border-b-[4px] border-[#111111] bg-[#2563EB]" />
                <div className="flex h-1/2 items-center justify-center font-mono-num text-2xl font-extrabold text-[#111111]">
                  ?
                </div>
              </div>
              <p className="text-xl font-extrabold text-[#111111]">
                Turn the crank to pop a capsule!
              </p>
              <button
                type="button"
                data-picker-trigger="true"
                onClick={onTrigger}
                disabled={eligible.length === 0}
                className="tactile-press mt-1 inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                Turn Crank
              </button>
              <span className="font-mono-num text-xs font-bold text-neutral-600">
                Or press{' '}
                <kbd className="rounded border border-[#111111] bg-[#F7F5EE] px-1.5 py-0.5 text-[#111111]">
                  Space
                </kbd>
              </span>
            </div>
          )}

          {stage === 'tumbling' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-dashed border-[#111111] bg-[#EFF6FF]">
                <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-[#111111] border-t-[#2563EB] bg-white" />
              </div>
              <p className="font-mono-num text-lg font-extrabold text-[#2563EB] uppercase">
                Tumbling capsules…
              </p>
            </div>
          )}

          {stage === 'chute' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-36 w-36 items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#EFF6FF]">
                <div
                  className="flex h-24 w-24 flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] transition-transform duration-75 ease-out"
                  style={{
                    transform: `translateY(${Math.round((1 - chuteProgress / 100) * -44)}px) scale(${0.86 + (chuteProgress / 100) * 0.14})`,
                  }}
                >
                  <div
                    className="h-1/2 w-full border-b-[4px] border-[#111111]"
                    style={{ backgroundColor: capsuleColor }}
                  />
                  <div className="flex h-1/2 items-center justify-center font-mono-num text-2xl font-extrabold text-[#111111]">
                    ↓
                  </div>
                </div>
              </div>
              <p className="font-mono-num text-lg font-extrabold text-[#2563EB] uppercase">
                Dropping down chute…
              </p>
            </div>
          )}

          {stage === 'shaking' && (
            <div className="flex flex-col items-center gap-3">
              <div
                className="relative flex h-32 w-32 flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white shadow-[6px_6px_0_#2563EB] transition-transform duration-75"
                style={{
                  transform: `translateX(${shakeOffsetX}px) rotate(${shakeRotate}deg)`,
                }}
              >
                <div
                  className="h-1/2 w-full border-b-[4px] border-[#111111]"
                  style={{ backgroundColor: capsuleColor }}
                />
                <div className="flex h-1/2 items-center justify-center font-mono-num text-3xl font-extrabold text-[#111111]">
                  !
                </div>
                {/* Crack zig-zag across capsule seam */}
                <svg
                  viewBox="0 0 120 32"
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-0 w-full -translate-y-1/2"
                >
                  <polyline
                    points="12,16 32,6 48,24 64,8 82,25 108,14"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="font-mono-num text-lg font-extrabold text-[#111111] uppercase">
                Cracking open…
              </p>
            </div>
          )}

          {showOpen && winner && (
            <div className="animate-winner-pop relative flex flex-col items-center">
              {/* Electric Cobalt Neo-Brutalist Burst */}
              <svg
                data-gacha-burst="true"
                aria-hidden="true"
                viewBox="0 0 240 240"
                className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2"
              >
                {BURST_RAYS.map((deg, idx) => (
                  <rect
                    key={deg}
                    x="116"
                    y="10"
                    width="8"
                    height={idx % 2 === 0 ? '26' : '18'}
                    rx="3"
                    fill={
                      idx % 3 === 0
                        ? '#2563EB'
                        : idx % 3 === 1
                          ? '#60A5FA'
                          : capsuleColor
                    }
                    stroke="#111111"
                    strokeWidth="2"
                    transform={`rotate(${deg} 120 120)`}
                  />
                ))}
              </svg>

              <div
                aria-hidden="true"
                className="relative z-10 h-10 w-36 -translate-y-1 -rotate-12 rounded-t-full border-[4px] border-[#111111] shadow-[3px_3px_0_#111111]"
                style={{ backgroundColor: capsuleColor }}
              />
              <div className="relative z-10 my-2 flex flex-col items-center">
                <div className="overflow-hidden rounded-full border-[4px] border-[#111111] bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]">
                  <DoodleAvatar
                    avatar={winner.avatar}
                    size={96}
                    bg="#EFF6FF"
                    accent={capsuleColor}
                  />
                </div>
                <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
                  {firstName(winner)}
                </div>
                <span className="font-mono-num text-xs font-bold text-neutral-600 uppercase">
                  {winner.name}
                </span>
                <span className="mt-1 rounded border-2 border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#2563EB] uppercase">
                  Capsule Opened!
                </span>
              </div>
              <div
                aria-hidden="true"
                className="relative z-10 h-8 w-36 translate-y-1 rotate-6 rounded-b-full border-[4px] border-[#111111] bg-[#F7F5EE] shadow-[3px_3px_0_#111111]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
