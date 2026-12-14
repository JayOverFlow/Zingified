// Throwaway UI prototype for Issue #8: "How should Group Maker look and behave?"
// Three structurally distinct variants (A, B, C) switchable via ?variant= and the bottom bar.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PrototypeSwitcher,
  type VariantMeta,
} from './prototype/PrototypeSwitcher'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'
import {
  computeTeamLayout,
  createInitialClasses,
  dealTeams,
  generateTeamNames,
  getAttendance,
  getEligibleAndSkipped,
  type AwardBatchUndo,
  type Classroom,
  type DealAnimationState,
  type DealStyle,
  type GroupContext,
  type GroupMakerSlot,
  type GroupMode,
  type NameTheme,
  type PointAward,
} from './prototype/groupData'
import { playSound } from './prototype/sound'

const VARIANTS: VariantMeta[] = [
  {
    key: 'A',
    name: "Dealer's Table",
    subtitle: 'Center deck, riffle & round-robin card deal, click-to-swap',
  },
  {
    key: 'B',
    name: 'Command Deck + Rail',
    subtitle: '2-column rules rail: Keep-Apart, Lock & Re-Deal, Presets',
  },
  {
    key: 'C',
    name: 'Projector Arena',
    subtitle: 'Prep drawer ↔ full-width arena, safe Swap Mode, Winner modal',
  },
  {
    key: 'D',
    name: 'A+B+C Hybrid',
    subtitle: 'Deal Setup + Group Score + Crown Final Winner + Modals',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  if (typeof window === 'undefined') return 'D'
  const param = new URLSearchParams(window.location.search)
    .get('variant')
    ?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') {
    return param
  }
  return 'D'
}

function runWithViewTransition(fn: () => void) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown
  }
  if (!prefersReduced && typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(fn)
  } else {
    fn()
  }
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(readVariantFromUrl)
  const [classes, setClasses] = useState<Classroom[]>(createInitialClasses)
  const [activeClassId, setActiveClassId] = useState<string>('cls-math')
  const [muted, setMuted] = useState(false)
  const [fastPreview, setFastPreview] = useState(false)
  const [lastEvent, setLastEvent] = useState(
    'Ready — press Space or click Shuffle & Deal to test card dealing.',
  )
  const [lastAward, setLastAward] = useState<AwardBatchUndo | null>(null)
  const [lastWinningTeamId, setLastWinningTeamId] = useState<string | null>(null)
  const [dealAnim, setDealAnim] = useState<DealAnimationState>({
    phase: 'idle',
    revealedIds: [],
    flyingCard: null,
    revealingTeamIndex: null,
  })

  const timersRef = useRef<number[]>([])
  const mutedRef = useRef(muted)
  mutedRef.current = muted

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  // Sync ?variant= param
  const handleVariantChange = useCallback((next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
  }, [])

  useEffect(() => {
    const onPop = () => setVariant(readVariantFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Global M mute shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Sound muted (M).' : 'Sound unmuted (M).')
          if (!next) playSound('tap', false)
          return next
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const activeClass = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0],
    [classes, activeClassId],
  )

  const { eligible, absent, benched } = useMemo(
    () => getEligibleAndSkipped(activeClass),
    [activeClass],
  )

  const layoutPreview = useMemo(
    () =>
      computeTeamLayout(
        eligible.length,
        activeClass.groupSlot.mode,
        activeClass.groupSlot.teamCount,
        activeClass.groupSlot.teamSize,
      ),
    [
      eligible.length,
      activeClass.groupSlot.mode,
      activeClass.groupSlot.teamCount,
      activeClass.groupSlot.teamSize,
    ],
  )

  const mutateActiveClass = useCallback(
    (updater: (cls: Classroom) => Classroom) => {
      setClasses((prev) =>
        prev.map((c) => (c.id === activeClass.id ? updater(c) : c)),
      )
    },
    [activeClass.id],
  )

  const updateSlot = useCallback(
    (patch: Partial<GroupMakerSlot>, note?: string) => {
      mutateActiveClass((cls) => ({
        ...cls,
        groupSlot: { ...cls.groupSlot, ...patch },
      }))
      if (note) setLastEvent(note)
      playSound('tap', mutedRef.current)
    },
    [mutateActiveClass],
  )

  const skipAnimation = useCallback(() => {
    clearTimers()
    const allIds = activeClass.groupSlot.teams.flatMap((t) => t.memberIds)
    setDealAnim({
      phase: 'done',
      revealedIds: allIds,
      flyingCard: null,
      revealingTeamIndex: null,
    })
    playSound('complete', mutedRef.current)
    setLastEvent('Deal animation skipped — all teams revealed.')
  }, [activeClass.groupSlot.teams, clearTimers])

  const triggerDeal = useCallback(
    (opts?: {
      rerollNames?: boolean
      style?: DealStyle
      overrideMode?: GroupMode
      overrideTeamCount?: number
      overrideTeamSize?: number
      overrideTheme?: NameTheme
    }) => {
      clearTimers()
      setLastWinningTeamId(null)

      const nextMode = opts?.overrideMode ?? activeClass.groupSlot.mode
      const nextTeamCount =
        opts?.overrideTeamCount ?? activeClass.groupSlot.teamCount
      const nextTeamSize =
        opts?.overrideTeamSize ?? activeClass.groupSlot.teamSize
      const nextTheme = opts?.overrideTheme ?? activeClass.groupSlot.nameTheme

      const result = dealTeams(activeClass, {
        rerollNames: opts?.rerollNames,
        overrideMode: nextMode,
        overrideTeamCount: nextTeamCount,
        overrideTeamSize: nextTeamSize,
        overrideTheme: nextTheme,
      })

      mutateActiveClass((cls) => ({
        ...cls,
        groupSlot: {
          ...cls.groupSlot,
          mode: nextMode,
          teamCount: nextTeamCount,
          teamSize: nextTeamSize,
          nameTheme: nextTheme,
          teams: result.teams,
        },
      }))

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const style: DealStyle =
        prefersReduced ? 'instant' : (opts?.style ?? activeClass.groupSlot.dealStyle)

      const lockedIds = Object.keys(activeClass.groupSlot.lockedByTeam)
      const allMemberIds = result.teams.flatMap((t) => t.memberIds)

      if (style === 'instant' || result.dealOrder.length === 0) {
        setDealAnim({
          phase: 'done',
          revealedIds: allMemberIds,
          flyingCard: null,
          revealingTeamIndex: null,
        })
        playSound('complete', mutedRef.current)
        setLastEvent(
          `Dealt ${allMemberIds.length} Students into ${result.teams.length} balanced teams.${
            result.violations > 0
              ? ` (${result.violations} keep-apart overlap unavoidable)`
              : ''
          }`,
        )
        return
      }

      if (style === 'teamByTeam') {
        const stepMs = fastPreview ? 180 : 480
        setDealAnim({
          phase: 'dealing',
          revealedIds: [...lockedIds],
          flyingCard: null,
          revealingTeamIndex: 0,
        })
        playSound('riffle', mutedRef.current)
        setLastEvent('Revealing teams one by one...')

        const revealedSoFar = new Set(lockedIds)
        result.teams.forEach((team, idx) => {
          const tid = window.setTimeout(() => {
            team.memberIds.forEach((id) => revealedSoFar.add(id))
            playSound('flip', mutedRef.current, idx)
            setDealAnim({
              phase: idx === result.teams.length - 1 ? 'done' : 'dealing',
              revealedIds: Array.from(revealedSoFar),
              flyingCard: null,
              revealingTeamIndex: idx === result.teams.length - 1 ? null : idx,
            })
            if (idx === result.teams.length - 1) {
              playSound('complete', mutedRef.current)
              setLastEvent(
                `Revealed all ${result.teams.length} teams (${allMemberIds.length} Students).`,
              )
            }
          }, (idx + 1) * stepMs)
          timersRef.current.push(tid)
        })
        return
      }

      // Default: Card Deal (riffle shuffle → round-robin 1-by-1 card deal)
      const riffleMs = fastPreview ? 180 : 520
      const perCardMs = fastPreview ? 55 : 135

      setDealAnim({
        phase: 'shuffling',
        revealedIds: [...lockedIds],
        flyingCard: null,
        revealingTeamIndex: null,
      })
      playSound('riffle', mutedRef.current)
      setLastEvent('Shuffling Student deck...')

      const revealedSoFar = new Set(lockedIds)
      result.dealOrder.forEach((step, idx) => {
        const tid = window.setTimeout(() => {
          revealedSoFar.add(step.studentId)
          playSound('deal', mutedRef.current, idx)
          const isLast = idx === result.dealOrder.length - 1
          setDealAnim({
            phase: isLast ? 'done' : 'dealing',
            revealedIds: Array.from(revealedSoFar),
            flyingCard: isLast
              ? null
              : {
                  studentId: step.studentId,
                  teamIndex: step.teamIndex,
                  step: idx + 1,
                  total: result.dealOrder.length,
                },
            revealingTeamIndex: null,
          })
          if (isLast) {
            const doneTid = window.setTimeout(() => {
              playSound('complete', mutedRef.current)
              setLastEvent(
                `Dealt ${allMemberIds.length} Students into ${result.teams.length} teams.${
                  result.violations > 0
                    ? ` (${result.violations} keep-apart overlap unavoidable)`
                    : ''
                }`,
              )
            }, 90)
            timersRef.current.push(doneTid)
          }
        }, riffleMs + idx * perCardMs)
        timersRef.current.push(tid)
      })
    },
    [activeClass, clearTimers, fastPreview, mutateActiveClass],
  )

  const actions: GroupContext['actions'] = useMemo(
    () => ({
      selectClass: (classId) => {
        clearTimers()
        setActiveClassId(classId)
        setLastWinningTeamId(null)
        setDealAnim({
          phase: 'idle',
          revealedIds: [],
          flyingCard: null,
          revealingTeamIndex: null,
        })
        playSound('tap', mutedRef.current)
        const target = classes.find((c) => c.id === classId)
        if (target) setLastEvent(`Switched to ${target.name}.`)
      },
      toggleMute: () => {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Sound muted.' : 'Sound unmuted.')
          if (!next) playSound('tap', false)
          return next
        })
      },
      toggleFastPreview: () => {
        setFastPreview((prev) => {
          const next = !prev
          setLastEvent(
            next
              ? 'Fast Deal enabled (snappier timing for prototype review).'
              : 'Real classroom deal pace restored.',
          )
          return next
        })
      },
      updateSlot,
      triggerDeal,
      skipAnimation,
      rerollAllNames: () => {
        mutateActiveClass((cls) => {
          const avoid = cls.groupSlot.teams.map((t) => t.name)
          const fresh = generateTeamNames(
            cls.groupSlot.nameTheme,
            cls.groupSlot.teams.length,
            avoid,
          )
          return {
            ...cls,
            groupSlot: {
              ...cls.groupSlot,
              teams: cls.groupSlot.teams.map((t, i) => ({
                ...t,
                name: fresh[i] ?? t.name,
              })),
            },
          }
        })
        playSound('reroll', mutedRef.current)
        setLastEvent('Rerolled fun team names.')
      },
      rerollTeamName: (teamId) => {
        mutateActiveClass((cls) => {
          const used = cls.groupSlot.teams.map((t) => t.name)
          const [replacement] = generateTeamNames(cls.groupSlot.nameTheme, 1, used)
          return {
            ...cls,
            groupSlot: {
              ...cls.groupSlot,
              teams: cls.groupSlot.teams.map((t) =>
                t.id === teamId ? { ...t, name: replacement ?? t.name } : t,
              ),
            },
          }
        })
        playSound('reroll', mutedRef.current)
        setLastEvent('Rerolled team name.')
      },
      renameTeam: (teamId, name) => {
        const cleaned = name.trim()
        if (!cleaned) return
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            teams: cls.groupSlot.teams.map((t) =>
              t.id === teamId ? { ...t, name: cleaned } : t,
            ),
          },
        }))
        playSound('tap', mutedRef.current)
        setLastEvent(`Renamed team to "${cleaned}".`)
      },
      swapStudents: (studentAId, studentBId) => {
        if (studentAId === studentBId) return
        const nameA =
          activeClass.students.find((s) => s.id === studentAId)?.name ?? 'Student'
        const nameB =
          activeClass.students.find((s) => s.id === studentBId)?.name ?? 'Student'

        runWithViewTransition(() => {
          mutateActiveClass((cls) => {
            const teams = cls.groupSlot.teams.map((t) => ({
              ...t,
              memberIds: [...t.memberIds],
            }))
            let posA: { tIdx: number; mIdx: number } | null = null
            let posB: { tIdx: number; mIdx: number } | null = null
            teams.forEach((t, tIdx) => {
              const iA = t.memberIds.indexOf(studentAId)
              if (iA !== -1) posA = { tIdx, mIdx: iA }
              const iB = t.memberIds.indexOf(studentBId)
              if (iB !== -1) posB = { tIdx, mIdx: iB }
            })
            if (!posA || !posB) return cls
            const aPos = posA as { tIdx: number; mIdx: number }
            const bPos = posB as { tIdx: number; mIdx: number }
            teams[aPos.tIdx].memberIds[aPos.mIdx] = studentBId
            teams[bPos.tIdx].memberIds[bPos.mIdx] = studentAId

            // Keep locks in sync if either Student was locked
            const nextLocked = { ...cls.groupSlot.lockedByTeam }
            if (nextLocked[studentAId]) nextLocked[studentAId] = teams[bPos.tIdx].id
            if (nextLocked[studentBId]) nextLocked[studentBId] = teams[aPos.tIdx].id

            return {
              ...cls,
              groupSlot: { ...cls.groupSlot, teams, lockedByTeam: nextLocked },
            }
          })
        })
        playSound('swap', mutedRef.current)
        setLastEvent(`Swapped ${nameA} ↔ ${nameB}.`)
      },
      moveStudentToTeam: (studentId, targetTeamId) => {
        const studentName =
          activeClass.students.find((s) => s.id === studentId)?.name ?? 'Student'
        const teamName =
          activeClass.groupSlot.teams.find((t) => t.id === targetTeamId)?.name ??
          'team'

        runWithViewTransition(() => {
          mutateActiveClass((cls) => {
            const teams = cls.groupSlot.teams.map((t) => {
              const without = t.memberIds.filter((id) => id !== studentId)
              if (t.id === targetTeamId) {
                return { ...t, memberIds: [...without, studentId] }
              }
              return { ...t, memberIds: without }
            })
            const nextLocked = { ...cls.groupSlot.lockedByTeam }
            if (nextLocked[studentId]) nextLocked[studentId] = targetTeamId
            return {
              ...cls,
              groupSlot: { ...cls.groupSlot, teams, lockedByTeam: nextLocked },
            }
          })
        })
        playSound('swap', mutedRef.current)
        setLastEvent(`Moved ${studentName} to ${teamName}.`)
      },
      toggleLockStudent: (studentId, teamId) => {
        const name =
          activeClass.students.find((s) => s.id === studentId)?.name ?? 'Student'
        mutateActiveClass((cls) => {
          const next = { ...cls.groupSlot.lockedByTeam }
          const wasLocked = next[studentId] === teamId
          if (wasLocked) {
            delete next[studentId]
          } else {
            next[studentId] = teamId
          }
          setLastEvent(
            wasLocked
              ? `Unlocked ${name} (will reshuffle on next deal).`
              : `Locked ${name} to stay on this team across Re-Deals.`,
          )
          return {
            ...cls,
            groupSlot: { ...cls.groupSlot, lockedByTeam: next },
          }
        })
        playSound('lock', mutedRef.current)
      },
      setCaptain: (teamId, studentId) => {
        const name =
          activeClass.students.find((s) => s.id === studentId)?.name ?? 'Student'
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            teams: cls.groupSlot.teams.map((t) =>
              t.id === teamId ? { ...t, captainId: studentId } : t,
            ),
          },
        }))
        playSound('tap', mutedRef.current)
        setLastEvent(`${name} set as Team Captain.`)
      },
      toggleBenchStudent: (studentId) => {
        const name =
          activeClass.students.find((s) => s.id === studentId)?.name ?? 'Student'
        mutateActiveClass((cls) => {
          const exists = cls.groupSlot.excludedIds.includes(studentId)
          const excludedIds = exists
            ? cls.groupSlot.excludedIds.filter((id) => id !== studentId)
            : [...cls.groupSlot.excludedIds, studentId]
          const nextLocked = { ...cls.groupSlot.lockedByTeam }
          if (!exists) delete nextLocked[studentId]

          // Also remove from current team if benching
          const teams = !exists
            ? cls.groupSlot.teams.map((t) => ({
                ...t,
                memberIds: t.memberIds.filter((id) => id !== studentId),
              }))
            : cls.groupSlot.teams

          setLastEvent(
            exists
              ? `Returned ${name} to the eligible pool (Re-Deal to place).`
              : `Benched ${name} for this activity.`,
          )
          return {
            ...cls,
            groupSlot: {
              ...cls.groupSlot,
              excludedIds,
              lockedByTeam: nextLocked,
              teams,
            },
          }
        })
        playSound('tap', mutedRef.current)
      },
      addKeepApart: (studentAId, studentBId) => {
        if (!studentAId || !studentBId || studentAId === studentBId) return
        mutateActiveClass((cls) => {
          const exists = cls.groupSlot.keepApartPairs.some(
            ([a, b]) =>
              (a === studentAId && b === studentBId) ||
              (a === studentBId && b === studentAId),
          )
          if (exists) return cls
          return {
            ...cls,
            groupSlot: {
              ...cls.groupSlot,
              keepApartPairs: [
                ...cls.groupSlot.keepApartPairs,
                [studentAId, studentBId],
              ],
            },
          }
        })
        playSound('tap', mutedRef.current)
        setLastEvent('Added Keep-Apart pair (applied on next deal).')
      },
      removeKeepApart: (index) => {
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            keepApartPairs: cls.groupSlot.keepApartPairs.filter(
              (_, i) => i !== index,
            ),
          },
        }))
        playSound('tap', mutedRef.current)
        setLastEvent('Removed Keep-Apart pair.')
      },
      savePreset: (label) => {
        const now = new Date().toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        })
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            savedPresets: [
              {
                id: `preset-${Date.now()}`,
                label,
                savedAt: now,
                mode: cls.groupSlot.mode,
                teamCount: cls.groupSlot.teamCount,
                teamSize: cls.groupSlot.teamSize,
                teams: cls.groupSlot.teams.map((t) => ({
                  ...t,
                  memberIds: [...t.memberIds],
                })),
              },
              ...cls.groupSlot.savedPresets,
            ],
          },
        }))
        playSound('lock', mutedRef.current)
        setLastEvent(`Saved grouping preset "${label}".`)
      },
      loadPreset: (presetId) => {
        const preset = activeClass.groupSlot.savedPresets.find(
          (p) => p.id === presetId,
        )
        if (!preset) return
        clearTimers()
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            mode: preset.mode,
            teamCount: preset.teamCount,
            teamSize: preset.teamSize,
            teams: preset.teams.map((t) => ({ ...t, memberIds: [...t.memberIds] })),
          },
        }))
        setDealAnim({
          phase: 'done',
          revealedIds: preset.teams.flatMap((t) => t.memberIds),
          flyingCard: null,
          revealingTeamIndex: null,
        })
        playSound('complete', mutedRef.current)
        setLastEvent(`Loaded saved grouping "${preset.label}".`)
      },
      deletePreset: (presetId) => {
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            savedPresets: cls.groupSlot.savedPresets.filter(
              (p) => p.id !== presetId,
            ),
          },
        }))
        playSound('tap', mutedRef.current)
        setLastEvent('Deleted saved grouping.')
      },
      addTeamScore: (teamId, delta) => {
        const team = activeClass.groupSlot.teams.find((t) => t.id === teamId)
        if (!team) return
        const nextScore = Math.max(0, team.score + delta)
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            teams: cls.groupSlot.teams.map((t) =>
              t.id === teamId ? { ...t, score: Math.max(0, t.score + delta) } : t,
            ),
          },
        }))
        playSound(delta > 0 ? 'point1' : 'undo', mutedRef.current)
        setLastEvent(
          delta > 0
            ? `${team.name} +${delta} group ${delta === 1 ? 'pt' : 'pts'} (now ${nextScore}).`
            : `${team.name} adjusted to ${nextScore} group pts.`,
        )
      },
      resetTeamScores: () => {
        mutateActiveClass((cls) => ({
          ...cls,
          groupSlot: {
            ...cls.groupSlot,
            teams: cls.groupSlot.teams.map((t) => ({ ...t, score: 0 })),
          },
        }))
        playSound('undo', mutedRef.current)
        setLastEvent('Reset all group scores to 0.')
      },
      awardTeamPoints: (teamId, amount) => {
        const team = activeClass.groupSlot.teams.find((t) => t.id === teamId)
        if (!team) return
        // Only present (non-absent) members get Points per Map #2 standing preference
        const recipients = team.memberIds.filter(
          (sid) => getAttendance(activeClass, sid) !== 'absent',
        )
        if (recipients.length === 0) return

        const ts = new Date().toISOString()
        const batchId = Date.now()
        const newAwards: PointAward[] = recipients.map((sid, i) => ({
          id: `pa-${batchId}-${i}`,
          studentId: sid,
          amount,
          at: ts,
          reason: `Winning Team: ${team.name}`,
        }))

        mutateActiveClass((cls) => ({
          ...cls,
          pointAwards: [...cls.pointAwards, ...newAwards],
        }))
        setLastWinningTeamId(teamId)
        setLastAward({
          awardIds: newAwards.map((a) => a.id),
          label: `${team.name} · ${recipients.length} Students`,
          amount,
          count: recipients.length,
        })
        playSound('award', mutedRef.current)
        setLastEvent(
          `Awarded +${amount} Points to all ${recipients.length} present members of ${team.name}!`,
        )
      },
      awardStudentPoint: (studentId, amount = 1) => {
        const student = activeClass.students.find((s) => s.id === studentId)
        if (!student) return
        const award: PointAward = {
          id: `pa-${Date.now()}`,
          studentId,
          amount,
          at: new Date().toISOString(),
          reason: 'Quick +1 (Group Maker)',
        }
        mutateActiveClass((cls) => ({
          ...cls,
          pointAwards: [...cls.pointAwards, award],
        }))
        setLastAward({
          awardIds: [award.id],
          label: student.name,
          amount,
          count: 1,
        })
        playSound('point1', mutedRef.current)
        setLastEvent(`Awarded +${amount} Point to ${student.name}.`)
      },
      undoLastAward: () => {
        if (!lastAward) return
        const dropSet = new Set(lastAward.awardIds)
        mutateActiveClass((cls) => ({
          ...cls,
          pointAwards: cls.pointAwards.filter((a) => !dropSet.has(a.id)),
        }))
        playSound('undo', mutedRef.current)
        setLastEvent(`Undid +${lastAward.amount} award (${lastAward.label}).`)
        setLastAward(null)
        setLastWinningTeamId(null)
      },
      resetClassDemo: () => {
        clearTimers()
        setClasses(createInitialClasses())
        setLastAward(null)
        setLastWinningTeamId(null)
        setDealAnim({
          phase: 'idle',
          revealedIds: [],
          flyingCard: null,
          revealingTeamIndex: null,
        })
        playSound('tap', mutedRef.current)
        setLastEvent('Reset prototype demo state.')
      },
    }),
    [
      activeClass,
      classes,
      clearTimers,
      lastAward,
      mutateActiveClass,
      skipAnimation,
      triggerDeal,
      updateSlot,
    ],
  )

  const ctx: GroupContext = {
    classes,
    activeClass,
    muted,
    fastPreview,
    lastEvent,
    lastAward,
    lastWinningTeamId,
    eligible,
    absent,
    benched,
    layoutPreview,
    dealAnim,
    actions,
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
