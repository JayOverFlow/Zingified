import { useId } from 'react'
import {
  Anchor,
  FastForward,
  Lock,
  Minus,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react'
import { TEAM_PALETTES } from '../../model/groups'
import {
  MAX_SUSPENSE_DURATION_SEC,
  MIN_SUSPENSE_DURATION_SEC,
  SUSPENSE_DURATION_PRESETS,
} from '../../model/picker'
import type { GroupRevealModeId, GroupTeam, Student } from '../../model/types'
import { DoodleAvatar } from '../DoodleAvatar'

export interface GroupDealAnimationState {
  mode: GroupRevealModeId
  phase: 'running' | 'celebrating'
  total: number
  step: number
  revealedIds: string[]
  lockedIds: string[]
  callout: string
  dealOrder?: { studentId: string; teamIndex: number }[]
}

export function GroupModeThumb({ mode }: { mode: GroupRevealModeId }) {
  switch (mode) {
    case 'card-deal':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="22"
            y="22"
            width="42"
            height="58"
            rx="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(-11 43 51)"
          />
          <rect
            x="116"
            y="22"
            width="42"
            height="58"
            rx="7"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(11 137 51)"
          />
          <rect
            x="66"
            y="14"
            width="48"
            height="68"
            rx="8"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="4"
          />
          <circle
            cx="90"
            cy="40"
            r="10"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="76"
            y="56"
            width="28"
            height="7"
            rx="3"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="2"
          />
          <path
            d="M18 86 H162"
            stroke="#111111"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
        </svg>
      )
    case 'boat-sinking':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="160"
            height="80"
            rx="10"
            fill="#EFF6FF"
            stroke="#111111"
            strokeWidth="3.5"
          />
          <path
            d="M24 58 H78 L70 72 H32 Z"
            fill="#0D9488"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M102 58 H156 L148 72 H110 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle
            cx="42"
            cy="48"
            r="7"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="60"
            cy="48"
            r="7"
            fill="#60A5FA"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="120"
            cy="48"
            r="7"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="138"
            cy="48"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <path
            d="M12 72 Q 30 62, 48 72 T 84 72 T 120 72 T 156 72 L168 72 L168 88 L12 88 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
          />
          <rect x="52" y="18" width="76" height="16" rx="4" fill="#111111" />
          <text
            x="90"
            y="29"
            textAnchor="middle"
            fontSize="9"
            fontWeight="800"
            fill="#60A5FA"
          >
            ALL ABOARD!
          </text>
        </svg>
      )
    case 'plinko-drop':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="20"
            y="8"
            width="140"
            height="84"
            rx="10"
            fill="#F5F3FF"
            stroke="#111111"
            strokeWidth="3.5"
          />
          {[
            [52, 26],
            [76, 26],
            [100, 26],
            [124, 26],
            [40, 42],
            [64, 42],
            [88, 42],
            [112, 42],
            [136, 42],
            [52, 58],
            [76, 58],
            [100, 58],
            [124, 58],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#111111" />
          ))}
          <circle
            cx="88"
            cy="20"
            r="7"
            fill="#E11D48"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="64"
            cy="50"
            r="7"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="112"
            cy="50"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="26"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="71"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="116"
            y="70"
            width="38"
            height="16"
            rx="3"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
        </svg>
      )
  }
}

export function AnimationDurationControl({
  seconds,
  onChange,
}: {
  seconds: number
  onChange: (nextSec: number) => void
}) {
  const sliderId = useId()
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#111111] uppercase">
          <Timer className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          Animation Duration
        </span>
        <span className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
          {seconds}s
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUSPENSE_DURATION_PRESETS.map((preset) => {
          const active = seconds === preset.seconds
          return (
            <button
              key={preset.seconds}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(preset.seconds)}
              className={`tactile-press inline-flex min-h-11 items-center justify-center rounded-md border-2 border-[#111111] px-2.5 font-mono-num text-xs font-extrabold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                active
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              {preset.label} {preset.seconds}s
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease animation duration"
          disabled={seconds <= MIN_SUSPENSE_DURATION_SEC}
          onClick={() => onChange(seconds - 1)}
          className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>

        <label htmlFor={sliderId} className="sr-only">
          Animation Duration (seconds)
        </label>
        <input
          id={sliderId}
          type="range"
          min={MIN_SUSPENSE_DURATION_SEC}
          max={MAX_SUSPENSE_DURATION_SEC}
          step={1}
          value={seconds}
          onChange={(e) => onChange(Number(e.target.value))}
          className="min-h-11 flex-1 cursor-pointer accent-[#2563EB]"
        />

        <button
          type="button"
          aria-label="Increase animation duration"
          disabled={seconds >= MAX_SUSPENSE_DURATION_SEC}
          onClick={() => onChange(seconds + 1)}
          className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/**
 * Lightweight placeholder reveal stages for Boat Is Sinking and Plinko Drop
 * (until dedicated tickets #55 and #57 land), plus compact Card Deal progress bar.
 */
export function GroupRevealPreview({
  anim,
  teams,
  eligible,
  studentById,
  durationSec,
  projectorFocus,
  onSkip,
}: {
  anim: GroupDealAnimationState
  teams: GroupTeam[]
  eligible: Student[]
  studentById: Map<string, Student>
  durationSec: number
  projectorFocus: boolean
  onSkip: () => void
}) {
  const revealedSet = new Set(anim.revealedIds)
  const lockedSet = new Set(anim.lockedIds)
  const unrevealed = eligible.filter((s) => !revealedSet.has(s.id))

  if (anim.mode === 'card-deal') {
    const pct = anim.total > 0 ? Math.round((anim.step / anim.total) * 100) : 100
    return (
      <section
        aria-label="Card Deal animation progress"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-5 py-3.5 text-white shadow-[4px_4px_0_#2563EB]"
      >
        <div className="flex items-center gap-3">
          <span className="rounded border-2 border-[#60A5FA] bg-[#2563EB] px-2.5 py-0.5 font-mono-num text-xs font-extrabold uppercase">
            Card Deal · {durationSec}s
          </span>
          <span className="text-base font-extrabold">
            {anim.phase === 'celebrating'
              ? 'DECK DEALT!'
              : `Dealing ${anim.step} / ${anim.total} Students (${pct}%)`}
          </span>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-white bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <FastForward className="h-4 w-4" aria-hidden="true" />
          {anim.phase === 'celebrating' ? 'Show Teams Now' : 'Skip'}
        </button>
      </section>
    )
  }

  if (anim.mode === 'boat-sinking') {
    return (
      <section
        aria-label="The Boat Is Sinking stage"
        className="overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#EFF6FF] shadow-[6px_6px_0_#111111]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Anchor className="h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-mono-num text-xs font-extrabold tracking-wider text-[#DBEAFE] uppercase">
                The Boat Is Sinking · {durationSec}s
              </div>
              <h3
                className={
                  projectorFocus
                    ? 'text-3xl font-extrabold uppercase'
                    : 'text-xl font-extrabold uppercase'
                }
              >
                {anim.phase === 'celebrating' ? 'ALL ABOARD!' : anim.callout}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <FastForward className="h-4 w-4" aria-hidden="true" />
            {anim.phase === 'celebrating' ? 'Show Teams Now' : 'Skip'}
          </button>
        </div>

        <div className="border-b-[3px] border-[#111111] bg-[#DBEAFE] px-5 py-4">
          <div className="mb-2 flex items-center justify-between font-mono-num text-xs font-extrabold text-[#1E3A8A] uppercase">
            <span>Open Waves ({unrevealed.length} scrambling)</span>
            <span>
              {anim.revealedIds.length} / {eligible.length} aboard
            </span>
          </div>
          {unrevealed.length === 0 ? (
            <div className="flex min-h-16 items-center justify-center rounded-xl border-2 border-dashed border-[#2563EB] bg-white/80 font-mono-num text-base font-extrabold text-[#16A34A] uppercase">
              Everyone made it aboard! Zero eliminations.
            </div>
          ) : (
            <div className="flex min-h-16 flex-wrap items-center gap-2">
              {unrevealed.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-white px-3 py-1.5 text-sm font-bold shadow-[2px_2px_0_#111111]"
                >
                  <DoodleAvatar avatar={s.avatar} size={26} />
                  <span>{s.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {teams.map((team) => {
            const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
            const aboard = team.memberIds.filter((id) => revealedSet.has(id))
            return (
              <div
                key={team.id}
                className="flex flex-col rounded-t-xl rounded-b-3xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
              >
                <div
                  className="flex items-center justify-between rounded-t-[9px] border-b-[3px] border-[#111111] px-3 py-2 text-xs font-extrabold uppercase"
                  style={{ backgroundColor: palette.bg, color: palette.ink }}
                >
                  <span className="truncate">{team.name}</span>
                  <span className="font-mono-num">
                    {aboard.length}/{team.memberIds.length}
                  </span>
                </div>
                <div className="flex min-h-20 flex-wrap content-start gap-1.5 p-2.5">
                  {aboard.map((sid) => {
                    const st = studentById.get(sid)
                    if (!st) return null
                    const isLocked = lockedSet.has(sid)
                    return (
                      <span
                        key={sid}
                        className="animate-card-land inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold"
                      >
                        <DoodleAvatar avatar={st.avatar} size={20} />
                        <span>{st.name}</span>
                        {isLocked && (
                          <Lock
                            className="h-3 w-3 text-[#2563EB]"
                            aria-label="Locked"
                          />
                        )}
                      </span>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    )
  }

  const currentDropping = unrevealed.slice(0, 2)
  return (
    <section
      aria-label="Plinko Drop stage"
      className="overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#F5F3FF] shadow-[6px_6px_0_#111111]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#111111] px-5 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-6 w-6 text-[#60A5FA]" aria-hidden="true" />
          <div>
            <div className="font-mono-num text-xs font-extrabold tracking-wider text-[#60A5FA] uppercase">
              Plinko Drop · {durationSec}s
            </div>
            <h3
              className={
                projectorFocus
                  ? 'text-3xl font-extrabold uppercase'
                  : 'text-xl font-extrabold uppercase'
              }
            >
              {anim.phase === 'celebrating'
                ? 'TEAMS LOCKED!'
                : `DROPPING WAVE · ${anim.step}/${anim.total}`}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <FastForward className="h-4 w-4" aria-hidden="true" />
          {anim.phase === 'celebrating' ? 'Show Teams Now' : 'Skip'}
        </button>
      </div>

      <div className="bg-paper-dots border-b-[3px] border-[#111111] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-num text-xs font-extrabold text-[#4C1D95] uppercase">
            Pegboard Drop Zone · {unrevealed.length} in chute
          </span>
          <div className="flex flex-wrap gap-2">
            {currentDropping.map((s) => (
              <span
                key={s.id}
                className="animate-card-land inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-white px-3 py-1 text-xs font-extrabold shadow-[2px_2px_0_#7C3AED]"
              >
                <DoodleAvatar avatar={s.avatar} size={22} />
                {s.name}
              </span>
            ))}
            {currentDropping.length === 0 && (
              <span className="font-mono-num text-xs font-extrabold text-[#16A34A] uppercase">
                All tokens landed in bins!
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
        {teams.map((team) => {
          const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
          const landed = team.memberIds.filter((id) => revealedSet.has(id))
          return (
            <div
              key={team.id}
              className="flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
            >
              <div className="flex min-h-24 flex-1 flex-wrap content-end gap-1.5 p-2.5">
                {landed.map((sid) => {
                  const st = studentById.get(sid)
                  if (!st) return null
                  const isLocked = lockedSet.has(sid)
                  return (
                    <span
                      key={sid}
                      className="animate-card-land inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold"
                    >
                      <DoodleAvatar avatar={st.avatar} size={20} />
                      <span>{st.name}</span>
                      {isLocked && (
                        <Lock
                          className="h-3 w-3 text-[#7C3AED]"
                          aria-label="Locked"
                        />
                      )}
                    </span>
                  )
                })}
              </div>
              <div
                className="flex items-center justify-between rounded-b-[9px] border-t-[3px] border-[#111111] px-3 py-2 text-xs font-extrabold uppercase"
                style={{ backgroundColor: palette.bg, color: palette.ink }}
              >
                <span className="truncate">{team.name}</span>
                <span className="font-mono-num">
                  {landed.length}/{team.memberIds.length}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
