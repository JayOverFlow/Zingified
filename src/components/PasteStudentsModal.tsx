import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { parsePastedStudentNames } from '../model/classroom'
import type { Student } from '../model/types'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface PasteStudentsModalProps {
  open: boolean
  existingStudents: Student[]
  onClose: () => void
  onAddStudents: (names: string[]) => void
}

/** Single-view dialog for bulk-adding Students by pasting one name per line. */
export function PasteStudentsModal({
  open,
  existingStudents,
  onClose,
  onAddStudents,
}: PasteStudentsModalProps) {
  const [rawText, setRawText] = useState('')

  useEffect(() => {
    if (open) setRawText('')
  }, [open])

  const { toAdd, skippedDuplicates } = parsePastedStudentNames(rawText, existingStudents)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (toAdd.length === 0) return
    onAddStudents(toAdd)
    onClose()
  }

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="paste-students-title">
      <DialogFrame
        titleId="paste-students-title"
        title="Paste Students"
        onClose={onClose}
        widthClass="w-[min(92vw,540px)]"
      >
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="paste-students-input"
              className="block text-sm font-bold tracking-wide uppercase"
            >
              Student Names
            </label>
            <p id="paste-students-hint" className="mt-1 text-xs font-semibold text-neutral-600">
              Paste one Student name per line. Tabs or extra spaces on a line are joined
              automatically; duplicate names are skipped.
            </p>
            <textarea
              id="paste-students-input"
              autoFocus
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              aria-describedby="paste-students-hint"
              placeholder={'Maya Lin\nLiam Carter\nSofia Reyes'}
              className="mt-2 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-3 text-base font-semibold"
            />
          </div>

          {rawText.trim().length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-2 rounded-md border-2 border-[#111111] bg-[#F0FDF4] px-3 py-2 text-xs font-bold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {toAdd.length} {toAdd.length === 1 ? 'Student' : 'Students'} ready to add
              </p>

              {skippedDuplicates.length > 0 && (
                <p className="flex items-start gap-2 rounded-md border-2 border-[#111111] bg-[#FFF7ED] px-3 py-2 text-xs font-bold text-[#C2410C]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {skippedDuplicates.length}{' '}
                    {skippedDuplicates.length === 1 ? 'duplicate' : 'duplicates'} skipped:{' '}
                    {skippedDuplicates.join(', ')}
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={toAdd.length === 0}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
            >
              {toAdd.length > 0
                ? `Add ${toAdd.length} ${toAdd.length === 1 ? 'Student' : 'Students'}`
                : 'Add Students'}
            </button>
          </div>
        </form>
      </DialogFrame>
    </NativeDialog>
  )
}
