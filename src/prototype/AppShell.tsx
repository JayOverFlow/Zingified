import { useState, type ReactNode } from 'react'
import {
  ChevronDown,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Shuffle,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { TOOLS, type LeaderboardContext } from './leaderboardData'
import { ToolIcon } from './ToolIcon'

interface AppShellProps {
  ctx: LeaderboardContext
  variantNote: string
  headerExtra?: ReactNode
  children: ReactNode
}

// Approved Electric Cobalt A+C Hybrid App Shell (Issue #4 / VariantD):
// - Slim collapsible icon-key rail (84px collapsed / 224px expanded), 3px #111111 border
// - Bold Electric Cobalt (#2563EB) top utility bar with Class switcher, Hide-from-Projector toggle, Undo, & Projector Focus
// - Compact Prototype State Inspector strip with Cross-Tool Point Award simulators
export function AppShell({
  ctx,
  variantNote,
  headerExtra,
  children,
}: AppShellProps) {
  const {
    classes,
    activeClass,
    totalClassPoints,
    muted,
    projectorFocus,
    lastEvent,
    lastAward,
    actions,
  } = ctx
  const [railExpanded, setRailExpanded] = useState(false)
  const [showStateJson, setShowStateJson] = useState(false)

  const slot = activeClass.leaderboardSlot
  const hidden = slot.hiddenFromProjector
  const absentCount = Object.values(activeClass.attendanceToday).filter(
    (s) => s === 'absent',
  ).length
  const presentCount = activeClass.students.length - absentCount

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

          <nav className="flex flex-1 flex-col gap-2.5 p-3" aria-label="Classroom Tools">
            {TOOLS.map((tool) => {
              const active = tool.id === 'leaderboard'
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
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bold Electric Cobalt Top Utility Header */}
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-[28px]">
              Leaderboard
            </h1>

            {/* Class switcher */}
            <div className="relative">
              <label htmlFor="class-select" className="sr-only">
                Active Class
              </label>
              <select
                id="class-select"
                value={activeClass.id}
                onChange={(e) => actions.selectClass(e.target.value)}
                className="min-h-10 appearance-none rounded-md border-2 border-[#111111] bg-white py-1.5 pr-9 pl-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111]"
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

            <span className="hidden items-center gap-2 rounded-md border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono-num text-xs font-bold text-[#60A5FA] md:inline-flex">
              <span>
                {presentCount}/{activeClass.students.length} PRESENT
              </span>
              <span className="text-white/40">·</span>
              <span className="text-white">{totalClassPoints} PTS</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Persistent Undo Last Award button */}
            {lastAward && (
              <button
                type="button"
                onClick={actions.undoLastAward}
                title="Undo last Point award (Z)"
                className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F0FDF4] px-3 text-xs font-bold text-[#16A34A] shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Undo +{lastAward.amount} ({lastAward.label})
                </span>
              </button>
            )}

            {/* Hide from Projector toggle (H) */}
            <button
              type="button"
              role="switch"
              aria-checked={hidden}
              onClick={actions.toggleHideFromProjector}
              title="Toggle Hide from Projector (H)"
              className={`tactile-press inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                hidden
                  ? 'bg-[#111111] text-[#60A5FA]'
                  : 'bg-white text-[#111111]'
              }`}
            >
              {hidden ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{hidden ? 'Hidden on Projector (H)' : 'Hide Board (H)'}</span>
            </button>

            {headerExtra}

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

        {/* Prototype State Inspector Strip + Cross-Tool Award Simulators */}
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

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="hidden text-[11px] font-bold uppercase text-neutral-500 xl:inline">
                  Test award moment:
                </span>
                <button
                  type="button"
                  onClick={actions.simulatePickerAward}
                  className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#EFF6FF] px-2 py-0.5 font-bold text-[#2563EB] hover:bg-[#DBEAFE]"
                >
                  <Shuffle className="h-3 w-3" aria-hidden="true" />
                  <span>Picker +2</span>
                </button>
                <button
                  type="button"
                  onClick={actions.simulateTeamWinAward}
                  className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#F5F3FF] px-2 py-0.5 font-bold text-[#7C3AED] hover:bg-[#EDE9FE]"
                >
                  <Users className="h-3 w-3" aria-hidden="true" />
                  <span>Team Win +3</span>
                </button>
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
                    ? 'Hide state'
                    : `awards=${activeClass.pointAwards.length} · hidden=${String(hidden)}`}
                </button>
              </div>
            </div>

            {showStateJson && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 font-mono-num text-xs">
                <span>
                  <strong>termLabel:</strong> {slot.termLabel}
                </span>
                <span>
                  <strong>hiddenFromProjector:</strong> {String(slot.hiddenFromProjector)}
                </span>
                <span>
                  <strong>pointAwards:</strong> {activeClass.pointAwards.length}
                </span>
                <span>
                  <strong>totalPoints:</strong> {totalClassPoints}
                </span>
                <span>
                  <strong>classGoal:</strong> {slot.classGoal}
                </span>
                <span>
                  <strong>lastResetAt:</strong> {slot.lastResetAt.slice(0, 10)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Variant Content */}
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col p-5 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
