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
  Sparkles,
  Zap,
  RotateCcw,
} from 'lucide-react'
import { TOOLS, type PrototypeContext } from './data'
import { DoodleAvatar } from './DoodleAvatar'
import { ToolIcon } from './ToolIcon'

const TOKENS_A = [
  { name: '--surface-canvas', hex: '#F7F5EE', role: 'Warm paper backdrop', fg: '#111111', ratio: '17.4:1' },
  { name: '--surface-card', hex: '#FFFFFF', role: 'Card & control fill', fg: '#111111', ratio: '18.9:1' },
  { name: '--shell-rail', hex: '#111111', role: 'Gumroad sidebar & ink', fg: '#FFFFFF', ratio: '18.9:1' },
  { name: '--brand-primary', hex: '#FDC800', role: 'Primary CTA & active', fg: '#111111', ratio: '12.6:1' },
  { name: '--brand-secondary', hex: '#432DD7', role: 'Secondary & focus ring', fg: '#FFFFFF', ratio: '8.7:1' },
  { name: '--accent-pop', hex: '#FF90E8', role: 'Gumroad highlight badge', fg: '#111111', ratio: '9.8:1' },
  { name: '--state-success', hex: '#16A34A', role: 'Present / Nailed it', fg: '#FFFFFF', ratio: '4.6:1' },
  { name: '--state-danger', hex: '#DC2626', role: 'Reset / destructive', fg: '#FFFFFF', ratio: '4.8:1' },
]

// Variant A — "Studio Gumroad"
// Fixed jet-black left sidebar (#111111) + warm paper canvas (#F7F5EE) + crisp 2px ink outlines
// + restrained 4px hard shadows + Space Grotesk editorial hierarchy.
export function VariantA(ctx: PrototypeContext) {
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

  const [newStudentName, setNewStudentName] = useState('')
  const activeToolDef = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]
  const presentCount = activeClass.students.filter((s) => s.present).length
  const filteredStudents = activeClass.students.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )

  const handleAdd = (e: FormEvent) => {
    e.preventDefault()
    actions.addStudent(newStudentName)
    if (newStudentName.trim()) setNewStudentName('')
  }

  return (
    <div className="font-space flex min-h-screen bg-[#F7F5EE] text-[#111111] pb-24">
      {/* Gumroad-inspired Jet-Black Left Sidebar */}
      <aside
        aria-label="Zingified sidebar"
        className="flex w-64 shrink-0 flex-col border-r-2 border-[#111111] bg-[#111111] text-white"
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FDC800] text-[#111111] shadow-[2px_2px_0_#FFFFFF]">
              <Zap className="h-5 w-5 fill-current" aria-hidden="true" />
            </span>
            <span className="text-2xl font-bold tracking-tight">Zingified</span>
          </div>
          <span className="rounded border border-white/25 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[#FDC800]">
            A
          </span>
        </div>

        {/* Class Switcher */}
        <div className="border-b border-white/15 p-4">
          <label
            htmlFor="variant-a-class"
            className="mb-1.5 block text-xs font-bold tracking-widest text-neutral-400 uppercase"
          >
            Active Class
          </label>
          <div className="relative">
            <select
              id="variant-a-class"
              value={activeClass.id}
              onChange={(e) => actions.selectClass(e.target.value)}
              className="w-full appearance-none rounded-md border-2 border-white bg-[#1D1D1D] py-2.5 pr-9 pl-3 text-sm font-bold text-white transition hover:border-[#FDC800]"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#111111] text-white">
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#FDC800]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono-num text-xs text-neutral-300">
            {presentCount}/{activeClass.students.length} Students present
          </p>
        </div>

        {/* 6 Tools Nav */}
        <nav aria-label="Classroom Tools" className="flex-1 py-2">
          <ul className="divide-y divide-white/10">
            {TOOLS.map((tool) => {
              const isActive = tool.id === activeTool
              return (
                <li key={tool.id}>
                  <button
                    type="button"
                    onClick={() => actions.selectTool(tool.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center justify-between px-5 py-3.5 text-left text-[15px] font-bold transition ${
                      isActive
                        ? 'bg-[#FDC800] text-[#111111]'
                        : 'text-white hover:bg-white/10 hover:text-[#FF90E8]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <ToolIcon id={tool.id} className="h-5 w-5" />
                      <span>{tool.label}</span>
                    </span>
                    <kbd
                      className={`rounded border px-1.5 py-0.5 font-mono-num text-[11px] ${
                        isActive
                          ? 'border-[#111111] bg-white text-[#111111]'
                          : 'border-white/25 text-neutral-400'
                      }`}
                    >
                      {tool.shortcut}
                    </kbd>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Bottom Sound / Mute Rail */}
        <div className="border-t border-white/15 p-4">
          <button
            type="button"
            onClick={actions.toggleMute}
            aria-pressed={muted}
            className={`tactile-press flex w-full items-center justify-between rounded-md border-2 px-3.5 py-2.5 text-sm font-bold ${
              muted
                ? 'border-neutral-500 bg-[#1D1D1D] text-neutral-300'
                : 'border-[#FDC800] bg-[#1D1D1D] text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              {muted ? (
                <VolumeX className="h-5 w-5 text-red-400" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 text-[#FDC800]" aria-hidden="true" />
              )}
              <span>{muted ? 'Sound Muted' : 'Sound On'}</span>
            </span>
            <kbd className="rounded border border-white/25 px-1.5 py-0.5 font-mono-num text-[11px] text-neutral-400">
              M
            </kbd>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Crisp Editorial Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] bg-[#F7F5EE] px-8 py-5">
          <div>
            <p className="text-xs font-bold tracking-widest text-neutral-600 uppercase">
              Variant A · Studio Gumroad · {activeClass.name}
            </p>
            <h1 className="mt-0.5 text-3xl font-bold tracking-tight">
              {activeToolDef.label} — Design System Kitchen Sink
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {hideLeaderboard && (
              <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#FF90E8] px-3 py-1.5 text-xs font-bold">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Leaderboard hidden
              </span>
            )}
            <div
              role="status"
              aria-live="polite"
              className="rounded-md border-2 border-[#111111] bg-white px-3.5 py-2 font-mono-num text-xs font-bold shadow-[3px_3px_0_#111111]"
            >
              STATE: {lastEvent}
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-8 py-8">
          {/* 1. Stage Spotlight + Live Name Picker / Timer Specimen */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-7">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] bg-[#FF90E8] px-2.5 py-1 text-xs font-bold uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Back-Row Stage Card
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
                  initial={reducedMotion ? false : { scale: 0.9, rotate: -3 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="overflow-hidden rounded-full border-[3px] border-[#111111] bg-[#FDC800] shadow-[4px_4px_0_#111111]"
                >
                  <DoodleAvatar avatar={pickedStudent.avatar} size={88} bg="#FFFDF7" />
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

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => actions.awardPoints(pickedStudent.id, 2, 'Nailed it')}
                  className="tactile-press rounded-md border-2 border-[#111111] bg-[#FDC800] px-5 py-3 text-base font-bold shadow-[4px_4px_0_#111111] hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Nailed it +2
                </button>
                <button
                  type="button"
                  onClick={() => actions.awardPoints(pickedStudent.id, 1, 'Good try')}
                  className="tactile-press rounded-md border-2 border-[#111111] bg-[#432DD7] px-5 py-3 text-base font-bold text-white shadow-[4px_4px_0_#111111] hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none"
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

            {/* Timer Specimen Card */}
            <div className="flex flex-col justify-between rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-neutral-600 uppercase">
                  Timer Specimen (Tabular Mono)
                </span>
                <span className="rounded border-2 border-[#111111] bg-[#16A34A] px-2 py-0.5 text-xs font-bold text-white">
                  READY
                </span>
              </div>
              <div className="my-4 flex items-center justify-center gap-3">
                {['05', '00'].map((unit, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-5 py-3 font-mono-num text-5xl font-extrabold shadow-[3px_3px_0_#111111]">
                      {unit}
                    </div>
                    {idx === 0 && (
                      <span className="font-mono-num text-4xl font-extrabold text-[#DC2626]">
                        :
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-sm font-medium text-neutral-700">
                2px solid `#111111` borders + 4px hard offset shadow + 6px crisp corners keep the projector stage sharp without visual clutter.
              </p>
            </div>
          </section>

          {/* 2. Color Tokens + Type Scale */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Tokens */}
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-6">
              <h2 className="text-xl font-bold">Color Tokens</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Semantic palette calibrated for bright classrooms (≥4.5:1 AA).
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {TOKENS_A.map((t) => (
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

            {/* Type Scale + Borders/Shadows */}
            <div className="flex flex-col gap-6 lg:col-span-6">
              <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111]">
                <h2 className="text-xl font-bold">Type Scale (Space Grotesk + JetBrains Mono)</h2>
                <div className="mt-4 divide-y divide-neutral-200">
                  <div className="flex items-baseline justify-between py-2">
                    <span className="text-5xl leading-none font-bold tracking-tight">Stage Hero</span>
                    <span className="font-mono-num text-xs text-neutral-600">48–64px / 700</span>
                  </div>
                  <div className="flex items-baseline justify-between py-2">
                    <span className="text-3xl font-bold tracking-tight">Tool Heading</span>
                    <span className="font-mono-num text-xs text-neutral-600">30–36px / 700</span>
                  </div>
                  <div className="flex items-baseline justify-between py-2">
                    <span className="text-xl font-bold">Card & Student Title</span>
                    <span className="font-mono-num text-xs text-neutral-600">20–24px / 700</span>
                  </div>
                  <div className="flex items-baseline justify-between py-2">
                    <span className="text-base font-medium">Teacher Body Copy (16–18px)</span>
                    <span className="font-mono-num text-xs text-neutral-600">16–18px / 500</span>
                  </div>
                  <div className="flex items-baseline justify-between py-2">
                    <span className="font-mono-num text-sm font-bold tracking-wider uppercase">
                      CHIP / SHORTCUT LABEL
                    </span>
                    <span className="font-mono-num text-xs text-neutral-600">13–14px / 700</span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111]">
                <h2 className="text-xl font-bold">Borders & Hard Shadows</h2>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] p-3 text-center">
                    <p className="font-mono-num text-xs font-bold">2px / Flat</p>
                    <p className="text-xs text-neutral-600">Inset / Chip</p>
                  </div>
                  <div className="rounded-md border-2 border-[#111111] bg-white p-3 text-center shadow-[4px_4px_0_#111111]">
                    <p className="font-mono-num text-xs font-bold">2px / 4px</p>
                    <p className="text-xs text-neutral-600">Card & CTA</p>
                  </div>
                  <div className="rounded-md border-[3px] border-[#111111] bg-[#FDC800] p-3 text-center shadow-[6px_6px_0_#111111]">
                    <p className="font-mono-num text-xs font-bold">3px / 6px</p>
                    <p className="text-xs text-[#111111]">Hero Stage</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Buttons, Inputs & Toggles */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Buttons */}
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-5">
              <h2 className="text-xl font-bold">Buttons</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Press down into their shadow on click (≥44px target height).
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={actions.pickRandomStudent}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#FDC800] px-4 py-2 text-sm font-bold shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Primary CTA
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('groups')}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#432DD7] px-4 py-2 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-1 active:translate-y-1 active:shadow-none"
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

            {/* Inputs & Toggles */}
            <div className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111] lg:col-span-7">
              <h2 className="text-xl font-bold">Inputs & Toggles</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="va-search" className="mb-1.5 block text-sm font-bold">
                    Filter Roster
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                      aria-hidden="true"
                    />
                    <input
                      id="va-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => actions.setSearchQuery(e.target.value)}
                      placeholder="e.g. Maya"
                      className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-medium placeholder:text-neutral-500"
                    />
                  </div>
                </div>

                <form onSubmit={handleAdd}>
                  <label htmlFor="va-add" className="mb-1.5 block text-sm font-bold">
                    Add Student to Roster
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="va-add"
                      type="text"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      aria-invalid={Boolean(inputError)}
                      aria-describedby={inputError ? 'va-add-err' : undefined}
                      placeholder="Student name"
                      className={`min-h-11 min-w-0 flex-1 rounded-md border-2 bg-[#F7F5EE] px-3 py-2 text-sm font-medium placeholder:text-neutral-500 ${
                        inputError ? 'border-[#DC2626]' : 'border-[#111111]'
                      }`}
                    />
                    <button
                      type="submit"
                      aria-label="Add Student"
                      className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FDC800] shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                  {inputError && (
                    <p id="va-add-err" className="mt-1 text-xs font-bold text-[#DC2626]">
                      {inputError}
                    </p>
                  )}
                </form>
              </div>

              {/* Accessible Switch Toggles */}
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    id: 'va-toggle-sound',
                    label: 'Sound Effects',
                    checked: !muted,
                    onChange: actions.toggleMute,
                  },
                  {
                    id: 'va-toggle-lb',
                    label: 'Hide Leaderboard',
                    checked: hideLeaderboard,
                    onChange: actions.toggleHideLeaderboard,
                  },
                  {
                    id: 'va-toggle-motion',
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
                      <span className="h-7 w-12 rounded-full border-2 border-[#111111] bg-white transition peer-checked:bg-[#111111] peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#432DD7]" />
                      <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-[#111111] bg-[#FDC800] transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Student Avatar Cards — Horizontal Roster Rows */}
          <section className="rounded-lg border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold">Student Avatar Cards (Horizontal Roster Rows)</h2>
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
                      <DoodleAvatar avatar={student.avatar} size={52} />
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
                      className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FDC800] font-mono-num text-base font-extrabold shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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
