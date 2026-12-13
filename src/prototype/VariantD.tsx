import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  Volume2,
  VolumeX,
  Plus,
  Search,
  ChevronDown,
  EyeOff,
  Check,
  PanelLeftOpen,
  PanelLeftClose,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react'
import { TOOLS, type PrototypeContext } from './data'
import { DoodleAvatar } from './DoodleAvatar'
import { ToolIcon } from './ToolIcon'

type BlueKey = 'cobalt' | 'sky' | 'indigo'

interface BlueTheme {
  key: BlueKey
  label: string
  primary: string
  onPrimary: string
  onPrimaryRatio: string
  onBlack: string
  onBlackRatio: string
  tint: string
  secondary: string
  onSecondary: string
  focus: string
}

const BLUE_THEMES: Record<BlueKey, BlueTheme> = {
  cobalt: {
    key: 'cobalt',
    label: 'Electric Cobalt',
    primary: '#2563EB',
    onPrimary: '#FFFFFF',
    onPrimaryRatio: '5.2:1',
    onBlack: '#60A5FA',
    onBlackRatio: '8.3:1',
    tint: '#EFF6FF',
    secondary: '#0F172A',
    onSecondary: '#FFFFFF',
    focus: '#1D4ED8',
  },
  sky: {
    key: 'sky',
    label: 'Sky Punch',
    primary: '#38BDF8',
    onPrimary: '#111111',
    onPrimaryRatio: '10.6:1',
    onBlack: '#38BDF8',
    onBlackRatio: '10.6:1',
    tint: '#F0F9FF',
    secondary: '#1D4ED8',
    onSecondary: '#FFFFFF',
    focus: '#0284C7',
  },
  indigo: {
    key: 'indigo',
    label: 'Royal Indigo',
    primary: '#3730A3',
    onPrimary: '#FFFFFF',
    onPrimaryRatio: '10.7:1',
    onBlack: '#818CF8',
    onBlackRatio: '6.9:1',
    tint: '#EEF2FF',
    secondary: '#0284C7',
    onSecondary: '#FFFFFF',
    focus: '#4F46E5',
  },
}

// Variant D — "Blue Hybrid (Proposed Base)"
// Header, collapsible icon-key sidebar, and Timer/Color-Block cards from C;
// Type Scale, Student Avatar Cards, Inputs & Toggles, and Buttons from A;
// Primary color: Blue (zero yellow), with a 3-shade Blue switcher to pick the exact tone.
export function VariantD(ctx: PrototypeContext) {
  const {
    activeTool,
    classes,
    activeClass,
    pickedStudent,
    muted,
    hideLeaderboard,
    reducedMotion,
    searchQuery,
    inputError,
    lastEvent,
    actions,
  } = ctx

  const [railExpanded, setRailExpanded] = useState(false)
  const [blueKey, setBlueKey] = useState<BlueKey>('cobalt')
  const [newStudentName, setNewStudentName] = useState('')

  const theme = BLUE_THEMES[blueKey]
  const activeToolDef = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]
  const presentCount = activeClass.students.filter((s) => s.present).length
  const filteredStudents = activeClass.students.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )

  const tokens = [
    { name: '--brand-primary', hex: theme.primary, role: `${theme.label} (Primary CTA & Header)`, fg: theme.onPrimary, ratio: theme.onPrimaryRatio },
    { name: '--brand-on-dark', hex: theme.onBlack, role: 'Active key icon on black rail', fg: '#111111', ratio: theme.onBlackRatio },
    { name: '--brand-tint', hex: theme.tint, role: 'Subtle blue surface tint', fg: '#111111', ratio: '17.6:1' },
    { name: '--surface-canvas', hex: '#F7F5EE', role: 'Warm paper backdrop', fg: '#111111', ratio: '17.4:1' },
    { name: '--surface-card', hex: '#FFFFFF', role: 'Card & control fill', fg: '#111111', ratio: '18.9:1' },
    { name: '--ink-black', hex: '#111111', role: 'Borders, shadows & inverted key', fg: '#FFFFFF', ratio: '18.9:1' },
    { name: '--state-success', hex: '#16A34A', role: 'Present / Nailed it', fg: '#FFFFFF', ratio: '4.6:1' },
    { name: '--state-danger', hex: '#DC2626', role: 'Reset / destructive', fg: '#FFFFFF', ratio: '4.8:1' },
  ]

  const handleAdd = (e: FormEvent) => {
    e.preventDefault()
    actions.addStudent(newStudentName)
    if (newStudentName.trim()) setNewStudentName('')
  }

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] text-[#111111] pb-24">
      {/* Sidebar from C — Slim collapsible tactile icon-key rail */}
      <aside
        aria-label="Tool dock"
        className={`flex shrink-0 flex-col border-r-[3px] border-[#111111] bg-white transition-[width] duration-150 ${
          railExpanded ? 'w-56' : 'w-[84px]'
        }`}
      >
        <div
          className="flex h-[72px] items-center justify-between border-b-[3px] border-[#111111] bg-[#111111] px-4"
          style={{ color: theme.onBlack }}
        >
          <span className="flex items-center gap-2 text-xl font-bold tracking-tight uppercase">
            <Zap className="h-6 w-6 fill-current" aria-hidden="true" />
            {railExpanded && <span>ZING</span>}
          </span>
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label={railExpanded ? 'Collapse Tool dock' : 'Expand Tool dock'}
            className="flex h-8 w-8 items-center justify-center rounded border-2 transition hover:bg-white/15"
            style={{ borderColor: theme.onBlack, color: theme.onBlack }}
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
            const isActive = tool.id === activeTool
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => actions.selectTool(tool.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tool.label}
                title={tool.label}
                style={
                  isActive
                    ? {
                        backgroundColor: '#111111',
                        color: theme.onBlack,
                        boxShadow: `3px 3px 0 ${theme.primary}`,
                      }
                    : undefined
                }
                className={`tactile-press flex min-h-13 items-center gap-3 rounded-md border-[3px] border-[#111111] px-3 text-sm font-bold uppercase ${
                  isActive
                    ? ''
                    : 'bg-white text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'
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
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            style={
              muted
                ? undefined
                : { backgroundColor: theme.primary, color: theme.onPrimary }
            }
            className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] text-xs font-bold uppercase ${
              muted
                ? 'bg-[#DC2626] text-white'
                : 'shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'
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

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header from C — Bold Primary-Blue Top Utility Bar */}
        <header
          className="flex min-h-[72px] flex-wrap items-center justify-between gap-4 border-b-[3px] border-[#111111] px-6 py-3"
          style={{ backgroundColor: theme.primary, color: theme.onPrimary }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              {activeToolDef.label}
            </h1>

            <div className="relative text-[#111111]">
              <label htmlFor="vd-class" className="sr-only">
                Active Class
              </label>
              <select
                id="vd-class"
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
              className="rounded-md border-[3px] border-[#111111] bg-[#111111] px-3 py-1.5 font-mono-num text-xs font-extrabold"
              style={{ color: theme.onBlack }}
            >
              {presentCount}/{activeClass.students.length} PRESENT
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[#111111]">
            {/* Shade of Blue quick-tester */}
            <div
              role="group"
              aria-label="Test shade of blue"
              className="flex items-center gap-1 rounded-md border-[3px] border-[#111111] bg-white p-1 shadow-[3px_3px_0_#111111]"
            >
              {(Object.keys(BLUE_THEMES) as BlueKey[]).map((key) => {
                const opt = BLUE_THEMES[key]
                const selected = key === blueKey
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBlueKey(key)}
                    aria-pressed={selected}
                    className={`flex items-center gap-1.5 rounded px-2 py-1 text-xs font-bold transition ${
                      selected ? 'bg-[#111111] text-white' : 'hover:bg-neutral-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-[#111111]"
                      style={{ backgroundColor: opt.primary }}
                    />
                    <span>{opt.label.split(' ')[1]}</span>
                  </button>
                )
              })}
            </div>

            {hideLeaderboard && (
              <span className="inline-flex items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3 py-1.5 text-xs font-bold uppercase">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                LB Hidden
              </span>
            )}
            <div
              role="status"
              aria-live="polite"
              className="rounded-md border-[3px] border-[#111111] bg-white px-3 py-1.5 font-mono-num text-xs font-bold"
            >
              {lastEvent}
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-6 py-7 sm:px-8">
          {/* Row 1: Stage Spotlight (A buttons + type) + Timer & Color-Block Cards (from C!) */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] px-2.5 py-1 text-xs font-bold uppercase"
                  style={{ backgroundColor: theme.tint }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Proposed Base · {theme.label}
                </span>
                <button
                  type="button"
                  onClick={actions.pickRandomStudent}
                  className="tactile-press rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1.5 text-sm font-bold shadow-[2px_2px_0_#111111] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Pick Another Student
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-6">
                <motion.div
                  key={pickedStudent.id}
                  initial={reducedMotion ? false : { scale: 0.92, rotate: -2 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="overflow-hidden rounded-full border-[3px] border-[#111111] shadow-[4px_4px_0_#111111]"
                  style={{ backgroundColor: theme.tint }}
                >
                  <DoodleAvatar
                    avatar={pickedStudent.avatar}
                    size={88}
                    bg="#FFFFFF"
                    accent={theme.primary}
                  />
                </motion.div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold tracking-widest text-neutral-600 uppercase">
                    Up Next · {activeClass.name}
                  </p>
                  <p className="mt-1 text-5xl leading-none font-bold tracking-tight">
                    {pickedStudent.name}
                  </p>
                  <p className="mt-2 font-mono-num text-base font-bold text-neutral-700">
                    {pickedStudent.points} Points · {pickedStudent.note}
                  </p>
                </div>
              </div>

              {/* Buttons from A */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => actions.awardPoints(pickedStudent.id, 2, 'Nailed it')}
                  style={{ backgroundColor: theme.primary, color: theme.onPrimary }}
                  className="tactile-press rounded-md border-2 border-[#111111] px-5 py-3 text-base font-bold shadow-[4px_4px_0_#111111] hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Nailed it +2
                </button>
                <button
                  type="button"
                  onClick={() => actions.awardPoints(pickedStudent.id, 1, 'Good try')}
                  className="tactile-press rounded-md border-2 border-[#111111] bg-[#16A34A] px-5 py-3 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Good try +1
                </button>
                <button
                  type="button"
                  onClick={actions.pickRandomStudent}
                  className="tactile-press rounded-md border-2 border-[#111111] bg-white px-5 py-3 text-base font-bold shadow-[4px_4px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Skip
                </button>
              </div>
            </div>

            {/* Timer & Color-Block Cards from C */}
            <div className="flex flex-col justify-between rounded-lg border-[3px] border-[#111111] bg-[#F3F3F1] p-5 shadow-[4px_4px_0_#111111] lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-widest uppercase">
                  Timer & Color-Block Cards (from C)
                </h2>
                <span className="font-mono-num text-xs font-bold text-neutral-700">
                  BLUE ACCENT
                </span>
              </div>

              <div className="my-4 grid grid-cols-2 gap-3">
                <div className="relative overflow-hidden rounded-lg border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 h-6 w-6 border-b-2 border-l-2 border-[#111111]"
                    style={{ backgroundColor: theme.primary }}
                  />
                  <p className="text-xs font-bold uppercase">Timer</p>
                  <p className="font-mono-num mt-2 text-4xl font-extrabold">05:00</p>
                </div>
                <div className="relative overflow-hidden rounded-lg border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 h-6 w-6 border-b-2 border-l-2 border-[#111111] bg-[#16A34A]"
                  />
                  <p className="text-xs font-bold uppercase">Class Pts</p>
                  <p className="font-mono-num mt-2 text-4xl font-extrabold">
                    {activeClass.students.reduce((acc, s) => acc + s.points, 0)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border-[3px] border-[#111111] bg-[#111111] p-3.5 text-white">
                <p
                  className="font-mono-num text-xs font-bold uppercase"
                  style={{ color: theme.onBlack }}
                >
                  A + C HYBRID RULE
                </p>
                <p className="mt-1 text-xs font-medium text-neutral-200">
                  C’s collapsible icon dock, bold top utility bar & color-block telemetry paired with A’s warm editorial canvas, Space Grotesk scale, tactile buttons & horizontal Student rows.
                </p>
              </div>
            </div>
          </section>

          {/* Row 2: Color Tokens + Type Scale (from A) */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">Color Tokens ({theme.label})</h2>
                <span className="font-mono-num text-xs font-bold text-neutral-600">
                  ZERO YELLOW · WCAG AA+
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {tokens.map((t) => (
                  <div
                    key={t.name}
                    className="flex items-center gap-3 rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-2.5"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] font-mono-num text-[10px] font-extrabold"
                      style={{ backgroundColor: t.hex, color: t.fg }}
                    >
                      {t.ratio}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-mono-num text-xs font-bold">{t.name}</p>
                      <p className="font-mono-num text-[11px] text-neutral-600">{t.hex}</p>
                      <p className="truncate text-xs text-neutral-700">{t.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Type Scale from A */}
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-6">
              <h2 className="text-xl font-bold">
                Type Scale from A (Space Grotesk + JetBrains Mono)
              </h2>
              <div className="mt-4 divide-y divide-neutral-200">
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-5xl leading-none font-bold tracking-tight">Stage Hero</span>
                  <span className="font-mono-num text-xs text-neutral-600">48–64px / 700</span>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-3xl font-bold tracking-tight">Tool Heading</span>
                  <span className="font-mono-num text-xs text-neutral-600">30–36px / 700</span>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-xl font-bold">Card & Student Title</span>
                  <span className="font-mono-num text-xs text-neutral-600">20–24px / 700</span>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-base font-medium">Teacher Body Copy (16–18px)</span>
                  <span className="font-mono-num text-xs text-neutral-600">16–18px / 500</span>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="font-mono-num text-sm font-bold tracking-wider uppercase">
                    CHIP / SHORTCUT LABEL
                  </span>
                  <span className="font-mono-num text-xs text-neutral-600">13–14px / 700</span>
                </div>
              </div>
            </div>
          </section>

          {/* Row 3: Buttons, Inputs & Toggles (all from A, Blue Primary) */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-5">
              <h2 className="text-xl font-bold">Buttons (from A)</h2>
              <p className="mt-1 text-sm text-neutral-600">
                2px outlines + 4px hard shadows pressing flat on click.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={actions.pickRandomStudent}
                  style={{ backgroundColor: theme.primary, color: theme.onPrimary }}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] px-4 py-2 text-sm font-bold shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Primary CTA
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('groups')}
                  style={{ backgroundColor: theme.secondary, color: theme.onSecondary }}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] px-4 py-2 text-sm font-bold shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Secondary
                </button>
                <button
                  type="button"
                  onClick={() => actions.awardPoints(pickedStudent.id, 1, 'Quick award')}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Success +1
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('leaderboard')}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 py-2 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset Term
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('hooks')}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 py-2 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Outline
                </button>
                <button
                  type="button"
                  disabled
                  className="min-h-11 rounded-md border-2 border-neutral-400 bg-neutral-100 px-4 py-2 text-sm font-bold text-neutral-500"
                >
                  Disabled
                </button>
              </div>
            </div>

            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-7">
              <h2 className="text-xl font-bold">Inputs & Toggles (from A)</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vd-search" className="mb-1.5 block text-sm font-bold">
                    Filter Roster
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                      aria-hidden="true"
                    />
                    <input
                      id="vd-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => actions.setSearchQuery(e.target.value)}
                      placeholder="e.g. Maya"
                      className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-medium placeholder:text-neutral-500"
                    />
                  </div>
                </div>

                <form onSubmit={handleAdd}>
                  <label htmlFor="vd-add" className="mb-1.5 block text-sm font-bold">
                    Add Student to Roster
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="vd-add"
                      type="text"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      aria-invalid={Boolean(inputError)}
                      aria-describedby={inputError ? 'vd-add-err' : undefined}
                      placeholder="Student name"
                      className={`min-h-11 min-w-0 flex-1 rounded-md border-2 bg-[#F7F5EE] px-3 py-2 text-sm font-medium placeholder:text-neutral-500 ${
                        inputError ? 'border-[#DC2626]' : 'border-[#111111]'
                      }`}
                    />
                    <button
                      type="submit"
                      aria-label="Add Student"
                      style={{ backgroundColor: theme.primary, color: theme.onPrimary }}
                      className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                  {inputError && (
                    <p id="vd-add-err" className="mt-1 text-xs font-bold text-[#DC2626]">
                      {inputError}
                    </p>
                  )}
                </form>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    id: 'vd-toggle-sound',
                    label: 'Sound Effects',
                    checked: !muted,
                    onChange: actions.toggleMute,
                  },
                  {
                    id: 'vd-toggle-lb',
                    label: 'Hide Leaderboard',
                    checked: hideLeaderboard,
                    onChange: actions.toggleHideLeaderboard,
                  },
                  {
                    id: 'vd-toggle-motion',
                    label: 'Reduce Motion',
                    checked: reducedMotion,
                    onChange: actions.toggleReducedMotion,
                  },
                ].map((item) => (
                  <label
                    key={item.id}
                    htmlFor={item.id}
                    className="flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-sm font-bold"
                  >
                    <span>{item.label}</span>
                    <span className="relative inline-flex shrink-0 items-center">
                      <input
                        id={item.id}
                        type="checkbox"
                        role="switch"
                        checked={item.checked}
                        onChange={item.onChange}
                        className="peer sr-only"
                      />
                      <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111] peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2563EB]" />
                      <span
                        className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] transition-transform peer-checked:translate-x-5"
                        style={{ backgroundColor: theme.onBlack }}
                      />
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Row 4: Student Avatar Cards (from A — Horizontal Roster Rows) */}
          <section className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold">Student Avatar Cards (from A)</h2>
                <p className="text-sm text-neutral-600">
                  One-tap +1 Points and attendance toggle directly from every Student card.
                </p>
              </div>
              <span className="font-mono-num text-sm font-bold">
                Showing {filteredStudents.length} of {activeClass.students.length} Students
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className={`flex items-center justify-between gap-3 rounded-md border-2 border-[#111111] p-3.5 transition ${
                    student.present
                      ? 'bg-[#F7F5EE] shadow-[3px_3px_0_#111111]'
                      : 'border-dashed bg-neutral-100 opacity-70'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="shrink-0 overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                      <DoodleAvatar
                        avatar={student.avatar}
                        size={52}
                        accent={theme.primary}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">{student.name}</p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => actions.togglePresent(student.id)}
                          aria-pressed={student.present}
                          className={`inline-flex items-center gap-1 rounded border border-[#111111] px-2 py-0.5 text-xs font-bold ${
                            student.present
                              ? 'bg-[#16A34A] text-white'
                              : 'bg-white text-neutral-700'
                          }`}
                        >
                          {student.present && <Check className="h-3 w-3" aria-hidden="true" />}
                          {student.present ? 'Present' : 'Absent'}
                        </button>
                        <span className="truncate text-xs text-neutral-600">{student.note}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="rounded border-2 border-[#111111] bg-white px-2.5 py-1 font-mono-num text-base font-extrabold">
                      {student.points}
                    </span>
                    <button
                      type="button"
                      onClick={() => actions.awardPoints(student.id, 1, 'Quick +1')}
                      aria-label={`Award 1 Point to ${student.name}`}
                      style={{ backgroundColor: theme.primary, color: theme.onPrimary }}
                      className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-2 border-[#111111] font-mono-num text-base font-extrabold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      +1
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
