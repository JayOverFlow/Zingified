import { useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface VariantMeta {
  key: 'A' | 'B' | 'C' | 'D'
  name: string
  subtitle: string
}

interface PrototypeSwitcherProps {
  variants: VariantMeta[]
  current: VariantMeta['key']
  onChange: (key: VariantMeta['key']) => void
}

// Floating bottom-center switcher per prototype/UI.md.
// Hidden in production builds via import.meta.env.DEV.
export function PrototypeSwitcher({
  variants,
  current,
  onChange,
}: PrototypeSwitcherProps) {
  const index = variants.findIndex((v) => v.key === current)
  const active = variants[index] ?? variants[0]

  const prev = () => {
    const nextIdx = (index - 1 + variants.length) % variants.length
    onChange(variants[nextIdx].key)
  }

  const next = () => {
    const nextIdx = (index + 1) % variants.length
    onChange(variants[nextIdx].key)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Do not hijack arrows while typing or when a modal dialog / Roll Call stage is open
      if (document.querySelector('dialog[open], [data-lock-switcher="true"]')) {
        return
      }
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!import.meta.env.DEV) return null

  return (
    <aside
      aria-label="Prototype variant switcher"
      className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
    >
      <div className="flex items-center gap-2 rounded-full border-2 border-white/25 bg-neutral-950/95 px-2.5 py-1.5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous variant"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 px-2 text-sm select-none">
          <span className="rounded bg-[#2563EB] px-1.5 py-0.5 font-mono text-xs font-extrabold text-white">
            PROTOTYPE
          </span>
          <span className="font-semibold tracking-tight">
            {active.key} ({active.name})
          </span>
          <span className="hidden text-xs text-neutral-400 sm:inline">
            ← / →
          </span>
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Next variant"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}
