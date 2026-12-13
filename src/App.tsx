// Three radically different variants of the Roster & Attendance Tool,
// switchable via ?variant=A|B|C on the prototype route, hosted inside
// the approved Electric Cobalt A+C Hybrid app shell (Issue #4).
import { useEffect, useState } from 'react'
import {
  INITIAL_CLASSES,
  TODAY_ISO,
  cycleStatus,
  getStudentStatus,
  playTone,
  type AttendanceStatus,
  type AvatarKey,
  type Classroom,
  type RosterContext,
} from './prototype/rosterData'
import { PrototypeSwitcher, type VariantMeta } from './prototype/PrototypeSwitcher'
import { VariantA } from './prototype/VariantA'
import { VariantB } from './prototype/VariantB'
import { VariantC } from './prototype/VariantC'
import { VariantD } from './prototype/VariantD'

const VARIANTS: VariantMeta[] = [
  {
    key: 'D',
    name: 'Hybrid Winner (Proposed Spec)',
    subtitle: 'A summary/Roll Call + B rows/search/sort + C modes + Grid/Rows toggle',
  },
  {
    key: 'A',
    name: 'Check-in Sticker Board',
    subtitle: '2D sticker grid + tap-to-cycle + Roll Call modal',
  },
  {
    key: 'B',
    name: 'Split Desk & Live Roster',
    subtitle: 'Horizontal rows with P/L/A pills + sticky Roll Call dock',
  },
  {
    key: 'C',
    name: 'Exceptions-First Board',
    subtitle: 'Classroom vs Manage mode + Out/Late shelf + full-stage Roll Call',
  },
]

function readVariantFromUrl(): VariantMeta['key'] {
  if (typeof window === 'undefined') return 'D'
  const param = new URLSearchParams(window.location.search).get('variant')?.toUpperCase()
  if (param === 'A' || param === 'B' || param === 'C' || param === 'D') return param
  return 'D'
}

export function App() {
  const [variant, setVariant] = useState<VariantMeta['key']>(readVariantFromUrl)
  const [classes, setClasses] = useState<Classroom[]>(INITIAL_CLASSES)
  const [activeClassId, setActiveClassId] = useState<string>(INITIAL_CLASSES[0].id)
  const [muted, setMuted] = useState(false)
  const [lastEvent, setLastEvent] = useState(
    'Ready · Exceptions-only attendance loaded for today',
  )

  const activeClass = classes.find((c) => c.id === activeClassId) ?? classes[0]

  // Most recent non-seed award in the active Class for one-tap Undo
  const lastManualAward = (() => {
    for (let i = activeClass.pointAwards.length - 1; i >= 0; i--) {
      const award = activeClass.pointAwards[i]
      if (award.reason !== 'Seed') {
        const student = activeClass.students.find((s) => s.id === award.studentId)
        if (student) return { ...award, studentName: student.name }
      }
    }
    return null
  })()

  const switchVariant = (next: VariantMeta['key']) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState({}, '', url.toString())
    const meta = VARIANTS.find((v) => v.key === next)
    setLastEvent(`Switched to Variant ${next} (${meta?.name})`)
    playTone('tap', muted)
  }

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
      if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global sound muted' : 'Global sound on')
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
  }, [])

  useEffect(() => {
    const meta = VARIANTS.find((v) => v.key === variant)
    document.title = `Zingified Roster Prototype · ${variant} (${meta?.name})`
  }, [variant])

  const updateActiveClass = (updater: (cls: Classroom) => Classroom) => {
    setClasses((prev) =>
      prev.map((cls) => (cls.id === activeClass.id ? updater(cls) : cls)),
    )
  }

  const setStudentAttendance = (studentId: string, nextStatus: AttendanceStatus) => {
    const student = activeClass.students.find((s) => s.id === studentId)
    updateActiveClass((cls) => {
      const dayMap = { ...(cls.attendanceByDate[TODAY_ISO] ?? {}) }
      if (nextStatus === 'present') {
        delete dayMap[studentId]
      } else {
        dayMap[studentId] = nextStatus
      }
      return {
        ...cls,
        attendanceByDate: {
          ...cls.attendanceByDate,
          [TODAY_ISO]: dayMap,
        },
      }
    })
    setLastEvent(
      `${student?.name ?? 'Student'} marked ${nextStatus[0].toUpperCase()}${nextStatus.slice(1)}`,
    )
    playTone(nextStatus, muted)
  }

  const ctx: RosterContext = {
    classes,
    activeClass,
    date: TODAY_ISO,
    muted,
    lastEvent,
    lastAward: lastManualAward,
    actions: {
      selectClass: (classId) => {
        setActiveClassId(classId)
        const next = classes.find((c) => c.id === classId)
        setLastEvent(`Switched Class → ${next?.name ?? classId}`)
        playTone('tap', muted)
      },
      toggleMute: () => {
        setMuted((prev) => {
          const next = !prev
          setLastEvent(next ? 'Global sound muted' : 'Global sound on')
          if (!next) playTone('tap', false)
          return next
        })
      },
      setStatus: setStudentAttendance,
      cycleStudentStatus: (studentId, binaryOnly = false) => {
        const current = getStudentStatus(activeClass, TODAY_ISO, studentId)
        const next = cycleStatus(current, binaryOnly)
        setStudentAttendance(studentId, next)
      },
      markAllPresent: () => {
        updateActiveClass((cls) => ({
          ...cls,
          attendanceByDate: {
            ...cls.attendanceByDate,
            [TODAY_ISO]: {},
          },
        }))
        setLastEvent(`Marked all ${activeClass.students.length} Students Present`)
        playTone('present', muted)
      },
      awardPoint: (studentId, reason = 'Quick +1') => {
        const student = activeClass.students.find((s) => s.id === studentId)
        updateActiveClass((cls) => ({
          ...cls,
          pointAwards: [
            ...cls.pointAwards,
            {
              id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              studentId,
              amount: 1,
              at: new Date().toISOString(),
              reason,
            },
          ],
        }))
        setLastEvent(`${student?.name ?? 'Student'} +1 Point (${reason})`)
        playTone('point', muted)
      },
      undoLastPoint: () => {
        if (!lastManualAward) return
        updateActiveClass((cls) => ({
          ...cls,
          pointAwards: cls.pointAwards.filter((a) => a.id !== lastManualAward.id),
        }))
        setLastEvent(`Undid +1 Point for ${lastManualAward.studentName}`)
        playTone('undo', muted)
      },
      addStudent: (rawName, avatar: AvatarKey) => {
        const name = rawName.trim()
        if (!name) return 'Enter a Student name.'
        const newStudent = {
          id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name,
          avatar,
        }
        updateActiveClass((cls) => ({
          ...cls,
          students: [...cls.students, newStudent],
        }))
        setLastEvent(`Added ${name} to ${activeClass.name}`)
        playTone('point', muted)
        return null
      },
      updateStudent: (studentId, rawName, avatar: AvatarKey) => {
        const name = rawName.trim()
        if (!name) return 'Student name cannot be empty.'
        updateActiveClass((cls) => ({
          ...cls,
          students: cls.students.map((s) =>
            s.id === studentId ? { ...s, name, avatar } : s,
          ),
        }))
        setLastEvent(`Updated ${name}`)
        playTone('tap', muted)
        return null
      },
      deleteStudent: (studentId) => {
        const target = activeClass.students.find((s) => s.id === studentId)
        updateActiveClass((cls) => {
          const nextAttendance: Classroom['attendanceByDate'] = {}
          for (const [d, dayMap] of Object.entries(cls.attendanceByDate)) {
            const copy = { ...dayMap }
            delete copy[studentId]
            nextAttendance[d] = copy
          }
          return {
            ...cls,
            students: cls.students.filter((s) => s.id !== studentId),
            attendanceByDate: nextAttendance,
            pointAwards: cls.pointAwards.filter((a) => a.studentId !== studentId),
          }
        })
        setLastEvent(`Permanently deleted ${target?.name ?? 'Student'}`)
        playTone('undo', muted)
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
