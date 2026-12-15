import { useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  Download,
  FolderCog,
  HardDriveDownload,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { getAttendanceSummary } from '../model/classroom'
import { TOOLS } from '../model/tools'
import type { Classroom, ToolId } from '../model/types'
import { ToolIcon } from './ToolIcon'

interface AppShellProps {
  activeTool: ToolId
  onSelectTool: (tool: ToolId) => void
  classes: Classroom[]
  activeClass: Classroom | null
  onSelectClass: (classId: string) => void
  onOpenClassManager: () => void
  onOpenBackup: () => void
  backupNudgeDays: number | null
  onQuickExportBackup?: () => void
  muted: boolean
  onToggleMute: () => void
  saveError: string | null
  headerExtra?: ReactNode
  children: ReactNode
}

/**
 * Electric Cobalt A+C Hybrid app shell:
 * - Collapsible icon rail (84px collapsed / 224px expanded), 3px #111111 border
 * - Six tactile Tool keys + pinned Mute (M) button
 * - Bold #2563EB top utility header (>=72px) with Tool heading, Class switcher, and X/Y HERE badge
 */
export function AppShell({
  activeTool,
  onSelectTool,
  classes,
  activeClass,
  onSelectClass,
  onOpenClassManager,
  onOpenBackup,
  backupNudgeDays,
  onQuickExportBackup,
  muted,
  onToggleMute,
  saveError,
  headerExtra,
  children,
}: AppShellProps) {
  const [railExpanded, setRailExpanded] = useState(false)
  const activeToolDef = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]
  const summary = getAttendanceSummary(activeClass)

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] text-[#111111]">
      <aside
        aria-label="Tool dock"
        className={`flex shrink-0 flex-col border-r-[3px] border-[#111111] bg-white transition-[width] duration-150 ${
          railExpanded ? 'w-56' : 'w-[84px]'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-3 text-[#60A5FA]">
          <span className="flex items-center gap-2 text-xl font-bold tracking-tight uppercase">
            <Zap className="h-6 w-6 fill-current" aria-hidden="true" />
            {railExpanded && <span>ZING</span>}
          </span>
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label={railExpanded ? 'Collapse Tool dock' : 'Expand Tool dock'}
            aria-expanded={railExpanded}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#60A5FA] text-[#60A5FA] transition hover:bg-white/15"
          >
            {railExpanded ? (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Tools" className="flex flex-1 flex-col gap-2.5 p-3">
          {TOOLS.map((tool) => {
            const active = tool.id === activeTool
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={railExpanded ? undefined : tool.label}
                className={`tactile-press flex min-h-12 items-center gap-3 rounded-md border-2 border-[#111111] px-3 text-left text-sm font-bold active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                  active
                    ? 'bg-[#111111] text-[#60A5FA] shadow-[4px_4px_0_#2563EB]'
                    : 'bg-white text-[#111111] shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF]'
                } ${railExpanded ? 'justify-start' : 'justify-center'}`}
              >
                <ToolIcon id={tool.id} className="h-5 w-5 shrink-0" />
                {railExpanded && <span className="truncate">{tool.label}</span>}
              </button>
            )
          })}
        </nav>

        <div className="border-t-[3px] border-[#111111] p-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={
              muted ? 'Unmute sound effects (M)' : 'Mute sound effects (M)'
            }
            className={`tactile-press flex min-h-11 w-full items-center gap-2.5 rounded-md border-2 border-[#111111] px-3 text-sm font-bold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
              muted
                ? 'bg-[#111111] text-[#60A5FA]'
                : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
            } ${railExpanded ? 'justify-between' : 'justify-center'}`}
          >
            <span className="flex items-center gap-2">
              {muted ? (
                <VolumeX className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {railExpanded && <span>{muted ? 'Muted' : 'Sound On'}</span>}
            </span>
            {railExpanded && (
              <kbd className="rounded border border-current px-1.5 py-0.5 font-mono-num text-xs">
                M
              </kbd>
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#2563EB] px-6 py-3 text-white">
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              {activeToolDef.label}
            </h1>

            {classes.length > 0 && activeClass && (
              <div className="relative text-[#111111]">
                <label htmlFor="shell-class-select" className="sr-only">
                  Active Class
                </label>
                <select
                  id="shell-class-select"
                  value={activeClass.id}
                  onChange={(e) => onSelectClass(e.target.value)}
                  className="min-h-11 appearance-none rounded-md border-2 border-[#111111] bg-white py-1.5 pr-9 pl-3.5 text-sm font-bold shadow-[3px_3px_0_#111111]"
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
            )}

            <button
              type="button"
              onClick={onOpenClassManager}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <FolderCog className="h-4 w-4" aria-hidden="true" />
              Manage Classes
            </button>

            <button
              type="button"
              onClick={onOpenBackup}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-3.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <HardDriveDownload className="h-4 w-4" aria-hidden="true" />
              Backup
            </button>

            <span
              className="inline-flex min-h-11 items-center rounded-md border-2 border-[#111111] bg-white px-3.5 font-mono-num text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111]"
              aria-live="polite"
            >
              {summary.here}/{summary.total} HERE
            </span>
          </div>

          {headerExtra && (
            <div className="flex flex-wrap items-center gap-2.5">{headerExtra}</div>
          )}
        </header>

        {saveError && (
          <div
            role="alert"
            className="flex items-center gap-3 border-b-[3px] border-[#111111] bg-[#DC2626] px-6 py-3 text-sm font-bold text-white"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}

        {backupNudgeDays !== null && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] bg-[#FFF7ED] px-6 py-2.5 text-sm font-bold text-[#C2410C]"
          >
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Last backed up {backupNudgeDays} days ago — export a Backup to
                keep your Classroom data safe.
              </span>
            </span>
            {onQuickExportBackup && (
              <button
                type="button"
                onClick={onQuickExportBackup}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Backup Now
              </button>
            )}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
