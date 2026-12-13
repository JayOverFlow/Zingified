import { useState, type ReactNode } from 'react'
import {
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
  Calendar,
} from 'lucide-react'
import {
  TOOLS,
  formatFriendlyDate,
  getAttendanceSummary,
  type RosterContext,
} from './rosterData'
import { ToolIcon } from './ToolIcon'

interface AppShellProps {
  ctx: RosterContext
  variantNote: string
  headerExtra?: ReactNode
  children: ReactNode
}

// Approved Electric Cobalt A+C Hybrid App Shell (Issue #4 / VariantD):
// - Slim collapsible icon-key rail (84px collapsed / 224px expanded), 3px #111111 border
// - Bold Electric Cobalt (#2563EB) top utility bar with Class switcher & HERE counter
// - Compact State Inspector strip so every action surfaces the live exceptions-only model
export function AppShell({ ctx, variantNote, headerExtra, children }: AppShellProps) {
  const { classes, activeClass, date, muted, lastEvent, lastAward, actions } = ctx
  const [railExpanded, setRailExpanded] = useState(false)
  const [showStateJson, setShowStateJson] = useState(false)

  const summary = getAttendanceSummary(activeClass, date)
  const exceptionEntries = Object.entries(summary.exceptions).map(([id, status]) => {
    const name = activeClass.students.find((s) => s.id === id)?.name ?? id
    return `${name}: ${status}`
  })

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] text-[#111111] pb-24">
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
            {railExpanded && <span>ZING</span>}
          </span>
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label={railExpanded ? 'Collapse Tool dock' : 'Expand Tool dock'}
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#60A5FA] text-[#60A5FA] transition hover:bg-white/15"
          >
            {railExpanded ? (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Classroom Tools" className="flex flex-1 flex-col gap-2.5 p-3">
          {TOOLS.map((tool) => {
            const isActive = tool.id === 'roster'
            return (
              <button
                key={tool.id}
                type="button"
                disabled={!isActive}
                aria-current={isActive ? 'page' : undefined}
                aria-label={
                  isActive ? tool.label : `${tool.label} (other Tool prototype)`
                }
                title={isActive ? tool.label : `${tool.label} (not in this prototype)`}
                className={`tactile-press flex min-h-13 items-center gap-3 rounded-md border-[3px] border-[#111111] px-3 text-sm font-bold uppercase ${
                  isActive
                    ? 'bg-[#111111] text-[#60A5FA] shadow-[3px_3px_0_#2563EB]'
                    : 'bg-white text-neutral-400 opacity-60'
                } ${railExpanded ? 'justify-between' : 'justify-center'}`}
              >
                <span className="flex items-center gap-2.5">
                  <ToolIcon id={tool.id} className="h-5 w-5 shrink-0" />
                  {railExpanded && <span className="truncate">{tool.shortLabel}</span>}
                </span>
                {railExpanded && (
                  <kbd className="font-mono-num text-xs opacity-75">{tool.shortcut}</kbd>
                )}
              </button>
            )
          })}
        </nav>

        <div className="border-t-[3px] border-[#111111] p-3">
          <button
            type="button"
            onClick={actions.toggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
            title="Toggle sound (M)"
            className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] text-xs font-bold uppercase ${
              muted
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#2563EB] text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'
            }`}
          >
            {muted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
            {railExpanded && <span>{muted ? 'MUTED' : 'SOUND ON'}</span>}
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bold Electric Cobalt Top Utility Bar */}
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-6 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              Roster &amp; Attendance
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

            <span className="inline-flex min-h-11 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#111111] px-3.5 font-mono-num text-sm font-bold text-[#60A5FA]">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {formatFriendlyDate(date)}
            </span>

            <span
              className="inline-flex min-h-11 items-center rounded-md border-[3px] border-[#111111] bg-white px-3.5 font-mono-num text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111]"
              aria-live="polite"
            >
              {summary.here}/{summary.total} HERE
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {headerExtra}

            {lastAward && (
              <button
                type="button"
                onClick={actions.undoLastPoint}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Undo +1 ({lastAward.studentName.split(' ')[0]})
              </button>
            )}
          </div>
        </header>

        {/* Live prototype state ribbon (surfaces exceptions-only data model on every action) */}
        <div className="border-b-2 border-[#111111] bg-white px-6 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded border border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-bold uppercase">
                {variantNote}
              </span>
              <span className="font-semibold text-neutral-800" aria-live="polite">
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
                ? 'Hide stored record'
                : `Stored today: ${exceptionEntries.length} exception${exceptionEntries.length === 1 ? '' : 's'}`}
            </button>
          </div>

          {showStateJson && (
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 font-mono-num text-xs">
              <span className="font-bold">
                attendance[{date}]:
              </span>
              <span>
                {exceptionEntries.length === 0
                  ? '{} (empty — unmarked = Present)'
                  : `{ ${exceptionEntries.join(', ')} }`}
              </span>
              <span className="ml-auto text-neutral-600">
                pointAwards: {activeClass.pointAwards.length} entries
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
