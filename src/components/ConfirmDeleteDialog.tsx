import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { NativeDialog } from './NativeDialog'

interface ConfirmDeleteDialogProps {
  open: boolean
  title: string
  itemLabel: string
  stepOneSummary: string
  stepTwoWarning: string
  onCancel: () => void
  onConfirmDelete: () => void
}

/**
 * Two-step destructive confirmation native <dialog> that autofocuses Cancel.
 */
export function ConfirmDeleteDialog({
  open,
  title,
  itemLabel,
  stepOneSummary,
  stepTwoWarning,
  onCancel,
  onConfirmDelete,
}: ConfirmDeleteDialogProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) {
      setStep(1)
      cancelRef.current?.focus()
    }
  }, [open])

  return (
    <NativeDialog
      open={open}
      onClose={onCancel}
      labelledBy="confirm-delete-title"
      lightDismiss={false}
    >
      <div className="w-[min(92vw,460px)] rounded-xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[6px_6px_0_#111111]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FEF2F2] text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 id="confirm-delete-title" className="text-xl font-bold tracking-tight">
              {title}
            </h1>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4">
          {step === 1 ? (
            <p className="text-sm font-semibold text-[#111111]">
              {stepOneSummary}
            </p>
          ) : (
            <p className="text-sm font-bold text-[#DC2626]">
              Permanently delete {itemLabel}? {stepTwoWarning}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            autoFocus
            onClick={onCancel}
            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Cancel
          </button>
          {step === 1 ? (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onConfirmDelete()
                onCancel()
              }}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Yes, Delete Permanently
            </button>
          )}
        </div>
      </div>
    </NativeDialog>
  )
}
