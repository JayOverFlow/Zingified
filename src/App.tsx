import { useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { Plus, Sparkles } from 'lucide-react'
import {
  createId,
  loadDocument,
  parseDocumentString,
  requestPersistentStorage,
  saveDocument,
} from './model/storage'
import { TOOLS } from './model/tools'
import {
  STORAGE_KEY,
  type AvatarId,
  type Classroom,
  type ToolId,
  type ZingifiedDocument,
} from './model/types'
import { AppShell } from './components/AppShell'
import { ClassManagerDialog } from './components/ClassManagerDialog'
import { CreateClassDialog } from './components/CreateClassDialog'
import { RosterModeToggle, RosterTool } from './components/RosterTool'
import { ToolIcon } from './components/ToolIcon'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable
}

function removeStudentRecords(cls: Classroom, studentId: string): Classroom {
  const attendanceByDate: Classroom['attendanceByDate'] = {}
  for (const [dateKey, entries] of Object.entries(cls.attendanceByDate)) {
    const rest = { ...entries }
    delete rest[studentId]
    if (Object.keys(rest).length > 0) {
      attendanceByDate[dateKey] = rest
    }
  }
  return {
    ...cls,
    students: cls.students.filter((s) => s.id !== studentId),
    attendanceByDate,
    pointAwards: cls.pointAwards.filter((p) => p.studentId !== studentId),
  }
}

export default function App() {
  const [doc, setDoc] = useState<ZingifiedDocument>(() => loadDocument())
  const [activeTool, setActiveTool] = useState<ToolId>('roster')
  const [manageRosterMode, setManageRosterMode] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [createClassOpen, setCreateClassOpen] = useState(false)
  const [classManagerOpen, setClassManagerOpen] = useState(false)

  useEffect(() => {
    requestPersistentStorage()
  }, [])

  // Cross-tab localStorage sync
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      setDoc(parseDocumentString(e.newValue))
      setSaveError(null)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const updateDoc = (updater: (prev: ZingifiedDocument) => ZingifiedDocument) => {
    setDoc((prev) => {
      const next = updater(prev)
      const result = saveDocument(next)
      setSaveError(result.ok ? null : result.message)
      return next
    })
  }

  // Global keyboard shortcut: M toggles Mute (ignored inside inputs/textareas/selects)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditableTarget(e.target)) return
      if (e.key.toLowerCase() === 'm') {
        e.preventDefault()
        updateDoc((prev) => ({
          ...prev,
          settings: { ...prev.settings, muted: !prev.settings.muted },
        }))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const activeClass =
    doc.classes.find((c) => c.id === doc.settings.lastSelectedClassId) ??
    doc.classes[0] ??
    null

  const activeToolDef = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  const createClass = (name: string): string | null => {
    const trimmed = name.trim()
    if (!trimmed) return 'Enter a Class name.'
    const newClassId = createId('cls')
    updateDoc((prev) => ({
      ...prev,
      classes: [
        ...prev.classes,
        {
          id: newClassId,
          name: trimmed,
          students: [],
          attendanceByDate: {},
          pointAwards: [],
          toolSlots: {},
        },
      ],
      settings: {
        ...prev.settings,
        lastSelectedClassId: newClassId,
      },
    }))
    return null
  }

  const renameClass = (classId: string, name: string): string | null => {
    const trimmed = name.trim()
    if (!trimmed) return 'Enter a Class name.'
    updateDoc((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === classId ? { ...c, name: trimmed } : c,
      ),
    }))
    return null
  }

  const deleteClass = (classId: string) => {
    updateDoc((prev) => {
      const remaining = prev.classes.filter((c) => c.id !== classId)
      const nextSelected =
        prev.settings.lastSelectedClassId === classId
          ? (remaining[0]?.id ?? null)
          : prev.settings.lastSelectedClassId
      return {
        ...prev,
        classes: remaining,
        settings: {
          ...prev.settings,
          lastSelectedClassId: nextSelected,
        },
      }
    })
  }

  const addStudent = (name: string, avatar: AvatarId): string | null => {
    if (!activeClass) return 'Create a Class first.'
    const trimmed = name.trim()
    if (!trimmed) return 'Enter a Student name.'
    const studentId = createId('stu')
    updateDoc((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === activeClass.id
          ? {
              ...c,
              students: [...c.students, { id: studentId, name: trimmed, avatar }],
            }
          : c,
      ),
    }))
    return null
  }

  const updateStudent = (
    studentId: string,
    name: string,
    avatar: AvatarId,
  ): string | null => {
    if (!activeClass) return 'Create a Class first.'
    const trimmed = name.trim()
    if (!trimmed) return 'Enter a Student name.'
    updateDoc((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === activeClass.id
          ? {
              ...c,
              students: c.students.map((s) =>
                s.id === studentId ? { ...s, name: trimmed, avatar } : s,
              ),
            }
          : c,
      ),
    }))
    return null
  }

  const deleteStudent = (studentId: string) => {
    if (!activeClass) return
    updateDoc((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === activeClass.id ? removeStudentRecords(c, studentId) : c,
      ),
    }))
  }

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        classes={doc.classes}
        activeClass={activeClass}
        onSelectClass={(classId) =>
          updateDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, lastSelectedClassId: classId },
          }))
        }
        onOpenClassManager={() => setClassManagerOpen(true)}
        muted={doc.settings.muted}
        onToggleMute={() =>
          updateDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, muted: !prev.settings.muted },
          }))
        }
        saveError={saveError}
        headerExtra={
          activeTool === 'roster' && activeClass ? (
            <RosterModeToggle
              manageMode={manageRosterMode}
              onChangeManageMode={setManageRosterMode}
            />
          ) : undefined
        }
      >
        {activeTool !== 'roster' ? (
          <section className="rounded-xl border-[3px] border-[#111111] bg-white p-8 shadow-[4px_4px_0_#111111]">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#EFF6FF] text-[#2563EB]">
                <ToolIcon id={activeTool} className="h-7 w-7" />
              </div>
              <div>
                <span className="inline-block rounded border-2 border-[#111111] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-extrabold uppercase">
                  Coming Soon
                </span>
                <h2 className="mt-2 text-2xl font-bold">{activeToolDef.label}</h2>
                <p className="mt-1 text-base text-neutral-700">
                  {activeToolDef.description}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTool('roster')}
                  className="tactile-press mt-5 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Back to Roster &amp; Attendance
                </button>
              </div>
            </div>
          </section>
        ) : !activeClass ? (
          <section className="mx-auto max-w-2xl rounded-xl border-[3px] border-[#111111] bg-white p-8 shadow-[4px_4px_0_#111111]">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] text-white">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Create your first Class
                </h2>
                <p className="text-sm font-medium text-neutral-600">
                  Every Roster and Tool runs against one active Class.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreateClassOpen(true)}
              className="tactile-press mt-6 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-base font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Create First Class
            </button>
          </section>
        ) : (
          <RosterTool
            activeClass={activeClass}
            manageMode={manageRosterMode}
            onChangeManageMode={setManageRosterMode}
            onAddStudent={addStudent}
            onUpdateStudent={updateStudent}
            onDeleteStudent={deleteStudent}
          />
        )}
      </AppShell>

      <CreateClassDialog
        open={createClassOpen}
        onClose={() => setCreateClassOpen(false)}
        onCreate={createClass}
      />

      <ClassManagerDialog
        open={classManagerOpen}
        classes={doc.classes}
        activeClassId={activeClass?.id ?? null}
        onClose={() => setClassManagerOpen(false)}
        onSelectClass={(classId) =>
          updateDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, lastSelectedClassId: classId },
          }))
        }
        onCreateClass={createClass}
        onRenameClass={renameClass}
        onDeleteClass={deleteClass}
      />
    </MotionConfig>
  )
}
