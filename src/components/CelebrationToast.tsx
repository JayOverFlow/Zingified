import { useEffect, useRef } from 'react'
import { Sparkles, X } from 'lucide-react'

export interface CelebrationToastData {
  studentName: string
  amount: number
}

interface CelebrationToastProps {
  toast: CelebrationToastData | null
  onUndo: () => void
  onClose: () => void
}

export function CelebrationToast({ toast, onUndo, onClose }: CelebrationToastProps) {
  const regionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = regionRef.current
    if (!toast || !el || typeof el.showPopover !== 'function') return
    try {
      if (el.matches(':popover-open')) {
        el.hidePopover()
      }
    } catch {
      // Ignore if :popover-open selector is unsupported
    }
    try {
      el.showPopover()
    } catch {
      // Ignore if popover API is unsupported in test DOM
    }
  }, [toast])

  if (!toast) return null

  return (
    <div
      ref={regionRef}
      popover="manual"
      role="region"
      aria-label="Point notifications"
      className="fixed top-auto right-5 bottom-5 left-auto z-[100] m-0 w-[min(390px,calc(100vw-2rem))] border-0 bg-transparent p-0"
    >
      <div className="flex items-center gap-3 rounded-xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0_#111111]">
        <Sparkles className="h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-base font-bold text-[#111111] tabular-nums">
          +{toast.amount} · {toast.studentName}
        </span>
        <button
          type="button"
          onClick={onUndo}
          className="tactile-press inline-flex min-h-11 items-center rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-bold text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="tactile-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
