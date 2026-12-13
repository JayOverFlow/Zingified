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
  Star,
  Sparkles,
  RotateCcw,
} from 'lucide-react'
import { TOOLS, type PrototypeContext } from './data'
import { DoodleAvatar } from './DoodleAvatar'
import { ToolIcon } from './ToolIcon'

const TOKENS_B = [
  { name: '--desk-backdrop', hex: '#FFD026', role: 'Polka-dot mustard desk', fg: '#141414', ratio: '13.1:1' },
  { name: '--board-cream', hex: '#FFFBF2', role: 'Floating cream panels', fg: '#141414', ratio: '18.2:1' },
  { name: '--ink-black', hex: '#141414', role: '3px outlines & text', fg: '#FFFFFF', ratio: '18.7:1' },
  { name: '--cta-yellow', hex: '#FFE135', role: 'Chunky primary button', fg: '#141414', ratio: '15.0:1' },
  { name: '--accent-sky', hex: '#7DD3E8', role: 'Secondary & point chip', fg: '#141414', ratio: '11.4:1' },
  { name: '--accent-lime', hex: '#D9F95B', role: 'Banner & highlight tag', fg: '#141414', ratio: '15.9:1' },
  { name: '--accent-coral', hex: '#F25C54', role: 'Timer colon / alert', fg: '#141414', ratio: '5.5:1' },
  { name: '--state-success', hex: '#15803D', role: 'Present check state', fg: '#FFFFFF', ratio: '5.1:1' },
]

// Variant B — "Zine Desk"
// NO left sidebar! Top floating command pill with yellow highlighter active swash,
// full-bleed polka-dot mustard backdrop (#FFD026), rounded warm cream bento boards (#FFFBF2),
// 3px outlines, deep 6px hard shadows, and Fredoka + Plus Jakarta Sans typography.
export function VariantB(ctx: PrototypeContext) {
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
    <div className="font-jakarta bg-polka-mustard min-h-screen px-4 pt-5 pb-28 text-[#141414] sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        {/* Top Floating App Shell Bar (No Left Sidebar — 100% Stage Width) */}
        <header className="rounded-[22px] border-[3px] border-[#141414] bg-[#FFFBF2] px-4 py-3 shadow-[6px_6px_0_#141414]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand + Class Switcher Pill */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#141414] bg-[#FFE135] shadow-[2px_2px_0_#141414]">
                  <Star className="h-5 w-5 fill-[#141414] text-[#141414]" aria-hidden="true" />
                </span>
                <span className="font-fredoka text-2xl font-bold tracking-tight">
                  Zingified
                </span>
              </div>

              <div className="relative">
                <label htmlFor="vb-class" className="sr-only">
                  Switch active Class
                </label>
                <select
                  id="vb-class"
                  value={activeClass.id}
                  onChange={(e) => actions.selectClass(e.target.value)}
                  className="min-h-10 appearance-none rounded-full border-2 border-[#141414] bg-[#D9F95B] py-1.5 pr-9 pl-4 text-sm font-extrabold shadow-[2px_2px_0_#141414]"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 6 Tools with Highlighter-Swash Active Indicator */}
            <nav aria-label="Classroom Tools" className="flex flex-wrap items-center gap-1">
              {TOOLS.map((tool) => {
                const isActive = tool.id === activeTool
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => actions.selectTool(tool.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className="relative flex min-h-10 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition hover:bg-black/5"
                  >
                    {isActive && (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'vb-highlighter'}
                        aria-hidden="true"
                        className="absolute inset-x-1 bottom-1 top-2 -z-0 -rotate-1 rounded-full bg-[#FFE135]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <ToolIcon id={tool.id} className="h-4 w-4" />
                      <span>{tool.shortLabel}</span>
                    </span>
                  </button>
                )
              })}
            </nav>

            {/* Mute Button + Attendance Chip */}
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border-2 border-[#141414] bg-[#7DD3E8] px-3 py-1 font-mono-num text-xs font-extrabold xl:inline-flex">
                {presentCount}/{activeClass.students.length} HERE
              </span>
              <button
                type="button"
                onClick={actions.toggleMute}
                aria-pressed={muted}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                className={`tactile-press flex h-11 items-center gap-2 rounded-full border-2 border-[#141414] px-3.5 text-sm font-extrabold shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                  muted ? 'bg-[#F25C54] text-white' : 'bg-[#FFE135] text-[#141414]'
                }`}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Sub-banner: Active Tool + Live State Surface */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#141414] bg-[#FFFBF2] px-6 py-4 shadow-[5px_5px_0_#141414]">
          <div>
            <p className="text-xs font-extrabold tracking-widest text-neutral-600 uppercase">
              Variant B · Zine Desk (Top Dock, Full-Width Stage)
            </p>
            <h1 className="font-fredoka text-3xl font-bold tracking-tight sm:text-4xl">
              {activeToolDef.label} — Kitchen Sink
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {hideLeaderboard && (
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141414] bg-[#F25C54] px-3 py-1 text-xs font-extrabold text-white">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Leaderboard hidden
              </span>
            )}
            <div
              role="status"
              aria-live="polite"
              className="rounded-full border-2 border-[#141414] bg-[#D9F95B] px-4 py-1.5 font-mono-num text-xs font-extrabold"
            >
              LIVE: {lastEvent}
            </div>
          </div>
        </div>

        {/* Main Bento Grid */}
        <main className="grid gap-6 lg:grid-cols-12">
          {/* Hero Spotlight Board (Reference 1 center screen vibe!) */}
          <section className="flex flex-col items-center justify-between rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] p-6 text-center shadow-[6px_6px_0_#141414] lg:col-span-5">
            <div className="flex w-full items-center justify-between">
              <span className="rounded-full border-2 border-[#141414] bg-[#D9F95B] px-3 py-1 text-xs font-extrabold">
                STUDENT SPOTLIGHT
              </span>
              <span className="font-mono-num text-xs font-extrabold text-neutral-600">
                BACK-ROW SCALE
              </span>
            </div>

            <div className="my-5 flex flex-col items-center">
              <motion.div
                key={pickedStudent.id}
                initial={reducedMotion ? false : { scale: 0.85, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                className="overflow-hidden rounded-full border-[3px] border-[#141414] bg-white shadow-[5px_5px_0_#141414]"
              >
                <DoodleAvatar avatar={pickedStudent.avatar} size={108} bg="#FFFBF2" />
              </motion.div>

              <p className="font-fredoka mt-4 text-5xl leading-tight font-bold">
                {pickedStudent.name}
              </p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-[#141414] bg-[#7DD3E8] px-3.5 py-1 font-mono-num text-sm font-extrabold">
                <Star className="h-4 w-4 fill-[#FFE135] text-[#141414]" aria-hidden="true" />
                {pickedStudent.points} Points
              </span>
            </div>

            <div className="flex w-full flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => actions.awardPoints(pickedStudent.id, 2, 'Nailed it')}
                className="tactile-press min-h-12 flex-1 rounded-xl border-[3px] border-[#141414] bg-[#FFE135] px-4 py-2.5 text-base font-extrabold shadow-[4px_4px_0_#141414] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Nailed it +2
              </button>
              <button
                type="button"
                onClick={() => actions.awardPoints(pickedStudent.id, 1, 'Good try')}
                className="tactile-press min-h-12 flex-1 rounded-xl border-[3px] border-[#141414] bg-[#7DD3E8] px-4 py-2.5 text-base font-extrabold shadow-[4px_4px_0_#141414] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Good try +1
              </button>
              <button
                type="button"
                onClick={actions.pickRandomStudent}
                className="tactile-press min-h-12 rounded-xl border-[3px] border-[#141414] bg-white px-4 py-2.5 text-base font-extrabold shadow-[4px_4px_0_#141414] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Skip
              </button>
            </div>
          </section>

          {/* Right Bento Column: Timer + Type Scale + Borders */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            {/* Timer & Borders Board (Reference 1 & 2 countdown boxes!) */}
            <section className="overflow-hidden rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] shadow-[6px_6px_0_#141414]">
              <div className="flex items-center justify-between border-b-[3px] border-[#141414] bg-[#D9F95B] px-5 py-2.5">
                <h2 className="font-fredoka text-lg font-bold">
                  Timer Boxes, Borders & Hard Shadows
                </h2>
                <span className="font-mono-num text-xs font-extrabold">3px / 18px radius / 6px shadow</span>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#141414] bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    {[
                      { val: '05', unit: 'Mins' },
                      { val: '00', unit: 'Secs' },
                    ].map((box, i) => (
                      <div key={box.unit} className="flex items-center gap-2.5">
                        <div className="text-center">
                          <div className="rounded-xl border-[2.5px] border-[#141414] bg-[#FFFBF2] px-4 py-2 font-mono-num text-4xl font-extrabold shadow-[3px_3px_0_#141414]">
                            {box.val}
                          </div>
                          <span className="mt-1 block text-xs font-extrabold text-[#F25C54]">
                            {box.unit}
                          </span>
                        </div>
                        {i === 0 && (
                          <span className="-mt-4 font-mono-num text-3xl font-extrabold text-[#F25C54]">
                            :
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-2.5">
                  <div className="rounded-xl border-2 border-[#141414] bg-white px-3.5 py-2 shadow-[2px_2px_0_#141414]">
                    <span className="font-mono-num text-xs font-extrabold">Depth 1 (2px):</span>{' '}
                    <span className="text-xs font-semibold">Chips & compact pills</span>
                  </div>
                  <div className="rounded-xl border-[3px] border-[#141414] bg-[#FFE135] px-3.5 py-2 shadow-[4px_4px_0_#141414]">
                    <span className="font-mono-num text-xs font-extrabold">Depth 2 (4px):</span>{' '}
                    <span className="text-xs font-semibold">Tactile buttons & sticker tiles</span>
                  </div>
                  <div className="rounded-xl border-[3px] border-[#141414] bg-[#7DD3E8] px-3.5 py-2 shadow-[6px_6px_0_#141414]">
                    <span className="font-mono-num text-xs font-extrabold">Depth 3 (6px):</span>{' '}
                    <span className="text-xs font-semibold">Floating cream zine boards</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Type Scale Board */}
            <section className="overflow-hidden rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] shadow-[6px_6px_0_#141414]">
              <div className="flex items-center justify-between border-b-[3px] border-[#141414] bg-[#7DD3E8] px-5 py-2.5">
                <h2 className="font-fredoka text-lg font-bold">
                  Type Scale (Fredoka Display + Plus Jakarta Sans)
                </h2>
                <span className="font-mono-num text-xs font-extrabold">PROJECTOR-FRIENDLY</span>
              </div>
              <div className="divide-y-2 divide-[#141414]/15 px-5 py-3">
                <div className="flex items-baseline justify-between py-2">
                  <span className="font-fredoka text-5xl leading-none font-bold">Hero Reveal</span>
                  <span className="font-mono-num text-xs font-bold">52–68px Fredoka 700</span>
                </div>
                <div className="flex items-baseline justify-between py-2">
                  <span className="font-fredoka text-3xl font-bold">Tool Board Header</span>
                  <span className="font-mono-num text-xs font-bold">30–36px Fredoka 700</span>
                </div>
                <div className="flex items-baseline justify-between py-2">
                  <span className="font-fredoka text-2xl font-semibold">Student Tile Name</span>
                  <span className="font-mono-num text-xs font-bold">22–24px Fredoka 600</span>
                </div>
                <div className="flex items-baseline justify-between py-2">
                  <span className="text-base font-semibold">Classroom Body & Controls (16–18px)</span>
                  <span className="font-mono-num text-xs font-bold">16–18px Jakarta 600</span>
                </div>
              </div>
            </section>
          </div>

          {/* Color Tokens Board */}
          <section className="overflow-hidden rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] shadow-[6px_6px_0_#141414] lg:col-span-6">
            <div className="flex items-center justify-between border-b-[3px] border-[#141414] bg-[#FFE135] px-5 py-2.5">
              <h2 className="font-fredoka text-lg font-bold">Color Tokens</h2>
              <span className="font-mono-num text-xs font-extrabold">WARM ZINE PALETTE</span>
            </div>
            <div className="grid grid-cols-2 gap-3 p-5">
              {TOKENS_B.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center gap-3 rounded-2xl border-2 border-[#141414] bg-white p-2.5 shadow-[2px_2px_0_#141414]"
                >
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#141414] font-mono-num text-[10px] font-extrabold"
                    style={{ backgroundColor: t.hex, color: t.fg }}
                  >
                    {t.ratio}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-mono-num text-xs font-extrabold">{t.name}</p>
                    <p className="font-mono-num text-[11px] text-neutral-600">{t.hex}</p>
                    <p className="truncate text-xs text-neutral-700">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Buttons, Inputs & Toggles Board */}
          <section className="overflow-hidden rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] shadow-[6px_6px_0_#141414] lg:col-span-6">
            <div className="flex items-center justify-between border-b-[3px] border-[#141414] bg-[#D9F95B] px-5 py-2.5">
              <h2 className="font-fredoka text-lg font-bold">Buttons, Inputs & Toggles</h2>
              <span className="font-mono-num text-xs font-extrabold">CHUNKY PILL CONTROLS</span>
            </div>
            <div className="flex flex-col gap-4 p-5">
              {/* Button Row */}
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={actions.pickRandomStudent}
                  className="tactile-press min-h-11 rounded-xl border-[2.5px] border-[#141414] bg-[#FFE135] px-4 py-2 text-sm font-extrabold shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Pick Student
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('groups')}
                  className="tactile-press min-h-11 rounded-xl border-[2.5px] border-[#141414] bg-[#7DD3E8] px-4 py-2 text-sm font-extrabold shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Make Teams
                </button>
                <button
                  type="button"
                  onClick={() => actions.selectTool('leaderboard')}
                  className="tactile-press min-h-11 rounded-xl border-[2.5px] border-[#141414] bg-[#F25C54] px-4 py-2 text-sm font-extrabold text-white shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset
                  </span>
                </button>
                <button
                  type="button"
                  disabled
                  className="min-h-11 rounded-xl border-2 border-neutral-400 bg-neutral-200 px-4 py-2 text-sm font-bold text-neutral-500"
                >
                  Disabled
                </button>
              </div>

              {/* Inputs */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="vb-search" className="mb-1 block text-xs font-extrabold uppercase">
                    Search Roster
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="vb-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => actions.setSearchQuery(e.target.value)}
                      placeholder="Find a Student..."
                      className="min-h-11 w-full rounded-full border-2 border-[#141414] bg-white py-2 pr-3 pl-9 text-sm font-semibold"
                    />
                  </div>
                </div>

                <form onSubmit={handleAdd}>
                  <label htmlFor="vb-add" className="mb-1 block text-xs font-extrabold uppercase">
                    Add Student
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="vb-add"
                      type="text"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      aria-invalid={Boolean(inputError)}
                      aria-describedby={inputError ? 'vb-add-err' : undefined}
                      placeholder="New Student name"
                      className={`min-h-11 min-w-0 flex-1 rounded-full border-2 bg-white px-4 py-2 text-sm font-semibold ${
                        inputError ? 'border-[#F25C54]' : 'border-[#141414]'
                      }`}
                    />
                    <button
                      type="submit"
                      aria-label="Add Student"
                      className="tactile-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#141414] bg-[#FFE135] shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                  {inputError && (
                    <p id="vb-add-err" className="mt-1 text-xs font-extrabold text-[#DC2626]">
                      {inputError}
                    </p>
                  )}
                </form>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-2.5">
                {[
                  { id: 'vb-sound', label: 'Sound On', checked: !muted, onChange: actions.toggleMute },
                  { id: 'vb-lb', label: 'Hide Leaderboard', checked: hideLeaderboard, onChange: actions.toggleHideLeaderboard },
                  { id: 'vb-motion', label: 'Reduce Motion', checked: reducedMotion, onChange: actions.toggleReducedMotion },
                ].map((t) => (
                  <label
                    key={t.id}
                    htmlFor={t.id}
                    className="flex min-h-11 flex-1 cursor-pointer items-center justify-between gap-2 rounded-full border-2 border-[#141414] bg-white px-3.5 py-1.5 text-xs font-extrabold"
                  >
                    <span>{t.label}</span>
                    <span className="relative inline-flex shrink-0 items-center">
                      <input
                        id={t.id}
                        type="checkbox"
                        role="switch"
                        checked={t.checked}
                        onChange={t.onChange}
                        className="peer sr-only"
                      />
                      <span className="h-6 w-11 rounded-full border-2 border-[#141414] bg-[#FFFBF2] transition peer-checked:bg-[#D9F95B] peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#432DD7]" />
                      <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-[#141414] transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Student Avatar Cards — Collectible Sticker Tiles */}
          <section className="overflow-hidden rounded-[24px] border-[3px] border-[#141414] bg-[#FFFBF2] shadow-[6px_6px_0_#141414] lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141414] bg-[#7DD3E8] px-6 py-3">
              <h2 className="font-fredoka text-xl font-bold">
                Student Avatar Cards (Collectible Sticker Tiles)
              </h2>
              <span className="font-mono-num text-xs font-extrabold">
                {filteredStudents.length} STUDENTS · TAP +1 OR ATTENDANCE
              </span>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              {filteredStudents.map((student) => (
                <article
                  key={student.id}
                  className={`flex flex-col items-center justify-between rounded-2xl border-[2.5px] border-[#141414] p-4 text-center transition ${
                    student.present
                      ? 'bg-white shadow-[4px_4px_0_#141414]'
                      : 'border-dashed bg-neutral-100 opacity-65'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="rounded-full border-2 border-[#141414] bg-[#D9F95B] px-2 py-0.5 font-mono-num text-xs font-extrabold">
                      {student.points} pt
                    </span>
                    <button
                      type="button"
                      onClick={() => actions.togglePresent(student.id)}
                      aria-pressed={student.present}
                      aria-label={`Mark ${student.name} ${student.present ? 'absent' : 'present'}`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#141414] ${
                        student.present ? 'bg-[#15803D] text-white' : 'bg-white text-neutral-500'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="my-3 overflow-hidden rounded-full border-[2.5px] border-[#141414] bg-[#FFFBF2]">
                    <DoodleAvatar avatar={student.avatar} size={68} bg="#FFFBF2" />
                  </div>

                  <p className="font-fredoka text-xl leading-tight font-bold">{student.name}</p>
                  <p className="mt-0.5 text-xs font-semibold text-neutral-600">
                    {student.present ? student.note : 'Absent'}
                  </p>

                  <button
                    type="button"
                    onClick={() => actions.awardPoints(student.id, 1, 'Quick +1')}
                    aria-label={`Award 1 Point to ${student.name}`}
                    className="tactile-press mt-3.5 min-h-10 w-full rounded-xl border-2 border-[#141414] bg-[#FFE135] font-mono-num text-sm font-extrabold shadow-[3px_3px_0_#141414] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    +1 Point
                  </button>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
