import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowUp,
  Eye,
  EyeOff,
  HelpCircle,
  History,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { ResetDialog } from './ResetDialog'
import { Top5StageDialog } from './Top5StageDialog'
import {
  BAR_PALETTE,
  formatShortDate,
  formatShortTime,
  type LeaderboardContext,
} from './leaderboardData'

// Variant D: B Refined — Live Race Tracks + Split Teacher Deck + Top 5 Reveal Stage
// Incorporates all user tweaks:
//  1. Hide Board keeps Points + real proportional bars + ranks visible while hiding Student names/avatars
//  2. Top 5 vs All filter (replaces Top 6)
//  3. "Top 5 Stage" button opens a stepped 5-platform reveal stage with one-by-one reveal (#5 -> #1) & confetti
export function VariantD({ ctx }: { ctx: LeaderboardContext }) {
  const {
    activeClass,
    standings,
    totalClassPoints,
    muted,
    projectorFocus,
    celebration,
    lastAward,
    actions,
  } = ctx
  const slot = activeClass.leaderboardSlot
  const hidden = slot.hiddenFromProjector
  const prefersReducedMotion = useReducedMotion()

  const [scope, setScope] = useState<'top5' | 'all'>('top5')
  const [awardAmount, setAwardAmount] = useState<number>(1)
  const [search, setSearch] = useState('')
  const [teacherPeekLog, setTeacherPeekLog] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [stageOpen, setStageOpen] = useState(false)

  const maxPoints = Math.max(standings[0]?.points ?? 0, 8)
  const visibleStandings = scope === 'top5' ? standings.slice(0, 5) : standings
  const topFive = standings.slice(0, 5)

  const pointsByStudent = useMemo(() => {
    const map = new Map<string, number>()
    for (const row of standings) map.set(row.student.id, row.points)
    return map
  }, [standings])

  const filteredAlphabetical = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...activeClass.students]
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [activeClass.students, search])

  const recentAwards = useMemo(() => {
    const studentMap = new Map(activeClass.students.map((s) => [s.id, s]))
    return [...activeClass.pointAwards]
      .reverse()
      .slice(0, 6)
      .map((a) => ({
        ...a,
        studentName: studentMap.get(a.studentId)?.name ?? 'Student',
      }))
  }, [activeClass.pointAwards, activeClass.students])

  return (
    <AppShell
      ctx={ctx}
      variantNote="D: B Refined — Live Race + Top 5 Reveal Stage"
      headerExtra={
        <button
          type="button"
          onClick={() => setStageOpen(true)}
          className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-3 text-xs font-extrabold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] hover:bg-neutral-900 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Top 5 Stage</span>
        </button>
      }
    >
      <div
        className={`grid flex-1 gap-5 ${
          projectorFocus ? 'grid-cols-1' : 'lg:grid-cols-[minmax(0,1fr)_360px]'
        }`}
      >
        {/* LEFT: Projector Race Board */}
        <section
          aria-label="Live Leaderboard Race"
          className="flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]"
        >
          {/* Stage Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#F7F5EE] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] text-white">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight uppercase">
                  {slot.termLabel} — Point Race
                </h2>
                <p className="text-xs font-semibold text-neutral-600">
                  {hidden
                    ? 'Names hidden — live Points & bars still visible for suspense!'
                    : `Bars scale to leader (${standings[0]?.points ?? 0} pts) · live overtakes`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Number of Students shown"
                className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setScope('top5')}
                  aria-pressed={scope === 'top5'}
                  className={`rounded px-3 py-1 text-xs font-bold ${
                    scope === 'top5'
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-[#F7F5EE]'
                  }`}
                >
                  Top 5
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  aria-pressed={scope === 'all'}
                  className={`rounded px-3 py-1 text-xs font-bold ${
                    scope === 'all'
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-[#F7F5EE]'
                  }`}
                >
                  All ({standings.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStageOpen(true)}
                className="tactile-press inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-extrabold text-white shadow-[2px_2px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reveal Top 5 Stage</span>
              </button>
            </div>
          </div>

          {/* Mystery Names Banner when Hide Board is ON (Points remain live!) */}
          {hidden && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#111111] px-5 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold uppercase tracking-wide text-[#60A5FA]">
                    Mystery Names Active · Live Points Visible
                  </div>
                  <div className="text-xs text-neutral-300">
                    Students see the Point race climbing without seeing names — open Top 5 Stage for the big reveal!
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStageOpen(true)}
                  className="tactile-press inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-white bg-[#2563EB] px-3.5 text-xs font-extrabold text-white shadow-[3px_3px_0_#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Open Top 5 Stage</span>
                </button>
                <button
                  type="button"
                  onClick={actions.toggleHideFromProjector}
                  className="tactile-press inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-white/50 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Show Names (H)</span>
                </button>
              </div>
            </div>
          )}

          {/* Race Tracks */}
          <div className="flex flex-1 flex-col gap-3 p-5">
            {totalClassPoints === 0 && (
              <div className="mb-1 rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] px-4 py-5 text-center text-sm font-semibold text-neutral-700">
                Everyone starts at the gate (0 Points). Tap any Student on the right dock to launch the race!
              </div>
            )}

            {visibleStandings.map((entry, idx) => {
              // Real proportional bar width ALWAYS visible — even when names are hidden!
              const pct =
                entry.points === 0
                  ? 5
                  : Math.max(13, Math.round((entry.points / maxPoints) * 100))
              const barColor =
                entry.rank === 1
                  ? '#2563EB'
                  : BAR_PALETTE[idx % BAR_PALETTE.length]
              const justAwarded =
                celebration?.studentIds.includes(entry.student.id) ?? false
              const climbed = celebration?.rankUps[entry.student.id] ?? 0
              const rankText = entry.tied ? `T${entry.rank}` : `#${entry.rank}`

              return (
                <motion.div
                  key={entry.student.id}
                  layout={!prefersReducedMotion}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 34 }
                  }
                  className={`relative flex items-center gap-3 rounded-lg border-2 border-[#111111] px-3.5 py-2.5 ${
                    justAwarded
                      ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]'
                      : 'bg-[#F7F5EE]'
                  }`}
                >
                  {/* Real Rank Chip (always visible) */}
                  <span
                    className={`font-mono-num flex h-10 w-12 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] text-sm font-extrabold ${
                      entry.rank === 1 && entry.points > 0
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white text-[#111111]'
                    }`}
                  >
                    {rankText}
                  </span>

                  {/* Track Lane */}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {hidden ? (
                          <span className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-sm font-bold tracking-wide text-[#60A5FA]">
                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mystery Student</span>
                          </span>
                        ) : (
                          <span className="truncate text-lg font-bold tracking-tight sm:text-xl">
                            {entry.student.name}
                          </span>
                        )}

                        {climbed > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            UP {climbed}
                          </span>
                        )}
                        {!hidden && entry.isAbsent && (
                          <span className="rounded border border-[#111111] bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-700">
                            Absent
                          </span>
                        )}
                      </div>

                      {/* Real Points Total (ALWAYS visible even when Hide Board is ON) */}
                      <div className="flex items-center gap-2">
                        {justAwarded && celebration && (
                          <span className="animate-point-float rounded border border-[#111111] bg-[#16A34A] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                            +{celebration.amount}!
                          </span>
                        )}
                        <span className="font-mono-num text-2xl font-extrabold text-[#111111]">
                          {entry.points}
                          <span className="ml-1 text-xs font-bold uppercase text-neutral-500">
                            pts
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Proportional Bar (live length & color; hides avatar silhouette when names hidden) */}
                    <div className="relative h-8 w-full overflow-hidden rounded-md border-2 border-[#111111] bg-white">
                      <div
                        className={`flex h-full items-center justify-end pr-1.5 transition-[width] duration-300 ease-out ${
                          hidden ? 'bg-curtain-hatch' : ''
                        }`}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: barColor,
                        }}
                      >
                        {hidden ? (
                          <span
                            aria-hidden="true"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#111111] bg-[#111111] font-mono-num text-xs font-extrabold text-[#60A5FA]"
                          >
                            ?
                          </span>
                        ) : (
                          <DoodleAvatar
                            avatar={entry.student.avatar}
                            size={24}
                            className="shrink-0 rounded-full border border-[#111111] bg-white"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* RIGHT: Split Teacher Control Deck (hidden in Projector Focus) */}
        {!projectorFocus && (
          <aside aria-label="Teacher Point Deck" className="flex flex-col gap-4">
            {/* Alphabetical Quick-Award Pad */}
            <section className="flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
              <div className="border-b-[3px] border-[#111111] bg-[#111111] px-4 py-3 text-white">
                <h2 className="text-sm font-bold tracking-wide uppercase text-[#60A5FA]">
                  Quick-Award Pad (A–Z)
                </h2>
                <p className="mt-0.5 text-xs text-neutral-300">
                  Fixed alphabetical order — tap a Student to award instantly.
                </p>
              </div>

              <div className="space-y-3 p-3.5">
                {/* Amount selector */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-neutral-600">
                    Tap value:
                  </span>
                  <div
                    className="flex items-center gap-1.5"
                    role="group"
                    aria-label="Quick award amount"
                  >
                    {[1, 2, 3, 5].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAwardAmount(amt)}
                        aria-pressed={awardAmount === amt}
                        className={`min-h-9 min-w-10 rounded-md border-2 border-[#111111] font-mono-num text-xs font-extrabold ${
                          awardAmount === amt
                            ? 'bg-[#2563EB] text-white shadow-[2px_2px_0_#111111]'
                            : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Student */}
                <div className="relative">
                  <label htmlFor="deck-d-student-search" className="sr-only">
                    Filter Students
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                    aria-hidden="true"
                  />
                  <input
                    id="deck-d-student-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Find Student…"
                    className="w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-semibold text-[#111111]"
                  />
                </div>

                {/* Scrollable A–Z Student tap rows */}
                <div className="max-h-[290px] space-y-1.5 overflow-y-auto pr-1">
                  {filteredAlphabetical.map((student) => {
                    const pts = pointsByStudent.get(student.id) ?? 0
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() =>
                          actions.awardStudent(
                            student.id,
                            awardAmount,
                            awardAmount === 1 ? 'quick' : 'bonus',
                            `Quick +${awardAmount}`,
                          )
                        }
                        className="tactile-press flex w-full items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-2 text-left hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={30}
                            className="shrink-0 rounded-full border border-[#111111]"
                          />
                          <span className="truncate text-sm font-bold text-[#111111]">
                            {student.name}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          {/* When hidden on mirrored screen, hide per-name total on pad so students can't match totals */}
                          {!hidden && (
                            <span className="font-mono-num text-xs font-bold text-neutral-600">
                              {pts} pts
                            </span>
                          )}
                          <span className="rounded border-2 border-[#111111] bg-[#2563EB] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                            +{awardAmount}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* Recent Append-Only Award Log */}
            <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-neutral-700">
                  <History className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <span>Recent Point Log</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  {hidden && (
                    <button
                      type="button"
                      onClick={() => setTeacherPeekLog((v) => !v)}
                      aria-pressed={teacherPeekLog}
                      className="rounded border border-[#111111] bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-bold hover:bg-[#EFF6FF]"
                    >
                      {teacherPeekLog ? 'Hide log' : 'Peek log'}
                    </button>
                  )}
                  {lastAward && (
                    <button
                      type="button"
                      onClick={actions.undoLastAward}
                      className="rounded border border-[#111111] bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-bold text-[#16A34A] hover:bg-[#DCFCE7]"
                    >
                      Undo last
                    </button>
                  )}
                </div>
              </div>

              {recentAwards.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No Points awarded since last reset.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {recentAwards.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded border border-neutral-300 bg-[#F7F5EE] px-2.5 py-1.5"
                    >
                      <span className="min-w-0 truncate font-semibold text-[#111111]">
                        {hidden && !teacherPeekLog ? 'Mystery Student' : a.studentName}
                        <span className="ml-1 font-normal text-neutral-500">
                          · {a.note}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono-num">
                        <span className="font-extrabold text-[#2563EB]">
                          +{a.amount}
                        </span>
                        <span className="text-[10px] text-neutral-500">
                          {formatShortTime(a.at)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Term Reset Control */}
            <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-neutral-500">
                    Term Reset
                  </div>
                  <div className="text-sm font-bold text-[#111111]">
                    {slot.termLabel} · Since {formatShortDate(slot.lastResetAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetOpen(true)}
                  className="tactile-press inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#FEF2F2] px-3 text-xs font-bold text-[#DC2626] shadow-[3px_3px_0_#111111] hover:bg-[#FEE2E2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset…</span>
                </button>
              </div>
            </section>
          </aside>
        )}
      </div>

      {/* Bottom-Right Celebration Toast (keeps Race Tracks unobstructed; masks name when hidden) */}
      {celebration && (
        <div
          role="region"
          aria-label="Point notifications"
          className="fixed right-5 bottom-20 z-40 w-[min(390px,calc(100vw-2rem))]"
        >
          <div className="animate-stamp-slam flex items-center gap-3 rounded-xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[6px_6px_0_#2563EB]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#2563EB] font-mono-num text-base font-extrabold text-white">
              +{celebration.amount}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <span className="truncate text-sm font-bold text-[#111111]">
                  {hidden
                    ? `+${celebration.amount} Point${celebration.amount > 1 ? 's' : ''} added to the race!`
                    : celebration.title}
                </span>
              </div>
              <p className="truncate text-xs font-medium text-neutral-600">
                {hidden
                  ? 'Names stay hidden — watch the bars climb!'
                  : celebration.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={actions.undoLastAward}
              className="rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold hover:bg-[#EFF6FF]"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={actions.dismissCelebration}
              aria-label="Close Point notification"
              className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] bg-white hover:bg-[#F7F5EE]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <Top5StageDialog
        open={stageOpen}
        onClose={() => setStageOpen(false)}
        classNameLabel={activeClass.name}
        termLabel={slot.termLabel}
        topFive={topFive}
        muted={muted}
      />

      <ResetDialog open={resetOpen} onClose={() => setResetOpen(false)} ctx={ctx} />
    </AppShell>
  )
}
