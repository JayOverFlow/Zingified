import { useEffect, useRef, useState } from 'react'
import { DoodleAvatar } from '../DoodleAvatar'
import { playSound } from '../sound'
import { firstName, type SkinStageProps } from './types'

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
  { x: 38, y: 14, color: '#E11D48', rot: -8 },
  { x: 60, y: 16, color: '#7C3AED', rot: 25 },
]

type GachaStage = 'idle' | 'cranking' | 'dropping' | 'open'

// Skin 4: Gacha Capsule — Neo-brutalist capsule dispenser: crank dial turns, capsules tumble,
// a colored capsule drops into the tray and pops open into two halves revealing the Student!
export function GachaCapsuleSkin({
  eligible,
  winner,
  phase,
  muted,
  instant,
  onTrigger,
  onRevealComplete,
}: SkinStageProps) {
  const [stage, setStage] = useState<GachaStage>('idle')
  const [crankAngle, setCrankAngle] = useState(0)
  const [capsuleColor, setCapsuleColor] = useState('#E11D48')
  const [shakeTick, setShakeTick] = useState(0)
  const completedRef = useRef(false)

  useEffect(() => {
    if (phase === 'idle') {
      setStage('idle')
      return
    }
    if (phase !== 'running' || !winner) return

    completedRef.current = false
    const color =
      CAPSULE_COLORS[
        winner.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
          CAPSULE_COLORS.length
      ]
    setCapsuleColor(color)

    if (instant) {
      setCrankAngle((a) => a + 360)
      setStage('open')
      const t = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          playSound('reveal', muted)
          onRevealComplete()
        }
      }, 220)
      return () => window.clearTimeout(t)
    }

    setStage('cranking')
    setCrankAngle((a) => a + 360)
    playSound('crank', muted)

    const rattle = window.setInterval(() => {
      setShakeTick((t) => t + 1)
    }, 110)

    const dropTimer = window.setTimeout(() => {
      window.clearInterval(rattle)
      setStage('dropping')
      playSound('clunk', muted, 2)
    }, 1050)

    const openTimer = window.setTimeout(() => {
      setStage('open')
      playSound('flip', muted)
    }, 1850)

    const doneTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true
        playSound('reveal', muted)
        onRevealComplete()
      }
    }, 2400)

    return () => {
      window.clearInterval(rattle)
      window.clearTimeout(dropTimer)
      window.clearTimeout(openTimer)
      window.clearTimeout(doneTimer)
    }
  }, [phase, winner, muted, instant, onRevealComplete])

  const isRunning = phase === 'running'
  const showOpen = stage === 'open' || (phase === 'revealed' && winner !== null)

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="grid w-full max-w-[780px] grid-cols-1 items-center gap-6 md:grid-cols-[320px_1fr]">
        {/* Dispenser Machine */}
        <div className="mx-auto flex w-full max-w-[320px] flex-col items-center">
          {/* Clear Glass Dome */}
          <div className="relative h-48 w-64 overflow-hidden rounded-t-[48px] border-[4px] border-b-0 border-[#111111] bg-[#EFF6FF] shadow-[6px_0_0_#111111]">
            {/* Glass glare stripe */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-4 z-10 h-28 w-4 rounded-full bg-white/75"
            />
            {DOME_CAPSULES.map((cap, idx) => {
              const offsetY =
                stage === 'cranking'
                  ? ((shakeTick + idx) % 2 === 0 ? -10 : 6)
                  : 0
              const offsetX =
                stage === 'cranking'
                  ? ((shakeTick + idx) % 3 === 0 ? 5 : -5)
                  : 0
              return (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="absolute h-12 w-12 overflow-hidden rounded-full border-[3px] border-[#111111] bg-white transition-transform duration-100"
                  style={{
                    left: `${cap.x}%`,
                    top: `${cap.y}%`,
                    transform: `translate(${offsetX}px, ${offsetY}px) rotate(${cap.rot}deg)`,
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

          {/* Machine Body with Coin Crank */}
          <div className="flex w-72 flex-col items-center rounded-2xl border-[4px] border-[#111111] bg-[#E11D48] p-4 shadow-[8px_8px_0_#111111]">
            <div className="mb-3 w-full rounded-lg border-[3px] border-[#111111] bg-[#111111] py-1 text-center font-mono-num text-xs font-extrabold tracking-widest text-white uppercase">
              ZING-PON CAPSULE
            </div>

            {/* Interactive Turn Crank */}
            <button
              type="button"
              onClick={onTrigger}
              disabled={isRunning || eligible.length === 0}
              aria-label="Turn gacha crank"
              className="group relative flex h-24 w-24 items-center justify-center rounded-full border-[4px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] disabled:opacity-70"
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#111111] bg-[#F7F5EE] transition-transform duration-700 ease-in-out"
                style={{ transform: `rotate(${crankAngle}deg)` }}
              >
                <div className="h-4 w-14 rounded-full border-[3px] border-[#111111] bg-[#2563EB]" />
              </div>
            </button>

            <span className="mt-2 font-mono-num text-xs font-extrabold text-white uppercase">
              {isRunning ? 'Dispensing…' : 'Click Crank or Space'}
            </span>

            {/* Bottom Chute */}
            <div className="mt-3 flex h-12 w-36 items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#111111] font-mono-num text-xs font-bold text-[#60A5FA]">
              {stage === 'dropping' ? '● DROPPING!' : 'DISPENSE CHUTE'}
            </div>
          </div>
        </div>

        {/* Capsule Hatch / Reveal Pad */}
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border-[4px] border-[#111111] bg-white p-6 text-center shadow-[8px_8px_0_#111111]">
          {stage === 'idle' && phase === 'idle' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-28 w-28 flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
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
                onClick={onTrigger}
                disabled={eligible.length === 0}
                className="tactile-press mt-1 inline-flex min-h-12 items-center rounded-lg border-[3px] border-[#111111] bg-[#E11D48] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#BE123C] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                Turn Crank (Space)
              </button>
            </div>
          )}

          {stage === 'cranking' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-24 w-24 animate-bounce flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white">
                <div
                  className="h-1/2 w-full border-b-[4px] border-[#111111]"
                  style={{ backgroundColor: capsuleColor }}
                />
              </div>
              <p className="font-mono-num text-lg font-extrabold text-[#2563EB] uppercase">
                Mixing capsules…
              </p>
            </div>
          )}

          {stage === 'dropping' && (
            <div className="animate-winner-pop flex flex-col items-center gap-3">
              <div className="flex h-32 w-32 flex-col overflow-hidden rounded-full border-[4px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]">
                <div
                  className="h-1/2 w-full border-b-[4px] border-[#111111]"
                  style={{ backgroundColor: capsuleColor }}
                />
                <div className="flex h-1/2 items-center justify-center font-mono-num text-3xl font-extrabold">
                  !
                </div>
              </div>
              <p className="font-mono-num text-lg font-extrabold text-[#111111] uppercase">
                Popping open…
              </p>
            </div>
          )}

          {showOpen && winner && (
            <div className="animate-winner-pop flex flex-col items-center">
              {/* Top cracked capsule shell */}
              <div
                aria-hidden="true"
                className="h-10 w-36 -rotate-6 rounded-t-full border-[4px] border-[#111111]"
                style={{ backgroundColor: capsuleColor }}
              />
              {/* Popped-out Student */}
              <div className="my-2 flex flex-col items-center">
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
                <span className="font-mono-num text-xs font-bold text-neutral-500 uppercase">
                  {winner.name}
                </span>
              </div>
              {/* Bottom cracked capsule shell */}
              <div
                aria-hidden="true"
                className="h-8 w-36 rotate-3 rounded-b-full border-[4px] border-[#111111] bg-[#F7F5EE]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
