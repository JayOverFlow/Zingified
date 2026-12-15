import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { readFileText } from '../model/transfer'
import type { Classroom } from '../model/types'
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface ClassManagerDialogProps {
  open: boolean
  classes: Classroom[]
  activeClassId: string | null
  onClose: () => void
  onSelectClass: (classId: string) => void
  onCreateClass: (name: string) => string | null
  onRenameClass: (classId: string, name: string) => string | null
  onDeleteClass: (classId: string) => void
  onExportClassFile?: (cls: Classroom) => void
  onImportClassFile?: (
    rawJson: string,
  ) => { ok: true; className: string } | { ok: false; message: string }
}

export function ClassManagerDialog({
  open,
  classes,
  activeClassId,
  onClose,
  onSelectClass,
  onCreateClass,
  onRenameClass,
  onDeleteClass,
  onExportClassFile,
  onImportClassFile,
}: ClassManagerDialogProps) {
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Classroom | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [importSuccess, setImportSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setNewName('')
      setCreateError(null)
      setEditingId(null)
      setEditName('')
      setEditError(null)
      setDeleteTarget(null)
      setImportError(null)
      setImportSuccess(null)
    }
  }, [open])

  const handleImportClassFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !onImportClassFile) return
    setImportError(null)
    setImportSuccess(null)
    try {
      const text = await readFileText(file)
      const res = onImportClassFile(text)
      if (!res.ok) {
        setImportError(res.message)
      } else {
        setImportSuccess(`Added Class "${res.className}".`)
      }
    } catch {
      setImportError('Could not read the selected Class file.')
    }
  }

  const handleCreate = (e: FormEvent) => {
    e.preventDefault()
    const err = onCreateClass(newName)
    if (err) {
      setCreateError(err)
      return
    }
    setNewName('')
    setCreateError(null)
  }

  const startRename = (cls: Classroom) => {
    setEditingId(cls.id)
    setEditName(cls.name)
    setEditError(null)
  }

  const handleSaveRename = (e: FormEvent, classId: string) => {
    e.preventDefault()
    const err = onRenameClass(classId, editName)
    if (err) {
      setEditError(err)
      return
    }
    setEditingId(null)
    setEditError(null)
  }

  return (
    <>
      <NativeDialog
        open={open}
        onClose={onClose}
        labelledBy="class-manager-title"
      >
        <DialogFrame
          titleId="class-manager-title"
          title="Manage Classes"
          onClose={onClose}
          widthClass="w-[min(92vw,560px)]"
        >
          <form onSubmit={handleCreate} className="mt-5" noValidate>
            <label
              htmlFor="new-class-name-input"
              className="block text-sm font-bold tracking-wide uppercase"
            >
              New Class Name
            </label>
            <div className="mt-1.5 flex gap-2.5">
              <input
                id="new-class-name-input"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  if (createError) setCreateError(null)
                }}
                placeholder="e.g. Period 3 English"
                className="min-h-11 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 text-base font-semibold"
                aria-invalid={createError ? 'true' : undefined}
                aria-describedby={createError ? 'new-class-error' : undefined}
              />
              <button
                type="submit"
                className="tactile-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Class
              </button>
            </div>
            {createError && (
              <p
                id="new-class-error"
                role="alert"
                className="mt-1.5 text-sm font-bold text-[#DC2626]"
              >
                {createError}
              </p>
            )}
          </form>

          <div className="mt-6 space-y-2.5">
            {classes.length === 0 ? (
              <p className="rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] p-4 text-center text-sm font-semibold text-neutral-600">
                No Classes created yet.
              </p>
            ) : (
              classes.map((cls) => {
                const isEditing = editingId === cls.id
                const isActive = cls.id === activeClassId
                return (
                  <div
                    key={cls.id}
                    className={`rounded-lg border-2 border-[#111111] p-3 ${
                      isActive ? 'bg-[#EFF6FF]' : 'bg-[#F7F5EE]'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveRename(e, cls.id)}
                        className="space-y-2"
                        noValidate
                      >
                        <label htmlFor={`rename-class-${cls.id}`} className="sr-only">
                          Rename Class
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={`rename-class-${cls.id}`}
                            type="text"
                            autoFocus
                            value={editName}
                            onChange={(e) => {
                              setEditName(e.target.value)
                              if (editError) setEditError(null)
                            }}
                            className="min-h-11 flex-1 rounded-md border-2 border-[#111111] bg-white px-3 text-base font-semibold"
                            aria-invalid={editError ? 'true' : undefined}
                          />
                          <button
                            type="submit"
                            className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Save Name
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            Cancel
                          </button>
                        </div>
                        {editError && (
                          <p role="alert" className="text-xs font-bold text-[#DC2626]">
                            {editError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectClass(cls.id)}
                          className="min-h-11 text-left"
                        >
                          <span className="text-base font-bold">{cls.name}</span>
                          <span className="ml-2 font-mono-num text-xs font-semibold text-neutral-600">
                            ({cls.students.length} Students)
                          </span>
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                          {onExportClassFile && (
                            <button
                              type="button"
                              onClick={() => onExportClassFile(cls)}
                              aria-label={`Export Class file for ${cls.name}`}
                              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Export
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startRename(cls)}
                            aria-label={`Rename ${cls.name}`}
                            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cls)}
                            aria-label={`Delete ${cls.name}`}
                            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#DC2626] shadow-[3px_3px_0_#111111] hover:bg-[#DC2626] hover:text-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {onImportClassFile && (
            <div className="mt-5 rounded-lg border-2 border-[#111111] bg-[#EFF6FF] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-neutral-700">
                  Co-teacher hand-off: add a Class from a{' '}
                  <code className="font-mono-num">.zingified.json</code> Class file.
                </div>
                <label
                  htmlFor="import-class-file-input"
                  className="tactile-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Import Class file (.zingified.json)</span>
                </label>
                <input
                  id="import-class-file-input"
                  type="file"
                  accept=".zingified.json,application/json"
                  onChange={handleImportClassFile}
                  className="sr-only"
                />
              </div>
              {importSuccess && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#16A34A]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{importSuccess}</span>
                </p>
              )}
              {importError && (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#DC2626]"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{importError}</span>
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#111111] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Done
            </button>
          </div>
        </DialogFrame>
      </NativeDialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete Class"
        itemLabel={deleteTarget?.name ?? ''}
        stepOneSummary={`Delete "${deleteTarget?.name ?? ''}" and its Roster of ${deleteTarget?.students.length ?? 0} Student(s)?`}
        stepTwoWarning="This removes the Class, its Roster, attendance exceptions, and Point awards."
        onCancel={() => setDeleteTarget(null)}
        onConfirmDelete={() => {
          if (deleteTarget) {
            onDeleteClass(deleteTarget.id)
          }
        }}
      />
    </>
  )
}
