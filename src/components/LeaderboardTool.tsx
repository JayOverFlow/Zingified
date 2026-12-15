import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowUp,
  History,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react'
import {
  computeStandings,
  formatShortDate,
  formatShortTime,
  getLeaderboardToolSlot,
  LEADERBOARD_PRIMARY_COLOR,
  OTHER_BAR_PALETTE,
} from '../model/leaderboard'
import { playRankUpSparkle } from '../model/leaderboardSound'
import type { Classroom, PointAward } from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import { TermResetDialog } from './TermResetDialog'
import { Top5StageDialog } from './Top5StageDialog'

const AWARD_AMOUNTS = [1, 2, 3, 5] as const

interface TrackSurge {
  studentId: string
  amount: number
  climbed: number
}

interface LeaderboardHeaderActionsProps {
  projectorFocus: boolean
  onOpenStage: () => void
  onToggleProjectorFocus: () => void
}

export function LeaderboardHeaderActions({
  projectorFocus,
  onOpenStage,
  onToggleProjectorFocus,
}: LeaderboardHeaderActionsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onOpenStage}
        className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-3.5 text-sm font-extrabold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] hover:bg-neutral-900 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>Top 5 Stage</span>
      </button>
      <button
        type="button"
        onClick={onToggleProjectorFocus}
        aria-pressed={projectorFocus}
        className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3.5 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
          projectorFocus
            ? 'bg-[#111111] text-[#60A5FA]'
            : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        {projectorFocus ? (
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{projectorFocus ? 'Exit Focus' : 'Projector Focus'}</span>
      </button>
    </>
  )
}

interface LeaderboardToolProps {
  activeClass: Classroom
  muted: boolean
  projectorFocus: boolean
  stageOpen: boolean
  onOpenStage: () => void
  onCloseStage: () => void
  latestAward: PointAward | null
  lastBackupAt: string | null
  onAwardPoints: (studentId: string, amount: number) => void
  onUndoLastPoint: () => void
  onResetLeaderboard: (nextTermLabel: string) => void
  onExportBackup?: () => void | Promise<void>
}

export function LeaderboardTool({
  activeClass,
  muted,
  projectorFocus,
  stageOpen,
  onOpenStage,
  onCloseStage,
  latestAward,
  lastBackupAt,
  onAwardPoints,
  onUndoLastPoint,
  onResetLeaderboard,
  onExportBackup,
}: LeaderboardToolProps) {
  const prefersReducedMotion = useReducedMotion()
  const [scope, setScope] = useState<'top5' | 'all'>('top5')
  const [awardAmount, setAwardAmount] = useState<number>(1)
  const [search, setSearch] = useState('')
  const [surge, setSurge] = useState<TrackSurge | null>(null)
  const [resetOpen, setResetOpen] = useState(false)

  const slot = getLeaderboardToolSlot(activeClass)
  const standings = useMemo(() => computeStandings(activeClass), [activeClass])
  const totalClassPoints = useMemo(
    () => standings.reduce((sum, entry) => sum + entry.points, 0),
    [standings],
  )
  const leaderPoints = standings[0]?.points ?? 0
  const visibleStandings = scope === 'top5' ? standings.slice(0, 5) : standings

  const pointsByStudent = useMemo(() => {
    const map = new Map<string, number>()
    for (const row of standings) {
      map.set(row.student.id, row.points)
    }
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
      .map((award, idx) => ({
        ...award,
        key: `${award.at}-${award.studentId}-${activeClass.pointAwards.length - idx}`,
        studentName: studentMap.get(award.studentId)?.name ?? 'Student',
      }))
  }, [activeClass.pointAwards, activeClass.students])

  const prevStateRef = useRef<{
    classId: string
    awardCount: number
    rankMap: Map<string, number>
  }>({
    classId: activeClass.id,
    awardCount: activeClass.pointAwards.length,
    rankMap: new Map(standings.map((s) => [s.student.id, s.rank])),
  })

  useEffect(() => {
    const prev = prevStateRef.current
    const currentRankMap = new Map(standings.map((s) => [s.student.id, s.rank]))

    if (prev.classId !== activeClass.id) {
      setSurge(null)
      setSearch('')
      prevStateRef.current = {
        classId: activeClass.id,
        awardCount: activeClass.pointAwards.length,
        rankMap: currentRankMap,
      }
      return
    }

    if (activeClass.pointAwards.length < prev.awardCount) {
      setSurge(null)
    } else if (activeClass.pointAwards.length > prev.awardCount) {
      const added = activeClass.pointAwards[activeClass.pointAwards.length - 1]
      if (added) {
        const oldRank = prev.rankMap.get(added.studentId)
        const newRank = currentRankMap.get(added.studentId)
        const climbed =
          oldRank !== undefined && newRank !== undefined && newRank < oldRank
            ? oldRank - newRank
            : 0
        setSurge({
          studentId: added.studentId,
          amount: added.amount,
          climbed,
        })
        if (climbed > 0) {
          playRankUpSparkle(muted)
        }
      }
    }

    prevStateRef.current = {
      classId: activeClass.id,
      awardCount: activeClass.pointAwards.length,
      rankMap: currentRankMap,
    }
  }, [activeClass.id, activeClass.pointAwards, standings, muted])

  useEffect(() => {
    if (!surge) return
    const timer = window.setTimeout(() => setSurge(null), 2400)
    return () => window.clearTimeout(timer)
  }, [surge])

  useEffect(() => {
    if (stageOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code !== 'Space' && e.key !== ' ') return
      if (document.querySelector('dialog[open]')) return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select, textarea, [contenteditable]')
      ) {
        return
      }
      e.preventDefault()
      onOpenStage()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [stageOpen, onOpenStage])

  const topFive = standings.slice(0, 5)

  return (
    <>
      <div
        className={`grid gap-5 ${
          projectorFocus ? 'grid-cols-1' : 'lg:grid-cols-[minmax(0,1fr)_360px]'
        }`}
      >
      <section
        aria-label="Live Leaderboard Race"
        className="flex flex-col rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#F7F5EE] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] text-white">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight uppercase">
                {slot.termLabel} — Point Race
              </h2>
              <p className="text-xs font-semibold text-neutral-600">
                Bars scale to leader ({leaderPoints} pts) · live overtakes
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Number of Students shown"
            className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setScope('top5')}
              aria-pressed={scope === 'top5'}
              className={`min-h-11 rounded px-3.5 text-sm font-bold ${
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
              className={`min-h-11 rounded px-3.5 text-sm font-bold ${
                scope === 'all'
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'text-[#111111] hover:bg-[#F7F5EE]'
              }`}
            >
              All ({standings.length})
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          {standings.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] px-4 py-8 text-center text-sm font-semibold text-neutral-700">
              No Students on this Roster yet. Add Students in Roster &amp; Attendance to start the race.
            </div>
          ) : (
            <>
              {totalClassPoints === 0 && (
                <div className="mb-1 rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] px-4 py-5 text-center text-sm font-semibold text-neutral-700">
                  Everyone starts at the gate (0 Points). Tap any Student on the Teacher Deck to launch the race!
                </div>
              )}

              {visibleStandings.map((entry, idx) => {
                const pct =
                  entry.points === 0 || leaderPoints === 0
                    ? 5
                    : Math.max(13, Math.round((entry.points / leaderPoints) * 100))
                const barColor =
                  entry.rank === 1
                    ? LEADERBOARD_PRIMARY_COLOR
                    : OTHER_BAR_PALETTE[
                        (idx - 1 + OTHER_BAR_PALETTE.length) % OTHER_BAR_PALETTE.length
                      ]
                const justAwarded = surge?.studentId === entry.student.id
                const climbed = justAwarded ? surge.climbed : 0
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
                    <span
                      className={`font-mono-num flex h-10 w-12 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] text-sm font-extrabold ${
                        entry.rank === 1 && entry.points > 0
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-white text-[#111111]'
                      }`}
                    >
                      {rankText}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-lg font-bold tracking-tight sm:text-xl">
                            {entry.student.name}
                          </span>
                          {climbed > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-[#111111] bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                              UP {climbed}
                            </span>
                          )}
                          {entry.isAbsent && (
                            <span className="bg-absent-hatch rounded border border-[#111111] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#DC2626]">
                              Absent
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {justAwarded && surge && (
                            <span className="animate-point-float rounded border border-[#111111] bg-[#16A34A] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                              +{surge.amount}!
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

                      <div className="relative h-8 w-full overflow-hidden rounded-md border-2 border-[#111111] bg-white">
                        <div
                          data-testid={`race-bar-${entry.student.id}`}
                          className="flex h-full items-center justify-end pr-1.5 transition-[width] duration-300 ease-out"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: barColor,
                          }}
                        >
                          <DoodleAvatar
                            avatar={entry.student.avatar}
                            size={24}
                            className="shrink-0 rounded-full border border-[#111111] bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </>
          )}
        </div>
      </section>

      {!projectorFocus && (
        <aside aria-label="Teacher Point Deck" className="flex flex-col gap-4">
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
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-neutral-600">
                  Tap value:
                </span>
                <div
                  className="flex items-center gap-1.5"
                  role="group"
                  aria-label="Quick award amount"
                >
                  {AWARD_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAwardAmount(amt)}
                      aria-pressed={awardAmount === amt}
                      className={`min-h-11 min-w-11 rounded-md border-2 border-[#111111] font-mono-num text-xs font-extrabold ${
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

              <div className="relative">
                <label htmlFor="leaderboard-deck-search" className="sr-only">
                  Filter Students
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                  aria-hidden="true"
                />
                <input
                  id="leaderboard-deck-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Find Student…"
                  className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-semibold text-[#111111]"
                />
              </div>

              <div className="max-h-[290px] space-y-1.5 overflow-y-auto pr-1">
                {activeClass.students.length === 0 ? (
                  <p className="py-4 text-center text-xs font-semibold text-neutral-500">
                    No Students on this Roster yet.
                  </p>
                ) : filteredAlphabetical.length === 0 ? (
                  <p className="py-4 text-center text-xs font-semibold text-neutral-500">
                    No Students match &ldquo;{search}&rdquo;.
                  </p>
                ) : (
                  filteredAlphabetical.map((student) => {
                    const pts = pointsByStudent.get(student.id) ?? 0
                    return (
                      <button
                        key={student.id}
                        type="button"
                        data-testid={`pad-student-${student.id}`}
                        onClick={() => onAwardPoints(student.id, awardAmount)}
                        className="tactile-press flex min-h-11 w-full items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-2 text-left hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5"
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
                          <span className="font-mono-num text-xs font-bold text-neutral-600">
                            {pts} pts
                          </span>
                          <span className="rounded border-2 border-[#111111] bg-[#2563EB] px-2 py-0.5 font-mono-num text-xs font-extrabold text-white">
                            +{awardAmount}
                          </span>
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </section>

          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-neutral-700">
                <History className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <span>Recent Point Log</span>
              </h2>
              {latestAward && (
                <button
                  type="button"
                  onClick={onUndoLastPoint}
                  className="tactile-press inline-flex min-h-11 items-center rounded border-2 border-[#111111] bg-[#F0FDF4] px-3 text-xs font-bold text-[#16A34A] hover:bg-[#DCFCE7]"
                >
                  Undo last
                </button>
              )}
            </div>

            {recentAwards.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No Points awarded since last reset.
              </p>
            ) : (
              <ul aria-label="Recent Point Log" className="space-y-1.5 text-xs">
                {recentAwards.map((award) => (
                  <li
                    key={award.key}
                    className="flex items-center justify-between gap-2 rounded border border-neutral-300 bg-[#F7F5EE] px-2.5 py-1.5"
                  >
                    <span className="min-w-0 truncate font-semibold text-[#111111]">
                      {award.studentName}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono-num">
                      <span className="font-extrabold text-[#2563EB]">
                        +{award.amount}
                      </span>
                      <span className="text-[10px] text-neutral-500">
                        {formatShortTime(award.at)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
                className="tactile-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#FEF2F2] px-3 text-xs font-bold text-[#DC2626] shadow-[3px_3px_0_#111111] hover:bg-[#FEE2E2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset…</span>
              </button>
            </div>
          </section>
        </aside>
      )}
      </div>

      <Top5StageDialog
        open={stageOpen}
        onClose={onCloseStage}
        classNameLabel={activeClass.name}
        termLabel={slot.termLabel}
        topFive={topFive}
        muted={muted}
      />

      <TermResetDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        activeClass={activeClass}
        standings={standings}
        totalClassPoints={totalClassPoints}
        lastBackupAt={lastBackupAt}
        onConfirmReset={onResetLeaderboard}
        onExportBackup={onExportBackup}
      />
    </>
  )
}
