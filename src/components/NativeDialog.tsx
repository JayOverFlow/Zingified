import { useEffect, useRef, type ReactNode } from 'react'

interface NativeDialogProps {
  open: boolean
  onClose: () => void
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
  labelledBy,
  children,
  lightDismiss = true,
  className = '',
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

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

    dialog.addEventListener('close', handleClose)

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
