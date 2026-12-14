import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Crown,
  Dices,
  Edit3,
  FastForward,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Unlock,
  UserMinus,
  UserPlus,
  UserX,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'
import {
  NAME_THEMES,
  TEAM_PALETTES,
  getAttendance,
  type GroupContext,
  type NameTheme,
} from './groupData'

// Variant D — "A+B+C Hybrid"
//   - From A: Compact top Deal Setup (no "Table Ready" bar) + direct click-to-swap Students
//   - From B: Group Score (+N per round to a team), Lock Student across Re-Deals,
//             Rules & Constraints modal (triggered beside Real Pace), Saved Groupings modal
//             (beside Rules), and Absent & Bench modal (from status pill)
//   - From C: Clean projector Groups Grid (no per-Student +1) + Crown Final Winner <dialog>
//             where Teacher picks Student Points (+1/+2/+3/+5) awarded to every present member
export function VariantD({ ctx }: { ctx: GroupContext }) {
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

  const [groupStep, setGroupStep] = useState<number>(1)
  const [selectedSwapId, setSelectedSwapId] = useState<string | null>(null)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')

  // Modals (all native <dialog>)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [savedOpen, setSavedOpen] = useState(false)
  const [benchOpen, setBenchOpen] = useState(false)
  const [crownTeamId, setCrownTeamId] = useState<string | null>(null)

  // Modal form drafts
  const [pairA, setPairA] = useState<string>('')
  const [pairB, setPairB] = useState<string>('')
  const [presetLabel, setPresetLabel] = useState('')

  const studentById = new Map(activeClass.students.map((s) => [s.id, s]))
  const isAnimating =
    dealAnim.phase === 'shuffling' || dealAnim.phase === 'dealing'
  const revealedSet = new Set(dealAnim.revealedIds)
  const anyModalOpen = rulesOpen || savedOpen || benchOpen || crownTeamId !== null

  const crownTeam = crownTeamId
    ? slot.teams.find((t) => t.id === crownTeamId) ?? null
    : null

  useEffect(() => {
    setSelectedSwapId(null)
    setEditingTeamId(null)
    setCrownTeamId(null)
    setPairA(eligible[0]?.id ?? '')
    setPairB(eligible[1]?.id ?? '')
  }, [activeClass.id])

  // Keyboard shortcut: Space deals/skips when no modal is open (no point-award keys in Crown modal)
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

      if (anyModalOpen) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (isAnimating) {
          actions.skipAnimation()
        } else {
          setSelectedSwapId(null)
          actions.triggerDeal({ style: 'cardDeal' })
        }
      } else if (e.key === 'Escape' && selectedSwapId) {
        setSelectedSwapId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, anyModalOpen, isAnimating, selectedSwapId])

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

  const adjustNumber = (delta: number) => {
    if (slot.mode === 'byTeams') {
      const next = Math.min(8, Math.max(2, slot.teamCount + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamCount: next })
    } else {
      const next = Math.min(8, Math.max(2, slot.teamSize + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamSize: next })
    }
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

  const lockedCount = Object.keys(slot.lockedByTeam).length
  const maxGroupScore = Math.max(0, ...slot.teams.map((t) => t.score))
  const hasAnyScore = maxGroupScore > 0

  const violatedPairCount = slot.keepApartPairs.filter(([a, b]) =>
    slot.teams.some((t) => t.memberIds.includes(a) && t.memberIds.includes(b)),
  ).length

  const activeRulesCount =
    slot.keepApartPairs.length + (slot.pickCaptains ? 1 : 0) + (!slot.skipAbsent ? 1 : 0)

  const gridColsClass =
    slot.teams.length <= 2
      ? 'grid-cols-1 md:grid-cols-2'
      : slot.teams.length === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : slot.teams.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const headerButtons = (
    <>
      <button
        type="button"
        onClick={() => setSavedOpen(true)}
        className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Saved</span>
        {slot.savedPresets.length > 0 && (
          <span className="rounded bg-[#111111] px-1.5 py-0.5 font-mono-num text-[10px] text-[#60A5FA]">
            {slot.savedPresets.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setRulesOpen(true)}
        className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Rules</span>
        {activeRulesCount > 0 && (
          <span className="rounded bg-[#2563EB] px-1.5 py-0.5 font-mono-num text-[10px] text-white">
            {activeRulesCount}
          </span>
        )}
      </button>
    </>
  )

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant D · A+B+C Hybrid (Deal Setup + Group Score + Crown Final Winner + Modals)"
      headerExtra={headerButtons}
    >
      <div className="flex flex-col gap-5">
        {/* Top Deal Setup Strip (from A — NO "Table Ready" bar) */}
        <section
          aria-label="Deal Setup"
          className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Mode + Stepper + Team Name Theme */}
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
                <div className="min-w-[82px] text-center">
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

              {/* Team Name Theme + Reroll */}
              <div className="flex items-center gap-2">
                <label
                  htmlFor="vd-theme"
                  className="text-xs font-bold uppercase text-neutral-600"
                >
                  Names
                </label>
                <select
                  id="vd-theme"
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
                  <span>
                    {dealAnim.flyingCard
                      ? `Dealing ${dealAnim.flyingCard.step}/${dealAnim.flyingCard.total} · Skip`
                      : 'Shuffling… Skip'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSwapId(null)
                    actions.triggerDeal({ style: 'cardDeal' })
                  }}
                  className="tactile-press inline-flex min-h-12 items-center gap-2.5 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Shuffle className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {lockedCount > 0
                      ? `Re-Deal (Keep ${lockedCount} Locked)`
                      : 'Shuffle & Deal'}
                  </span>
                  <kbd className="rounded border border-white/40 bg-black/20 px-1.5 py-0.5 font-mono-num text-xs">
                    Space
                  </kbd>
                </button>
              )}
            </div>
          </div>

          {/* Slim Status & Group Point Increment Line */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-neutral-200 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-num text-sm font-bold text-[#111111]">
                {layoutPreview.summary}
              </span>

              {/* Clickable Absent & Bench pill → opens Bench modal */}
              <button
                type="button"
                onClick={() => setBenchOpen(true)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border-2 px-3 py-0.5 text-xs font-bold transition-colors ${
                  absent.length > 0 || benched.length > 0
                    ? 'bg-absent-hatch border-[#DC2626] text-[#DC2626] hover:bg-[#FEE2E2]'
                    : 'border-[#111111] bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                }`}
              >
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {absent.length > 0
                    ? `${absent.length} Absent`
                    : '0 Absent'}
                  {benched.length > 0 ? ` · ${benched.length} Benched` : ''}
                  {' · Bench'}
                </span>
              </button>
            </div>

            {/* Group Round Points Stepper (from B, scoped cleanly to group scoring) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase tracking-wide text-neutral-600">
                Group Tap:
              </span>
              <div
                role="group"
                aria-label="Group points per tap"
                className="flex items-center gap-1"
              >
                {[1, 2, 3, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={groupStep === n}
                    onClick={() => setGroupStep(n)}
                    className={`min-h-8 min-w-9 rounded border-2 border-[#111111] font-mono-num text-xs font-extrabold ${
                      groupStep === n
                        ? 'bg-[#111111] text-[#60A5FA]'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-white'
                    }`}
                  >
                    +{n}
                  </button>
                ))}
              </div>
              {hasAnyScore && (
                <button
                  type="button"
                  onClick={actions.resetTeamScores}
                  className="inline-flex min-h-8 items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 text-xs font-bold text-neutral-700 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset Scores</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Contextual Swap Banner (appears ONLY when a Student card is picked up) */}
        {!isAnimating && selectedStudent && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[3px] border-[#2563EB] bg-[#EFF6FF] px-4 py-2.5 text-sm font-bold text-[#111111] shadow-[4px_4px_0_#111111]">
            <span className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>
                Picked up{' '}
                <strong className="text-[#2563EB]">{selectedStudent.name}</strong> —
                click another Student to swap, or click &ldquo;Move here&rdquo; on any
                team.
              </span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedSwapId(null)}
              className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          </div>
        )}

        {/* Projector Groups Grid (clean C-style cards, NO per-Student +1, Group Score in header, Crown Final Winner footer) */}
        <section aria-label="Teams Grid" className={`grid gap-5 ${gridColsClass}`}>
          {slot.teams.map((team) => {
            const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
            const isCrowned = lastWinningTeamId === team.id
            const isLeader = hasAnyScore && team.score === maxGroupScore
            const isEditing = editingTeamId === team.id
            const canMoveHere =
              selectedSwapId !== null && !team.memberIds.includes(selectedSwapId)

            return (
              <article
                key={team.id}
                className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111] ${
                  isCrowned
                    ? 'ring-4 ring-[#16A34A] ring-offset-2'
                    : isLeader
                      ? 'ring-3 ring-[#2563EB] ring-offset-2'
                      : ''
                }`}
              >
                {/* Oversized Color-Block Team Header + Group Points */}
                <div
                  className="flex flex-col gap-2.5 rounded-t-[9px] border-b-[3px] border-[#111111] px-4 py-3.5"
                  style={{ backgroundColor: palette.bg, color: palette.ink }}
                >
                  <div className="flex items-start justify-between gap-2">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          commitRename(team.id)
                        }}
                        className="flex flex-1 items-center gap-1.5"
                      >
                        <label htmlFor={`vd-rename-${team.id}`} className="sr-only">
                          Team name
                        </label>
                        <input
                          id={`vd-rename-${team.id}`}
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          autoFocus
                          className="w-full rounded border-2 border-[#111111] bg-white px-2 py-1 text-lg font-bold text-[#111111]"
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
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono-num text-xs font-bold uppercase opacity-90">
                          <span>{team.memberIds.length} Students</span>
                          {isLeader && (
                            <span className="rounded border border-[#111111] bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                              LEAD
                            </span>
                          )}
                        </div>
                        <h2 className="truncate text-2xl font-bold tracking-tight">
                          {team.name}
                        </h2>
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

                  {/* Live Group Score Tally + Direct +N Group Point Button */}
                  <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-white px-2.5 py-1.5 text-[#111111]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono-num text-2xl font-extrabold leading-none">
                        {team.score}
                      </span>
                      <span className="text-xs font-bold uppercase text-neutral-600">
                        {team.score === 1 ? 'group pt' : 'group pts'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {team.score > 0 && (
                        <button
                          type="button"
                          onClick={() => actions.addTeamScore(team.id, -1)}
                          aria-label={`Subtract 1 group point from ${team.name}`}
                          title="Undo 1 group point"
                          className="flex h-9 w-8 items-center justify-center rounded border-2 border-[#111111] bg-[#F7F5EE] font-mono-num text-xs font-extrabold text-[#111111] hover:bg-[#FEF2F2]"
                        >
                          -1
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isAnimating}
                        onClick={() => actions.addTeamScore(team.id, groupStep)}
                        aria-label={`Add +${groupStep} group points to ${team.name}`}
                        className="tactile-press inline-flex h-9 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        <span>+{groupStep}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Big Back-Row Student List (Click-to-Swap + Lock for Reshuffle, NO per-Student +1) */}
                <ul className="flex flex-1 flex-col gap-2.5 p-3.5">
                  {team.memberIds.map((sid) => {
                    const student = studentById.get(sid)
                    if (!student) return null
                    const isRevealed = !isAnimating || revealedSet.has(sid)
                    const isSelected = selectedSwapId === sid
                    const isLocked = slot.lockedByTeam[sid] === team.id
                    const isCaptain = slot.pickCaptains && team.captainId === sid
                    const att = getAttendance(activeClass, sid)

                    if (!isRevealed) {
                      return (
                        <li
                          key={sid}
                          className="flex h-[62px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-xs font-bold text-neutral-400"
                        >
                          Dealing card...
                        </li>
                      )
                    }

                    return (
                      <li
                        key={sid}
                        className={`animate-card-land flex items-center gap-2 rounded-lg border-[2.5px] border-[#111111] pr-2 ${
                          isSelected
                            ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB] ring-2 ring-[#2563EB]'
                            : isLocked
                              ? 'bg-[#F7F5EE] shadow-[3px_3px_0_#111111]'
                              : 'bg-white shadow-[3px_3px_0_#111111]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleStudentClick(sid)}
                          aria-pressed={isSelected}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-l-md px-3 py-2.5 text-left"
                        >
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={42}
                            className="shrink-0 rounded-full border-2 border-[#111111]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-lg font-bold leading-tight sm:text-xl">
                              {student.name}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1">
                              {isCaptain && (
                                <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                  <Crown className="h-3 w-3" aria-hidden="true" />
                                  Captain
                                </span>
                              )}
                              {att === 'late' && (
                                <span className="rounded border border-[#C2410C] bg-[#FFF7ED] px-1.5 text-[10px] font-bold uppercase text-[#C2410C]">
                                  Late
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {slot.pickCaptains && !isCaptain && (
                            <button
                              type="button"
                              onClick={() => actions.setCaptain(team.id, sid)}
                              aria-label={`Make ${student.name} captain`}
                              title="Make Captain"
                              className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] bg-white text-neutral-500 hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                            >
                              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => actions.toggleLockStudent(sid, team.id)}
                            aria-pressed={isLocked}
                            aria-label={
                              isLocked
                                ? `Unlock ${student.name}`
                                : `Lock ${student.name} to ${team.name} for reshuffle`
                            }
                            title={
                              isLocked
                                ? 'Locked — stays on this team on Re-Deal'
                                : 'Lock Student for reshuffle'
                            }
                            className={`flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] ${
                              isLocked
                                ? 'bg-[#111111] text-[#60A5FA]'
                                : 'bg-white text-neutral-500 hover:bg-[#F7F5EE]'
                            }`}
                          >
                            {isLocked ? (
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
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
                        <span>
                          Move {selectedStudent?.name.split(' ')[0]} here
                        </span>
                      </button>
                    </li>
                  )}
                </ul>

                {/* Crown Final Winner Footer (from C) */}
                <div className="rounded-b-[9px] border-t-[3px] border-[#111111] bg-[#F7F5EE] p-3">
                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() => setCrownTeamId(team.id)}
                    className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] px-4 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                      isCrowned
                        ? 'bg-[#16A34A] text-white'
                        : isLeader
                          ? 'bg-[#111111] text-[#60A5FA] hover:bg-neutral-800'
                          : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isCrowned
                        ? 'Final Winner! Award Again'
                        : 'Crown Final Winner'}
                    </span>
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      </div>

      {/* MODAL 1: Crown Final Winner Spotlight (<dialog>) → Awards real Student Points */}
      <NativeDialog
        open={crownTeam !== null}
        onClose={() => setCrownTeamId(null)}
        labelledBy="vd-crown-title"
      >
        {crownTeam && (
          <div className="animate-winner-pop w-[min(92vw,600px)] rounded-2xl border-[4px] border-[#111111] bg-white shadow-[10px_10px_0_#111111]">
            <div
              className="flex items-center justify-between gap-3 rounded-t-[12px] border-b-[3px] border-[#111111] px-6 py-4"
              style={{
                backgroundColor:
                  TEAM_PALETTES[crownTeam.colorIndex % TEAM_PALETTES.length].bg,
                color:
                  TEAM_PALETTES[crownTeam.colorIndex % TEAM_PALETTES.length].ink,
              }}
            >
              <div className="flex items-center gap-3">
                <Trophy className="h-8 w-8 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-mono-num text-xs font-bold uppercase tracking-wider opacity-90">
                    Final Winner · {crownTeam.score} Group{' '}
                    {crownTeam.score === 1 ? 'Pt' : 'Pts'}
                  </div>
                  <h2 id="vd-crown-title" className="text-3xl font-bold">
                    {crownTeam.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCrownTeamId(null)}
                aria-label="Close Final Winner modal"
                className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm font-bold text-neutral-700">
                Pick how many <strong>Student Points</strong> each present member earns on the Class Leaderboard:
              </p>

              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {crownTeam.memberIds.map((sid) => {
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
                      actions.awardTeamPoints(crownTeam.id, pts)
                      setCrownTeamId(null)
                    }}
                    className="tactile-press flex min-h-16 flex-col items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#16A34A] text-white shadow-[4px_4px_0_#111111] hover:bg-[#15803D] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span className="font-mono-num text-2xl font-extrabold leading-none">
                      +{pts}
                    </span>
                    <span className="mt-1 text-[11px] font-bold uppercase opacity-90">
                      Each
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* MODAL 2: Rules & Constraints (<dialog>, opened from Header beside Real Pace) */}
      <NativeDialog
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        labelledBy="vd-rules-title"
      >
        <div className="w-[min(92vw,520px)] rounded-2xl border-[4px] border-[#111111] bg-white shadow-[10px_10px_0_#111111]">
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white rounded-t-[12px]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
              <h2 id="vd-rules-title" className="text-xl font-bold">
                Rules &amp; Constraints
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              aria-label="Close Rules modal"
              className="flex h-9 w-9 items-center justify-center rounded border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-5 p-5">
            {/* Skip Absent Switch */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold">Skip Absent Students</div>
                <div className="text-xs text-neutral-600">
                  Absent Students are omitted; Late Students stay eligible
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={slot.skipAbsent}
                aria-label="Skip Absent Students"
                onClick={() =>
                  actions.updateSlot(
                    { skipAbsent: !slot.skipAbsent },
                    !slot.skipAbsent
                      ? 'Skipping Absent Students.'
                      : 'Including Absent Students in pool.',
                  )
                }
                className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-[#111111] transition-colors ${
                  slot.skipAbsent ? 'bg-[#111111]' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                    slot.skipAbsent
                      ? 'translate-x-5 bg-[#60A5FA]'
                      : 'translate-x-0.5 bg-white'
                  }`}
                />
              </button>
            </div>

            {/* Pick Captains Switch */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold">Pick Team Captain</div>
                <div className="text-xs text-neutral-600">
                  Assign a star Captain badge per team (click any Student crown to change)
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={slot.pickCaptains}
                aria-label="Pick Team Captain"
                onClick={() =>
                  actions.updateSlot(
                    { pickCaptains: !slot.pickCaptains },
                    !slot.pickCaptains
                      ? 'Team Captains enabled.'
                      : 'Team Captains hidden.',
                  )
                }
                className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-[#111111] transition-colors ${
                  slot.pickCaptains ? 'bg-[#111111]' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                    slot.pickCaptains
                      ? 'translate-x-5 bg-[#60A5FA]'
                      : 'translate-x-0.5 bg-white'
                  }`}
                />
              </button>
            </div>

            {/* Keep-Apart Pairs */}
            <div className="border-t-2 border-dashed border-neutral-200 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-base font-bold">Keep-Apart Pairs</div>
                  <div className="text-xs text-neutral-600">
                    Avoid placing these pairs on the same team when dealing
                  </div>
                </div>
                {slot.keepApartPairs.length > 0 && (
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      violatedPairCount === 0
                        ? 'text-[#16A34A]'
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {violatedPairCount === 0
                      ? 'All separated'
                      : `${violatedPairCount} overlap`}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="vd-ka-a" className="sr-only">
                  First Student to keep apart
                </label>
                <select
                  id="vd-ka-a"
                  value={pairA}
                  onChange={(e) => setPairA(e.target.value)}
                  className="min-h-10 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-bold"
                >
                  {activeClass.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <span className="font-mono-num text-sm font-extrabold text-neutral-500">
                  ≠
                </span>
                <label htmlFor="vd-ka-b" className="sr-only">
                  Second Student to keep apart
                </label>
                <select
                  id="vd-ka-b"
                  value={pairB}
                  onChange={(e) => setPairB(e.target.value)}
                  className="min-h-10 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-bold"
                >
                  {activeClass.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!pairA || !pairB || pairA === pairB}
                  onClick={() => actions.addKeepApart(pairA, pairB)}
                  className="min-h-10 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3.5 text-sm font-bold text-white disabled:opacity-40"
                >
                  Add
                </button>
              </div>

              {slot.keepApartPairs.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {slot.keepApartPairs.map(([a, b], idx) => (
                    <li
                      key={`${a}-${b}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold"
                    >
                      <span>
                        {studentById.get(a)?.name} ≠ {studentById.get(b)?.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => actions.removeKeepApart(idx)}
                        aria-label="Remove keep-apart pair"
                        className="text-neutral-600 hover:text-[#DC2626]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end border-t-2 border-neutral-200 pt-4">
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="tactile-press min-h-11 rounded-md border-[3px] border-[#111111] bg-[#111111] px-5 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#2563EB]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </NativeDialog>

      {/* MODAL 3: Saved Groupings (<dialog>, opened from Header beside Rules) */}
      <NativeDialog
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        labelledBy="vd-saved-title"
      >
        <div className="w-[min(92vw,480px)] rounded-2xl border-[4px] border-[#111111] bg-white shadow-[10px_10px_0_#111111]">
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white rounded-t-[12px]">
            <div className="flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
              <h2 id="vd-saved-title" className="text-xl font-bold">
                Saved Groupings
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSavedOpen(false)}
              aria-label="Close Saved Groupings modal"
              className="flex h-9 w-9 items-center justify-center rounded border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-4 p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!presetLabel.trim()) return
                actions.savePreset(presetLabel.trim())
                setPresetLabel('')
              }}
              className="flex gap-2"
            >
              <label htmlFor="vd-preset-name" className="sr-only">
                Grouping preset name
              </label>
              <input
                id="vd-preset-name"
                type="text"
                value={presetLabel}
                onChange={(e) => setPresetLabel(e.target.value)}
                placeholder="Save current teams as… (e.g. Lab Partners)"
                className="min-h-11 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
              />
              <button
                type="submit"
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
              >
                Save
              </button>
            </form>

            {slot.savedPresets.length === 0 ? (
              <p className="rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] p-4 text-center text-sm text-neutral-600">
                No saved groupings for this Class yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {slot.savedPresets.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        actions.loadPreset(p.id)
                        setSavedOpen(false)
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-base font-bold text-[#111111] hover:text-[#2563EB]">
                        {p.label}
                      </div>
                      <div className="font-mono-num text-xs text-neutral-600">
                        {p.teams.length} teams · Saved {p.savedAt}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.deletePreset(p.id)}
                      aria-label={`Delete ${p.label}`}
                      className="flex h-9 w-9 items-center justify-center rounded border-2 border-[#111111] bg-white text-neutral-600 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </NativeDialog>

      {/* MODAL 4: Absent & Bench (<dialog>, opened from status line pill) */}
      <NativeDialog
        open={benchOpen}
        onClose={() => setBenchOpen(false)}
        labelledBy="vd-bench-title"
      >
        <div className="w-[min(92vw,480px)] rounded-2xl border-[4px] border-[#111111] bg-white shadow-[10px_10px_0_#111111]">
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white rounded-t-[12px]">
            <div className="flex items-center gap-2">
              <UserX className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
              <h2 id="vd-bench-title" className="text-xl font-bold">
                Absent &amp; Bench
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setBenchOpen(false)}
              aria-label="Close Absent and Bench modal"
              className="flex h-9 w-9 items-center justify-center rounded border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-4 p-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Marked Absent in Roster ({absent.length})
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {absent.length === 0 ? (
                  <span className="text-sm text-neutral-500">
                    No Students marked Absent today.
                  </span>
                ) : (
                  absent.map((s) => (
                    <span
                      key={s.id}
                      className="bg-absent-hatch inline-flex items-center gap-1.5 rounded-md border-2 border-[#DC2626] px-2.5 py-1 text-xs font-bold text-[#DC2626]"
                    >
                      {s.name} (Absent)
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="border-t-2 border-dashed border-neutral-200 pt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Benched for This Activity ({benched.length})
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {benched.length === 0 ? (
                  <span className="text-sm text-neutral-500">
                    No Students benched.
                  </span>
                ) : (
                  benched.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => actions.toggleBenchStudent(s.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold hover:bg-[#EFF6FF]"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>{s.name} · Return to pool</span>
                    </button>
                  ))
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="vd-bench-select" className="sr-only">
                  Bench a Student temporarily
                </label>
                <select
                  id="vd-bench-select"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      actions.toggleBenchStudent(e.target.value)
                      e.target.value = ''
                    }
                  }}
                  className="min-h-10 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
                >
                  <option value="">Bench a Student temporarily…</option>
                  {eligible.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <UserMinus className="h-5 w-5 shrink-0 text-neutral-500" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </NativeDialog>
    </AppShell>
  )
}
