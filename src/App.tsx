// Three structural variants of the Name Picker Tool (Issue #7), switchable via ?variant=A|B|C,
// each letting the Teacher test all 6 skins side-by-side (Slot Machine, Spin Wheel,
// Mystery Card Flip, Gacha Capsule, Horse Race, Claw Machine), fairness rules, and Point buttons.

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  PrototypeSwitcher,
  type VariantMeta,
} from './prototype/PrototypeSwitcher'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'
import {
  TODAY_ISO,
  createInitialClasses,
  getPoolSnapshot,
  getSkinDef,
  type Classroom,
  type PickHistoryItem,
  type PickerContext,
  type PickerPhase,
  type SkinId,
  type Student,
} from './prototype/pickerData'
import { playSound } from './prototype/sound'

const VARIANTS: VariantMeta[] = [
  {
    key: 'A',
    name: 'Center Stage + Top Skin Bar',
    subtitle: 'Full-width projector stage with 1-tap skin pills & bottom fairness dock',
  },
  {
    key: 'B',
    name: 'Split Stage + Live Pool Rail',
    subtitle: 'Asymmetric stage with always-visible Remaining / Picked / Absent pool',
  },
  {
    key: 'C',
    name: 'Arcade Deck → Projector Arena',
    subtitle: 'Side-by-side 6-skin comparison gallery + zero-chrome arena modal',
  },
  {
    key: 'D',
    name: 'Converged A+B+C Hybrid',
    subtitle: 'Skins Grid → Hero Stage + Live Fairness & Benching Rail (3-row Slot)',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  const param = new URLSearchParams(window.location.search).get('variant')?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') return param
  return 'D'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(readVariantFromUrl)
  const [classes, setClasses] = useState<Classroom[]>(createInitialClasses)
  const [activeClassId, setActiveClassId] = useState<string>('cls-math')
  const [activeSkin, setActiveSkin] = useState<SkinId>('slot')
  const [phase, setPhase] = useState<PickerPhase>('idle')
  const [currentWinner, setCurrentWinner] = useState<Student | null>(null)
  const [outcomeRecorded, setOutcomeRecorded] = useState<'nailed' | 'good' | 'skip' | null>(null)
  const [history, setHistory] = useState<PickHistoryItem[]>([])
  const [muted, setMuted] = useState<boolean>(false)
  const [fastPreview, setFastPreview] = useState<boolean>(false)
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  const [lastEvent, setLastEvent] = useState<string>(
    'Ready — press Space or click any machine to test fairness & skins',
  )
  const [lastManualAward, setLastManualAward] = useState<{
    id: string
    studentName: string
    amount: number
  } | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const onPopState = () => setVariant(readVariantFromUrl())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const switchVariant = useCallback((next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
  }, [])

  const activeClass = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0],
    [classes, activeClassId],
  )

  const pool = useMemo(
    () => getPoolSnapshot(activeClass, TODAY_ISO),
    [activeClass],
  )

  const updateActiveClass = useCallback(
    (updater: (cls: Classroom) => Classroom) => {
      setClasses((prev) =>
        prev.map((cls) => (cls.id === activeClassId ? updater(cls) : cls)),
      )
    },
    [activeClassId],
  )

  const startPick = useCallback(
    (overrideSkin?: SkinId) => {
      if (phase === 'running') return
      const skinToUse = overrideSkin ?? activeSkin
      if (overrideSkin) setActiveSkin(overrideSkin)

      if (pool.eligible.length === 0) {
        setLastEvent('Cannot pick — no eligible Students in this Class')
        return
      }

      let candidatePool = pool.remaining
      let wrappedRound = false
      let nextRound = activeClass.pickerSlot.roundNumber

      if (candidatePool.length === 0) {
        // Everyone eligible has been picked! Auto-start next fair round.
        candidatePool = pool.eligible
        wrappedRound = true
        nextRound = activeClass.pickerSlot.roundNumber + 1
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            pickedIds: [],
            roundNumber: nextRound,
          },
        }))
      }

      const chosen =
        candidatePool[Math.floor(Math.random() * candidatePool.length)]

      setCurrentWinner(chosen)
      setOutcomeRecorded(null)
      setPhase('running')
      setLastEvent(
        wrappedRound
          ? `Round ${nextRound} started! Running ${getSkinDef(skinToUse).name}…`
          : `Running ${getSkinDef(skinToUse).name} (${candidatePool.length} left in Round ${nextRound})…`,
      )
    },
    [phase, activeSkin, pool, activeClass, updateActiveClass],
  )

  const completeReveal = useCallback(() => {
    if (!currentWinner) return
    setPhase('revealed')

    // Commit picked Student to current round (fairness guarantee even if Teacher skips tapping Points)
    if (activeClass.pickerSlot.fairNoRepeat) {
      updateActiveClass((cls) => ({
        ...cls,
        pickerSlot: cls.pickerSlot.pickedIds.includes(currentWinner.id)
          ? cls.pickerSlot
          : {
              ...cls.pickerSlot,
              pickedIds: [...cls.pickerSlot.pickedIds, currentWinner.id],
            },
      }))
    }

    setHistory((prev) => [
      {
        id: `hist-${Date.now()}`,
        studentId: currentWinner.id,
        studentName: currentWinner.name,
        skin: activeSkin,
        outcome: 'pending',
        pointsAwarded: 0,
        roundNumber: activeClass.pickerSlot.roundNumber,
        at: new Date().toISOString(),
      },
      ...prev,
    ])
    setLastEvent(`Selected ${currentWinner.name} via ${getSkinDef(activeSkin).name}`)
  }, [currentWinner, activeClass.pickerSlot.fairNoRepeat, activeClass.pickerSlot.roundNumber, activeSkin, updateActiveClass])

  const recordOutcome = useCallback(
    (outcome: 'nailed' | 'good' | 'skip') => {
      if (!currentWinner || outcomeRecorded !== null) return
      setOutcomeRecorded(outcome)

      const amount = outcome === 'nailed' ? 2 : outcome === 'good' ? 1 : 0
      const reason =
        outcome === 'nailed' ? 'Nailed it' : outcome === 'good' ? 'Good try' : 'Skip'

      if (amount > 0) {
        const awardId = `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        updateActiveClass((cls) => ({
          ...cls,
          pointAwards: [
            ...cls.pointAwards,
            {
              id: awardId,
              studentId: currentWinner.id,
              amount,
              at: new Date().toISOString(),
              reason,
            },
          ],
        }))
        setLastManualAward({
          id: awardId,
          studentName: currentWinner.name,
          amount,
        })
        playSound(amount === 2 ? 'point2' : 'point1', muted)
        setLastEvent(`${currentWinner.name} awarded +${amount} (${reason})`)
      } else {
        // Skip: optionally return Student to remaining pool if skipCountsAsPicked is false
        if (!activeClass.pickerSlot.skipCountsAsPicked) {
          updateActiveClass((cls) => ({
            ...cls,
            pickerSlot: {
              ...cls.pickerSlot,
              pickedIds: cls.pickerSlot.pickedIds.filter(
                (id) => id !== currentWinner.id,
              ),
            },
          }))
          setLastEvent(`Skipped ${currentWinner.name} — returned to round pool`)
        } else {
          setLastEvent(`Skipped ${currentWinner.name} — marked picked for Round ${activeClass.pickerSlot.roundNumber}`)
        }
        playSound('skip', muted)
      }

      setHistory((prev) => {
        if (prev.length === 0) return prev
        const [first, ...rest] = prev
        if (first.studentId !== currentWinner.id || first.outcome !== 'pending') {
          return prev
        }
        return [{ ...first, outcome, pointsAwarded: amount }, ...rest]
      })
    },
    [currentWinner, outcomeRecorded, activeClass.pickerSlot.skipCountsAsPicked, activeClass.pickerSlot.roundNumber, muted, updateActiveClass],
  )

  // Global keyboard shortcuts: Space = pick, M = mute, 2/1/0 = post-reveal Points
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

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global sound muted' : 'Global sound on')
          if (!next) playSound('tap', false)
          return next
        })
        return
      }

      if (e.code === 'Space') {
        if (document.querySelector('[data-disable-space="true"]')) return
        e.preventDefault()
        startPick()
        return
      }

      if (phase === 'revealed' && currentWinner && outcomeRecorded === null) {
        if (e.key === '2') {
          e.preventDefault()
          recordOutcome('nailed')
        } else if (e.key === '1') {
          e.preventDefault()
          recordOutcome('good')
        } else if (e.key === '0' || e.key === 's' || e.key === 'S') {
          e.preventDefault()
          recordOutcome('skip')
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [startPick, phase, currentWinner, outcomeRecorded, recordOutcome])

  const ctx: PickerContext = {
    classes,
    activeClass,
    date: TODAY_ISO,
    activeSkin,
    phase,
    currentWinner,
    outcomeRecorded,
    history,
    muted,
    reducedMotion,
    fastPreview,
    lastEvent,
    lastAward: lastManualAward,
    pool,
    actions: {
      selectClass: (classId) => {
        const next = classes.find((c) => c.id === classId)
        setActiveClassId(classId)
        setPhase('idle')
        setCurrentWinner(null)
        setOutcomeRecorded(null)
        if (next) {
          setActiveSkin(next.pickerSlot.defaultSkin)
          setLastEvent(
            `Switched Class → ${next.name} (default skin: ${getSkinDef(next.pickerSlot.defaultSkin).name})`,
          )
        }
        playSound('tap', muted)
      },
      selectSkin: (skin) => {
        if (phase === 'running') return
        setActiveSkin(skin)
        setPhase('idle')
        setCurrentWinner(null)
        setOutcomeRecorded(null)
        setLastEvent(`Switched skin → ${getSkinDef(skin).name}`)
        playSound('tap', muted)
      },
      setDefaultSkin: (skin) => {
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: { ...cls.pickerSlot, defaultSkin: skin },
        }))
        setLastEvent(`Default skin for ${activeClass.name} set to ${getSkinDef(skin).name}`)
        playSound('point1', muted)
      },
      toggleMute: () => {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global sound muted' : 'Global sound on')
          if (!next) playSound('tap', false)
          return next
        })
      },
      toggleFastPreview: () => {
        setFastPreview((prev) => {
          const next = !prev
          setLastEvent(next ? 'Instant reveal enabled for rapid testing' : 'Full skin animations enabled')
          return next
        })
      },
      startPick,
      completeReveal,
      recordOutcome,
      dismissReveal: () => {
        setPhase('idle')
      },
      undoLastPoint: () => {
        if (!lastManualAward) return
        updateActiveClass((cls) => ({
          ...cls,
          pointAwards: cls.pointAwards.filter((a) => a.id !== lastManualAward.id),
        }))
        setLastEvent(
          `Undid +${lastManualAward.amount} Point${lastManualAward.amount === 1 ? '' : 's'} for ${lastManualAward.studentName}`,
        )
        setLastManualAward(null)
        playSound('undo', muted)
      },
      resetRound: () => {
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            pickedIds: [],
            roundNumber: cls.pickerSlot.roundNumber + 1,
          },
        }))
        setPhase('idle')
        setCurrentWinner(null)
        setOutcomeRecorded(null)
        setLastEvent(`Started fresh Round ${activeClass.pickerSlot.roundNumber + 1}`)
        playSound('reset', muted)
      },
      toggleFairNoRepeat: () => {
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            fairNoRepeat: !cls.pickerSlot.fairNoRepeat,
          },
        }))
        setLastEvent(
          activeClass.pickerSlot.fairNoRepeat
            ? 'No-repeat fairness turned OFF (pure random)'
            : 'No-repeat fairness turned ON (everyone gets a turn)',
        )
        playSound('tap', muted)
      },
      toggleSkipAbsent: () => {
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            skipAbsent: !cls.pickerSlot.skipAbsent,
          },
        }))
        setLastEvent(
          activeClass.pickerSlot.skipAbsent
            ? 'Absent Students included in pool'
            : 'Absent Students automatically skipped',
        )
        playSound('tap', muted)
      },
      toggleSkipCountsAsPicked: () => {
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            skipCountsAsPicked: !cls.pickerSlot.skipCountsAsPicked,
          },
        }))
        setLastEvent(
          activeClass.pickerSlot.skipCountsAsPicked
            ? '"Skip" now returns Student to the remaining pool'
            : '"Skip" now marks Student as picked for the round',
        )
        playSound('tap', muted)
      },
      toggleStudentExcluded: (studentId) => {
        const st = activeClass.students.find((s) => s.id === studentId)
        const wasExcluded = activeClass.pickerSlot.excludedIds.includes(studentId)
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            excludedIds: wasExcluded
              ? cls.pickerSlot.excludedIds.filter((id) => id !== studentId)
              : [...cls.pickerSlot.excludedIds, studentId],
          },
        }))
        setLastEvent(
          wasExcluded
            ? `${st?.name ?? 'Student'} returned to eligible pool`
            : `${st?.name ?? 'Student'} temporarily benched`,
        )
        playSound('tap', muted)
      },
      returnStudentToPool: (studentId) => {
        const st = activeClass.students.find((s) => s.id === studentId)
        updateActiveClass((cls) => ({
          ...cls,
          pickerSlot: {
            ...cls.pickerSlot,
            pickedIds: cls.pickerSlot.pickedIds.filter((id) => id !== studentId),
          },
        }))
        setLastEvent(`${st?.name ?? 'Student'} returned to Round ${activeClass.pickerSlot.roundNumber}`)
        playSound('undo', muted)
      },
    },
  }

  return (
    <>
      {variant === 'A' && <VariantA {...ctx} />}
      {variant === 'B' && <VariantB {...ctx} />}
      {variant === 'C' && <VariantC {...ctx} />}
      {variant === 'D' && <VariantD {...ctx} />}

      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        onChange={switchVariant}
      />
    </>
  )
}
