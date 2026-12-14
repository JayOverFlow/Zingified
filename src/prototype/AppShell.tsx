import { useState, type ReactNode } from 'react'
import {
  ChevronDown,
  FastForward,
  Gauge,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { TOOLS, formatTimeParts, type TimerContext } from './timerData'
import { ToolIcon } from './ToolIcon'

interface AppShellProps {
  ctx: TimerContext
  variantNote: string
  headerExtra?: ReactNode
  children: ReactNode
}

// Approved Electric Cobalt A+C Hybrid App Shell (Issue #4 / VariantD):
// - Slim collapsible icon-key rail (84px collapsed / 224px expanded), 3px #111111 border
// - Bold Electric Cobalt (#2563EB) top utility bar with Class switcher & quick test helpers
// - Supports Projector Focus (F) to collapse chrome for back-row classroom visibility
export function AppShell({
  ctx,
  variantNote,
  headerExtra,
  children,
}: AppShellProps) {
  const {
    classes,
    activeClass,
    slot,
    status,
    remainingMs,
    muted,
    fastPreview,
    projectorFocus,
    lastEvent,
    actions,
  } = ctx
  const [railExpanded, setRailExpanded] = useState(false)
  const [showStateJson, setShowStateJson] = useState(false)

  const parts = formatTimeParts(remainingMs)

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] pb-24 text-[#111111]">
      {/* Slim collapsible tactile icon-key rail (hidden in Projector Focus mode) */}
      {!projectorFocus && (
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

          <nav
            className="flex flex-1 flex-col gap-2.5 p-3"
            aria-label="Classroom Tools"
          >
            {TOOLS.map((tool) => {
              const active = tool.id === 'timer'
              return (
                <button
                  key={tool.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  disabled={!active}
                  title={
                    active ? tool.label : `${tool.label} (other Tool prototype)`
                  }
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
              } ${
                muted
                  ? 'bg-[#FEF2F2] text-[#DC2626]'
                  : 'bg-white text-[#111111]'
              }`}
            >
              {muted ? (
                <VolumeX className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {railExpanded && (
                <span>{muted ? 'Muted (M)' : 'Sound On (M)'}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              aria-label={
                railExpanded ? 'Collapse Tool rail' : 'Expand Tool rail'
              }
              className={`flex min-h-10 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-bold text-[#111111] hover:bg-[#EFF6FF] ${
                railExpanded ? 'justify-start' : 'justify-center'
              }`}
            >
              {railExpanded ? (
                <>
                  <PanelLeftClose
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Collapse</span>
                </>
              ) : (
                <PanelLeftOpen
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bold Electric Cobalt Top Utility Bar */}
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              Timer
            </h1>

            {!projectorFocus && (
              <>
                <div className="relative">
                  <label htmlFor="class-switcher" className="sr-only">
                    Active Class
                  </label>
                  <select
                    id="class-switcher"
                    value={activeClass.id}
                    onChange={(e) => actions.selectClass(e.target.value)}
                    className="min-h-11 appearance-none rounded-md border-[3px] border-[#111111] bg-white py-1.5 pr-9 pl-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111]"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#111111]"
                    aria-hidden="true"
                  />
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-bold text-[#60A5FA]">
                  <span>
                    {activeClass.presentCount}/{activeClass.totalCount} PRESENT
                  </span>
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {headerExtra}

            <button
              type="button"
              onClick={actions.jumpToEightSeconds}
              title="Jump to 00:08 and run so you can test final-10s warning + alarm shake immediately"
              className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <FastForward className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Test 0:08 → 0</span>
            </button>

            <button
              type="button"
              onClick={actions.toggleFastPreview}
              aria-pressed={fastPreview}
              title="Run clock at 10× speed while evaluating prototype"
              className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                fastPreview
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-white text-[#111111]'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{fastPreview ? '10× Speed' : '1× Pace'}</span>
            </button>

            <button
              type="button"
              onClick={actions.toggleProjectorFocus}
              aria-pressed={projectorFocus}
              title="Toggle Projector Focus mode (F)"
              className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                projectorFocus
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-white text-[#111111]'
              }`}
            >
              {projectorFocus ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{projectorFocus ? 'Exit Focus (F)' : 'Projector (F)'}</span>
            </button>
          </div>
        </header>

        {/* Prototype State Inspector Strip (hidden in Projector Focus mode) */}
        {!projectorFocus && (
          <div className="border-b-2 border-[#111111] bg-white px-5 py-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-bold text-[#2563EB]">
                  {variantNote}
                </span>
                <span
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  className="font-medium text-neutral-700"
                >
                  {lastEvent}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={actions.resetDemo}
                  className="rounded border border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-[11px] font-bold hover:bg-[#EFF6FF]"
                >
                  Reset demo
                </button>
                <button
                  type="button"
                  onClick={() => setShowStateJson((v) => !v)}
                  aria-expanded={showStateJson}
                  className="rounded border border-[#111111] bg-[#F7F5EE] px-2 py-0.5 font-mono-num text-[11px] font-bold hover:bg-[#EFF6FF]"
                >
                  {showStateJson
                    ? 'Hide Tool slot'
                    : `timerSlot: ${parts.minutes}:${parts.seconds} · ${status} · alarm=${slot.alarmSound}`}
                </button>
              </div>
            </div>

            {showStateJson && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 font-mono-num text-xs">
                <span>
                  <strong>status:</strong> {status}
                </span>
                <span>
                  <strong>durationSec:</strong> {slot.durationSec}
                </span>
                <span>
                  <strong>alarmSound:</strong> {slot.alarmSound}
                </span>
                <span>
                  <strong>finalTicks:</strong> {String(slot.finalTicks)}
                </span>
                <span>
                  <strong>overtimeCountUp:</strong> {String(slot.overtimeCountUp)}
                </span>
                <span>
                  <strong>presets:</strong> {slot.presets.length}
                </span>
                <span>
                  <strong>routines:</strong> {slot.routines.length}
                </span>
                <span>
                  <strong>label:</strong> {slot.activityLabel || '(none)'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Variant content */}
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col p-5 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
