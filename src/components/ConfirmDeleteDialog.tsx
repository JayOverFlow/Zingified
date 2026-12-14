import { useEffect, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { DialogFrame, NativeDialog } from './NativeDialog'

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
 * Two-step destructive confirmation native <dialog> that autofocuses Cancel on both steps.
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
    }
  }, [open])

  useEffect(() => {
    if (open) {
      cancelRef.current?.focus()
    }
  }, [open, step])

  return (
    <NativeDialog
      open={open}
      onClose={onCancel}
      labelledBy="confirm-delete-title"
      lightDismiss={false}
    >
      <DialogFrame
        titleId="confirm-delete-title"
        title={title}
        onClose={onCancel}
        widthClass="w-[min(92vw,460px)]"
        leading={
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FEF2F2] text-[#DC2626]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
        }
      >
        <div className="mt-4 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4">
          {step === 1 ? (
            <p className="text-sm font-semibold text-[#111111]">{stepOneSummary}</p>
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
            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Cancel
          </button>
          {step === 1 ? (
            <button
              key="step-1-continue"
              type="button"
              onClick={() => setStep(2)}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Continue
            </button>
          ) : (
            <button
              key="step-2-confirm"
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
      </DialogFrame>
    </NativeDialog>
  )
}
