import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Dices,
  FastForward,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'
import {
  NAME_THEMES,
  TEAM_PALETTES,
  getAttendance,
  type DealStyle,
  type GroupContext,
  type NameTheme,
} from './groupData'

// Variant C — "Projector Arena & Spotlight"
// 2-phase flow (Prep Drawer ↔ Full-Screen Showtime Arena):
//   - Collapsible Prep panel chooses Split Mode, Names, and Animation Pacing
//     (Card Deal 1-by-1 vs Team-by-Team Reveal vs Instant).
//   - Showtime Arena gives 100% viewport width to back-row-readable Team Columns,
//     safe Swap Mode toggle (prevents accidental clicks), per-Student quick +1,
//     per-Team Spotlight zoom, and a native <dialog> Winning Team Spotlight modal.
export function VariantC({ ctx }: { ctx: GroupContext }) {
  const {
    activeClass,
    absent,
    layoutPreview,
    dealAnim,
    lastWinningTeamId,
    actions,
  } = ctx
  const slot = activeClass.groupSlot

  const [showPrep, setShowPrep] = useState(false)
  const [swapMode, setSwapMode] = useState(false)
  const [swapFirstId, setSwapFirstId] = useState<string | null>(null)
  const [spotlightTeamId, setSpotlightTeamId] = useState<string | null>(null)
  const [awardModalTeamId, setAwardModalTeamId] = useState<string | null>(null)

  const studentById = new Map(activeClass.students.map((s) => [s.id, s]))
  const isAnimating =
    dealAnim.phase === 'shuffling' || dealAnim.phase === 'dealing'
  const revealedSet = new Set(dealAnim.revealedIds)

  const awardModalTeam = awardModalTeamId
    ? slot.teams.find((t) => t.id === awardModalTeamId) ?? null
    : null

  useEffect(() => {
    setSwapMode(false)
    setSwapFirstId(null)
    setSpotlightTeamId(null)
    setAwardModalTeamId(null)
  }, [activeClass.id])

  // Keyboard shortcuts: Space deals (when modal closed), 1/2/3/5 awards inside modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (awardModalTeam) {
        if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '5') {
          e.preventDefault()
          actions.awardTeamPoints(awardModalTeam.id, Number(e.key))
          setAwardModalTeamId(null)
        }
        return
      }

      if (e.code === 'Space') {
        e.preventDefault()
        if (isAnimating) {
          actions.skipAnimation()
        } else {
          setShowPrep(false)
          setSwapFirstId(null)
          actions.triggerDeal({ style: slot.dealStyle })
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, awardModalTeam, isAnimating, slot.dealStyle])

  const handleSwapClick = (studentId: string) => {
    if (!swapMode || isAnimating) return
    if (!swapFirstId) {
      setSwapFirstId(studentId)
      return
    }
    if (swapFirstId === studentId) {
      setSwapFirstId(null)
      return
    }
    actions.swapStudents(swapFirstId, studentId)
    setSwapFirstId(null)
  }

  const adjustCount = (delta: number) => {
    if (slot.mode === 'byTeams') {
      const next = Math.min(8, Math.max(2, slot.teamCount + delta))
      actions.updateSlot({ teamCount: next })
    } else {
      const next = Math.min(8, Math.max(2, slot.teamSize + delta))
      actions.updateSlot({ teamSize: next })
    }
  }

  const visibleTeams = spotlightTeamId
    ? slot.teams.filter((t) => t.id === spotlightTeamId)
    : slot.teams

  const arenaGridClass = spotlightTeamId
    ? 'grid-cols-1 max-w-3xl mx-auto'
    : visibleTeams.length <= 2
      ? 'grid-cols-1 md:grid-cols-2'
      : visibleTeams.length === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : visibleTeams.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const dealStyleOptions: { id: DealStyle; label: string; hint: string }[] = [
    { id: 'cardDeal', label: 'Card Deal (1-by-1)', hint: 'Round-robin card snap' },
    { id: 'teamByTeam', label: 'Team-by-Team Reveal', hint: 'Suspenseful squad reveal' },
    { id: 'instant', label: 'Instant', hint: 'Zero wait' },
  ]

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant C · Projector Arena & Spotlight (Prep ↔ Showtime, Safe Swap, Winning Team Modal)"
    >
      <div className="flex flex-col gap-5">
        {/* Slim Showtime Action Strip */}
        <section
          aria-label="Arena controls"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[3px] border-[#111111] bg-white px-4 py-3 shadow-[5px_5px_0_#111111]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-expanded={showPrep}
              onClick={() => setShowPrep((v) => !v)}
              className={`tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] px-4 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                showPrep
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>{showPrep ? 'Close Setup' : 'Deal Setup'}</span>
            </button>

            <span className="rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-3 py-1.5 font-mono-num text-xs font-extrabold text-[#2563EB]">
              {layoutPreview.summary}
            </span>

            {absent.length > 0 && (
              <span className="bg-absent-hatch rounded-md border-2 border-[#DC2626] px-2.5 py-1 text-xs font-bold text-[#DC2626]">
                {absent.length} Absent skipped
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={swapMode}
              onClick={() => {
                setSwapMode((v) => !v)
                setSwapFirstId(null)
              }}
              className={`tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] px-3.5 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                swapMode
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-white text-[#111111] hover:bg-[#F7F5EE]'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span>{swapMode ? 'Swap Mode: ON' : 'Swap Students'}</span>
            </button>

            <button
              type="button"
              onClick={actions.rerollAllNames}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3.5 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Dices className="h-4 w-4" aria-hidden="true" />
              <span>New Names</span>
            </button>

            {isAnimating ? (
              <button
                type="button"
                onClick={actions.skipAnimation}
                className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#111111] px-5 text-sm font-bold text-[#60A5FA] shadow-[4px_4px_0_#2563EB]"
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                <span>Skip Reveal</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowPrep(false)
                  setSpotlightTeamId(null)
                  setSwapFirstId(null)
                  actions.triggerDeal({ style: slot.dealStyle })
                }}
                className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                <span>Re-Deal Teams</span>
                <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 font-mono-num text-[11px]">
                  Space
                </kbd>
              </button>
            )}
          </div>
        </section>

        {/* Collapsible Prep Drawer (Phase 1 Setup) */}
        {showPrep && (
          <section
            aria-label="Deal Setup"
            className="rounded-xl border-[3px] border-[#111111] bg-[#111111] p-5 text-white shadow-[6px_6px_0_#2563EB]"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Step 1: Split */}
              <div className="rounded-lg border-2 border-white/20 bg-white/5 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                  1. Split Size
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={slot.mode === 'byTeams'}
                    onClick={() => actions.updateSlot({ mode: 'byTeams' })}
                    className={`min-h-10 rounded border-2 text-xs font-bold ${
                      slot.mode === 'byTeams'
                        ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                        : 'border-white/25 bg-transparent text-neutral-300'
                    }`}
                  >
                    By # of Teams
                  </button>
                  <button
                    type="button"
                    aria-pressed={slot.mode === 'bySize'}
                    onClick={() => actions.updateSlot({ mode: 'bySize' })}
                    className={`min-h-10 rounded border-2 text-xs font-bold ${
                      slot.mode === 'bySize'
                        ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                        : 'border-white/25 bg-transparent text-neutral-300'
                    }`}
                  >
                    By Team Size
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-md border-2 border-white/25 bg-black/30 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => adjustCount(-1)}
                    aria-label="Decrease"
                    className="flex h-9 w-9 items-center justify-center rounded border-2 border-white/40 bg-white/10 text-white hover:bg-white/20"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div className="text-center">
                    <div className="font-mono-num text-2xl font-extrabold">
                      {slot.mode === 'byTeams' ? slot.teamCount : slot.teamSize}
                    </div>
                    <div className="text-[11px] text-neutral-300">
                      {slot.mode === 'byTeams' ? 'Teams' : 'Students per team'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => adjustCount(1)}
                    aria-label="Increase"
                    className="flex h-9 w-9 items-center justify-center rounded border-2 border-white/40 bg-white/10 text-white hover:bg-white/20"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 font-mono-num text-xs text-[#60A5FA]">
                  {layoutPreview.summary}
                </div>
              </div>

              {/* Step 2: Team Names */}
              <div className="rounded-lg border-2 border-white/20 bg-white/5 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                  2. Team Names
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {NAME_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={slot.nameTheme === t.id}
                      onClick={() =>
                        actions.updateSlot({ nameTheme: t.id as NameTheme })
                      }
                      className={`rounded-md border-2 p-2 text-left ${
                        slot.nameTheme === t.id
                          ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                          : 'border-white/25 bg-black/20 text-neutral-200 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-xs font-bold">{t.label}</div>
                      <div className="text-[11px] opacity-80">{t.sample}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Reveal Pacing + Launch */}
              <div className="flex flex-col justify-between rounded-lg border-2 border-white/20 bg-white/5 p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                    3. Deal Animation
                  </div>
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {dealStyleOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={slot.dealStyle === opt.id}
                        onClick={() => actions.updateSlot({ dealStyle: opt.id })}
                        className={`flex items-center justify-between rounded border-2 px-3 py-1.5 text-xs font-bold ${
                          slot.dealStyle === opt.id
                            ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                            : 'border-white/25 bg-black/20 text-neutral-200'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="text-[10px] opacity-80">{opt.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPrep(false)
                    setSpotlightTeamId(null)
                    actions.triggerDeal({ style: slot.dealStyle, rerollNames: true })
                  }}
                  className="tactile-press mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-white bg-[#2563EB] text-base font-bold text-white shadow-[4px_4px_0_#60A5FA] hover:bg-[#1D4ED8]"
                >
                  <Shuffle className="h-5 w-5" aria-hidden="true" />
                  <span>Deal Teams Now</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Swap Mode Helper Banner */}
        {swapMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[3px] border-[#111111] bg-[#EFF6FF] px-4 py-2.5 text-sm font-bold text-[#111111]">
            <span>
              {swapFirstId ? (
                <>
                  Picked up{' '}
                  <strong className="text-[#2563EB]">
                    {studentById.get(swapFirstId)?.name}
                  </strong>{' '}
                  — now click any other Student to swap them.
                </>
              ) : (
                'Swap Mode ON — click two Students in any teams to swap them.'
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setSwapMode(false)
                setSwapFirstId(null)
              }}
              className="rounded border-2 border-[#111111] bg-white px-3 py-1 text-xs font-bold"
            >
              Done Swapping
            </button>
          </div>
        )}

        {/* Giant Projector Team Arena */}
        <section
          aria-label="Projector Team Arena"
          className={`grid gap-5 ${arenaGridClass}`}
        >
          {visibleTeams.map((team, tIdx) => {
            const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
            const isWinner = lastWinningTeamId === team.id
            const isSpotlighted = spotlightTeamId === team.id
            const isTeamRevealing = dealAnim.revealingTeamIndex === tIdx

            return (
              <article
                key={team.id}
                className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111] ${
                  isWinner
                    ? 'ring-4 ring-[#16A34A] ring-offset-2'
                    : isTeamRevealing
                      ? 'ring-4 ring-[#2563EB] ring-offset-2'
                      : ''
                }`}
              >
                {/* Oversized Projector Team Header */}
                <div
                  className="flex items-center justify-between gap-2 rounded-t-[9px] border-b-[3px] border-[#111111] px-4 py-4"
                  style={{ backgroundColor: palette.bg, color: palette.ink }}
                >
                  <div className="min-w-0">
                    <div className="font-mono-num text-xs font-bold uppercase opacity-85">
                      {team.memberIds.length} Students
                    </div>
                    <h2 className="truncate text-2xl font-bold tracking-tight">
                      {team.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSpotlightTeamId(isSpotlighted ? null : team.id)
                    }
                    aria-label={
                      isSpotlighted
                        ? `Show all teams`
                        : `Spotlight ${team.name}`
                    }
                    title={isSpotlighted ? 'Show all teams' : 'Spotlight this team'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111] shadow-[2px_2px_0_#111111]"
                  >
                    {isSpotlighted ? (
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Big Back-Row Student List */}
                <ul className="flex flex-1 flex-col gap-3 p-4">
                  {team.memberIds.map((sid) => {
                    const student = studentById.get(sid)
                    if (!student) return null
                    const isRevealed = !isAnimating || revealedSet.has(sid)
                    const isPicked = swapFirstId === sid
                    const att = getAttendance(activeClass, sid)

                    if (!isRevealed) {
                      return (
                        <li
                          key={sid}
                          className="flex h-[66px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-sm font-bold text-neutral-400"
                        >
                          ···
                        </li>
                      )
                    }

                    return (
                      <li
                        key={sid}
                        className={`animate-card-land flex items-center gap-3 rounded-lg border-[3px] border-[#111111] px-3 py-2.5 ${
                          isPicked
                            ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]'
                            : 'bg-white shadow-[3px_3px_0_#111111]'
                        }`}
                      >
                        <DoodleAvatar
                          avatar={student.avatar}
                          size={44}
                          className="shrink-0 rounded-full border-2 border-[#111111]"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xl font-bold leading-tight">
                            {student.name}
                          </div>
                          {att === 'late' && (
                            <span className="inline-block rounded border border-[#C2410C] bg-[#FFF7ED] px-1.5 text-[10px] font-bold uppercase text-[#C2410C]">
                              Late
                            </span>
                          )}
                        </div>

                        {swapMode ? (
                          <button
                            type="button"
                            onClick={() => handleSwapClick(sid)}
                            aria-pressed={isPicked}
                            className={`min-h-10 rounded-md border-2 border-[#111111] px-3 text-xs font-bold ${
                              isPicked
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                            }`}
                          >
                            {isPicked ? 'Selected' : 'Swap'}
                          </button>
                        ) : (
                          /* Quick +1 Point stamp right on any Student card (Map #2 standing pref) */
                          <button
                            type="button"
                            onClick={() => actions.awardStudentPoint(sid, 1)}
                            aria-label={`Award +1 Point to ${student.name}`}
                            title="Quick +1 Point"
                            className="tactile-press flex h-10 min-w-11 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] px-2.5 font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            +1
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>

                {/* Crown Winner Button → Opens Native <dialog> Spotlight */}
                <div className="rounded-b-[9px] border-t-[3px] border-[#111111] bg-[#F7F5EE] p-3.5">
                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() => setAwardModalTeamId(team.id)}
                    className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] px-4 text-base font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                      isWinner
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {isWinner ? 'Winning Team! Crown Again' : 'Crown Winning Team'}
                    </span>
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      </div>

      {/* Native <dialog> Winning Team Spotlight Modal (mirrors Name Picker Winner Spotlight) */}
      <NativeDialog
        open={awardModalTeam !== null}
        onClose={() => setAwardModalTeamId(null)}
        labelledBy="winning-team-title"
      >
        {awardModalTeam && (
          <div className="animate-winner-pop w-[min(92vw,600px)] rounded-2xl border-[4px] border-[#111111] bg-white shadow-[10px_10px_0_#111111]">
            <div
              className="flex items-center justify-between gap-3 rounded-t-[12px] border-b-[3px] border-[#111111] px-6 py-4"
              style={{
                backgroundColor:
                  TEAM_PALETTES[awardModalTeam.colorIndex % TEAM_PALETTES.length].bg,
                color:
                  TEAM_PALETTES[awardModalTeam.colorIndex % TEAM_PALETTES.length].ink,
              }}
            >
              <div className="flex items-center gap-2.5">
                <Trophy className="h-7 w-7" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-90">
                    Winning Team Spotlight
                  </div>
                  <h2 id="winning-team-title" className="text-3xl font-bold">
                    {awardModalTeam.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAwardModalTeamId(null)}
                aria-label="Close Winning Team modal"
                className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm font-bold text-neutral-700">
                Every present member gets the award (no cumulative totals shown on projector):
              </p>

              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {awardModalTeam.memberIds.map((sid) => {
                  const st = studentById.get(sid)
                  if (!st) return null
                  return (
                    <li
                      key={sid}
                      className="flex items-center gap-2.5 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-2.5"
                    >
                      <DoodleAvatar
                        avatar={st.avatar}
                        size={40}
                        className="shrink-0 rounded-full border-2 border-[#111111]"
                      />
                      <span className="truncate text-base font-bold">
                        {st.name}
                      </span>
                    </li>
                  )
                })}
              </ul>

              <div className="mt-6 grid grid-cols-4 gap-3">
                {[1, 2, 3, 5].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => {
                      actions.awardTeamPoints(awardModalTeam.id, pts)
                      setAwardModalTeamId(null)
                    }}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#16A34A] text-white shadow-[4px_4px_0_#111111] hover:bg-[#15803D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="font-mono-num text-2xl font-extrabold leading-none">
                      +{pts}
                    </span>
                    <span className="mt-1 text-[11px] font-bold uppercase opacity-90">
                      Key {pts}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </NativeDialog>
    </AppShell>
  )
}
