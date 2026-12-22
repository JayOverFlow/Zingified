import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface NativeDialogProps {
  open: boolean
  onClose: () => void
  onCancel?: (e: Event) => void
  labelledBy: string
  children: ReactNode
  lightDismiss?: boolean
  className?: string
}

/**
 * Native modal <dialog> wrapper following Modern Web Guidance:
 * - Opens via showModal() for top layer, inert page, focus return, and Esc dismissal
 * - Resets returnValue on close to avoid stale values
 * - Uses closedby="any" + pointer fallback when lightDismiss is enabled
 */
export function NativeDialog({
  open,
  onClose,
  onCancel,
  labelledBy,
  children,
  lightDismiss = true,
  className = '',
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const onCancelRef = useRef(onCancel)
  onCancelRef.current = onCancel

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onCloseRef.current()
    }
    const handleCancel = (e: Event) => {
      onCancelRef.current?.(e)
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('cancel', handleCancel)

    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype

    let pressedOutside = false
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
    }

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close()
      }
      pressedOutside = false
    }

    if (lightDismiss && !supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown)
      dialog.addEventListener('pointerup', handlePointerUp)
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('cancel', handleCancel)
      if (lightDismiss && !supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown)
        dialog.removeEventListener('pointerup', handlePointerUp)
      }
    }
  }, [lightDismiss])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
      className={className}
    >
      {open ? children : null}
    </dialog>
  )
}

interface DialogFrameProps {
  titleId: string
  title: string
  onClose: () => void
  leading?: ReactNode
  widthClass?: string
  children: ReactNode
}

export function DialogFrame({
  titleId,
  title,
  onClose,
  leading,
  widthClass = 'w-[min(92vw,480px)]',
  children,
}: DialogFrameProps) {
  return (
    <div
      className={`${widthClass} rounded-xl border-[3px] border-[#111111] bg-white p-6 text-[#111111] shadow-[4px_4px_0_#111111]`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {leading}
          <h1 id={titleId} className="text-2xl font-bold tracking-tight">
            {title}
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      {children}
    </div>
  )
}
