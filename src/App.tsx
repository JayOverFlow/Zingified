// Three structurally different variants of the Lesson Hooks Tool, switchable via ?variant=A|B|C.
// Throwaway prototype for Issue #11 (How should Lesson Hooks be authored and played?).

import { useEffect, useMemo, useState } from 'react'
import {
  INITIAL_CLASSES,
  INITIAL_HOOKS,
  type ClassRecord,
  type HookItem,
  type HooksContext,
} from './prototype/hooksData'
import {
  PrototypeSwitcher,
  type VariantMeta,
} from './prototype/PrototypeSwitcher'
import { playHookSound } from './prototype/sound'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'

const VARIANTS: VariantMeta[] = [
  {
    key: 'A',
    name: 'Card Library + Wizard',
    subtitle: 'Filterable card grid, 3-step authoring wizard, full-stage theater',
  },
  {
    key: 'B',
    name: 'Split Live-Preview Studio',
    subtitle: 'Spoiler-safe shelf, live stage, WYSIWYG side-by-side authoring',
  },
  {
    key: 'C',
    name: 'Game-Show Board + Fast Composer',
    subtitle: '4 format launchpads, 20-sec composer, dark TV reveal + Winner Spotlight',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  const param = new URLSearchParams(window.location.search)
    .get('variant')
    ?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C') return param
  return 'A'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(readVariantFromUrl)
  const [hooks, setHooks] = useState<HookItem[]>(INITIAL_HOOKS)
  const [classes, setClasses] = useState<ClassRecord[]>(INITIAL_CLASSES)
  const [activeClassId, setActiveClassId] = useState<string>(INITIAL_CLASSES[0].id)
  const [muted, setMuted] = useState(false)
  const [projectorFocus, setProjectorFocus] = useState(false)
  const [hideTitles, setHideTitles] = useState(true)
  const [lastEvent, setLastEvent] = useState(
    'Loaded 8 Teacher-wide Hooks across all 4 formats',
  )
  const [lastAward, setLastAward] = useState<HooksContext['lastAward']>(null)

  const handleVariantChange = (next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url)
    setLastEvent(`Switched to Variant ${next}`)
  }

  useEffect(() => {
    const onPopState = () => setVariant(readVariantFromUrl())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Global shortcuts: M (mute), F (projector focus), H (toggle spoiler shield)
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
      const key = e.key.toLowerCase()
      if (key === 'm') {
        e.preventDefault()
        setMuted((v) => {
          setLastEvent(!v ? 'Sound muted (M)' : 'Sound enabled (M)')
          return !v
        })
      } else if (key === 'f') {
        e.preventDefault()
        setProjectorFocus((v) => {
          setLastEvent(!v ? 'Projector Focus ON (F)' : 'Projector Focus OFF (F)')
          return !v
        })
      } else if (key === 'h') {
        e.preventDefault()
        setHideTitles((v) => {
          setLastEvent(
            !v
              ? 'Spoiler Shield ON — secret titles hidden (H)'
              : 'Titles Visible — prep mode (H)',
          )
          return !v
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const activeClass = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0],
    [classes, activeClassId],
  )

  const presentStudents = useMemo(
    () =>
      activeClass.students.filter(
        (s) => activeClass.attendanceToday[s.id] !== 'absent',
      ),
    [activeClass],
  )

  const ctx: HooksContext = useMemo(
    () => ({
      hooks,
      classes,
      activeClass,
      presentStudents,
      muted,
      projectorFocus,
      hideTitles,
      lastEvent,
      lastAward,
      actions: {
        selectClass: (classId) => {
          setActiveClassId(classId)
          const found = classes.find((c) => c.id === classId)
          setLastEvent(
            `Switched active Class to ${found?.name ?? classId} (Hooks stay Teacher-wide)`,
          )
          playHookSound('tap', muted)
        },
        toggleMute: () => {
          setMuted((v) => {
            setLastEvent(!v ? 'Sound muted' : 'Sound enabled')
            return !v
          })
        },
        toggleProjectorFocus: () => {
          setProjectorFocus((v) => {
            setLastEvent(!v ? 'Projector Focus ON' : 'Projector Focus OFF')
            return !v
          })
          playHookSound('tap', muted)
        },
        toggleHideTitles: () => {
          setHideTitles((v) => {
            setLastEvent(
              !v ? 'Spoiler Shield ON (titles masked)' : 'Lesson Titles visible',
            )
            return !v
          })
          playHookSound('tap', muted)
        },
        createHook: (draft) => {
          const created = {
            ...(draft as HookItem),
            id: `hook-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
            timesPlayed: 0,
          }
          setHooks((prev) => [created, ...prev])
          setLastEvent(`Created "${created.teaserLabel}" (${created.format})`)
          return created
        },
        updateHook: (updated) => {
          setHooks((prev) =>
            prev.map((h) => (h.id === updated.id ? updated : h)),
          )
          setLastEvent(`Updated "${updated.teaserLabel}"`)
        },
        deleteHook: (id) => {
          setHooks((prev) => {
            const target = prev.find((h) => h.id === id)
            if (target) setLastEvent(`Deleted "${target.teaserLabel}"`)
            return prev.filter((h) => h.id !== id)
          })
        },
        duplicateHook: (id) => {
          const src = hooks.find((h) => h.id === id)
          if (!src) return null
          const copy: HookItem = {
            ...src,
            id: `hook-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            teaserLabel: `${src.teaserLabel} (Copy)`,
            createdAt: new Date().toISOString(),
            timesPlayed: 0,
          }
          setHooks((prev) => [copy, ...prev])
          setLastEvent(`Duplicated "${src.teaserLabel}"`)
          return copy
        },
        markPlayed: (id) => {
          setHooks((prev) =>
            prev.map((h) =>
              h.id === id ? { ...h, timesPlayed: h.timesPlayed + 1 } : h,
            ),
          )
        },
        awardPoint: (studentId, amount, hookTitle) => {
          const st = activeClass.students.find((s) => s.id === studentId)
          if (!st) return
          const award = {
            id: `pt-${Date.now()}`,
            studentId,
            amount,
            at: new Date().toISOString(),
            source: 'hook' as const,
            note: hookTitle,
          }
          setClasses((prev) =>
            prev.map((c) =>
              c.id === activeClass.id
                ? { ...c, pointAwards: [...c.pointAwards, award] }
                : c,
            ),
          )
          setLastAward({
            studentName: st.name,
            amount,
            hookTitle,
            at: Date.now(),
          })
          setLastEvent(
            `Awarded +${amount} Point${amount > 1 ? 's' : ''} to ${st.name} (${activeClass.name})`,
          )
        },
        logEvent: (msg) => setLastEvent(msg),
      },
    }),
    [
      hooks,
      classes,
      activeClass,
      presentStudents,
      muted,
      projectorFocus,
      hideTitles,
      lastEvent,
      lastAward,
    ],
  )

  return (
    <>
      {variant === 'A' && <VariantA ctx={ctx} />}
      {variant === 'B' && <VariantB ctx={ctx} />}
      {variant === 'C' && <VariantC ctx={ctx} />}

      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        onChange={handleVariantChange}
      />
    </>
  )
}
