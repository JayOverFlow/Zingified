import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Check,
  Dices,
  Edit3,
  FastForward,
  Minus,
  Plus,
  Shuffle,
  Sparkles,
  Trophy,
  UserX,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import {
  NAME_THEMES,
  TEAM_PALETTES,
  getAttendance,
  type GroupContext,
  type NameTheme,
} from './groupData'

// Variant A — "Dealer's Table"
// Full-width classroom tabletop: compact top control strip, physical center card deck
// with riffle-shuffle & round-robin card deal, click-to-swap tweaks, and inline
// Winning Team +N stepper per team zone.
export function VariantA({ ctx }: { ctx: GroupContext }) {
  const {
    activeClass,
    eligible,
    absent,
    benched,
    layoutPreview,
    dealAnim,
    lastWinningTeamId,
    actions,
  } = ctx
  const slot = activeClass.groupSlot

  const [selectedSwapId, setSelectedSwapId] = useState<string | null>(null)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [awardOpenTeamId, setAwardOpenTeamId] = useState<string | null>(null)
  const [showSkippedDrawer, setShowSkippedDrawer] = useState(false)

  const studentById = new Map(activeClass.students.map((s) => [s.id, s]))
  const isAnimating =
    dealAnim.phase === 'shuffling' || dealAnim.phase === 'dealing'
  const revealedSet = new Set(dealAnim.revealedIds)

  useEffect(() => {
    setSelectedSwapId(null)
    setAwardOpenTeamId(null)
    setEditingTeamId(null)
  }, [activeClass.id])

  // Space shortcut triggers Shuffle & Deal (or skips animation while dealing)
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
      if (e.code === 'Space') {
        e.preventDefault()
        if (isAnimating) {
          actions.skipAnimation()
        } else {
          setSelectedSwapId(null)
          setAwardOpenTeamId(null)
          actions.triggerDeal({ style: 'cardDeal' })
        }
      } else if (e.key === 'Escape' && selectedSwapId) {
        setSelectedSwapId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, isAnimating, selectedSwapId])

  const selectedStudent = selectedSwapId
    ? studentById.get(selectedSwapId) ?? null
    : null

  const handleStudentClick = (studentId: string) => {
    if (isAnimating) return
    if (!selectedSwapId) {
      setSelectedSwapId(studentId)
      return
    }
    if (selectedSwapId === studentId) {
      setSelectedSwapId(null)
      return
    }
    actions.swapStudents(selectedSwapId, studentId)
    setSelectedSwapId(null)
  }

  const startRename = (teamId: string, currentName: string) => {
    setEditingTeamId(teamId)
    setEditDraft(currentName)
  }

  const commitRename = (teamId: string) => {
    if (editDraft.trim()) {
      actions.renameTeam(teamId, editDraft)
    }
    setEditingTeamId(null)
  }

  const adjustNumber = (delta: number) => {
    if (slot.mode === 'byTeams') {
      const next = Math.min(8, Math.max(2, slot.teamCount + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamCount: next })
    } else {
      const next = Math.min(8, Math.max(2, slot.teamSize + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamSize: next })
    }
  }

  const gridColsClass =
    slot.teams.length <= 2
      ? 'grid-cols-1 md:grid-cols-2'
      : slot.teams.length === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : slot.teams.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const flyingStudent = dealAnim.flyingCard
    ? studentById.get(dealAnim.flyingCard.studentId)
    : null
  const flyingTeam = dealAnim.flyingCard
    ? slot.teams[dealAnim.flyingCard.teamIndex]
    : null

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant A · Dealer's Table (Center Deck + Flying Card Deal)"
    >
      <div className="flex flex-col gap-5">
        {/* Top Deal Control Strip */}
        <section
          aria-label="Deal controls"
          className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Mode + Stepper */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Grouping mode"
                className="inline-flex rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] p-1"
              >
                <button
                  type="button"
                  aria-pressed={slot.mode === 'byTeams'}
                  onClick={() =>
                    actions.triggerDeal({
                      style: 'instant',
                      overrideMode: 'byTeams',
                    })
                  }
                  className={`min-h-10 rounded px-3 text-sm font-bold ${
                    slot.mode === 'byTeams'
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-white'
                  }`}
                >
                  By # of Teams
                </button>
                <button
                  type="button"
                  aria-pressed={slot.mode === 'bySize'}
                  onClick={() =>
                    actions.triggerDeal({
                      style: 'instant',
                      overrideMode: 'bySize',
                    })
                  }
                  className={`min-h-10 rounded px-3 text-sm font-bold ${
                    slot.mode === 'bySize'
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-white'
                  }`}
                >
                  By Team Size
                </button>
              </div>

              {/* Chunky Stepper */}
              <div className="flex items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] px-2 py-1">
                <button
                  type="button"
                  onClick={() => adjustNumber(-1)}
                  aria-label={
                    slot.mode === 'byTeams'
                      ? 'Decrease number of teams'
                      : 'Decrease team size'
                  }
                  className="tactile-press flex h-9 w-9 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="min-w-[84px] text-center">
                  <div className="font-mono-num text-xl leading-none font-extrabold">
                    {slot.mode === 'byTeams' ? slot.teamCount : slot.teamSize}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-neutral-600">
                    {slot.mode === 'byTeams' ? 'Teams' : 'Per Team'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => adjustNumber(1)}
                  aria-label={
                    slot.mode === 'byTeams'
                      ? 'Increase number of teams'
                      : 'Increase team size'
                  }
                  className="tactile-press flex h-9 w-9 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Team Name Theme */}
              <div className="flex items-center gap-2">
                <label htmlFor="va-theme" className="text-xs font-bold uppercase text-neutral-600">
                  Names
                </label>
                <select
                  id="va-theme"
                  value={slot.nameTheme}
                  onChange={(e) => {
                    const theme = e.target.value as NameTheme
                    actions.triggerDeal({
                      style: 'instant',
                      overrideTheme: theme,
                      rerollNames: true,
                    })
                  }}
                  className="min-h-11 rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold text-[#111111]"
                >
                  {NAME_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={actions.rerollAllNames}
                  aria-label="Reroll all team names"
                  title="Reroll all team names"
                  className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-[3px] border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Dices className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3">
              {isAnimating ? (
                <button
                  type="button"
                  onClick={actions.skipAnimation}
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#111111] px-5 text-base font-bold text-[#60A5FA] shadow-[4px_4px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <FastForward className="h-5 w-5" aria-hidden="true" />
                  <span>Skip Deal (Space)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSwapId(null)
                    setAwardOpenTeamId(null)
                    actions.triggerDeal({ style: 'cardDeal' })
                  }}
                  className="tactile-press inline-flex min-h-12 items-center gap-2.5 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Shuffle className="h-5 w-5" aria-hidden="true" />
                  <span>Shuffle &amp; Deal</span>
                  <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 font-mono-num text-xs">
                    Space
                  </kbd>
                </button>
              )}
            </div>
          </div>

          {/* Live Math + Skipped Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-neutral-300 pt-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-num font-bold text-[#111111]">
                {layoutPreview.summary}
              </span>
              {(absent.length > 0 || benched.length > 0) && (
                <button
                  type="button"
                  onClick={() => setShowSkippedDrawer((v) => !v)}
                  aria-expanded={showSkippedDrawer}
                  className="bg-absent-hatch inline-flex items-center gap-1.5 rounded-full border-2 border-[#DC2626] px-2.5 py-0.5 text-xs font-bold text-[#DC2626]"
                >
                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {absent.length} Absent skipped
                    {benched.length > 0 ? ` · ${benched.length} benched` : ''}
                  </span>
                </button>
              )}
            </div>
            <span className="text-xs font-medium text-neutral-600">
              Tip: Click any two Students to swap them between teams.
            </span>
          </div>

          {showSkippedDrawer && (
            <div className="bg-absent-hatch mt-3 flex flex-wrap items-center gap-2 rounded-lg border-2 border-[#DC2626] p-3">
              <span className="text-xs font-bold uppercase text-[#DC2626]">
                Skipped from deal:
              </span>
              {absent.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold"
                >
                  {s.name}{' '}
                  <span className="text-[#DC2626]">(Absent)</span>
                </span>
              ))}
              {benched.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => actions.toggleBenchStudent(s.id)}
                  className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#EFF6FF]"
                >
                  {s.name} (Benched · Click to return)
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Physical Center Card Deck Stage */}
        <section
          aria-label="Card Dealer Deck"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white shadow-[5px_5px_0_#2563EB]"
        >
          <div className="flex items-center gap-5">
            {/* Tactile Card Stack Graphic */}
            <div className="relative h-16 w-24 shrink-0" aria-hidden="true">
              <div
                className={`absolute inset-0 rounded-md border-[3px] border-[#111111] bg-[#2563EB] shadow-[3px_3px_0_#60A5FA] ${
                  dealAnim.phase === 'shuffling' ? 'animate-deck-left' : '-rotate-3'
                }`}
              />
              <div
                className={`absolute inset-0 flex flex-col items-center justify-center rounded-md border-[3px] border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#2563EB] ${
                  dealAnim.phase === 'shuffling' ? 'animate-deck-right' : 'rotate-2'
                }`}
              >
                <span className="font-mono-num text-xl font-extrabold leading-none">
                  {dealAnim.phase === 'dealing'
                    ? Math.max(0, eligible.length - dealAnim.revealedIds.length)
                    : eligible.length}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                  {dealAnim.phase === 'dealing' ? 'Left' : 'Deck'}
                </span>
              </div>
            </div>

            <div>
              {dealAnim.phase === 'shuffling' && (
                <>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                    Riffle Shuffling Deck...
                  </div>
                  <div className="text-xl font-bold">
                    Mixing {eligible.length} Student cards
                  </div>
                </>
              )}

              {dealAnim.phase === 'dealing' && flyingStudent && flyingTeam && (
                <>
                  <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                    Dealing Card {dealAnim.flyingCard?.step} of {dealAnim.flyingCard?.total}
                  </div>
                  <div className="flex items-center gap-2 text-xl font-bold">
                    <span>{flyingStudent.name}</span>
                    <span className="text-[#60A5FA]">→</span>
                    <span
                      className="rounded border-2 border-white px-2 py-0.5 text-base"
                      style={{
                        backgroundColor:
                          TEAM_PALETTES[flyingTeam.colorIndex % TEAM_PALETTES.length].bg,
                      }}
                    >
                      {flyingTeam.name}
                    </span>
                  </div>
                </>
              )}

              {!isAnimating && !selectedStudent && (
                <>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                    Table Ready
                  </div>
                  <div className="text-lg font-bold sm:text-xl">
                    {slot.teams.length} Teams Dealt · Hit{' '}
                    <span className="underline decoration-[#60A5FA] decoration-2 underline-offset-4">
                      Shuffle &amp; Deal
                    </span>{' '}
                    to deal fresh cards
                  </div>
                </>
              )}

              {!isAnimating && selectedStudent && (
                <>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                    Card Picked Up — Swap Mode
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-lg font-bold">
                    <span>
                      Moving <strong className="text-[#60A5FA]">{selectedStudent.name}</strong> — click another Student to swap, or click “Move here” on any team
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSwapId(null)}
                      className="inline-flex items-center gap-1 rounded border-2 border-white/50 bg-white/10 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/20"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="hidden items-center gap-2 font-mono-num text-xs text-neutral-300 md:flex">
            <Sparkles className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
            <span>Round-robin card deal · Balanced sizes</span>
          </div>
        </section>

        {/* Team Zones Grid */}
        <section
          aria-label="Dealt Teams"
          className={`grid gap-5 ${gridColsClass}`}
        >
          {slot.teams.map((team) => {
            const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
            const isWinner = lastWinningTeamId === team.id
            const isEditing = editingTeamId === team.id
            const isAwardOpen = awardOpenTeamId === team.id
            const canMoveHere =
              selectedSwapId !== null && !team.memberIds.includes(selectedSwapId)

            return (
              <article
                key={team.id}
                className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[5px_5px_0_#111111] ${
                  isWinner ? 'ring-4 ring-[#16A34A] ring-offset-2' : ''
                }`}
              >
                {/* Color-Block Team Header */}
                <div
                  className="flex items-center justify-between gap-2 rounded-t-[9px] border-b-[3px] border-[#111111] px-4 py-3"
                  style={{ backgroundColor: palette.bg, color: palette.ink }}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        commitRename(team.id)
                      }}
                      className="flex flex-1 items-center gap-1.5"
                    >
                      <label htmlFor={`rename-${team.id}`} className="sr-only">
                        Team name
                      </label>
                      <input
                        id={`rename-${team.id}`}
                        type="text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        autoFocus
                        className="w-full rounded border-2 border-[#111111] bg-white px-2 py-1 text-base font-bold text-[#111111]"
                      />
                      <button
                        type="submit"
                        aria-label="Save team name"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-[#16A34A] text-white"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-xl font-bold tracking-tight">
                        {team.name}
                      </h2>
                      <span className="shrink-0 rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
                        {team.memberIds.length}
                      </span>
                    </div>
                  )}

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startRename(team.id, team.name)}
                        aria-label={`Rename ${team.name}`}
                        title="Rename team"
                        className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] bg-white/95 text-[#111111] hover:bg-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.rerollTeamName(team.id)}
                        aria-label={`Reroll name for ${team.name}`}
                        title="Reroll team name"
                        className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] bg-white/95 text-[#111111] hover:bg-white"
                      >
                        <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Dealt Student Cards */}
                <ul className="flex flex-1 flex-col gap-2.5 p-3.5">
                  {team.memberIds.map((sid) => {
                    const student = studentById.get(sid)
                    if (!student) return null
                    const isRevealed =
                      !isAnimating || revealedSet.has(sid)
                    const isSelected = selectedSwapId === sid
                    const att = getAttendance(activeClass, sid)

                    if (!isRevealed) {
                      return (
                        <li
                          key={sid}
                          className="flex h-[58px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-xs font-bold text-neutral-400"
                        >
                          Waiting for card...
                        </li>
                      )
                    }

                    return (
                      <li key={sid} className="animate-card-land">
                        <button
                          type="button"
                          onClick={() => handleStudentClick(sid)}
                          aria-pressed={isSelected}
                          className={`tactile-press flex w-full items-center gap-3 rounded-lg border-2 border-[#111111] px-3 py-2 text-left ${
                            isSelected
                              ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB] ring-2 ring-[#2563EB]'
                              : 'bg-white shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE]'
                          }`}
                        >
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={40}
                            className="shrink-0 rounded-full border-2 border-[#111111]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-lg font-bold leading-tight">
                              {student.name}
                            </div>
                            {att === 'late' && (
                              <span className="inline-block rounded border border-[#C2410C] bg-[#FFF7ED] px-1.5 text-[10px] font-bold uppercase text-[#C2410C]">
                                Late · Eligible
                              </span>
                            )}
                          </div>
                          <ArrowLeftRight
                            className={`h-4 w-4 shrink-0 ${
                              isSelected ? 'text-[#2563EB]' : 'text-neutral-400'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    )
                  })}

                  {canMoveHere && (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedSwapId) {
                            actions.moveStudentToTeam(selectedSwapId, team.id)
                            setSelectedSwapId(null)
                          }
                        }}
                        className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#2563EB] bg-[#EFF6FF] px-3 py-2 text-sm font-bold text-[#2563EB] hover:bg-[#DBEAFE]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Move {selectedStudent?.name.split(' ')[0]} here</span>
                      </button>
                    </li>
                  )}
                </ul>

                {/* Winning Team +N Inline Footer */}
                <div className="border-t-[3px] border-[#111111] bg-[#F7F5EE] p-3 rounded-b-[9px]">
                  {isAwardOpen ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>Award every member of {team.name}:</span>
                        <button
                          type="button"
                          onClick={() => setAwardOpenTeamId(null)}
                          aria-label="Cancel award"
                          className="rounded p-0.5 hover:bg-neutral-200"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 5].map((pts) => (
                          <button
                            key={pts}
                            type="button"
                            onClick={() => {
                              actions.awardTeamPoints(team.id, pts)
                              setAwardOpenTeamId(null)
                            }}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#16A34A] font-mono-num text-base font-extrabold text-white shadow-[3px_3px_0_#111111] hover:bg-[#15803D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            +{pts}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isAnimating}
                      onClick={() => setAwardOpenTeamId(team.id)}
                      className={`tactile-press flex min-h-11 w-full items-center justify-center gap-2 rounded-md border-2 border-[#111111] px-3 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                        isWinner
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isWinner ? 'Winning Team! Award again' : 'Winning Team +N'}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      </div>
    </AppShell>
  )
}
