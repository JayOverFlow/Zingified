// Three variants of the Zingified Design System & App Shell, switchable via ?variant=A|B|C.
import { useEffect, useState } from 'react'
import {
  INITIAL_CLASSES,
  TOOLS,
  playTone,
  type AvatarKey,
  type Classroom,
  type PrototypeContext,
  type ToolId,
} from './prototype/data'
import { PrototypeSwitcher, type VariantMeta } from './prototype/PrototypeSwitcher'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'

const VARIANTS: VariantMeta[] = [
  { key: 'D', name: 'Blue Hybrid (Base)', subtitle: 'C shell + A components + Blue primary' },
  { key: 'A', name: 'Studio Gumroad', subtitle: 'Black sidebar + warm paper' },
  { key: 'B', name: 'Zine Desk', subtitle: 'Top highlighter bar + polka mustard' },
  { key: 'C', name: 'Arcade Stage', subtitle: 'Slim icon dock + 21:1 stark grid' },
]

const AVATAR_KEYS: AvatarKey[] = ['beanie', 'glasses', 'curly', 'cap', 'braids', 'stars']

function readVariantFromUrl(): VariantMeta['key'] {
  if (typeof window === 'undefined') return 'D'
  const param = new URLSearchParams(window.location.search).get('variant')?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') return param
  return 'D'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(readVariantFromUrl)
  const [activeTool, setActiveTool] = useState<ToolId>('roster')
  const [classes, setClasses] = useState<Classroom[]>(INITIAL_CLASSES)
  const [activeClassId, setActiveClassId] = useState<string>(INITIAL_CLASSES[0].id)
  const [pickedIndex, setPickedIndex] = useState(0)
  const [muted, setMuted] = useState(false)
  const [hideLeaderboard, setHideLeaderboard] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [projectorPreview, setProjectorPreview] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [lastEvent, setLastEvent] = useState('Blue Hybrid ready · Sound On')

  const activeClass = classes.find((c) => c.id === activeClassId) ?? classes[0]
  const presentStudents = activeClass.students.filter((s) => s.present)
  const pool = presentStudents.length > 0 ? presentStudents : activeClass.students
  const pickedStudent = pool[pickedIndex % pool.length] ?? activeClass.students[0]

  const switchVariant = (next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
    const meta = VARIANTS.find((v) => v.key === next)
    setLastEvent(`Switched to Variant ${next} (${meta?.name})`)
    playTone('tap', muted)
  }

  // Sync browser back/forward + global Teacher keyboard shortcuts (1-6 Tools, M Mute)
  useEffect(() => {
    const onPopState = () => setVariant(readVariantFromUrl())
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
      const toolIndex = Number(e.key) - 1
      if (toolIndex >= 0 && toolIndex < TOOLS.length) {
        const t = TOOLS[toolIndex]
        setActiveTool(t.id)
        setLastEvent(`Tool → ${t.label}`)
        playTone('tap', muted)
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global Sound Muted' : 'Global Sound On')
          if (!next) playTone('tap', false)
          return next
        })
      }
    }
    window.addEventListener('popstate', onPopState)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [muted])

  useEffect(() => {
    const meta = VARIANTS.find((v) => v.key === variant)
    document.title = `Zingified Prototype · ${variant} (${meta?.name})`
  }, [variant])

  const ctx: PrototypeContext = {
    activeTool,
    classes,
    activeClass,
    pickedStudent,
    muted,
    hideLeaderboard,
    reducedMotion,
    projectorPreview,
    searchQuery,
    inputError,
    lastEvent,
    actions: {
      selectTool: (tool) => {
        setActiveTool(tool)
        const def = TOOLS.find((t) => t.id === tool)
        setLastEvent(`Tool → ${def?.label ?? tool}`)
        playTone('tap', muted)
      },
      selectClass: (classId) => {
        setActiveClassId(classId)
        setPickedIndex(0)
        setSearchQuery('')
        const nextClass = classes.find((c) => c.id === classId)
        setLastEvent(`Class → ${nextClass?.name ?? classId}`)
        playTone('tap', muted)
      },
      toggleMute: () => {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global Sound Muted' : 'Global Sound On')
          if (!next) playTone('tap', false)
          return next
        })
      },
      toggleHideLeaderboard: () => {
        setHideLeaderboard((prev) => {
          const next = !prev
          setLastEvent(next ? 'Leaderboard hidden from projector' : 'Leaderboard visible')
          playTone('tap', muted)
          return next
        })
      },
      toggleReducedMotion: () => {
        setReducedMotion((prev) => {
          const next = !prev
          setLastEvent(next ? 'Reduced motion preview ON' : 'Reduced motion preview OFF')
          return next
        })
      },
      toggleProjectorScale: () => setProjectorPreview((v) => !v),
      setSearchQuery: (q) => setSearchQuery(q),
      awardPoints: (studentId, delta, reason) => {
        let targetName = ''
        setClasses((prev) =>
          prev.map((cls) =>
            cls.id !== activeClass.id
              ? cls
              : {
                  ...cls,
                  students: cls.students.map((s) => {
                    if (s.id !== studentId) return s
                    targetName = s.name
                    return { ...s, points: s.points + delta }
                  }),
                },
          ),
        )
        setLastEvent(`${targetName || 'Student'} +${delta} (${reason})`)
        playTone(delta >= 2 ? 'big' : 'point', muted)
      },
      togglePresent: (studentId) => {
        let msg = ''
        setClasses((prev) =>
          prev.map((cls) =>
            cls.id !== activeClass.id
              ? cls
              : {
                  ...cls,
                  students: cls.students.map((s) => {
                    if (s.id !== studentId) return s
                    const nextPresent = !s.present
                    msg = `${s.name} marked ${nextPresent ? 'Present' : 'Absent'}`
                    return { ...s, present: nextPresent }
                  }),
                },
          ),
        )
        if (msg) setLastEvent(msg)
        playTone('tap', muted)
      },
      addStudent: (rawName) => {
        const name = rawName.trim()
        if (!name) {
          setInputError('Enter a Student name to add to this Roster.')
          playTone('skip', muted)
          return
        }
        setInputError(null)
        const avatar = AVATAR_KEYS[activeClass.students.length % AVATAR_KEYS.length]
        setClasses((prev) =>
          prev.map((cls) =>
            cls.id !== activeClass.id
              ? cls
              : {
                  ...cls,
                  students: [
                    ...cls.students,
                    {
                      id: `s-${Date.now()}`,
                      name,
                      avatar,
                      points: 0,
                      present: true,
                      note: 'Added just now',
                    },
                  ],
                },
          ),
        )
        setLastEvent(`Added ${name} to ${activeClass.name}`)
        playTone('point', muted)
      },
      pickRandomStudent: () => {
        setPickedIndex((prev) => prev + 1)
        const nextStudent = pool[(pickedIndex + 1) % pool.length]
        setLastEvent(`Picked ${nextStudent?.name ?? 'Student'}`)
        playTone('skip', muted)
      },
    },
  }

  return (
    <div className={reducedMotion ? 'reduce-motion-preview' : ''}>
      {variant === 'A' && <VariantA {...ctx} />}
      {variant === 'B' && <VariantB {...ctx} />}
      {variant === 'C' && <VariantC {...ctx} />}
      {variant === 'D' && <VariantD {...ctx} />}

      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        onChange={switchVariant}
      />
    </div>
  )
}
