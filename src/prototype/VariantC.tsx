import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  Volume2,
  VolumeX,
  Plus,
  Search,
  ChevronDown,
  EyeOff,
  PanelLeftOpen,
  PanelLeftClose,
  RotateCcw,
  Zap,
} from 'lucide-react'
import { TOOLS, type PrototypeContext } from './data'
import { DoodleAvatar } from './DoodleAvatar'
import { ToolIcon } from './ToolIcon'

const TOKENS_C = [
  { name: '--canvas-white', hex: '#FFFFFF', role: 'Stark max-luma canvas', fg: '#000000', ratio: '21.0:1' },
  { name: '--ink-black', hex: '#000000', role: '3px grid & inverted key', fg: '#FFFFFF', ratio: '21.0:1' },
  { name: '--arcade-yellow', hex: '#FFE500', role: 'Top rail & primary CTA', fg: '#000000', ratio: '16.1:1' },
  { name: '--signal-blue', hex: '#1D63FF', role: 'Secondary & focus block', fg: '#FFFFFF', ratio: '4.9:1' },
  { name: '--arcade-green', hex: '#15803D', role: 'Present & success block', fg: '#FFFFFF', ratio: '5.1:1' },
  { name: '--arcade-crimson', hex: '#BE123C', role: 'Reset / warning block', fg: '#FFFFFF', ratio: '6.6:1' },
]

// Variant C — "Arcade Stage"
// Inspired by design reference 3: Stark pure white (#FFFFFF) + canary yellow (#FFE500)
// + pure black (#000000) inverted active keys, slim collapsible icon rail, zero-gap 3px grid matrix,
// and maximum projector contrast for washed-out classroom screens.
export function VariantC(ctx: PrototypeContext) {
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
    <div className="font-inter flex min-h-screen bg-white text-black pb-24">
      {/* Slim Collapsible Tactile Icon-Key Left Rail (Ref 3 inverted black/yellow keys!) */}
      <aside
        aria-label="Tool dock"
        className={`flex shrink-0 flex-col border-r-[3px] border-black bg-white transition-[width] duration-150 ${
          railExpanded ? 'w-56' : 'w-[84px]'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between border-b-[3px] border-black bg-black px-4 text-[#FFE500]">
          <span className="flex items-center gap-2 font-space text-xl font-extrabold tracking-tight uppercase">
            <Zap className="h-6 w-6 fill-current" aria-hidden="true" />
            {railExpanded && <span>ZING</span>}
          </span>
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label={railExpanded ? 'Collapse Tool dock' : 'Expand Tool dock'}
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#FFE500] text-[#FFE500] hover:bg-[#FFE500] hover:text-black"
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
                className={`tactile-press flex min-h-13 items-center gap-3 rounded-lg border-[3px] border-black px-3 font-space text-sm font-bold uppercase ${
                  isActive
                    ? 'bg-black text-[#FFE500] shadow-[3px_3px_0_#FFE500]'
                    : 'bg-white text-black shadow-[3px_3px_0_#000000] hover:bg-[#FFE500] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'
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

        <div className="border-t-[3px] border-black p-3">
          <button
            type="button"
            onClick={actions.toggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className={`tactile-press flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[3px] border-black font-space text-xs font-extrabold uppercase ${
              muted ? 'bg-[#BE123C] text-white' : 'bg-[#FFE500] text-black shadow-[3px_3px_0_#000000]'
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

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bold Canary Yellow Top Utility Header */}
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-4 border-b-[3px] border-black bg-[#FFE500] px-6 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="font-space text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              {activeToolDef.label}
            </h1>

            <div className="relative">
              <label htmlFor="vc-class" className="sr-only">
                Active Class
              </label>
              <select
                id="vc-class"
                value={activeClass.id}
                onChange={(e) => actions.selectClass(e.target.value)}
                className="min-h-11 appearance-none rounded-md border-[3px] border-black bg-white py-1.5 pr-9 pl-3.5 text-sm font-extrabold shadow-[3px_3px_0_#000000]"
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

            <span className="rounded-md border-[3px] border-black bg-black px-3 py-1.5 font-mono-num text-xs font-extrabold text-[#FFE500]">
              {presentCount}/{activeClass.students.length} PRESENT
            </span>
          </div>

          <div className="flex items-center gap-3">
            {hideLeaderboard && (
              <span className="inline-flex items-center gap-1.5 rounded-md border-[3px] border-black bg-white px-3 py-1.5 text-xs font-extrabold uppercase">
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                LB Hidden
              </span>
            )}
            <div
              role="status"
              aria-live="polite"
              className="rounded-md border-[3px] border-black bg-white px-3.5 py-1.5 font-mono-num text-xs font-extrabold"
            >
              {lastEvent}
            </div>
          </div>
        </header>

        {/* Zero-Gap Architectural Brutalist Matrix */}
        <main className="grid flex-1 grid-cols-1 divide-y-[3px] divide-black lg:grid-cols-12 lg:divide-y-0">
          {/* Row 1 Left: Oversized Back-Row Stage Spotlight */}
          <section className="flex flex-col justify-between border-b-[3px] border-black p-7 lg:col-span-8 lg:border-r-[3px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="bg-black px-2.5 py-1 font-mono-num text-xs font-extrabold tracking-widest text-[#FFE500] uppercase">
                VARIANT C · ARCADE STAGE · 21:1 PROJECTOR CONTRAST
              </span>
              <span className="font-mono-num text-xs font-extrabold uppercase">
                KEYS: 1–6 TOOLS · M MUTE
              </span>
            </div>

            <div className="my-6 flex flex-wrap items-center gap-6">
              <motion.div
                key={pickedStudent.id}
                initial={reducedMotion ? false : { x: -10, opacity: 0.7 }}
                animate={{ x: 0, opacity: 1 }}
                className="overflow-hidden rounded-lg border-[3px] border-black bg-[#FFE500] shadow-[6px_6px_0_#000000]"
              >
                <DoodleAvatar avatar={pickedStudent.avatar} size={104} bg="#FFFFFF" />
              </motion.div>
              <div className="min-w-0 flex-1">
                <p className="font-mono-num text-xs font-extrabold tracking-widest uppercase">
                  SPOTLIGHT STUDENT
                </p>
                <p className="font-space mt-1 text-5xl leading-none font-extrabold tracking-tight uppercase sm:text-6xl">
                  {pickedStudent.name}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="border-2 border-black bg-[#FFE500] px-2.5 py-0.5 font-mono-num text-sm font-extrabold">
                    {pickedStudent.points} POINTS
                  </span>
                  <span className="border-2 border-black bg-white px-2.5 py-0.5 text-sm font-bold">
                    {pickedStudent.note}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => actions.awardPoints(pickedStudent.id, 2, 'Nailed it')}
                className="tactile-press min-h-14 rounded-md border-[3px] border-black bg-[#FFE500] px-4 font-space text-lg font-extrabold uppercase shadow-[4px_4px_0_#000000] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Nailed It +2
              </button>
              <button
                type="button"
                onClick={() => actions.awardPoints(pickedStudent.id, 1, 'Good try')}
                className="tactile-press min-h-14 rounded-md border-[3px] border-black bg-[#1D63FF] px-4 font-space text-lg font-extrabold text-white uppercase shadow-[4px_4px_0_#000000] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Good Try +1
              </button>
              <button
                type="button"
                onClick={actions.pickRandomStudent}
                className="tactile-press min-h-14 rounded-md border-[3px] border-black bg-white px-4 font-space text-lg font-extrabold uppercase shadow-[4px_4px_0_#000000] hover:bg-neutral-100 active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                Skip →
              </button>
            </div>
          </section>

          {/* Row 1 Right: Geometric Color-Block Telemetry & Timer (Ref 3 cards!) */}
          <section className="flex flex-col justify-between border-b-[3px] border-black bg-[#F3F3F1] p-6 lg:col-span-4">
            <h2 className="font-space text-sm font-extrabold tracking-widest uppercase">
              Timer & Color-Block Cards
            </h2>

            <div className="my-4 grid grid-cols-2 gap-3">
              <div className="relative overflow-hidden rounded-lg border-[3px] border-black bg-white p-4 shadow-[4px_4px_0_#000000]">
                <span aria-hidden="true" className="absolute top-0 right-0 h-6 w-6 border-b-2 border-l-2 border-black bg-[#1D63FF]" />
                <p className="text-xs font-extrabold uppercase">Timer</p>
                <p className="font-mono-num mt-2 text-3xl font-extrabold">05:00</p>
              </div>
              <div className="relative overflow-hidden rounded-lg border-[3px] border-black bg-white p-4 shadow-[4px_4px_0_#000000]">
                <span aria-hidden="true" className="absolute top-0 right-0 h-6 w-6 border-b-2 border-l-2 border-black bg-[#15803D]" />
                <p className="text-xs font-extrabold uppercase">Total Pts</p>
                <p className="font-mono-num mt-2 text-3xl font-extrabold">
                  {activeClass.students.reduce((acc, s) => acc + s.points, 0)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border-[3px] border-black bg-black p-3.5 text-white">
              <p className="font-mono-num text-xs font-bold text-[#FFE500]">
                HARD GRID RULE
              </p>
              <p className="mt-1 text-xs font-medium">
                Zero soft shadows, zero gray-on-gray, 3px pure black rules engineered for bright classrooms & washed-out projectors.
              </p>
            </div>
          </section>

          {/* Row 2 Left: Color Tokens + Type Scale */}
          <section className="border-b-[3px] border-black p-6 lg:col-span-6 lg:border-r-[3px]">
            <h2 className="font-space text-lg font-extrabold uppercase">
              Color Tokens & Type Scale
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TOKENS_C.map((t) => (
                <div key={t.name} className="rounded-md border-[2.5px] border-black bg-white p-2">
                  <div
                    className="flex h-10 items-center justify-between rounded border-2 border-black px-2 font-mono-num text-[11px] font-extrabold"
                    style={{ backgroundColor: t.hex, color: t.fg }}
                  >
                    <span>{t.hex}</span>
                    <span>{t.ratio}</span>
                  </div>
                  <p className="mt-1.5 truncate font-mono-num text-[11px] font-extrabold">{t.name}</p>
                  <p className="truncate text-[11px] font-semibold text-neutral-700">{t.role}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 divide-y-2 divide-black border-t-[3px] border-black">
              <div className="flex items-baseline justify-between py-2">
                <span className="font-space text-4xl leading-none font-extrabold uppercase">STAGE 64PX</span>
                <span className="font-mono-num text-xs font-extrabold">POSTER DISPLAY</span>
              </div>
              <div className="flex items-baseline justify-between py-2">
                <span className="font-space text-2xl font-extrabold uppercase">SECTION 28PX</span>
                <span className="font-mono-num text-xs font-extrabold">TOOL HEADER</span>
              </div>
              <div className="flex items-baseline justify-between py-2">
                <span className="text-base font-bold">Teacher Controls & Body (16–18px Inter)</span>
                <span className="font-mono-num text-xs font-extrabold">BODY / UI</span>
              </div>
            </div>
          </section>

          {/* Row 2 Right: Controls, Inputs & Ref-3 Black Pill Toggles */}
          <section className="border-b-[3px] border-black p-6 lg:col-span-6">
            <h2 className="font-space text-lg font-extrabold uppercase">
              Buttons, Inputs & Toggles
            </h2>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={actions.pickRandomStudent}
                className="tactile-press min-h-11 rounded-md border-[3px] border-black bg-[#FFE500] px-4 text-sm font-extrabold uppercase shadow-[3px_3px_0_#000000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Primary
              </button>
              <button
                type="button"
                onClick={() => actions.selectTool('groups')}
                className="tactile-press min-h-11 rounded-md border-[3px] border-black bg-black px-4 text-sm font-extrabold text-[#FFE500] uppercase shadow-[3px_3px_0_#FFE500]"
              >
                Inverted Key
              </button>
              <button
                type="button"
                onClick={() => actions.selectTool('leaderboard')}
                className="tactile-press min-h-11 rounded-md border-[3px] border-black bg-[#BE123C] px-4 text-sm font-extrabold text-white uppercase shadow-[3px_3px_0_#000000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Danger
                </span>
              </button>
              <button
                type="button"
                disabled
                className="min-h-11 rounded-md border-[3px] border-neutral-400 bg-neutral-100 px-4 text-sm font-extrabold text-neutral-500 uppercase"
              >
                Disabled
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="vc-search" className="mb-1 block font-mono-num text-xs font-extrabold uppercase">
                  Filter Roster
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="vc-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => actions.setSearchQuery(e.target.value)}
                    placeholder="Type name..."
                    className="min-h-11 w-full rounded-md border-[3px] border-black bg-white py-2 pr-3 pl-9 text-sm font-bold"
                  />
                </div>
              </div>

              <form onSubmit={handleAdd}>
                <label htmlFor="vc-add" className="mb-1 block font-mono-num text-xs font-extrabold uppercase">
                  Add Student
                </label>
                <div className="flex gap-2">
                  <input
                    id="vc-add"
                    type="text"
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    aria-invalid={Boolean(inputError)}
                    aria-describedby={inputError ? 'vc-add-err' : undefined}
                    placeholder="Student name"
                    className={`min-h-11 min-w-0 flex-1 rounded-md border-[3px] bg-white px-3 py-2 text-sm font-bold ${
                      inputError ? 'border-[#BE123C]' : 'border-black'
                    }`}
                  />
                  <button
                    type="submit"
                    aria-label="Add Student"
                    className="tactile-press flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[3px] border-black bg-[#FFE500] shadow-[3px_3px_0_#000000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                {inputError && (
                  <p id="vc-add-err" className="mt-1 text-xs font-extrabold text-[#BE123C]">
                    {inputError}
                  </p>
                )}
              </form>
            </div>

            {/* Ref-3 Crisp Black Pill Switches */}
            <div className="mt-4 divide-y-2 divide-black rounded-md border-[3px] border-black">
              {[
                { id: 'vc-sound', label: 'Sound Effects (M)', checked: !muted, onChange: actions.toggleMute },
                { id: 'vc-lb', label: 'Hide Leaderboard from Projector', checked: hideLeaderboard, onChange: actions.toggleHideLeaderboard },
                { id: 'vc-motion', label: 'Reduce Motion Mode', checked: reducedMotion, onChange: actions.toggleReducedMotion },
              ].map((t) => (
                <label
                  key={t.id}
                  htmlFor={t.id}
                  className="flex min-h-12 cursor-pointer items-center justify-between px-3.5 text-sm font-bold hover:bg-[#F3F3F1]"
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
                    <span className="h-6.5 w-12 rounded-full border-2 border-black bg-white transition peer-checked:bg-black peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1D63FF]" />
                    <span className="pointer-events-none absolute left-1 h-4.5 w-4.5 rounded-full border-2 border-black bg-black transition-transform peer-checked:translate-x-5.5 peer-checked:border-[#FFE500] peer-checked:bg-[#FFE500]" />
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Row 3 Full Width: Student Avatar Cards — Split-Block Scoreboard Strips */}
          <section className="p-6 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-space text-lg font-extrabold uppercase">
                Student Avatar Cards (Split-Block Scoreboard Strips)
              </h2>
              <span className="font-mono-num text-xs font-extrabold uppercase">
                {filteredStudents.length} / {activeClass.students.length} SHOWN
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className={`flex overflow-hidden rounded-lg border-[3px] border-black transition ${
                    student.present
                      ? 'bg-white shadow-[4px_4px_0_#000000]'
                      : 'border-dashed bg-[#F3F3F1] opacity-65'
                  }`}
                >
                  {/* Solid Color-Blocked Points Column */}
                  <div
                    className={`flex w-20 shrink-0 flex-col items-center justify-center border-r-[3px] border-black ${
                      student.present ? 'bg-[#FFE500]' : 'bg-neutral-300'
                    }`}
                  >
                    <span className="font-mono-num text-2xl leading-none font-extrabold">
                      {student.points}
                    </span>
                    <span className="mt-1 font-mono-num text-[10px] font-extrabold uppercase">
                      PTS
                    </span>
                  </div>

                  {/* Avatar + Name */}
                  <div className="flex min-w-0 flex-1 items-center gap-3 p-3">
                    <div className="shrink-0 overflow-hidden rounded-md border-2 border-black bg-white">
                      <DoodleAvatar avatar={student.avatar} size={48} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-space text-lg leading-tight font-extrabold uppercase">
                        {student.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => actions.togglePresent(student.id)}
                        aria-pressed={student.present}
                        className={`mt-1 rounded border-2 border-black px-2 py-0.5 font-mono-num text-[11px] font-extrabold uppercase ${
                          student.present
                            ? 'bg-[#15803D] text-white'
                            : 'bg-white text-black'
                        }`}
                      >
                        {student.present ? 'IN CLASS' : 'ABSENT'}
                      </button>
                    </div>
                  </div>

                  {/* Right +1 Action Block */}
                  <button
                    type="button"
                    onClick={() => actions.awardPoints(student.id, 1, 'Quick +1')}
                    aria-label={`Award 1 Point to ${student.name}`}
                    className="tactile-press flex w-16 shrink-0 items-center justify-center border-l-[3px] border-black bg-black font-mono-num text-lg font-extrabold text-[#FFE500] hover:bg-[#1D63FF] hover:text-white"
                  >
                    +1
                  </button>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
