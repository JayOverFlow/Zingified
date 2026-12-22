import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { Plus, RotateCcw, Sparkles } from 'lucide-react'
import { AVATAR_OPTIONS } from './model/avatars'
import {
  appendPointAward,
  cycleStudentAttendance,
  dedupeStudentNames,
  getLatestPointAward,
  hasDuplicateStudentName,
  markAllPresent,
  normalizeRequiredName,
  removeStudentRecords,
  setStudentAttendance,
  undoLastPointAward,
  updateRosterToolSlot,
} from './model/classroom'
import {
  addCustomSubject,
  duplicateHookRecord,
  getHookUploadImageId,
  getReferencedImageIds,
  IMAGE_STORAGE_FULL_MESSAGE,
} from './model/hooks'
import {
  cloneImageBlob,
  createImageId,
  deleteImageBlob,
  putImageBlob,
  sweepOrphanedImageBlobs,
} from './model/imageStore'
import { updatePickerToolSlot } from './model/picker'
import { playLeaderboardReset } from './model/leaderboardSound'
import { resetLeaderboardClass } from './model/leaderboard'
import { updateGroupMakerToolSlot } from './model/groups'
import { playPointChime } from './model/sound'
import {
  createId,
  loadDocument,
  parseDocumentString,
  saveDocument,
} from './model/storage'
import {
  STORAGE_KEY,
  type AttendanceStatus,
  type AvatarId,
  type Classroom,
  type GroupMakerToolSlot,
  type HookDraft,
  type HookRecord,
  type PickerToolSlot,
  type RosterToolSlot,
  type TimerToolSlot,
  type ToolId,
  type ZingifiedDocument,
} from './model/types'
import {
  buildBackupEnvelope,
  buildClassFileEnvelope,
  commitBackupImport,
  downloadZingifiedFile,
  getBackupFilename,
  getBackupOverdueDays,
  getClassFilename,
  importClassFile,
  requestPersistentStorage,
  type PreparedBackupImport,
} from './model/transfer'
import { isEditableTarget } from './model/dom'
import { updateTimerToolSlot, useGlobalTimer } from './model/timer'
import { AppShell } from './components/AppShell'
import { BackupDialog, StorageQuotaDialog } from './components/BackupDialog'
import {
  CelebrationToast,
  type CelebrationToastData,
} from './components/CelebrationToast'
import { ClassManagerDialog } from './components/ClassManagerDialog'
import { CreateClassDialog } from './components/CreateClassDialog'
import { HooksTool } from './components/HooksTool'
import { MiniTimerPill } from './components/MiniTimerPill'
import {
  NamePickerHeaderActions,
  NamePickerTool,
} from './components/NamePickerTool'
import {
  LeaderboardHeaderActions,
  LeaderboardTool,
} from './components/LeaderboardTool'
import {
  GroupMakerHeaderActions,
  GroupMakerTool,
} from './components/GroupMakerTool'
import { RosterModeToggle, RosterTool } from './components/RosterTool'
import { TimerHeaderActions, TimerTool } from './components/TimerTool'

export default function App() {
  const [doc, setDoc] = useState<ZingifiedDocument>(() => loadDocument())
  const [activeTool, setActiveTool] = useState<ToolId>('roster')
  const [manageRosterMode, setManageRosterMode] = useState(false)
  const [projectorFocus, setProjectorFocus] = useState(false)
  const [pickerStageOpen, setPickerStageOpen] = useState(false)
  const [pickerProjectorFocus, setPickerProjectorFocus] = useState(false)
  const [groupStageOpen, setGroupStageOpen] = useState(false)
  const [groupProjectorFocus, setGroupProjectorFocus] = useState(false)
  const [groupAnimating, setGroupAnimating] = useState(false)
  const [groupCanDeal, setGroupCanDeal] = useState(false)
  const groupPrimaryActionRef = useRef<(() => void) | null>(null)
  const [stageOpen, setStageOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [savedOpen, setSavedOpen] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [quotaDialogDismissed, setQuotaDialogDismissed] = useState(false)
  const [createClassOpen, setCreateClassOpen] = useState(false)
  const [classManagerOpen, setClassManagerOpen] = useState(false)
  const [backupDialogOpen, setBackupDialogOpen] = useState(false)
  const [hooksWizardKey, setHooksWizardKey] = useState(0)
  const [imageStorageWarning, setImageStorageWarning] = useState<string | null>(
    null,
  )
  const [timerSettingsOpen, setTimerSettingsOpen] = useState(false)
  const [celebrationToast, setCelebrationToast] =
    useState<CelebrationToastData | null>(null)

  // Sweep unreferenced IndexedDB image Blobs and request persistent storage on startup
  useEffect(() => {
    void sweepOrphanedImageBlobs(getReferencedImageIds(doc.hooks))
    void requestPersistentStorage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      if (result.ok) {
        setSaveError(null)
        setQuotaDialogDismissed(false)
      } else {
        setSaveError(result.message)
        setQuotaDialogDismissed(false)
      }
      return next
    })
  }

  // Global keyboard shortcut: M toggles Mute (ignored while typing in inputs/textareas)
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

  useEffect(() => {
    setCelebrationToast(null)
    setStageOpen(false)
    setRulesOpen(false)
    setSavedOpen(false)
  }, [activeClass?.id])

  useEffect(() => {
    if (activeTool !== 'leaderboard') {
      setStageOpen(false)
    }
    if (activeTool !== 'groups') {
      setRulesOpen(false)
      setSavedOpen(false)
      setGroupStageOpen(false)
      setGroupProjectorFocus(false)
      setGroupAnimating(false)
      setGroupCanDeal(false)
      groupPrimaryActionRef.current = null
    }
    if (activeTool !== 'picker') {
      setPickerStageOpen(false)
      setPickerProjectorFocus(false)
    }
  }, [activeTool])

  useEffect(() => {
    if (!celebrationToast) return
    const timer = window.setTimeout(() => {
      setCelebrationToast(null)
    }, 4000)
    return () => window.clearTimeout(timer)
  }, [celebrationToast])

  const latestAward = getLatestPointAward(activeClass)

  const updateClassById = (
    classId: string,
    transform: (cls: Classroom) => Classroom,
  ) => {
    updateDoc((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === classId ? transform(c) : c)),
    }))
  }

  const createClass = (name: string): string | null => {
    const check = normalizeRequiredName(name, 'Enter a Class name.')
    if (check.error !== null) return check.error
    const newClassId = createId('cls')
    updateDoc((prev) => ({
      ...prev,
      classes: [
        ...prev.classes,
        {
          id: newClassId,
          name: check.value,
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
    const check = normalizeRequiredName(name, 'Enter a Class name.')
    if (check.error !== null) return check.error
    updateClassById(classId, (c) => ({ ...c, name: check.value }))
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
    const check = normalizeRequiredName(name, 'Enter a Student name.')
    if (check.error !== null) return check.error
    if (hasDuplicateStudentName(activeClass.students, check.value)) {
      return 'A Student with that name is already in this Class.'
    }
    const studentId = createId('stu')
    updateClassById(activeClass.id, (c) => ({
      ...c,
      students: [...c.students, { id: studentId, name: check.value, avatar }],
    }))
    return null
  }

  const updateStudent = (
    studentId: string,
    name: string,
    avatar: AvatarId,
  ): string | null => {
    if (!activeClass) return 'Create a Class first.'
    const check = normalizeRequiredName(name, 'Enter a Student name.')
    if (check.error !== null) return check.error
    if (hasDuplicateStudentName(activeClass.students, check.value, studentId)) {
      return 'A Student with that name is already in this Class.'
    }
    updateClassById(activeClass.id, (c) => ({
      ...c,
      students: c.students.map((s) =>
        s.id === studentId ? { ...s, name: check.value, avatar } : s,
      ),
    }))
    return null
  }

  const addStudentsBulk = (names: string[]) => {
    if (!activeClass || names.length === 0) return
    updateClassById(activeClass.id, (c) => {
      const { toAdd } = dedupeStudentNames(names, c.students)
      if (toAdd.length === 0) return c
      const startIdx = c.students.length
      const nextStudents = toAdd.map((name, idx) => ({
        id: createId('stu'),
        name,
        avatar: AVATAR_OPTIONS[(startIdx + idx) % AVATAR_OPTIONS.length].id,
      }))
      return {
        ...c,
        students: [...c.students, ...nextStudents],
      }
    })
  }

  const deleteStudent = (studentId: string) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => removeStudentRecords(c, studentId))
    setCelebrationToast(null)
  }

  const awardPoints = (studentId: string, amount: number) => {
    if (!activeClass || !Number.isFinite(amount) || amount <= 0) return
    const student = activeClass.students.find((s) => s.id === studentId)
    if (!student) return
    updateClassById(activeClass.id, (c) => appendPointAward(c, studentId, amount))
    playPointChime(amount, doc.settings.muted)
    setCelebrationToast({
      studentName: student.name,
      amount,
    })
  }

  const awardTeamPoints = (
    teamName: string,
    studentIds: string[],
    amount: number,
  ) => {
    if (!activeClass || !Number.isFinite(amount) || amount <= 0) return
    const validIds = studentIds.filter((sid) =>
      activeClass.students.some((s) => s.id === sid),
    )
    if (validIds.length === 0) return
    const at = new Date().toISOString()
    const batchId = validIds.length > 1 ? createId('batch') : undefined
    updateClassById(activeClass.id, (c) =>
      validIds.reduce(
        (acc, sid) => appendPointAward(acc, sid, amount, at, batchId),
        c,
      ),
    )
    playPointChime(amount, doc.settings.muted)
    const singleStudent =
      validIds.length === 1
        ? activeClass.students.find((s) => s.id === validIds[0])
        : null
    setCelebrationToast({
      studentName: singleStudent
        ? singleStudent.name
        : `${teamName} (${validIds.length} Students)`,
      amount,
    })
  }

  const undoLastPoint = () => {
    if (!activeClass || !getLatestPointAward(activeClass)) return
    updateClassById(activeClass.id, undoLastPointAward)
    setCelebrationToast(null)
  }

  const cycleAttendance = (studentId: string, absenteesOnly: boolean) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) =>
      cycleStudentAttendance(c, studentId, absenteesOnly),
    )
  }

  const setAttendance = (studentId: string, status: AttendanceStatus) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) =>
      setStudentAttendance(c, studentId, status),
    )
  }

  const resetAttendanceToday = () => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => markAllPresent(c))
  }

  const updateRosterSlot = (patch: Partial<RosterToolSlot>) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => updateRosterToolSlot(c, patch))
  }

  const saveHook = async (
    draft: HookDraft,
    editingId: string | null,
    pendingBlob: Blob | null,
  ): Promise<HookRecord | null> => {
    const existing = editingId
      ? (doc.hooks.find((h) => h.id === editingId) ?? null)
      : null
    const oldImageId = getHookUploadImageId(existing)

    let nextDraft = draft
    if (pendingBlob && draft.format === 'mystery-zoom') {
      const newImageId = createImageId()
      try {
        await putImageBlob(newImageId, pendingBlob)
      } catch {
        setImageStorageWarning(IMAGE_STORAGE_FULL_MESSAGE)
        return null
      }
      nextDraft = { ...draft, image: { kind: 'upload', imageId: newImageId } }
    }

    const saved: HookRecord = {
      ...nextDraft,
      id: existing ? existing.id : createId('hook'),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      timesPlayed: existing ? existing.timesPlayed : 0,
    } as HookRecord

    updateDoc((prev) => ({
      ...prev,
      hooks: existing
        ? prev.hooks.map((h) => (h.id === saved.id ? saved : h))
        : [saved, ...prev.hooks],
    }))

    const newImageId = getHookUploadImageId(saved)
    if (oldImageId && oldImageId !== newImageId) {
      void deleteImageBlob(oldImageId)
    }

    return saved
  }

  const duplicateHook = async (hookId: string): Promise<void> => {
    const source = doc.hooks.find((h) => h.id === hookId)
    if (!source) return

    let copy = duplicateHookRecord(source, createId('hook'))
    const sourceImageId = getHookUploadImageId(source)
    if (sourceImageId) {
      try {
        const { imageId } = await cloneImageBlob(sourceImageId)
        copy = { ...copy, image: { kind: 'upload', imageId } } as HookRecord
      } catch {
        setImageStorageWarning(IMAGE_STORAGE_FULL_MESSAGE)
        return
      }
    }

    updateDoc((prev) => {
      const idx = prev.hooks.findIndex((h) => h.id === hookId)
      if (idx === -1) return prev
      const next = [...prev.hooks]
      next.splice(idx + 1, 0, copy)
      return { ...prev, hooks: next }
    })
  }

  const handleAddCustomSubject = (
    rawName: string,
  ): { ok: true; subject: string } | { ok: false; error: string } => {
    const res = addCustomSubject(rawName, doc.settings.customSubjects ?? [])
    if (!res.ok) return res
    updateDoc((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        customSubjects: res.nextCustomSubjects,
      },
    }))
    return { ok: true, subject: res.subject }
  }

  const deleteCustomSubject = (name: string) => {
    updateDoc((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        customSubjects: (prev.settings.customSubjects ?? []).filter((s) => s !== name),
      },
    }))
  }

  const deleteHook = (hookId: string) => {
    const target = doc.hooks.find((h) => h.id === hookId)
    const oldImageId = getHookUploadImageId(target ?? null)
    updateDoc((prev) => ({
      ...prev,
      hooks: prev.hooks.filter((h) => h.id !== hookId),
    }))
    if (oldImageId) {
      void deleteImageBlob(oldImageId)
    }
  }

  const markHookPlayed = (hookId: string) => {
    updateDoc((prev) => ({
      ...prev,
      hooks: prev.hooks.map((h) =>
        h.id === hookId ? { ...h, timesPlayed: h.timesPlayed + 1 } : h,
      ),
    }))
  }

  const updatePickerSlot = (patch: Partial<PickerToolSlot>) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => updatePickerToolSlot(c, patch))
  }

  const updateTimerSlot = (patch: Partial<TimerToolSlot>) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => updateTimerToolSlot(c, patch))
  }

  const timer = useGlobalTimer({
    activeClass,
    activeTool,
    muted: doc.settings.muted,
    onUpdateSlot: updateTimerSlot,
  })

  const resetLeaderboard = (nextTermLabel: string) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => resetLeaderboardClass(c, nextTermLabel))
    setCelebrationToast(null)
    playLeaderboardReset(doc.settings.muted)
  }

  const updateGroupSlot = (
    updater: (slot: GroupMakerToolSlot) => GroupMakerToolSlot,
  ) => {
    if (!activeClass) return
    updateClassById(activeClass.id, (c) => updateGroupMakerToolSlot(c, updater))
  }

  const handleExportBackup = async () => {
    const now = new Date()
    const nowIso = now.toISOString()
    const envelope = await buildBackupEnvelope(doc, nowIso)
    downloadZingifiedFile(getBackupFilename(now), envelope)
    updateDoc((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        lastBackupAt: nowIso,
      },
    }))
  }

  const handleImportBackup = async (
    prepared: PreparedBackupImport,
  ): Promise<{ ok: true } | { ok: false; message: string }> => {
    const res = await commitBackupImport(prepared, doc.hooks)
    if (!res.ok) return res
    setDoc(res.doc)
    setSaveError(null)
    setCelebrationToast(null)
    return { ok: true }
  }

  const handleExportClassFile = (cls: Classroom) => {
    const envelope = buildClassFileEnvelope(cls)
    downloadZingifiedFile(getClassFilename(cls.name), envelope)
  }

  const handleImportClassFile = (
    rawJson: string,
  ): { ok: true; className: string } | { ok: false; message: string } => {
    const res = importClassFile(rawJson, doc.classes)
    if (!res.ok) return res
    updateDoc((prev) => ({
      ...prev,
      classes: [...prev.classes, res.classroom],
      settings: {
        ...prev.settings,
        lastSelectedClassId: res.classroom.id,
      },
    }))
    return { ok: true, className: res.classroom.name }
  }

  const handleGroupStageOpenChange = useCallback((open: boolean) => {
    setGroupStageOpen(open)
    if (!open) setGroupProjectorFocus(false)
  }, [])

  const handleRegisterGroupPrimaryAction = useCallback(
    (action: (() => void) | null) => {
      groupPrimaryActionRef.current = action
    },
    [],
  )

  const backupNudgeDays = getBackupOverdueDays(doc.settings.lastBackupAt)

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
        onOpenBackup={() => setBackupDialogOpen(true)}
        backupNudgeDays={backupNudgeDays}
        onQuickExportBackup={() => {
          void handleExportBackup()
        }}
        muted={doc.settings.muted}
        onToggleMute={() =>
          updateDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, muted: !prev.settings.muted },
          }))
        }
        saveError={quotaDialogDismissed ? saveError : null}
        headerExtra={
          (activeTool === 'roster' || activeTool === 'picker') && activeClass ? (
            <>
              {activeTool === 'roster' && (
                <RosterModeToggle
                  manageMode={manageRosterMode}
                  onChangeManageMode={setManageRosterMode}
                />
              )}
              {activeTool === 'picker' && pickerStageOpen && (
                <NamePickerHeaderActions
                  projectorFocus={pickerProjectorFocus}
                  onToggleProjectorFocus={() =>
                    setPickerProjectorFocus((v) => !v)
                  }
                />
              )}
              {latestAward && (
                <button
                  type="button"
                  onClick={undoLastPoint}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Undo +{latestAward.amount}
                </button>
              )}
            </>
          ) : activeTool === 'hooks' ? (
            <button
              type="button"
              onClick={() => setHooksWizardKey((k) => k + 1)}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-4 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Hook
            </button>
          ) : activeTool === 'timer' ? (
            <TimerHeaderActions
              projectorFocus={timer.projectorFocus}
              onToggleProjectorFocus={timer.toggleProjectorFocus}
              onOpenSettings={() => setTimerSettingsOpen(true)}
            />
          ) : activeTool === 'leaderboard' && activeClass ? (
            <LeaderboardHeaderActions
              projectorFocus={projectorFocus}
              onOpenStage={() => setStageOpen(true)}
              onToggleProjectorFocus={() => setProjectorFocus((v) => !v)}
            />
          ) : activeTool === 'groups' && activeClass ? (
            <GroupMakerHeaderActions
              activeClass={activeClass}
              stageOpen={groupStageOpen}
              projectorFocus={groupProjectorFocus}
              isAnimating={groupAnimating}
              canDeal={groupCanDeal}
              onOpenSaved={() => setSavedOpen(true)}
              onOpenRules={() => setRulesOpen(true)}
              onToggleProjectorFocus={() =>
                setGroupProjectorFocus((v) => !v)
              }
              onPrimaryAction={() => groupPrimaryActionRef.current?.()}
            />
          ) : undefined
        }
      >
        {activeTool === 'hooks' ? (
          <HooksTool
            hooks={doc.hooks}
            customSubjects={doc.settings.customSubjects ?? []}
            activeClass={activeClass}
            muted={doc.settings.muted}
            wizardRequestKey={hooksWizardKey}
            imageStorageWarning={imageStorageWarning}
            onDismissStorageWarning={() => setImageStorageWarning(null)}
            onAddCustomSubject={handleAddCustomSubject}
            onDeleteCustomSubject={deleteCustomSubject}
            onSaveHook={saveHook}
            onDuplicateHook={duplicateHook}
            onDeleteHook={deleteHook}
            onMarkPlayed={markHookPlayed}
            onAwardPoints={awardPoints}
          />
        ) : activeTool === 'timer' ? (
          <TimerTool
            timer={timer}
            settingsOpen={timerSettingsOpen}
            onOpenSettings={() => setTimerSettingsOpen(true)}
            onCloseSettings={() => setTimerSettingsOpen(false)}
          />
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
        ) : activeTool === 'picker' ? (
          <NamePickerTool
            activeClass={activeClass}
            muted={doc.settings.muted}
            projectorFocus={pickerProjectorFocus}
            onStageOpenChange={(open) => {
              setPickerStageOpen(open)
              if (!open) setPickerProjectorFocus(false)
            }}
            latestAward={latestAward}
            onAwardPoints={awardPoints}
            onUndoLastPoint={undoLastPoint}
            onUpdateSlot={updatePickerSlot}
          />
        ) : activeTool === 'leaderboard' ? (
          <LeaderboardTool
            activeClass={activeClass}
            muted={doc.settings.muted}
            projectorFocus={projectorFocus}
            stageOpen={stageOpen}
            onOpenStage={() => setStageOpen(true)}
            onCloseStage={() => setStageOpen(false)}
            latestAward={latestAward}
            lastBackupAt={doc.settings.lastBackupAt}
            onAwardPoints={awardPoints}
            onUndoLastPoint={undoLastPoint}
            onResetLeaderboard={resetLeaderboard}
            onExportBackup={handleExportBackup}
          />
        ) : activeTool === 'groups' ? (
          <GroupMakerTool
            activeClass={activeClass}
            muted={doc.settings.muted}
            projectorFocus={groupProjectorFocus}
            rulesOpen={rulesOpen}
            savedOpen={savedOpen}
            onCloseRules={() => setRulesOpen(false)}
            onCloseSaved={() => setSavedOpen(false)}
            onStageOpenChange={handleGroupStageOpenChange}
            onAnimatingChange={setGroupAnimating}
            onCanDealChange={setGroupCanDeal}
            onRegisterPrimaryAction={handleRegisterGroupPrimaryAction}
            onUpdateSlot={updateGroupSlot}
            onAwardTeamPoints={awardTeamPoints}
          />
        ) : (
          <RosterTool
            activeClass={activeClass}
            manageMode={manageRosterMode}
            onChangeManageMode={setManageRosterMode}
            onAddStudent={addStudent}
            onAddStudents={addStudentsBulk}
            onUpdateStudent={updateStudent}
            onDeleteStudent={deleteStudent}
            onAwardPoint={(studentId) => awardPoints(studentId, 1)}
            onCycleAttendance={cycleAttendance}
            onSetAttendance={setAttendance}
            onMarkAllPresent={resetAttendanceToday}
            onUpdateSlot={updateRosterSlot}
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
        onExportClassFile={handleExportClassFile}
        onImportClassFile={handleImportClassFile}
      />

      <BackupDialog
        open={backupDialogOpen}
        onClose={() => setBackupDialogOpen(false)}
        classCount={doc.classes.length}
        hookCount={doc.hooks.length}
        lastBackupAt={doc.settings.lastBackupAt}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      <StorageQuotaDialog
        open={Boolean(saveError) && !quotaDialogDismissed}
        message={saveError ?? ''}
        onDismiss={() => setQuotaDialogDismissed(true)}
        onExportBackup={handleExportBackup}
      />

      <CelebrationToast
        toast={celebrationToast}
        onUndo={undoLastPoint}
        onClose={() => setCelebrationToast(null)}
      />

      <MiniTimerPill timer={timer} onOpenTimer={() => setActiveTool('timer')} />
    </MotionConfig>
  )
}
