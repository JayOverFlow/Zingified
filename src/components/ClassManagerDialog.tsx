import { useEffect, useState, type FormEvent } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Classroom } from '../model/types'
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog'
import { NativeDialog } from './NativeDialog'

interface ClassManagerDialogProps {
  open: boolean
  classes: Classroom[]
  activeClassId: string | null
  onClose: () => void
  onSelectClass: (classId: string) => void
  onCreateClass: (name: string) => string | null
  onRenameClass: (classId: string, name: string) => string | null
  onDeleteClass: (classId: string) => void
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
}: ClassManagerDialogProps) {
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Classroom | null>(null)

  useEffect(() => {
    if (open) {
      setNewName('')
      setCreateError(null)
      setEditingId(null)
      setEditName('')
      setEditError(null)
      setDeleteTarget(null)
    }
  }, [open])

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
        <div className="w-[min(92vw,560px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[6px_6px_0_#111111]">
          <div className="flex items-center justify-between gap-3">
            <h1 id="class-manager-title" className="text-2xl font-bold tracking-tight">
              Manage Classes
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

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
                className="tactile-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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
                            className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-bold text-white shadow-[2px_2px_0_#111111]"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Save Name
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-11 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold"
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
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startRename(cls)}
                            aria-label={`Rename ${cls.name}`}
                            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cls)}
                            aria-label={`Delete ${cls.name}`}
                            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#DC2626] shadow-[2px_2px_0_#111111] hover:bg-[#DC2626] hover:text-white"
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

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#111111] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Done
            </button>
          </div>
        </div>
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
