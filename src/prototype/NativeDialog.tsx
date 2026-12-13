import { useEffect, useRef, type ReactNode } from 'react'

interface NativeDialogProps {
  open: boolean
  onClose: () => void
  labelledBy: string
  children: ReactNode
  className?: string
}

// Native modal <dialog> following Modern Web Guidance:
// - Opens via showModal() (top layer, inert page, focus return, Esc built in)
// - Uses closedby="any" + pointerdown/pointerup fallback for browsers without closedBy
// - No role="dialog", aria-modal, or manual focus trap
export function NativeDialog({
  open,
  onClose,
  labelledBy,
  children,
  className = '',
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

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
      onClose()
    }

    dialog.addEventListener('close', handleClose)

    // Light-dismiss fallback where HTMLDialogElement.prototype.closedBy is unsupported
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

    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close()
      pressedOutside = false
    }

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown)
      dialog.addEventListener('pointerup', handlePointerUp)
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown)
        dialog.removeEventListener('pointerup', handlePointerUp)
      }
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={className}
    >
      {open ? children : null}
    </dialog>
  )
}
