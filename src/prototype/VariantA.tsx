import { useState } from 'react'
import {
  ArrowUp,
  Crown,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { ResetDialog } from './ResetDialog'
import {
  RANK_STYLES,
  formatShortDate,
  type LeaderboardContext,
  type RankedStudent,
} from './leaderboardData'

const CONFETTI_SPECS = [
  { tx: '-140px', ty: '-70px', rot: '-180deg', color: '#2563EB', size: 'h-3 w-3' },
  { tx: '-95px', ty: '-105px', rot: '140deg', color: '#7C3AED', size: 'h-2.5 w-5' },
  { tx: '-40px', ty: '-115px', rot: '-90deg', color: '#16A34A', size: 'h-3 w-3 rounded-full' },
  { tx: '35px', ty: '-120px', rot: '200deg', color: '#0D9488', size: 'h-2.5 w-4' },
  { tx: '100px', ty: '-95px', rot: '-150deg', color: '#E11D48', size: 'h-3 w-3' },
  { tx: '145px', ty: '-65px', rot: '170deg', color: '#60A5FA', size: 'h-2.5 w-5' },
  { tx: '-125px', ty: '45px', rot: '120deg', color: '#0D9488', size: 'h-2.5 w-4' },
  { tx: '125px', ty: '50px', rot: '-120deg', color: '#2563EB', size: 'h-3 w-3 rounded-full' },
]

// Variant A: Arcade Podium & Rank List
// - Classic stepped 1st/2nd/3rd Podium stage + 2-column ranked list (#4+)
// - Center-screen comic stamp celebration burst with geometric confetti (no yellow)
// - Full Sealed Vault curtain when hidden from projector + private alphabetical award drawer
export function VariantA({ ctx }: { ctx: LeaderboardContext }) {
  const { activeClass, standings, totalClassPoints, celebration, actions } = ctx
  const slot = activeClass.leaderboardSlot
  const hidden = slot.hiddenFromProjector

  const [resetOpen, setResetOpen] = useState(false)
  const [privatePadOpen, setPrivatePadOpen] = useState(false)

  const hasPoints = totalClassPoints > 0
  const topThree = standings.slice(0, 3)
  const rest = standings.slice(3)

  // Stepped podium visual order: 2nd (left), 1st (center), 3rd (right)
  const podiumSlots: Array<{ entry: RankedStudent | undefined; visualPlace: 1 | 2 | 3 }> = [
    { entry: topThree[1], visualPlace: 2 },
    { entry: topThree[0], visualPlace: 1 },
    { entry: topThree[2], visualPlace: 3 },
  ]

  const alphabetical = [...activeClass.students].sort((a, b) =>
    a.name.localeCompare(b.name),
  )

  return (
    <AppShell
      ctx={ctx}
      variantNote="A: Arcade Podium & Rank List"
      headerExtra={
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#FEF2F2] hover:text-[#DC2626] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Board</span>
        </button>
      }
    >
      {/* Term metadata sub-bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 py-1 text-sm font-bold shadow-[3px_3px_0_#111111]">
            <Trophy className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <span>{slot.termLabel}</span>
          </span>
          <span className="text-xs font-bold uppercase tracking-wide text-neutral-600">
            Since {formatShortDate(slot.lastResetAt)} · {activeClass.pointAwards.length} awards logged
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-neutral-600">
          <span>One-tap</span>
          <span className="rounded border border-[#111111] bg-[#2563EB] px-1.5 py-0.5 font-mono-num text-white">
            +1
          </span>
          <span>on any Student card ·</span>
          <span className="rounded border border-[#111111] bg-white px-1.5 py-0.5 font-mono-num text-[#111111]">
            H
          </span>
          <span>Hide from projector</span>
        </div>
      </div>

      {/* HIDDEN FROM PROJECTOR: Full Sealed Vault Curtain */}
      {hidden ? (
        <div className="flex flex-1 flex-col gap-5">
          <section
            aria-label="Leaderboard hidden from projector"
            className="bg-curtain-hatch relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#111111] px-6 py-14 text-center text-white shadow-[8px_8px_0_#2563EB]"
          >
            {/* Corner Cobalt Accent Block */}
            <div
              className="absolute top-0 left-0 h-5 w-5 border-r-[3px] border-b-[3px] border-[#111111] bg-[#2563EB]"
              aria-hidden="true"
            />

            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-xl border-[3px] border-white bg-[#2563EB] shadow-[5px_5px_0_#60A5FA]">
              <Lock className="h-10 w-10 text-white" aria-hidden="true" />
            </div>

            <span className="mb-2 inline-flex items-center gap-1.5 rounded border-2 border-[#60A5FA] bg-[#1E293B] px-3 py-1 font-mono-num text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Hidden from Projector
            </span>

            <h2 className="mt-1 text-3xl font-bold tracking-tight uppercase sm:text-5xl">
              Leaderboard Sealed
            </h2>
            <p className="mt-3 max-w-lg text-base font-medium text-neutral-300">
              Individual ranks and Points are tucked away for now. Awards you give
              from any Tool still count behind the curtain!
            </p>

            {/* Live non-leaking pulse pill */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-4 py-2 font-mono-num text-sm font-bold text-[#60A5FA]">
                CLASS TOTAL: {totalClassPoints} PTS · {activeClass.pointAwards.length} AWARDS
              </div>
              {celebration && (
                <div className="animate-stamp-slam inline-flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_#FFFFFF]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>+{celebration.amount} Point{celebration.amount > 1 ? 's' : ''} locked in!</span>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={actions.toggleHideFromProjector}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-white bg-[#2563EB] px-6 text-base font-bold text-white shadow-[5px_5px_0_#60A5FA] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Eye className="h-5 w-5" aria-hidden="true" />
                <span>Drop Curtain &amp; Reveal (H)</span>
              </button>

              <button
                type="button"
                onClick={() => setPrivatePadOpen((v) => !v)}
                aria-expanded={privatePadOpen}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-white/50 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{privatePadOpen ? 'Close Blind Award Pad' : 'Award Points While Hidden'}</span>
              </button>
            </div>
          </section>

          {/* Blind Teacher Award Pad (no ranks, no totals shown on screen!) */}
          {privatePadOpen && (
            <section
              aria-label="Blind Point award pad"
              className="rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0_#111111]"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold">Blind Award Pad (A–Z · Totals Hidden)</h3>
                  <p className="text-xs font-medium text-neutral-600">
                    Safe to open on a mirrored screen — shows zero ranks and zero Point totals.
                  </p>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {alphabetical.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <DoodleAvatar
                        avatar={student.avatar}
                        size={36}
                        className="shrink-0 rounded-full border-2 border-[#111111]"
                      />
                      <span className="truncate text-sm font-bold">{student.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => actions.awardStudent(student.id, 1, 'quick', 'Private +1')}
                      className="tactile-press shrink-0 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 py-1.5 font-mono-num text-xs font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      +1
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* VISIBLE STAGE: Stepped Top-3 Podium + Ranked List */
        <div className="flex flex-1 flex-col gap-6">
          {/* Empty / Fresh Term Callout */}
          {!hasPoints && (
            <div className="rounded-xl border-[3px] border-dashed border-[#111111] bg-white px-6 py-8 text-center">
              <p className="text-xl font-bold">Fresh Leaderboard — 0 Points awarded yet!</p>
              <p className="mt-1 text-sm text-neutral-600">
                Tap <strong>+1</strong> on any Student below (or test <strong>Picker +2</strong> /{' '}
                <strong>Team Win +3</strong> above) to kick off {slot.termLabel}.
              </p>
            </div>
          )}

          {/* Stepped Podium Stage */}
          {hasPoints && (
            <section aria-label="Top 3 Podium">
              <div className="grid items-end gap-4 md:grid-cols-3">
                {podiumSlots.map(({ entry, visualPlace }) => {
                  if (!entry) return <div key={visualPlace} />
                  const style = RANK_STYLES[visualPlace]
                  const isFirst = visualPlace === 1
                  const justAwarded =
                    celebration?.studentIds.includes(entry.student.id) ?? false
                  const climbed = celebration?.rankUps[entry.student.id] ?? 0
                  const displayRank = entry.tied ? `T-#${entry.rank}` : `#${entry.rank}`

                  return (
                    <article
                      key={entry.student.id}
                      className={`relative flex flex-col justify-between rounded-xl border-[3px] border-[#111111] shadow-[6px_6px_0_#111111] ${
                        isFirst
                          ? 'order-first bg-[#2563EB] p-6 text-white md:order-none md:min-h-[296px]'
                          : 'bg-white p-5 text-[#111111] md:min-h-[248px]'
                      }`}
                    >
                      {/* Corner color stamp on 2nd / 3rd */}
                      {!isFirst && (
                        <div
                          className="absolute top-0 left-0 h-4 w-4 border-r-[3px] border-b-[3px] border-[#111111]"
                          style={{ backgroundColor: style.bg }}
                          aria-hidden="true"
                        />
                      )}

                      {/* Floating +N pop chip on award */}
                      {justAwarded && celebration && (
                        <div
                          aria-hidden="true"
                          className="animate-point-float pointer-events-none absolute -top-4 right-5 z-10 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 py-1 font-mono-num text-sm font-extrabold text-white shadow-[3px_3px_0_#111111]"
                        >
                          +{celebration.amount}
                        </div>
                      )}

                      {/* Top row: Rank stamp + Crown / Rank-up badge */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold tracking-wider"
                          style={{
                            backgroundColor: isFirst ? '#111111' : style.bg,
                            color: isFirst ? '#60A5FA' : style.ink,
                          }}
                        >
                          {isFirst && <Crown className="h-4 w-4" aria-hidden="true" />}
                          <span>{displayRank}</span>
                        </span>

                        {climbed > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-[#16A34A] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>UP {climbed}</span>
                          </span>
                        ) : entry.isAbsent ? (
                          <span className="rounded border-2 border-[#111111] bg-neutral-200 px-2 py-0.5 text-[11px] font-bold text-neutral-700 uppercase">
                            Absent
                          </span>
                        ) : null}
                      </div>

                      {/* Center: Avatar + Name */}
                      <div className="my-4 flex flex-col items-center text-center">
                        <DoodleAvatar
                          avatar={entry.student.avatar}
                          size={isFirst ? 88 : 72}
                          bg={isFirst ? '#EFF6FF' : style.tint}
                          accent={isFirst ? '#60A5FA' : style.bg}
                          className="rounded-full border-[3px] border-[#111111] shadow-[3px_3px_0_#111111]"
                        />
                        <h2
                          className={`mt-3 font-bold tracking-tight ${
                            isFirst ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                          }`}
                        >
                          {entry.student.name}
                        </h2>
                      </div>

                      {/* Bottom row: Big Points counter + 1-tap +1 / +2 */}
                      <div
                        className={`flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] px-3.5 py-2.5 ${
                          isFirst ? 'bg-[#111111] text-white' : 'bg-[#F7F5EE] text-[#111111]'
                        }`}
                      >
                        <div>
                          <div
                            className={`font-mono-num leading-none font-extrabold ${
                              isFirst ? 'text-4xl text-[#60A5FA]' : 'text-3xl text-[#111111]'
                            }`}
                          >
                            {entry.points}
                          </div>
                          <div
                            className={`mt-0.5 text-[11px] font-bold uppercase ${
                              isFirst ? 'text-neutral-300' : 'text-neutral-600'
                            }`}
                          >
                            Points
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              actions.awardStudent(entry.student.id, 1, 'quick', 'Quick +1')
                            }
                            aria-label={`Award 1 Point to ${entry.student.name}`}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              actions.awardStudent(entry.student.id, 2, 'bonus', 'Bonus +2')
                            }
                            aria-label={`Award 2 Points to ${entry.student.name}`}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-2.5 font-mono-num text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            +2
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          {/* Ranked Roster List (#4 onward, or all Students when at 0) */}
          <section aria-label="Full Class standings">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight uppercase">
                {hasPoints ? 'Rest of Class' : 'Class Roster'}
              </h2>
              <span className="font-mono-num text-xs font-bold text-neutral-600">
                {activeClass.students.length} Students
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {(hasPoints ? rest : standings).map((entry) => {
                const justAwarded =
                  celebration?.studentIds.includes(entry.student.id) ?? false
                const climbed = celebration?.rankUps[entry.student.id] ?? 0
                return (
                  <div
                    key={entry.student.id}
                    className={`relative flex items-center justify-between gap-3 rounded-lg border-2 border-[#111111] bg-white px-4 py-3 shadow-[3px_3px_0_#111111] transition-colors ${
                      justAwarded ? 'bg-[#EFF6FF]' : ''
                    } ${entry.isAbsent ? 'opacity-75' : ''}`}
                  >
                    {justAwarded && celebration && (
                      <span
                        aria-hidden="true"
                        className="animate-point-float pointer-events-none absolute -top-3 right-16 z-10 rounded border-2 border-[#111111] bg-[#16A34A] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white"
                      >
                        +{celebration.amount}
                      </span>
                    )}

                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono-num flex h-10 w-12 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-sm font-extrabold text-[#111111]">
                        {entry.tied ? `T${entry.rank}` : `#${entry.rank}`}
                      </span>

                      <DoodleAvatar
                        avatar={entry.student.avatar}
                        size={48}
                        className="shrink-0 rounded-full border-2 border-[#111111]"
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-lg font-bold tracking-tight">
                            {entry.student.name}
                          </span>
                          {climbed > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                              {climbed}
                            </span>
                          )}
                          {entry.isAbsent && (
                            <span className="rounded border border-[#111111] bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-700">
                              Absent
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-neutral-500">
                          {entry.awardCount} {entry.awardCount === 1 ? 'award' : 'awards'}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right">
                        <div className="font-mono-num text-2xl leading-none font-extrabold text-[#111111]">
                          {entry.points}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-neutral-500">
                          pts
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          actions.awardStudent(entry.student.id, 1, 'quick', 'Quick +1')
                        }
                        aria-label={`Award 1 Point to ${entry.student.name}`}
                        className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {/* VARIANT A CELEBRATION: Center-Top Comic Stamp Burst (non-blocking overlay) */}
      {celebration && !hidden && (
        <div
          role="region"
          aria-label="Point celebration"
          className="pointer-events-none fixed inset-x-0 top-24 z-40 flex justify-center px-4"
        >
          <div className="animate-stamp-slam pointer-events-auto relative flex items-center gap-4 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-5 py-3.5 text-white shadow-[8px_8px_0_#2563EB]">
            {/* Geometric confetti burst (zero yellow, reduced-motion opt-in) */}
            <div
              className="pointer-events-none absolute top-1/2 left-1/2"
              aria-hidden="true"
            >
              {CONFETTI_SPECS.map((c, idx) => (
                <span
                  key={`${celebration.id}-${idx}`}
                  className={`confetti-piece absolute border border-[#111111] ${c.size}`}
                  style={
                    {
                      backgroundColor: c.color,
                      '--tx': c.tx,
                      '--ty': c.ty,
                      '--rot': c.rot,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            {celebration.primaryStudent ? (
              <DoodleAvatar
                avatar={celebration.primaryStudent.avatar}
                size={54}
                bg="#EFF6FF"
                className="shrink-0 rounded-full border-2 border-white"
              />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#2563EB]">
                <Trophy className="h-6 w-6 text-white" aria-hidden="true" />
              </span>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-white/40 bg-[#2563EB] px-2 py-0.5 font-mono-num text-sm font-extrabold text-white">
                  +{celebration.amount} PT{celebration.amount > 1 ? 'S' : ''}
                </span>
                <span className="text-lg font-bold tracking-tight">
                  {celebration.title}
                </span>
                {Object.keys(celebration.rankUps).length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#16A34A] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    RANK UP!
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-medium text-neutral-300">
                {celebration.subtitle}
              </p>
            </div>

            <div className="ml-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={actions.undoLastAward}
                className="rounded border-2 border-white/40 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={actions.dismissCelebration}
                aria-label="Dismiss celebration"
                className="flex h-8 w-8 items-center justify-center rounded border border-white/30 text-neutral-300 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ResetDialog open={resetOpen} onClose={() => setResetOpen(false)} ctx={ctx} />
    </AppShell>
  )
}
