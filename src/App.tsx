// Four Leaderboard & Point Awarding variants (A, B, C, and winning B Refined D), switchable via ?variant= on /.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PrototypeSwitcher,
  type VariantMeta,
} from './prototype/PrototypeSwitcher'
import {
  computeStandings,
  createInitialClasses,
  type AwardBatchUndo,
  type AwardSource,
  type CelebrationEvent,
  type Classroom,
  type LeaderboardContext,
  type LeaderboardSlot,
  type PointAward,
} from './prototype/leaderboardData'
import { playSound } from './prototype/sound'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'

const VARIANTS: VariantMeta[] = [
  {
    key: 'A',
    name: 'Arcade Podium & Rank List',
    subtitle: 'Stepped Top-3 Podium, ranked list, center stamp burst, full Sealed Vault curtain',
  },
  {
    key: 'B',
    name: 'Live Race Tracks & Teacher Deck',
    subtitle: 'Spring-reordering race bars, A–Z Quick-Award Pad, append-only log, stealth curtain',
  },
  {
    key: 'C',
    name: 'Class Milestone & Spotlight',
    subtitle: 'Collective Class Goal meter, Ranked / Top-3 / A–Z modes, Goal-Only hidden cover',
  },
  {
    key: 'D',
    name: 'B Refined + Top 5 Stage',
    subtitle: 'Live race bars (Top 5/All), Mystery Names with visible Points, one-by-one Top 5 Reveal Stage',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  const param = new URLSearchParams(window.location.search)
    .get('variant')
    ?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') return param
  return 'D'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(() =>
    readVariantFromUrl(),
  )
  const [classes, setClasses] = useState<Classroom[]>(() =>
    createInitialClasses(),
  )
  const [activeClassId, setActiveClassId] = useState<string>('cls-math')
  const [muted, setMuted] = useState<boolean>(false)
  const [projectorFocus, setProjectorFocus] = useState<boolean>(false)
  const [lastEvent, setLastEvent] = useState<string>(
    'Ready — tap +1 on any Student, toggle Hide Board (H), or test Picker +2 / Team Win +3.',
  )
  const [lastAward, setLastAward] = useState<AwardBatchUndo | null>(null)
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null)
  const [lastBackupExportedAt, setLastBackupExportedAt] = useState<string | null>(
    null,
  )

  const celebrationTimerRef = useRef<number | null>(null)
  const awardSeqRef = useRef<number>(100)

  const handleVariantChange = useCallback((next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
  }, [])

  useEffect(() => {
    const onPopState = () => setVariant(readVariantFromUrl())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const activeClass = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0],
    [classes, activeClassId],
  )

  const standings = useMemo(
    () =>
      computeStandings(
        activeClass.students,
        activeClass.pointAwards,
        activeClass.attendanceToday,
      ),
    [activeClass],
  )

  const totalClassPoints = useMemo(
    () => activeClass.pointAwards.reduce((sum, a) => sum + a.amount, 0),
    [activeClass.pointAwards],
  )

  const scheduleCelebrationClear = useCallback((ms: number) => {
    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current)
    }
    celebrationTimerRef.current = window.setTimeout(() => {
      setCelebration(null)
      celebrationTimerRef.current = null
    }, ms)
  }, [])

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current)
      }
    }
  }, [])

  const updateActiveClass = useCallback(
    (updater: (cls: Classroom) => Classroom) => {
      setClasses((prev) =>
        prev.map((cls) => (cls.id === activeClass.id ? updater(cls) : cls)),
      )
    },
    [activeClass.id],
  )

  const awardMultiple = useCallback(
    (
      studentIds: string[],
      amount: number,
      source: AwardSource,
      label: string,
      note: string,
    ) => {
      if (studentIds.length === 0 || amount <= 0) return

      const nowIso = new Date().toISOString()
      const batchId = `batch-${++awardSeqRef.current}`
      const newAwards: PointAward[] = studentIds.map((studentId) => ({
        id: `aw-${++awardSeqRef.current}`,
        studentId,
        amount,
        at: nowIso,
        source,
        note,
        batchId,
      }))

      // Compute rank changes & class milestone transition
      const beforeRanks = new Map(standings.map((r) => [r.student.id, r.rank]))
      const beforeTotal = totalClassPoints
      const afterAwards = [...activeClass.pointAwards, ...newAwards]
      const afterStandings = computeStandings(
        activeClass.students,
        afterAwards,
        activeClass.attendanceToday,
      )
      const afterTotal = beforeTotal + amount * studentIds.length
      const goal = activeClass.leaderboardSlot.classGoal
      const milestoneReached = beforeTotal < goal && afterTotal >= goal

      const rankUps: Record<string, number> = {}
      for (const row of afterStandings) {
        if (!studentIds.includes(row.student.id)) continue
        const prevRank = beforeRanks.get(row.student.id) ?? row.rank
        if (row.rank < prevRank) {
          rankUps[row.student.id] = prevRank - row.rank
        }
      }

      updateActiveClass((cls) => ({
        ...cls,
        pointAwards: [...cls.pointAwards, ...newAwards],
      }))

      setLastAward({
        awardIds: newAwards.map((a) => a.id),
        label,
        amount,
        count: newAwards.length,
      })

      const primaryStudent =
        studentIds.length === 1
          ? activeClass.students.find((s) => s.id === studentIds[0]) ?? null
          : null

      const rankUpCount = Object.keys(rankUps).length
      const eventTitle = primaryStudent
        ? `${primaryStudent.name} — ${note}`
        : `${label} — +${amount} each!`
      const eventSubtitle = milestoneReached
        ? `Class hit ${afterTotal} / ${goal} Points!`
        : rankUpCount > 0 && primaryStudent
          ? `Climbed ${rankUps[primaryStudent.id]} spot${rankUps[primaryStudent.id] > 1 ? 's' : ''} to #${
              afterStandings.find((r) => r.student.id === primaryStudent.id)?.rank ?? 1
            }!`
          : `${note} · ${activeClass.name}`

      setCelebration({
        id: batchId,
        studentIds,
        primaryStudent,
        title: eventTitle,
        subtitle: eventSubtitle,
        amount,
        source,
        rankUps,
        milestoneReached,
        createdAt: Date.now(),
      })

      // Sound feedback (tiered by moment!)
      if (milestoneReached) {
        playSound('milestone', muted)
        scheduleCelebrationClear(4200)
      } else if (source === 'team' || studentIds.length > 1) {
        playSound('teamAward', muted)
        scheduleCelebrationClear(3400)
      } else if (rankUpCount > 0) {
        playSound('rankUp', muted)
        scheduleCelebrationClear(2900)
      } else if (amount >= 2) {
        playSound('point2', muted)
        scheduleCelebrationClear(2600)
      } else {
        playSound('point1', muted)
        scheduleCelebrationClear(2400)
      }

      setLastEvent(
        `Awarded +${amount} Point${amount > 1 ? 's' : ''} to ${label} (${note}).`,
      )
    },
    [
      activeClass,
      muted,
      scheduleCelebrationClear,
      standings,
      totalClassPoints,
      updateActiveClass,
    ],
  )

  const awardStudent = useCallback(
    (
      studentId: string,
      amount: number,
      source: AwardSource = 'quick',
      note = `Quick +${amount}`,
    ) => {
      const student = activeClass.students.find((s) => s.id === studentId)
      if (!student) return
      awardMultiple([studentId], amount, source, student.name, note)
    },
    [activeClass.students, awardMultiple],
  )

  const simulatePickerAward = useCallback(() => {
    // Pick a present Student outside #1 so rank-ups are easy to witness!
    const candidates = standings.filter((r) => !r.isAbsent && r.rank > 1)
    const pool = candidates.length > 0 ? candidates : standings
    const chosen = pool[Math.floor(Math.random() * Math.min(5, pool.length))]
    if (!chosen) return
    awardStudent(chosen.student.id, 2, 'picker', 'Nailed it! (Name Picker)')
  }, [awardStudent, standings])

  const simulateTeamWinAward = useCallback(() => {
    const present = activeClass.students.filter(
      (s) => activeClass.attendanceToday[s.id] !== 'absent',
    )
    const shuffled = [...present].sort(() => Math.random() - 0.5)
    const winners = shuffled.slice(0, Math.min(4, shuffled.length))
    awardMultiple(
      winners.map((s) => s.id),
      3,
      'team',
      `Turbo Foxes (${winners.length} present)`,
      'Winning team (Group Maker)',
    )
  }, [activeClass, awardMultiple])

  const undoLastAward = useCallback(() => {
    if (!lastAward) return
    const idSet = new Set(lastAward.awardIds)
    updateActiveClass((cls) => ({
      ...cls,
      pointAwards: cls.pointAwards.filter((a) => !idSet.has(a.id)),
    }))
    playSound('undo', muted)
    setLastEvent(
      `Undid +${lastAward.amount} Point${lastAward.amount > 1 ? 's' : ''} (${lastAward.label}).`,
    )
    setLastAward(null)
    setCelebration(null)
  }, [lastAward, muted, updateActiveClass])

  const toggleHideFromProjector = useCallback(() => {
    const nextHidden = !activeClass.leaderboardSlot.hiddenFromProjector
    updateActiveClass((cls) => ({
      ...cls,
      leaderboardSlot: {
        ...cls.leaderboardSlot,
        hiddenFromProjector: nextHidden,
      },
    }))
    playSound(nextHidden ? 'curtainHide' : 'curtainReveal', muted)
    setLastEvent(
      nextHidden
        ? 'Leaderboard hidden from projector — awards still count privately.'
        : 'Leaderboard revealed on projector!',
    )
  }, [activeClass.leaderboardSlot.hiddenFromProjector, muted, updateActiveClass])

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev
      if (!next) playSound('tap', false)
      setLastEvent(next ? 'Global sound muted.' : 'Global sound on.')
      return next
    })
  }, [])

  const toggleProjectorFocus = useCallback(() => {
    setProjectorFocus((prev) => {
      const next = !prev
      playSound('tap', muted)
      setLastEvent(next ? 'Projector Focus ON.' : 'Projector Focus OFF.')
      return next
    })
  }, [muted])

  const updateSlot = useCallback(
    (patch: Partial<LeaderboardSlot>, note?: string) => {
      updateActiveClass((cls) => ({
        ...cls,
        leaderboardSlot: { ...cls.leaderboardSlot, ...patch },
      }))
      if (note) setLastEvent(note)
    },
    [updateActiveClass],
  )

  const resetLeaderboard = useCallback(
    (nextTermLabel?: string, nextGoal?: number) => {
      const nowIso = new Date().toISOString()
      updateActiveClass((cls) => ({
        ...cls,
        pointAwards: [],
        leaderboardSlot: {
          ...cls.leaderboardSlot,
          termLabel: nextTermLabel ?? cls.leaderboardSlot.termLabel,
          lastResetAt: nowIso,
          classGoal: nextGoal ?? cls.leaderboardSlot.classGoal,
        },
      }))
      setLastAward(null)
      setCelebration(null)
      playSound('reset', muted)
      setLastEvent(
        `Leaderboard reset to 0 for ${activeClass.name} (${nextTermLabel ?? activeClass.leaderboardSlot.termLabel}).`,
      )
    },
    [activeClass, muted, updateActiveClass],
  )

  const exportBackup = useCallback(() => {
    const payload = {
      app: 'zingified',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      scope: 'backup',
      classes,
    }
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `zingified-backup-${new Date().toISOString().slice(0, 10)}.zingified.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // Ignore download errors in headless environments
    }
    const stamp = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })
    setLastBackupExportedAt(`today at ${stamp}`)
    playSound('tap', muted)
    setLastEvent(`Exported Backup (.zingified.json) at ${stamp}.`)
  }, [classes, muted])

  const resetDemo = useCallback(() => {
    setClasses(createInitialClasses())
    setLastAward(null)
    setCelebration(null)
    playSound('reset', muted)
    setLastEvent('Demo data restored to initial sample awards.')
  }, [muted])

  // Global keyboard shortcuts (H = Hide/Reveal, M = Mute, F = Projector Focus, Z = Undo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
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
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'h') {
        e.preventDefault()
        toggleHideFromProjector()
      } else if (k === 'm') {
        e.preventDefault()
        toggleMute()
      } else if (k === 'f') {
        e.preventDefault()
        toggleProjectorFocus()
      } else if (k === 'z' && lastAward) {
        e.preventDefault()
        undoLastAward()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    lastAward,
    toggleHideFromProjector,
    toggleMute,
    toggleProjectorFocus,
    undoLastAward,
  ])

  const ctx: LeaderboardContext = {
    classes,
    activeClass,
    standings,
    totalClassPoints,
    muted,
    projectorFocus,
    lastEvent,
    lastAward,
    celebration,
    lastBackupExportedAt,
    actions: {
      selectClass: (classId) => {
        setActiveClassId(classId)
        setLastAward(null)
        setCelebration(null)
        playSound('tap', muted)
        const next = classes.find((c) => c.id === classId)
        if (next) setLastEvent(`Switched to ${next.name}.`)
      },
      toggleMute,
      toggleProjectorFocus,
      toggleHideFromProjector,
      awardStudent,
      awardMultiple,
      simulatePickerAward,
      simulateTeamWinAward,
      undoLastAward,
      dismissCelebration: () => setCelebration(null),
      updateSlot,
      resetLeaderboard,
      exportBackup,
      resetDemo,
    },
  }

  return (
    <>
      {variant === 'A' && <VariantA ctx={ctx} />}
      {variant === 'B' && <VariantB ctx={ctx} />}
      {variant === 'C' && <VariantC ctx={ctx} />}
      {variant === 'D' && <VariantD ctx={ctx} />}
      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        onChange={handleVariantChange}
      />
    </>
  )
}
