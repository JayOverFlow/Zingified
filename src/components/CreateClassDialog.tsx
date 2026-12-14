import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { NativeDialog } from './NativeDialog'

interface CreateClassDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (name: string) => string | null
}

export function CreateClassDialog({
  open,
  onClose,
  onCreate,
}: CreateClassDialogProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setName('')
      setError(null)
    }
  }, [open])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = onCreate(name)
    if (err) {
      setError(err)
      return
    }
    onClose()
  }

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="create-class-title">
      <div className="w-[min(92vw,440px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[6px_6px_0_#111111]">
        <div className="flex items-center justify-between gap-3">
          <h1 id="create-class-title" className="text-2xl font-bold tracking-tight">
            Create Class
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
              htmlFor="create-class-name-input"
              className="block text-sm font-bold tracking-wide uppercase"
            >
              Class Name
            </label>
            <input
              id="create-class-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              placeholder="e.g. Period 2 Science"
              className="mt-1.5 min-h-12 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3.5 text-lg font-semibold"
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'create-class-error' : undefined}
            />
            {error && (
              <p
                id="create-class-error"
                role="alert"
                className="mt-1.5 text-sm font-bold text-[#DC2626]"
              >
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3">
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
              Create Class
            </button>
          </div>
        </form>
      </div>
    </NativeDialog>
  )
}
