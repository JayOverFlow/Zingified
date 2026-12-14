import { useEffect, useState, type FormEvent } from 'react'
import { Trash2, X } from 'lucide-react'
import { AVATAR_OPTIONS } from '../model/avatars'
import type { AvatarId, Student } from '../model/types'
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'

interface StudentModalProps {
  open: boolean
  mode: 'add' | 'edit'
  student: Student | null
  defaultAvatar: AvatarId
  onClose: () => void
  onSave: (name: string, avatar: AvatarId) => string | null
  onDelete: (studentId: string) => void
}

export function StudentModal({
  open,
  mode,
  student,
  defaultAvatar,
  onClose,
  onSave,
  onDelete,
}: StudentModalProps) {
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<AvatarId>(defaultAvatar)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    if (mode === 'edit' && student) {
      setName(student.name)
      setAvatar(student.avatar)
    } else {
      setName('')
      setAvatar(defaultAvatar)
    }
    setError(null)
    setConfirmDeleteOpen(false)
  }, [open, mode, student, defaultAvatar])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = onSave(name, avatar)
    if (err) {
      setError(err)
      return
    }
    onClose()
  }

  return (
    <>
      <NativeDialog open={open} onClose={onClose} labelledBy="student-modal-title">
        <div className="w-[min(92vw,480px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[6px_6px_0_#111111]">
          <div className="flex items-center justify-between gap-3">
            <h1 id="student-modal-title" className="text-2xl font-bold tracking-tight">
              {mode === 'add' ? 'Add Student' : 'Edit Student'}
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
            <div>
              <label
                htmlFor="student-name-input"
                className="block text-sm font-bold tracking-wide uppercase"
              >
                Student Name
              </label>
              <input
                id="student-name-input"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="e.g. Jordan Kim"
                className="mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 text-lg font-semibold"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'student-name-error' : undefined}
              />
              {error && (
                <p
                  id="student-name-error"
                  role="alert"
                  className="mt-1.5 text-sm font-bold text-[#DC2626]"
                >
                  {error}
                </p>
              )}
            </div>

            <fieldset>
              <legend className="text-sm font-bold tracking-wide uppercase">
                Hand-drawn Avatar
              </legend>
              <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {AVATAR_OPTIONS.map((opt) => {
                  const selected = avatar === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatar(opt.id)}
                      aria-pressed={selected}
                      aria-label={opt.label}
                      className={`tactile-press flex min-h-11 flex-col items-center gap-1 rounded-md border-2 border-[#111111] p-1.5 ${
                        selected
                          ? 'bg-[#EFF6FF] shadow-[3px_3px_0_#2563EB]'
                          : 'bg-white hover:bg-[#F7F5EE]'
                      }`}
                    >
                      <DoodleAvatar avatar={opt.id} size={46} accent="#2563EB" />
                      <span className="text-[11px] font-bold">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {mode === 'edit' && student && (
              <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-3">
                <span className="text-xs font-semibold text-neutral-700">
                  Permanent removal (includes Points &amp; attendance).
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Student
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                {mode === 'add' ? 'Add to Roster' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </NativeDialog>

      <ConfirmDeleteDialog
        open={confirmDeleteOpen && Boolean(student)}
        title="Delete Student"
        itemLabel={student?.name ?? ''}
        stepOneSummary={`Delete "${student?.name ?? ''}" from this Roster?`}
        stepTwoWarning="This permanently removes the Student and all their Points and attendance records."
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirmDelete={() => {
          if (student) {
            onDelete(student.id)
            onClose()
          }
        }}
      />
    </>
  )
}
