import { useState } from 'react'
import {
  ArrowUp,
  Award,
  Check,
  Crown,
  Eye,
  EyeOff,
  Flag,
  PartyPopper,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { ResetDialog } from './ResetDialog'
import {
  RANK_STYLES,
  formatShortDate,
  type LeaderboardContext,
} from './leaderboardData'

type DisplayMode = 'ranked' | 'top3' | 'az'

// Variant C: Class Milestone & Spotlight Board (Inclusive / Collaborative First)
// - Full-width Class Milestone Meter at top (collective class goal + Whole Class +1)
// - Inclusive view switch: Ranked | Top 3 Only | A–Z (No Ranks)
// - Hide-from-Projector = "Class Goal Only" cover screen (hides all individual Points while showing shared goal momentum!)
// - Top-of-stage Spotlight Celebration Ribbon (with Milestone Unlocked takeover)
export function VariantC({ ctx }: { ctx: LeaderboardContext }) {
  const { activeClass, standings, totalClassPoints, celebration, actions } = ctx
  const slot = activeClass.leaderboardSlot
  const hidden = slot.hiddenFromProjector

  const [displayMode, setDisplayMode] = useState<DisplayMode>('ranked')
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState(String(slot.classGoal))
  const [rewardDraft, setRewardDraft] = useState(slot.classGoalReward)
  const [privatePadOpen, setPrivatePadOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  const goalPct = Math.min(100, Math.round((totalClassPoints / Math.max(1, slot.classGoal)) * 100))
  const goalReached = totalClassPoints >= slot.classGoal
  const remainingToGoal = Math.max(0, slot.classGoal - totalClassPoints)

  const presentIds = activeClass.students
    .filter((s) => activeClass.attendanceToday[s.id] !== 'absent')
    .map((s) => s.id)

  const alphabeticalStandings = [...standings].sort((a, b) =>
    a.student.name.localeCompare(b.student.name),
  )

  const displayedCards =
    displayMode === 'top3'
      ? standings.slice(0, 3)
      : displayMode === 'az'
        ? alphabeticalStandings
        : standings

  const saveGoal = () => {
    const parsed = Math.max(10, Math.min(999, Number.parseInt(goalDraft, 10) || slot.classGoal))
    actions.updateSlot(
      {
        classGoal: parsed,
        classGoalReward: rewardDraft.trim() || slot.classGoalReward,
      },
      `Updated Class Goal to ${parsed} Points`,
    )
    setEditingGoal(false)
  }

  return (
    <AppShell
      ctx={ctx}
      variantNote="C: Class Milestone & Spotlight Board"
      headerExtra={
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#FEF2F2] hover:text-[#DC2626] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Term / Reset</span>
        </button>
      }
    >
      <div className="flex flex-1 flex-col gap-5">
        {/* VARIANT C CELEBRATION: Top-of-Stage Spotlight Ribbon (pushed cleanly in layout) */}
        {celebration && (
          <div
            role="region"
            aria-label="Point spotlight"
            className={`animate-stamp-slam flex flex-wrap items-center justify-between gap-4 rounded-xl border-[3px] border-[#111111] px-5 py-4 shadow-[6px_6px_0_#111111] ${
              celebration.milestoneReached
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#2563EB] text-white'
            }`}
          >
            <div className="flex items-center gap-3.5">
              {celebration.milestoneReached ? (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#111111] text-[#60A5FA]">
                  <PartyPopper className="h-7 w-7" aria-hidden="true" />
                </span>
              ) : celebration.primaryStudent && !hidden ? (
                <DoodleAvatar
                  avatar={celebration.primaryStudent.avatar}
                  size={56}
                  bg="#EFF6FF"
                  className="shrink-0 rounded-full border-[3px] border-[#111111]"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#111111] text-[#60A5FA]">
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                </span>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-sm font-extrabold text-[#60A5FA]">
                    +{celebration.amount} PT{celebration.amount > 1 ? 'S' : ''}
                  </span>
                  <span className="text-xl font-bold tracking-tight sm:text-2xl">
                    {celebration.milestoneReached
                      ? `CLASS GOAL UNLOCKED: ${slot.classGoalReward}!`
                      : hidden
                        ? `Class gained +${celebration.amount * celebration.studentIds.length} toward the goal!`
                        : celebration.title}
                  </span>
                  {!hidden && Object.keys(celebration.rankUps).length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#16A34A]">
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      MOVED UP!
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-white/90">
                  {hidden
                    ? 'Individual ranks stay hidden on the projector.'
                    : celebration.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={actions.undoLastAward}
                className="tactile-press min-h-10 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[2px_2px_0_#111111]"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={actions.dismissCelebration}
                aria-label="Dismiss spotlight ribbon"
                className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#111111] text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* COLLECTIVE CLASS MILESTONE METER (Hero Card — stays visible even when Individual Board is hidden!) */}
        <section
          aria-label="Class Milestone Goal"
          className={`relative rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111] ${
            hidden ? 'p-8 sm:p-10' : 'p-5'
          }`}
        >
          {/* Corner Cobalt Stamp */}
          <div
            className="absolute top-0 left-0 h-4 w-4 border-r-[3px] border-b-[3px] border-[#111111] bg-[#2563EB]"
            aria-hidden="true"
          />

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-extrabold uppercase text-[#2563EB]">
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  {slot.termLabel} · Class Goal
                </span>
                {hidden && (
                  <span className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#111111] px-2.5 py-0.5 text-xs font-bold uppercase text-[#60A5FA]">
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Individual Ranks Hidden
                  </span>
                )}
              </div>

              <h2
                className={`mt-2 font-bold tracking-tight ${
                  hidden ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {goalReached
                  ? `Goal Reached — ${slot.classGoalReward}!`
                  : `${slot.classGoalReward}`}
              </h2>
              <p className="mt-1 text-sm font-semibold text-neutral-600">
                {goalReached
                  ? `Class earned ${totalClassPoints} Points since ${formatShortDate(slot.lastResetAt)}!`
                  : `${remainingToGoal} more Point${remainingToGoal === 1 ? '' : 's'} together to unlock · Since ${formatShortDate(slot.lastResetAt)}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-4 py-2 text-right">
                <div className="font-mono-num text-3xl leading-none font-extrabold text-[#2563EB]">
                  {totalClassPoints}
                  <span className="text-lg text-neutral-500"> / {slot.classGoal}</span>
                </div>
                <div className="mt-0.5 text-[10px] font-bold uppercase text-neutral-600">
                  Class Points ({goalPct}%)
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  actions.awardMultiple(
                    presentIds,
                    1,
                    'bonus',
                    `Whole Class (${presentIds.length})`,
                    'Whole-class cheer (+1 each)',
                  )
                }
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Whole Class +1</span>
              </button>

              {!editingGoal && (
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(slot.classGoal))
                    setRewardDraft(slot.classGoalReward)
                    setEditingGoal(true)
                  }}
                  aria-label="Edit Class Goal"
                  className="tactile-press flex min-h-12 w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Inline Goal Editor */}
          {editingGoal && (
            <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3.5">
              <div className="min-w-[180px] flex-1">
                <label
                  htmlFor="goal-reward-input"
                  className="mb-1 block text-xs font-bold uppercase text-neutral-700"
                >
                  Class Reward Label
                </label>
                <input
                  id="goal-reward-input"
                  type="text"
                  value={rewardDraft}
                  onChange={(e) => setRewardDraft(e.target.value)}
                  className="w-full rounded-md border-2 border-[#111111] bg-white px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <div className="w-28">
                <label
                  htmlFor="goal-target-input"
                  className="mb-1 block text-xs font-bold uppercase text-neutral-700"
                >
                  Target Pts
                </label>
                <input
                  id="goal-target-input"
                  type="number"
                  min={10}
                  max={999}
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  className="font-mono-num w-full rounded-md border-2 border-[#111111] bg-white px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <button
                type="button"
                onClick={saveGoal}
                className="tactile-press inline-flex min-h-10 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#16A34A] px-3.5 text-xs font-bold text-white shadow-[2px_2px_0_#111111]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Save Goal</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingGoal(false)}
                className="min-h-10 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Segmented Chunky Progress Bar */}
          <div className="mt-4">
            <div
              role="progressbar"
              aria-label="Class Milestone Progress"
              aria-valuenow={totalClassPoints}
              aria-valuemin={0}
              aria-valuemax={slot.classGoal}
              className={`relative overflow-hidden rounded-lg border-[3px] border-[#111111] bg-[#F7F5EE] ${
                hidden ? 'h-12' : 'h-8'
              }`}
            >
              <div
                className={`h-full transition-[width] duration-300 ease-out ${
                  goalReached ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                }`}
                style={{ width: `${goalPct}%` }}
              />
              {/* 10% segment dividers */}
              <div
                className="pointer-events-none absolute inset-0 grid grid-cols-10"
                aria-hidden="true"
              >
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className={i > 0 ? 'border-l-2 border-[#111111]/25' : ''}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Actions when in "Class Goal Only" hidden cover mode */}
          {hidden && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#111111] pt-5">
              <p className="text-sm font-semibold text-neutral-700">
                Projector shows collective Class momentum only — individual Student totals are hidden.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPrivatePadOpen((v) => !v)}
                  aria-expanded={privatePadOpen}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{privatePadOpen ? 'Hide Student Tap Bar' : 'Award Individual (+1)'}</span>
                </button>
                <button
                  type="button"
                  onClick={actions.toggleHideFromProjector}
                  className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#111111] px-5 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Show Individual Cards (H)</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Private A–Z Tap Strip when Hidden */}
        {hidden && privatePadOpen && (
          <section
            aria-label="Private individual Point award strip"
            className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]"
          >
            <div className="mb-3 text-xs font-bold uppercase text-neutral-600">
              Tap a Student to add +1 toward the Class Goal (individual totals stay hidden)
            </div>
            <div className="flex flex-wrap gap-2">
              {alphabeticalStandings.map(({ student }) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() =>
                    actions.awardStudent(student.id, 1, 'quick', 'Class Goal +1')
                  }
                  className="tactile-press inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5"
                >
                  <span>{student.name}</span>
                  <span className="rounded bg-[#2563EB] px-1.5 py-0.5 font-mono-num text-xs font-extrabold text-white">
                    +1
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* VISIBLE INDIVIDUAL BOARD: Inclusive Mode Switch + High-Readability Card Grid */}
        {!hidden && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Individual standings display mode"
                className="inline-flex flex-wrap rounded-lg border-[3px] border-[#111111] bg-white p-1 shadow-[4px_4px_0_#111111]"
              >
                {(
                  [
                    { id: 'ranked', label: 'All Ranked' },
                    { id: 'top3', label: 'Top 3 Spotlight Only' },
                    { id: 'az', label: 'A–Z (No Ranks)' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setDisplayMode(mode.id)}
                    aria-pressed={displayMode === mode.id}
                    className={`min-h-10 rounded-md px-3.5 text-sm font-bold transition-colors ${
                      displayMode === mode.id
                        ? 'bg-[#111111] text-[#60A5FA]'
                        : 'text-[#111111] hover:bg-[#F7F5EE]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <span className="text-xs font-bold text-neutral-600">
                {displayMode === 'top3'
                  ? 'Showing Top 3 only — keeps remaining ranks low-pressure'
                  : displayMode === 'az'
                    ? 'Alphabetical order — celebrates Points without ranking Students'
                    : 'Sorted by Points — 1-tap +1 stamp on every tile'}
              </span>
            </div>

            <section
              aria-label="Student Point tiles"
              className={`grid gap-4 ${
                displayMode === 'top3'
                  ? 'md:grid-cols-3'
                  : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              }`}
            >
              {displayedCards.map((entry) => {
                const showRank = displayMode !== 'az' && entry.points > 0
                const topStyle =
                  showRank && entry.rank <= 3
                    ? RANK_STYLES[entry.rank as 1 | 2 | 3]
                    : null
                const justAwarded =
                  celebration?.studentIds.includes(entry.student.id) ?? false
                const climbed = celebration?.rankUps[entry.student.id] ?? 0

                return (
                  <article
                    key={entry.student.id}
                    className={`relative flex flex-col justify-between rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111] ${
                      justAwarded ? 'bg-[#EFF6FF]' : ''
                    } ${entry.isAbsent ? 'opacity-75' : ''}`}
                  >
                    {/* Top accent bar for Top 3 in Ranked / Top 3 modes */}
                    {topStyle && (
                      <div
                        className="absolute top-0 right-0 left-0 h-2 rounded-t-[9px]"
                        style={{ backgroundColor: topStyle.bg }}
                        aria-hidden="true"
                      />
                    )}

                    {/* Floating +N chip */}
                    {justAwarded && celebration && (
                      <span
                        aria-hidden="true"
                        className="animate-point-float pointer-events-none absolute -top-3 right-4 z-10 rounded-md border-2 border-[#111111] bg-[#16A34A] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white"
                      >
                        +{celebration.amount}
                      </span>
                    )}

                    {/* Card header: Rank or Award badge + Quick +1 stamp */}
                    <div className="flex items-start justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        {showRank ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-md border-2 border-[#111111] px-2 py-0.5 font-mono-num text-xs font-extrabold"
                            style={{
                              backgroundColor: topStyle ? topStyle.bg : '#F7F5EE',
                              color: topStyle ? topStyle.ink : '#111111',
                            }}
                          >
                            {entry.rank === 1 && (
                              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{entry.tied ? `T-#${entry.rank}` : `#${entry.rank}`}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2 py-0.5 text-xs font-bold text-neutral-700">
                            <Award className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                            <span>Student</span>
                          </span>
                        )}

                        {showRank && climbed > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-white">
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            {climbed}
                          </span>
                        )}
                      </div>

                      {entry.isAbsent && (
                        <span className="rounded border border-[#111111] bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-700">
                          Absent
                        </span>
                      )}
                    </div>

                    {/* Avatar + Student Name */}
                    <div className="my-3.5 flex items-center gap-3">
                      <DoodleAvatar
                        avatar={entry.student.avatar}
                        size={displayMode === 'top3' ? 72 : 56}
                        bg={topStyle ? topStyle.tint : '#F7F5EE'}
                        accent={topStyle ? topStyle.bg : '#60A5FA'}
                        className="shrink-0 rounded-full border-2 border-[#111111]"
                      />
                      <div className="min-w-0">
                        <h3
                          className={`truncate font-bold tracking-tight ${
                            displayMode === 'top3' ? 'text-2xl' : 'text-xl'
                          }`}
                        >
                          {entry.student.name}
                        </h3>
                        <div className="font-mono-num text-sm font-bold text-neutral-600">
                          <span className="text-2xl font-extrabold text-[#111111]">
                            {entry.points}
                          </span>{' '}
                          pts
                        </div>
                      </div>
                    </div>

                    {/* Footer: oversized 1-tap +1 and +2 buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          actions.awardStudent(entry.student.id, 1, 'quick', 'Quick +1')
                        }
                        aria-label={`Award 1 Point to ${entry.student.name}`}
                        className="tactile-press flex min-h-11 flex-1 items-center justify-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>1 Point</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          actions.awardStudent(entry.student.id, 2, 'bonus', 'Bonus +2')
                        }
                        aria-label={`Award 2 Points to ${entry.student.name}`}
                        className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 font-mono-num text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        +2
                      </button>
                    </div>
                  </article>
                )
              })}
            </section>
          </>
        )}
      </div>

      <ResetDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        ctx={ctx}
        showGoalField
      />
    </AppShell>
  )
}
