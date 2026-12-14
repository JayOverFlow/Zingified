import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Bookmark,
  Crown,
  Dices,
  Lock,
  Minus,
  Plus,
  Shuffle,
  Trash2,
  Trophy,
  Unlock,
  UserMinus,
  UserPlus,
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

// Variant B — "Command Deck & Rules Rail"
// 2-column split mirroring Name Picker's Stage + Side Fairness Rail:
//   - Left: Team Board with direct one-tap "+N Win" headers, Lock/Pin Students across
//     Re-Shuffles, optional Captain crowns, and quick click-to-swap.
//   - Right: Always-visible Grouping Rules & Bench Rail (mode/stepper, Skip Absent,
//     Pick Captain, Keep-Apart pairs, Bench tray, and Saved Groupings presets).
export function VariantB({ ctx }: { ctx: GroupContext }) {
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

  const [awardAmount, setAwardAmount] = useState<number>(2)
  const [swapPickId, setSwapPickId] = useState<string | null>(null)
  const [pairA, setPairA] = useState<string>('')
  const [pairB, setPairB] = useState<string>('')
  const [presetLabel, setPresetLabel] = useState('')

  const studentById = new Map(activeClass.students.map((s) => [s.id, s]))
  const isAnimating =
    dealAnim.phase === 'shuffling' || dealAnim.phase === 'dealing'
  const revealedSet = new Set(dealAnim.revealedIds)

  useEffect(() => {
    setSwapPickId(null)
    setPairA(eligible[0]?.id ?? '')
    setPairB(eligible[1]?.id ?? '')
  }, [activeClass.id])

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
          setSwapPickId(null)
          actions.triggerDeal({ style: 'cardDeal' })
        }
      } else if (e.key === 'Escape' && swapPickId) {
        setSwapPickId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, isAnimating, swapPickId])

  const handleSwapTap = (studentId: string) => {
    if (isAnimating) return
    if (!swapPickId) {
      setSwapPickId(studentId)
      return
    }
    if (swapPickId === studentId) {
      setSwapPickId(null)
      return
    }
    actions.swapStudents(swapPickId, studentId)
    setSwapPickId(null)
  }

  const adjustStepper = (delta: number) => {
    if (slot.mode === 'byTeams') {
      const next = Math.min(8, Math.max(2, slot.teamCount + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamCount: next })
    } else {
      const next = Math.min(8, Math.max(2, slot.teamSize + delta))
      actions.triggerDeal({ style: 'instant', overrideTeamSize: next })
    }
  }

  // Check if any keep-apart pair ended up on the same team
  const violatedPairCount = slot.keepApartPairs.filter(([a, b]) =>
    slot.teams.some((t) => t.memberIds.includes(a) && t.memberIds.includes(b)),
  ).length

  const lockedCount = Object.keys(slot.lockedByTeam).length

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant B · Command Deck & Rules Rail (Keep-Apart, Lock & Re-Shuffle, Saved Presets)"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* LEFT COLUMN: Team Board */}
        <div className="flex flex-col gap-4">
          {/* Action + Direct Award Amount Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[5px_5px_0_#111111]">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSwapPickId(null)
                  actions.triggerDeal({ style: 'cardDeal' })
                }}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Shuffle className="h-5 w-5" aria-hidden="true" />
                <span>
                  {lockedCount > 0
                    ? `Re-Deal (Keep ${lockedCount} Locked)`
                    : 'Shuffle & Deal'}
                </span>
              </button>

              <button
                type="button"
                onClick={actions.rerollAllNames}
                className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>Reroll Names</span>
              </button>
            </div>

            {/* Direct Winning Team +N Selector */}
            <div className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#F0FDF4] px-3 py-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-[#16A34A]">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Win Award:
              </span>
              <div className="flex items-center gap-1" role="group" aria-label="Winning team point amount">
                {[1, 2, 3, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={awardAmount === n}
                    onClick={() => setAwardAmount(n)}
                    className={`min-h-8 min-w-9 rounded border-2 border-[#111111] font-mono-num text-xs font-extrabold ${
                      awardAmount === n
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-white text-[#111111] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {swapPickId && (
            <div className="flex items-center justify-between gap-2 rounded-lg border-[3px] border-[#2563EB] bg-[#EFF6FF] px-4 py-2.5 text-sm font-bold text-[#111111]">
              <span>
                Swapping{' '}
                <strong className="text-[#2563EB]">
                  {studentById.get(swapPickId)?.name}
                </strong>{' '}
                — click another Student&apos;s swap button to trade places.
              </span>
              <button
                type="button"
                onClick={() => setSwapPickId(null)}
                className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            </div>
          )}

          {/* Team Cards Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {slot.teams.map((team) => {
              const palette = TEAM_PALETTES[team.colorIndex % TEAM_PALETTES.length]
              const isWinner = lastWinningTeamId === team.id

              return (
                <article
                  key={team.id}
                  className={`flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[5px_5px_0_#111111] ${
                    isWinner ? 'ring-4 ring-[#16A34A] ring-offset-2' : ''
                  }`}
                >
                  {/* Header with Direct One-Tap +N Win CTA */}
                  <div
                    className="flex items-center justify-between gap-2 rounded-t-[9px] border-b-[3px] border-[#111111] px-4 py-3"
                    style={{ backgroundColor: palette.bg, color: palette.ink }}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-xl font-bold">{team.name}</h2>
                      <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#111111]">
                        {team.memberIds.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isAnimating}
                      onClick={() => actions.awardTeamPoints(team.id, awardAmount)}
                      aria-label={`Award +${awardAmount} Points to every member of ${team.name}`}
                      className="tactile-press inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 font-mono-num text-xs font-extrabold text-[#111111] shadow-[2px_2px_0_#111111] hover:bg-[#DCFCE7] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Trophy className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>+{awardAmount} Win</span>
                    </button>
                  </div>

                  {/* Student Rows with Lock, Captain & Swap */}
                  <ul className="flex flex-1 flex-col gap-2 p-3">
                    {team.memberIds.map((sid) => {
                      const student = studentById.get(sid)
                      if (!student) return null
                      const isLocked = slot.lockedByTeam[sid] === team.id
                      const isCaptain = slot.pickCaptains && team.captainId === sid
                      const isPicked = swapPickId === sid
                      const att = getAttendance(activeClass, sid)
                      const isRevealed = !isAnimating || revealedSet.has(sid)

                      if (!isRevealed) {
                        return (
                          <li
                            key={sid}
                            className="flex h-[54px] items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] font-mono-num text-xs font-bold text-neutral-400"
                          >
                            Dealing...
                          </li>
                        )
                      }

                      return (
                        <li
                          key={sid}
                          className={`animate-card-land flex items-center gap-2.5 rounded-lg border-2 border-[#111111] px-2.5 py-2 ${
                            isPicked
                              ? 'bg-[#EFF6FF] shadow-[3px_3px_0_#2563EB]'
                              : isLocked
                                ? 'bg-[#F7F5EE] shadow-[2px_2px_0_#111111]'
                                : 'bg-white shadow-[2px_2px_0_#111111]'
                          }`}
                        >
                          <DoodleAvatar
                            avatar={student.avatar}
                            size={36}
                            className="shrink-0 rounded-full border-2 border-[#111111]"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-base font-bold">
                                {student.name}
                              </span>
                              {isCaptain && (
                                <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                  <Crown className="h-3 w-3" aria-hidden="true" />
                                  Captain
                                </span>
                              )}
                              {att === 'late' && (
                                <span className="rounded border border-[#C2410C] bg-[#FFF7ED] px-1 text-[10px] font-bold uppercase text-[#C2410C]">
                                  Late
                                </span>
                              )}
                            </div>
                          </div>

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
                                  : `Lock ${student.name} to ${team.name}`
                              }
                              title={
                                isLocked
                                  ? 'Locked (kept on Re-Deal)'
                                  : 'Lock to this team on Re-Deal'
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
                            <button
                              type="button"
                              onClick={() => handleSwapTap(sid)}
                              aria-pressed={isPicked}
                              aria-label={`Swap ${student.name}`}
                              title="Swap with another Student"
                              className={`flex h-8 w-8 items-center justify-center rounded border-2 border-[#111111] ${
                                isPicked
                                  ? 'bg-[#2563EB] text-white'
                                  : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                              }`}
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </article>
              )
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Always-Visible Grouping Rules & Bench Rail */}
        <aside aria-label="Grouping Rules and Bench" className="flex flex-col gap-4">
          {/* Split Controls Card */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-600">
              Team Split
            </h2>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-1">
              <button
                type="button"
                aria-pressed={slot.mode === 'byTeams'}
                onClick={() =>
                  actions.triggerDeal({ style: 'instant', overrideMode: 'byTeams' })
                }
                className={`min-h-9 rounded text-xs font-bold ${
                  slot.mode === 'byTeams'
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'text-[#111111]'
                }`}
              >
                # of Teams
              </button>
              <button
                type="button"
                aria-pressed={slot.mode === 'bySize'}
                onClick={() =>
                  actions.triggerDeal({ style: 'instant', overrideMode: 'bySize' })
                }
                className={`min-h-9 rounded text-xs font-bold ${
                  slot.mode === 'bySize'
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'text-[#111111]'
                }`}
              >
                Team Size
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2">
              <button
                type="button"
                onClick={() => adjustStepper(-1)}
                aria-label="Decrease"
                className="flex h-9 w-9 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111]"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="text-center">
                <div className="font-mono-num text-2xl font-extrabold leading-none">
                  {slot.mode === 'byTeams' ? slot.teamCount : slot.teamSize}
                </div>
                <div className="text-[11px] font-bold text-neutral-600">
                  {slot.mode === 'byTeams' ? 'teams total' : 'Students / team'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => adjustStepper(1)}
                aria-label="Increase"
                className="flex h-9 w-9 items-center justify-center rounded border-2 border-[#111111] bg-white shadow-[2px_2px_0_#111111]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 font-mono-num text-xs font-bold text-[#2563EB]">
              {layoutPreview.summary}
            </p>

            {/* Team Name Theme Pills */}
            <div className="mt-3 border-t-2 border-dashed border-neutral-200 pt-3">
              <div className="text-xs font-bold uppercase text-neutral-600">
                Team Name Style
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {NAME_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={slot.nameTheme === t.id}
                    onClick={() =>
                      actions.triggerDeal({
                        style: 'instant',
                        overrideTheme: t.id as NameTheme,
                        rerollNames: true,
                      })
                    }
                    className={`min-h-9 rounded border-2 border-[#111111] px-2 text-xs font-bold ${
                      slot.nameTheme === t.id
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Classroom Rules Card */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-600">
              Rules &amp; Constraints
            </h2>

            <div className="mt-3 flex flex-col gap-3">
              {/* Skip Absent Switch */}
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">Skip Absent Students</div>
                  <div className="text-xs text-neutral-600">
                    Late Students stay included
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
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">Pick Team Captain</div>
                  <div className="text-xs text-neutral-600">
                    Star one leader per team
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
              <div className="border-t-2 border-dashed border-neutral-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-neutral-600">
                    Keep-Apart Pairs
                  </span>
                  {slot.keepApartPairs.length > 0 && (
                    <span
                      className={`font-mono-num text-[11px] font-bold ${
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

                <div className="mt-2 flex items-center gap-1.5">
                  <label htmlFor="ka-a" className="sr-only">
                    First Student to keep apart
                  </label>
                  <select
                    id="ka-a"
                    value={pairA}
                    onChange={(e) => setPairA(e.target.value)}
                    className="min-h-9 min-w-0 flex-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-1.5 text-xs font-bold"
                  >
                    {activeClass.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name.split(' ')[0]}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-bold text-neutral-500">≠</span>
                  <label htmlFor="ka-b" className="sr-only">
                    Second Student to keep apart
                  </label>
                  <select
                    id="ka-b"
                    value={pairB}
                    onChange={(e) => setPairB(e.target.value)}
                    className="min-h-9 min-w-0 flex-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-1.5 text-xs font-bold"
                  >
                    {activeClass.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name.split(' ')[0]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!pairA || !pairB || pairA === pairB}
                    onClick={() => {
                      actions.addKeepApart(pairA, pairB)
                    }}
                    className="min-h-9 rounded border-2 border-[#111111] bg-[#111111] px-2.5 text-xs font-bold text-[#60A5FA] disabled:opacity-40"
                  >
                    Add
                  </button>
                </div>

                {slot.keepApartPairs.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {slot.keepApartPairs.map(([a, b], idx) => (
                      <li
                        key={`${a}-${b}-${idx}`}
                        className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-[#EFF6FF] px-2 py-0.5 text-xs font-bold"
                      >
                        <span>
                          {studentById.get(a)?.name.split(' ')[0]} ≠{' '}
                          {studentById.get(b)?.name.split(' ')[0]}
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
            </div>
          </section>

          {/* Bench & Absent Tray */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-600">
              Absent &amp; Bench ({absent.length + benched.length})
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {absent.map((s) => (
                <span
                  key={s.id}
                  className="bg-absent-hatch inline-flex items-center gap-1 rounded border-2 border-[#DC2626] px-2 py-1 text-xs font-bold text-[#DC2626]"
                >
                  {s.name.split(' ')[0]} (Absent)
                </span>
              ))}
              {benched.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => actions.toggleBenchStudent(s.id)}
                  className="inline-flex items-center gap-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2 py-1 text-xs font-bold hover:bg-[#EFF6FF]"
                >
                  <UserPlus className="h-3 w-3 text-[#16A34A]" aria-hidden="true" />
                  <span>{s.name.split(' ')[0]}</span>
                </button>
              ))}
              {absent.length === 0 && benched.length === 0 && (
                <span className="text-xs text-neutral-500">
                  Everyone is in the pool.
                </span>
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 border-t border-neutral-200 pt-2">
              <label htmlFor="bench-pick" className="sr-only">
                Bench a Student for this activity
              </label>
              <select
                id="bench-pick"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    actions.toggleBenchStudent(e.target.value)
                    e.target.value = ''
                  }
                }}
                className="min-h-9 w-full rounded border-2 border-[#111111] bg-[#F7F5EE] px-2 text-xs font-bold"
              >
                <option value="">Bench a Student temporarily...</option>
                {eligible.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <UserMinus className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
            </div>
          </section>

          {/* Saved Groupings Presets */}
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
            <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-neutral-600">
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              <span>Saved Groupings ({slot.savedPresets.length})</span>
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!presetLabel.trim()) return
                actions.savePreset(presetLabel.trim())
                setPresetLabel('')
              }}
              className="mt-2 flex gap-1.5"
            >
              <label htmlFor="preset-name" className="sr-only">
                Preset name
              </label>
              <input
                id="preset-name"
                type="text"
                value={presetLabel}
                onChange={(e) => setPresetLabel(e.target.value)}
                placeholder="e.g. Lab Partners"
                className="min-h-9 min-w-0 flex-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-bold"
              />
              <button
                type="submit"
                className="min-h-9 rounded border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-bold text-white"
              >
                Save
              </button>
            </form>

            {slot.savedPresets.length > 0 && (
              <ul className="mt-2.5 flex flex-col gap-1.5">
                {slot.savedPresets.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => actions.loadPreset(p.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-xs font-bold text-[#111111] hover:text-[#2563EB]">
                        {p.label}
                      </div>
                      <div className="font-mono-num text-[10px] text-neutral-600">
                        {p.teams.length} teams · {p.savedAt}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.deletePreset(p.id)}
                      aria-label={`Delete saved grouping ${p.label}`}
                      className="rounded p-1 text-neutral-500 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  )
}
