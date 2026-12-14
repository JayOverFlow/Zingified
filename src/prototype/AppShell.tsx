import { useState, type ReactNode } from 'react'
import {
  ChevronDown,
  Gauge,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { TOOLS, type PickerContext } from './pickerData'
import { ToolIcon } from './ToolIcon'

interface AppShellProps {
  ctx: PickerContext
  variantNote: string
  headerExtra?: ReactNode
  children: ReactNode
}

// Approved Electric Cobalt A+C Hybrid App Shell (Issue #4 / VariantD):
// - Slim collapsible icon-key rail (84px collapsed / 224px expanded), 3px #111111 border
// - Bold Electric Cobalt (#2563EB) top utility bar with Class switcher & fairness counter
// - Compact State Inspector strip surfacing live Name Picker Tool slot state
export function AppShell({ ctx, variantNote, headerExtra, children }: AppShellProps) {
  const {
    classes,
    activeClass,
    muted,
    fastPreview,
    lastEvent,
    lastAward,
    pool,
    actions,
  } = ctx
  const [railExpanded, setRailExpanded] = useState(false)
  const [showStateJson, setShowStateJson] = useState(false)

  const slot = activeClass.pickerSlot

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] pb-24 text-[#111111]">
      {/* Slim collapsible tactile icon-key rail */}
      <aside
        aria-label="Tool dock"
        className={`flex shrink-0 flex-col border-r-[3px] border-[#111111] bg-white transition-[width] duration-150 ${
          railExpanded ? 'w-56' : 'w-[84px]'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-4 text-[#60A5FA]">
          <span className="flex items-center gap-2 text-xl font-bold tracking-tight uppercase">
            <Zap className="h-6 w-6 fill-current" aria-hidden="true" />
            {railExpanded && <span>Zingified</span>}
          </span>
        </div>

        <nav className="flex flex-1 flex-col gap-2.5 p-3" aria-label="Classroom Tools">
          {TOOLS.map((tool) => {
            const active = tool.id === 'picker'
            return (
              <button
                key={tool.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                disabled={!active}
                title={active ? tool.label : `${tool.label} (other Tool prototype)`}
                className={`tactile-press flex min-h-12 items-center gap-3 rounded-md border-[3px] border-[#111111] px-3 font-bold ${
                  railExpanded ? 'justify-start' : 'justify-center'
                } ${
                  active
                    ? 'bg-[#111111] text-[#60A5FA] shadow-[4px_4px_0_#2563EB]'
                    : 'bg-[#F7F5EE] text-neutral-500 opacity-65'
                }`}
              >
                <ToolIcon id={tool.id} className="h-5 w-5 shrink-0" />
                {railExpanded && (
                  <span className="truncate text-sm">{tool.shortLabel}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="flex flex-col gap-2.5 border-t-[3px] border-[#111111] p-3">
          <button
            type="button"
            onClick={actions.toggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Unmute sounds (M)' : 'Mute sounds (M)'}
            title={muted ? 'Sound muted (M)' : 'Sound on (M)'}
            className={`tactile-press flex min-h-11 items-center gap-2.5 rounded-md border-[3px] border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
              railExpanded ? 'justify-start' : 'justify-center'
            } ${muted ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-white text-[#111111]'}`}
          >
            {muted ? (
              <VolumeX className="h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            {railExpanded && <span>{muted ? 'Muted (M)' : 'Sound On (M)'}</span>}
          </button>

          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label={railExpanded ? 'Collapse Tool rail' : 'Expand Tool rail'}
            className={`flex min-h-10 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-bold text-[#111111] hover:bg-[#EFF6FF] ${
              railExpanded ? 'justify-start' : 'justify-center'
            }`}
          >
            {railExpanded ? (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Collapse</span>
              </>
            ) : (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bold Electric Cobalt Top Utility Bar */}
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-6 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              Name Picker
            </h1>

            <div className="relative text-[#111111]">
              <label htmlFor="shell-class-select" className="sr-only">
                Active Class
              </label>
              <select
                id="shell-class-select"
                value={activeClass.id}
                onChange={(e) => actions.selectClass(e.target.value)}
                className="min-h-11 appearance-none rounded-md border-[3px] border-[#111111] bg-white py-1.5 pr-9 pl-3.5 text-sm font-bold shadow-[3px_3px_0_#111111]"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>

            <span
              role="status"
              aria-atomic="true"
              className="inline-flex min-h-11 items-center rounded-md border-[3px] border-[#111111] bg-white px-3.5 font-mono-num text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111]"
            >
              {slot.fairNoRepeat
                ? `${pool.remaining.length}/${pool.eligible.length} LEFT · RD ${slot.roundNumber}`
                : `${pool.eligible.length} ELIGIBLE · OPEN`}
            </span>

            {pool.absent.length > 0 && (
              <span className="inline-flex min-h-11 items-center rounded-md border-[3px] border-[#111111] bg-[#111111] px-3 font-mono-num text-xs font-bold text-[#60A5FA]">
                {pool.absent.length} ABSENT SKIPPED
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={actions.toggleFastPreview}
              aria-pressed={fastPreview}
              title="Toggle fast animation speed for quick skin testing"
              className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                fastPreview
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <Gauge className="h-4 w-4" aria-hidden="true" />
              {fastPreview ? 'Instant Reveal ON' : 'Full Animation'}
            </button>

            {headerExtra}

            {lastAward && (
              <button
                type="button"
                onClick={actions.undoLastPoint}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Undo +{lastAward.amount} ({lastAward.studentName.split(' ')[0]})
              </button>
            )}
          </div>
        </header>

        {/* Live prototype state ribbon (surfaces Tool slot data model on every action) */}
        <div className="border-b-2 border-[#111111] bg-white px-6 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded border border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-bold uppercase">
                {variantNote}
              </span>
              <span className="font-semibold text-neutral-800" role="status" aria-atomic="true">
                {lastEvent}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowStateJson((v) => !v)}
              aria-expanded={showStateJson}
              className="font-mono-num text-xs font-bold text-[#2563EB] underline underline-offset-2"
            >
              {showStateJson
                ? 'Hide Tool slot'
                : `Tool slot: default=${slot.defaultSkin} · picked=${slot.pickedIds.length}`}
            </button>
          </div>

          {showStateJson && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 font-mono-num text-xs">
              <span>
                <strong>defaultSkin:</strong> {slot.defaultSkin}
              </span>
              <span>
                <strong>fairNoRepeat:</strong> {String(slot.fairNoRepeat)}
              </span>
              <span>
                <strong>skipAbsent:</strong> {String(slot.skipAbsent)}
              </span>
              <span>
                <strong>skipCountsAsPicked:</strong> {String(slot.skipCountsAsPicked)}
              </span>
              <span>
                <strong>round:</strong> {slot.roundNumber}
              </span>
              <span>
                <strong>pickedIds:</strong> [
                {slot.pickedIds
                  .map(
                    (id) =>
                      activeClass.students.find((s) => s.id === id)?.name.split(' ')[0] ?? id,
                  )
                  .join(', ')}
                ]
              </span>
              <span className="ml-auto text-neutral-600">
                pointAwards: {activeClass.pointAwards.length}
              </span>
            </div>
          )}
        </div>

        {/* Variant content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
