import { useEffect, useId, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Lock,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import {
  BUILT_IN_SCENES,
  ConfettiBurst,
  createStarterDraft,
  EMOJI_BANK,
  FormatBadge,
  FormatIcon,
  MysteryZoomCanvas,
} from './HookVisuals'
import {
  FORMAT_META_BY_ID,
  getHookStepCount,
  HOOK_FORMATS,
  SUBJECTS,
  type HookDraft,
  type HookFormat,
  type HookItem,
  type HooksContext,
  type HookSubject,
  type Student,
} from './hooksData'
import { NativeDialog } from './NativeDialog'
import { playHookSound } from './sound'

// Variant C: Game-Show Launcher + 20-Second Single-Screen Fast Composer + Dark TV Stage
// - Hub: 4 giant tactile Format Launchpads + compact spoiler-free "On Deck" queue
// - Authoring: Single-screen fast composer starting from "What are you teaching today?" (Lesson Title first)
// - Play: High-contrast Dark TV Game-Show Stage with Drumroll-to-Reveal & Winner Spotlight <dialog>
export function VariantC({ ctx }: { ctx: HooksContext }) {
  const { hooks, presentStudents, muted, hideTitles, actions } = ctx

  const [view, setView] = useState<'launcher' | 'composer' | 'stage'>('launcher')
  const [prepMode, setPrepMode] = useState(false)
  const [formatQueueFilter, setFormatQueueFilter] = useState<'all' | HookFormat>('all')

  // Fast Composer state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<HookDraft>(() =>
    createStarterDraft('clue-drop'),
  )
  const [composerError, setComposerError] = useState<string | null>(null)

  // Dark TV Stage state
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [stepIdx, setStepIdx] = useState(0)
  const [stagePhase, setStagePhase] = useState<
    'stepping' | 'lock-in' | 'drumroll' | 'revealed'
  >('stepping')
  const [burstKey, setBurstKey] = useState(0)
  const [wyrVotes, setWyrVotes] = useState<[number, number]>([0, 0])
  const [crossedTiles, setCrossedTiles] = useState<number[]>([])

  // Winner Spotlight <dialog> (matching Name Picker's approved pattern)
  const [awardDialogOpen, setAwardDialogOpen] = useState(false)
  const [pickedGuesser, setPickedGuesser] = useState<Student | null>(null)
  const [awardDoneMsg, setAwardDoneMsg] = useState<string | null>(null)
  const spotlightTitleId = useId()

  const playingHook = useMemo(
    () => hooks.find((h) => h.id === playingId) ?? null,
    [hooks, playingId],
  )

  const queueHooks = useMemo(
    () =>
      formatQueueFilter === 'all'
        ? hooks
        : hooks.filter((h) => h.format === formatQueueFilter),
    [hooks, formatQueueFilter],
  )

  const openComposer = (fmt: HookFormat, existing?: HookItem) => {
    if (existing) {
      setEditingId(existing.id)
      const { id: _id, createdAt: _c, timesPlayed: _t, ...rest } = existing
      setDraft(rest as HookDraft)
    } else {
      setEditingId(null)
      setDraft(createStarterDraft(fmt))
    }
    setComposerError(null)
    setView('composer')
    playHookSound('tap', muted)
  }

  const launchStage = (hook: HookItem) => {
    setPlayingId(hook.id)
    setStepIdx(0)
    setStagePhase('stepping')
    setWyrVotes([0, 0])
    setCrossedTiles([])
    setAwardDialogOpen(false)
    setPickedGuesser(null)
    setAwardDoneMsg(null)
    setView('stage')
    actions.markPlayed(hook.id)
    playHookSound('step', muted, 0)
  }

  const totalSteps = playingHook ? getHookStepCount(playingHook) : 1

  const triggerDrumrollReveal = () => {
    if (!playingHook || stagePhase === 'drumroll' || stagePhase === 'revealed') return
    setStepIdx(totalSteps - 1)
    setStagePhase('drumroll')
    playHookSound('drumroll', muted)
    window.setTimeout(() => {
      setStagePhase('revealed')
      setBurstKey((k) => k + 1)
      playHookSound('reveal', muted)
      actions.logEvent(`Game-Show Reveal: "${playingHook.lessonTitle}"`)
    }, 520)
  }

  const advanceGameShow = () => {
    if (!playingHook) return
    if (stagePhase === 'stepping') {
      if (stepIdx < totalSteps - 1) {
        const next = stepIdx + 1
        setStepIdx(next)
        playHookSound('step', muted, next)
      } else {
        setStagePhase('lock-in')
        playHookSound('guessBeat', muted)
      }
    } else if (stagePhase === 'lock-in') {
      triggerDrumrollReveal()
    }
  }

  useEffect(() => {
    if (view !== 'stage' || !playingHook || awardDialogOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setView('launcher')
      } else if (e.key === ' ' && stagePhase !== 'revealed') {
        e.preventDefault()
        advanceGameShow()
      } else if (e.key.toLowerCase() === 'r' && stagePhase !== 'revealed') {
        e.preventDefault()
        triggerDrumrollReveal()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const switchComposerFormat = (fmt: HookFormat) => {
    const starter = createStarterDraft(fmt)
    setDraft({
      ...starter,
      lessonTitle: draft.lessonTitle || starter.lessonTitle,
      subject: draft.subject,
      teaserLabel: draft.teaserLabel || starter.teaserLabel,
      revealSubtext: draft.revealSubtext || starter.revealSubtext,
    })
    setComposerError(null)
    playHookSound('tap', muted)
  }

  const saveComposer = (playImmediately: boolean) => {
    if (!draft.lessonTitle.trim()) {
      setComposerError('Start by entering the Secret Lesson Title.')
      return
    }
    if (
      draft.format === 'clue-drop' &&
      draft.clues.filter((c) => c.trim()).length < 2
    ) {
      setComposerError('Add at least 2 clues before saving.')
      return
    }
    if (draft.format === 'emoji-rebus' && draft.emojis.length < 2) {
      setComposerError('Select at least 2 emojis.')
      return
    }

    const cleaned =
      draft.format === 'clue-drop'
        ? { ...draft, clues: draft.clues.map((c) => c.trim()).filter(Boolean) }
        : draft

    let saved: HookItem
    if (editingId) {
      const prev = hooks.find((h) => h.id === editingId)
      saved = {
        ...(cleaned as HookItem),
        id: editingId,
        createdAt: prev?.createdAt ?? new Date().toISOString(),
        timesPlayed: prev?.timesPlayed ?? 0,
      }
      actions.updateHook(saved)
    } else {
      saved = actions.createHook({
        ...cleaned,
        teaserLabel:
          cleaned.teaserLabel.trim() ||
          `${FORMAT_META_BY_ID[cleaned.format].shortLabel} · ${cleaned.subject}`,
      })
    }

    playHookSound('save', muted)
    if (playImmediately) {
      launchStage(saved)
    } else {
      setView('launcher')
    }
  }

  const handleUpload = (file: File | undefined) => {
    if (!file || draft.format !== 'mystery-zoom') return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft({ ...draft, customImageDataUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  const showSecretInQueue = prepMode || !hideTitles

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant C — Game-Show Launchpads + 20-Second Fast Composer + Dark TV Reveal Stage"
      headerExtra={
        view === 'launcher' ? (
          <button
            type="button"
            onClick={() => setPrepMode((v) => !v)}
            aria-pressed={prepMode}
            className={`tactile-press flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold shadow-[3px_3px_0_#111111] ${
              prepMode
                ? 'bg-[#111111] text-[#60A5FA]'
                : 'bg-white text-[#111111]'
            }`}
          >
            {prepMode ? (
              <Unlock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{prepMode ? 'Prep Mode ON' : 'Classroom Safe'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setView('launcher')}
            className="tactile-press flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#111111] px-3.5 text-xs font-bold text-[#60A5FA]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Hooks Board
          </button>
        )
      }
    >
      {/* VIEW 1: GAME-SHOW LAUNCHPADS + COMPACT ON-DECK QUEUE */}
      {view === 'launcher' && (
        <div className="space-y-6">
          {/* 4 Giant Tactile Format Launchpads */}
          <section aria-label="Hook Format Launchpads">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold tracking-wider text-neutral-600 uppercase">
                Pick a Format to Play or Compose Fast
              </h2>
              <span className="font-mono-num text-xs font-bold text-neutral-500">
                4 formats · Teacher-wide
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {HOOK_FORMATS.map((fmt) => {
                const matching = hooks.filter((h) => h.format === fmt.id)
                const firstHook = matching[0]
                return (
                  <div
                    key={fmt.id}
                    className="flex flex-col justify-between rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-lg border-[3px] border-[#111111] text-white shadow-[3px_3px_0_#111111]"
                          style={{ backgroundColor: fmt.accentBg }}
                        >
                          <FormatIcon format={fmt.id} className="h-6 w-6" />
                        </span>
                        <span className="rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 py-0.5 font-mono-num text-xs font-extrabold">
                          {matching.length} ready
                        </span>
                      </div>

                      <h3 className="mt-3 text-xl font-extrabold">{fmt.label}</h3>
                      <p className="mt-1 text-xs font-medium text-neutral-600">
                        {fmt.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex gap-2">
                      {firstHook && (
                        <button
                          type="button"
                          onClick={() => launchStage(firstHook)}
                          className="tactile-press flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md border-[2px] border-[#111111] px-3 text-xs font-extrabold text-white shadow-[3px_3px_0_#111111]"
                          style={{ backgroundColor: fmt.accentBg }}
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          Play Next
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openComposer(fmt.id)}
                        className="tactile-press flex min-h-11 items-center justify-center gap-1 rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-xs font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Compose
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Compact On-Deck Queue (Spoiler-Free Rows) */}
          <section className="overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#111111] bg-[#111111] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-wide text-[#60A5FA] uppercase">
                  On Deck Queue
                </h2>
                <span className="rounded bg-white/15 px-2 py-0.5 font-mono-num text-xs">
                  {queueHooks.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setFormatQueueFilter('all')}
                  className={`rounded border px-2.5 py-1 text-xs font-bold uppercase ${
                    formatQueueFilter === 'all'
                      ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                      : 'border-white/25 bg-white/10 text-neutral-300'
                  }`}
                >
                  All
                </button>
                {HOOK_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormatQueueFilter(fmt.id)}
                    className={`rounded border px-2.5 py-1 text-xs font-bold uppercase ${
                      formatQueueFilter === fmt.id
                        ? 'border-white bg-white text-[#111111]'
                        : 'border-white/25 bg-white/10 text-neutral-300'
                    }`}
                  >
                    {fmt.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <ul className="divide-y-2 divide-[#111111]">
              {queueHooks.map((hook) => (
                <li
                  key={hook.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F5EE]"
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                    <FormatBadge format={hook.format} compact />
                    <span className="rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2 py-0.5 text-xs font-bold">
                      {hook.subject}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold">
                        {hook.teaserLabel}
                      </p>
                      <p className="font-mono-num text-xs text-neutral-600">
                        {showSecretInQueue
                          ? `Secret Lesson: ${hook.lessonTitle}`
                          : `Played ${hook.timesPlayed}× · Lesson title locked`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {prepMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => openComposer(hook.format, hook)}
                          aria-label={`Edit ${hook.teaserLabel}`}
                          className="flex h-10 w-10 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white hover:bg-[#EFF6FF]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            actions.deleteHook(hook.id)
                            playHookSound('tap', muted)
                          }}
                          aria-label={`Delete ${hook.teaserLabel}`}
                          className="flex h-10 w-10 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white text-[#DC2626] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => launchStage(hook)}
                      className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      PLAY
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* VIEW 2: 20-SECOND SINGLE-SCREEN FAST COMPOSER */}
      {view === 'composer' && (
        <div className="mx-auto w-full max-w-3xl rounded-xl border-[3px] border-[#111111] bg-white shadow-[6px_6px_0_#111111]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#111111] bg-[#111111] px-5 py-3.5 text-white">
            <h2 className="text-lg font-extrabold tracking-wide text-[#60A5FA] uppercase">
              {editingId ? 'Quick Edit Hook' : '20-Second Fast Composer'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setDraft(createStarterDraft(draft.format))
                playHookSound('tap', muted)
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded border-[2px] border-[#60A5FA] bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              Load Starter Template
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveComposer(true)
            }}
            className="space-y-5 p-5"
          >
            {composerError && (
              <div
                role="alert"
                className="rounded-md border-[2px] border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2 text-sm font-bold text-[#DC2626]"
              >
                {composerError}
              </div>
            )}

            {/* 1. Native Radio Pills for 4 Formats (Modern Web Guidance forms matrix) */}
            <fieldset>
              <legend className="mb-2 text-xs font-extrabold uppercase">
                1. Hook Format
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {HOOK_FORMATS.map((fmt) => {
                  const active = draft.format === fmt.id
                  return (
                    <label
                      key={fmt.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold ${
                        active
                          ? 'text-white shadow-[3px_3px_0_#111111]'
                          : 'bg-[#F7F5EE] text-[#111111]'
                      }`}
                      style={active ? { backgroundColor: fmt.accentBg } : undefined}
                    >
                      <input
                        type="radio"
                        name="vc-format"
                        value={fmt.id}
                        checked={active}
                        onChange={() => switchComposerFormat(fmt.id)}
                        className="sr-only"
                      />
                      <FormatIcon format={fmt.id} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{fmt.shortLabel}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {/* 2. Lesson Title FIRST (starts from Teacher's mental model) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="vc-lesson-title"
                  className="mb-1 block text-xs font-extrabold uppercase"
                >
                  2. What Lesson Are You Teaching Today? (Secret Reveal) *
                </label>
                <input
                  id="vc-lesson-title"
                  type="text"
                  required
                  value={draft.lessonTitle}
                  onChange={(e) => {
                    setDraft({ ...draft, lessonTitle: e.target.value })
                    setComposerError(null)
                  }}
                  placeholder="e.g. Fractions & Decimals"
                  className="min-h-12 w-full rounded-md border-[2px] border-[#111111] bg-[#EFF6FF] px-3.5 text-lg font-extrabold"
                />
              </div>
              <div>
                <label
                  htmlFor="vc-subject"
                  className="mb-1 block text-xs font-extrabold uppercase"
                >
                  Subject
                </label>
                <select
                  id="vc-subject"
                  value={draft.subject}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      subject: e.target.value as HookSubject,
                    })
                  }
                  className="min-h-12 w-full rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Format-specific rapid fields */}
            <div className="rounded-lg border-[2px] border-[#111111] bg-[#F7F5EE] p-4">
              <p className="mb-3 text-xs font-extrabold uppercase">
                3. Teaser Content ({FORMAT_META_BY_ID[draft.format].label})
              </p>

              {draft.format === 'clue-drop' && (
                <div className="space-y-2">
                  {draft.clues.map((c, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-[#0D9488] font-mono-num text-xs font-extrabold text-white">
                        {idx + 1}
                      </span>
                      <label htmlFor={`vc-clue-${idx}`} className="sr-only">
                        Clue {idx + 1}
                      </label>
                      <input
                        id={`vc-clue-${idx}`}
                        type="text"
                        value={c}
                        placeholder={
                          idx === 0
                            ? 'Vague clue...'
                            : idx === draft.clues.length - 1
                              ? 'Almost obvious clue...'
                              : `Clue ${idx + 1}...`
                        }
                        onChange={(e) => {
                          const next = [...draft.clues]
                          next[idx] = e.target.value
                          setDraft({ ...draft, clues: next })
                        }}
                        className="min-h-11 flex-1 rounded border-[2px] border-[#111111] bg-white px-3 text-sm font-medium"
                      />
                    </div>
                  ))}
                  {draft.clues.length < 5 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, clues: [...draft.clues, ''] })
                      }
                      className="mt-1 inline-flex min-h-9 items-center gap-1 rounded border-[2px] border-dashed border-[#111111] bg-white px-3 text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Clue ({draft.clues.length}/5)
                    </button>
                  )}
                </div>
              )}

              {draft.format === 'mystery-zoom' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {BUILT_IN_SCENES.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            sceneId: sc.id,
                            customImageDataUrl: undefined,
                          })
                        }
                        className={`rounded border-[2px] border-[#111111] px-2.5 py-1.5 text-xs font-bold ${
                          !draft.customImageDataUrl && draft.sceneId === sc.id
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-white'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded border-[2px] border-[#111111] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#EFF6FF]">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <MysteryZoomCanvas
                    sceneId={draft.sceneId}
                    customImageDataUrl={draft.customImageDataUrl}
                    zoomMode="zoom"
                    focalX={draft.focalX}
                    focalY={draft.focalY}
                    stepIndex={0}
                    totalSteps={draft.steps}
                    revealed={true}
                    interactiveFocal
                    onPickFocal={(x, y) =>
                      setDraft({ ...draft, focalX: x, focalY: y })
                    }
                    heightClass="h-44"
                  />
                  <p className="text-xs font-medium text-neutral-600">
                    Click the image to pin the starting zoom spot ({draft.focalX}%,{' '}
                    {draft.focalY}%).
                  </p>
                </div>
              )}

              {draft.format === 'emoji-rebus' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2 rounded border-[2px] border-[#111111] bg-white p-2.5">
                    {draft.emojis.map((em, i) => (
                      <button
                        key={`${em}-${i}`}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            emojis: draft.emojis.filter((_, idx) => idx !== i),
                          })
                        }
                        className="flex h-11 w-11 items-center justify-center rounded border-[2px] border-[#111111] bg-[#F5F3FF] text-2xl"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJI_BANK.slice(0, 20).map((em) => (
                      <button
                        key={em}
                        type="button"
                        disabled={draft.emojis.length >= 6}
                        onClick={() =>
                          setDraft({ ...draft, emojis: [...draft.emojis, em] })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded border border-[#111111] bg-white text-lg hover:bg-[#EFF6FF]"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {draft.format === 'odd-wyr' && (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    {(
                      [
                        ['odd-one-out', 'Odd One Out (4)'],
                        ['would-you-rather', 'Would You Rather (2)'],
                      ] as const
                    ).map(([sub, lbl]) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            subMode: sub,
                            options:
                              sub === 'odd-one-out'
                                ? [
                                    draft.options[0] ?? 'A',
                                    draft.options[1] ?? 'B',
                                    draft.options[2] ?? 'C',
                                    draft.options[3] ?? 'D',
                                  ]
                                : [
                                    draft.options[0] ?? 'Option A',
                                    draft.options[1] ?? 'Option B',
                                  ],
                          })
                        }
                        className={`min-h-9 flex-1 rounded border-[2px] border-[#111111] text-xs font-bold ${
                          draft.subMode === sub
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    aria-label="Prompt"
                    value={draft.prompt}
                    onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                    className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-white px-3 text-sm font-bold"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {draft.options.map((o, idx) => (
                      <input
                        key={idx}
                        type="text"
                        aria-label={`Option ${idx + 1}`}
                        value={o}
                        onChange={(e) => {
                          const next = [...draft.options]
                          next[idx] = e.target.value
                          setDraft({ ...draft, options: next })
                        }}
                        className="min-h-10 rounded border-[2px] border-[#111111] bg-white px-2.5 text-sm"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vc-label"
                  className="mb-1 block text-xs font-bold uppercase"
                >
                  Spoiler-Free Queue Label
                </label>
                <input
                  id="vc-label"
                  type="text"
                  value={draft.teaserLabel}
                  onChange={(e) =>
                    setDraft({ ...draft, teaserLabel: e.target.value })
                  }
                  className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="vc-sub"
                  className="mb-1 block text-xs font-bold uppercase"
                >
                  Reveal Intro Line (Optional)
                </label>
                <input
                  id="vc-sub"
                  type="text"
                  value={draft.revealSubtext}
                  onChange={(e) =>
                    setDraft({ ...draft, revealSubtext: e.target.value })
                  }
                  className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t-[2px] border-[#111111] pt-4">
              <button
                type="button"
                onClick={() => setView('launcher')}
                className="min-h-11 rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveComposer(false)}
                className="tactile-press min-h-11 rounded-md border-[2px] border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111]"
              >
                Save to Queue
              </button>
              <button
                type="submit"
                className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-5 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Save &amp; Play Now
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 3: DARK TV GAME-SHOW STAGE */}
      {view === 'stage' && playingHook && (
        <section
          data-lock-switcher="true"
          className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border-[4px] border-[#111111] bg-[#111111] text-white shadow-[8px_8px_0_#2563EB]"
        >
          {stagePhase === 'revealed' && <ConfettiBurst burstKey={burstKey} />}

          {/* Game-Show Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#2563EB] bg-[#0B1220] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <FormatBadge format={playingHook.format} />
              <span className="rounded border border-[#60A5FA]/50 bg-white/10 px-2.5 py-0.5 font-mono-num text-xs font-bold text-[#60A5FA] uppercase">
                {playingHook.subject}
              </span>
              <span className="hidden text-sm font-bold text-neutral-300 sm:inline">
                {playingHook.teaserLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => launchStage(playingHook)}
                className="inline-flex min-h-10 items-center gap-1 rounded-md border-[2px] border-white/25 bg-white/10 px-3 text-xs font-bold hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay
              </button>
              <button
                type="button"
                onClick={() => setView('launcher')}
                className="inline-flex min-h-10 items-center gap-1 rounded-md border-[2px] border-white/25 bg-white/10 px-3 text-xs font-bold hover:bg-white/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Exit
              </button>
            </div>
          </div>

          {/* Center Game-Show Arena */}
          <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-8">
            <div className="w-full max-w-4xl space-y-6">
              {/* Format showcase in high-contrast Game-Show style */}
              {playingHook.format === 'clue-drop' && (
                <div className="space-y-3">
                  {playingHook.clues.map((clue, idx) => {
                    const open = idx <= stepIdx || stagePhase !== 'stepping'
                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-4 rounded-xl border-[3px] p-4 transition-all ${
                          open
                            ? 'border-[#60A5FA] bg-white text-[#111111] shadow-[5px_5px_0_#2563EB]'
                            : 'border-white/15 bg-white/5 text-neutral-500'
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-[2px] border-[#111111] font-mono-num text-xl font-extrabold ${
                            open
                              ? 'bg-[#0D9488] text-white'
                              : 'bg-[#1E293B] text-neutral-500'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <p className="text-xl font-bold sm:text-2xl">
                          {open ? clue : `LOCKED CLUE #${idx + 1}`}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}

              {playingHook.format === 'mystery-zoom' && (
                <div className="mx-auto max-w-3xl">
                  <MysteryZoomCanvas
                    sceneId={playingHook.sceneId}
                    customImageDataUrl={playingHook.customImageDataUrl}
                    zoomMode={playingHook.zoomMode}
                    focalX={playingHook.focalX}
                    focalY={playingHook.focalY}
                    stepIndex={stepIdx}
                    totalSteps={totalSteps}
                    revealed={stagePhase === 'revealed'}
                    className="border-[#60A5FA] shadow-[6px_6px_0_#2563EB]"
                    heightClass="h-72 sm:h-[400px]"
                  />
                </div>
              )}

              {playingHook.format === 'emoji-rebus' && (
                <div className="space-y-5 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {playingHook.emojis.map((em, idx) => {
                      const open =
                        playingHook.revealMode === 'all-at-once' ||
                        stagePhase !== 'stepping' ||
                        idx <= stepIdx
                      return (
                        <div
                          key={idx}
                          className={`flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] text-5xl sm:h-32 sm:w-32 sm:text-7xl ${
                            open
                              ? 'border-[#60A5FA] bg-white shadow-[5px_5px_0_#2563EB]'
                              : 'border-white/25 bg-white/10 font-mono-num text-4xl font-extrabold text-[#60A5FA]'
                          }`}
                        >
                          {open ? em : '?'}
                        </div>
                      )
                    })}
                  </div>
                  {playingHook.hint.trim() &&
                    (stagePhase !== 'stepping' ||
                      stepIdx >=
                        (playingHook.revealMode === 'all-at-once'
                          ? 1
                          : playingHook.emojis.length)) && (
                      <p className="inline-block rounded-lg border-[2px] border-[#60A5FA] bg-[#1E293B] px-5 py-2.5 text-lg font-bold text-[#93C5FD]">
                        Hint: {playingHook.hint}
                      </p>
                    )}
                </div>
              )}

              {playingHook.format === 'odd-wyr' && (
                <div className="space-y-4">
                  <h2 className="text-center text-3xl font-extrabold text-white sm:text-4xl">
                    {playingHook.prompt}
                  </h2>
                  {playingHook.subMode === 'odd-one-out' ? (
                    <div className="grid grid-cols-2 gap-4">
                      {playingHook.options.map((opt, idx) => {
                        const isOdd =
                          stagePhase === 'revealed' && playingHook.oddIndex === idx
                        const crossed = crossedTiles.includes(idx)
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setCrossedTiles((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((i) => i !== idx)
                                  : [...prev, idx],
                              )
                              playHookSound('tap', muted)
                            }}
                            className={`tactile-press flex min-h-24 items-center gap-4 rounded-xl border-[3px] p-5 text-left font-bold ${
                              isOdd
                                ? 'border-white bg-[#16A34A] text-white shadow-[5px_5px_0_#60A5FA]'
                                : crossed
                                  ? 'border-white/15 bg-white/5 text-neutral-500 line-through'
                                  : 'border-[#60A5FA] bg-white text-[#111111] shadow-[5px_5px_0_#2563EB]'
                            }`}
                          >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#111111] font-mono-num text-xl text-[#60A5FA]">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="text-2xl">{opt}</span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      {playingHook.options.slice(0, 2).map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setWyrVotes((prev) =>
                              idx === 0
                                ? [prev[0] + 1, prev[1]]
                                : [prev[0], prev[1] + 1],
                            )
                            playHookSound('vote', muted, idx)
                          }}
                          className={`tactile-press flex min-h-44 flex-col items-center justify-between rounded-xl border-[3px] border-white p-5 text-center text-white shadow-[5px_5px_0_#60A5FA] ${
                            idx === 0 ? 'bg-[#2563EB]' : 'bg-[#E11D48]'
                          }`}
                        >
                          <span className="text-xs font-bold uppercase opacity-90">
                            Tap for Class Hands
                          </span>
                          <span className="text-2xl font-extrabold">{opt}</span>
                          <span className="rounded-md bg-[#111111] px-4 py-1 font-mono-num text-2xl font-extrabold">
                            {wyrVotes[idx]}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Lock-in / Drumroll / Reveal Banners */}
              {stagePhase === 'lock-in' && (
                <div className="animate-stamp-slam rounded-2xl border-[3px] border-white bg-[#2563EB] p-6 text-center shadow-[6px_6px_0_#60A5FA]">
                  <p className="font-mono-num text-xs font-bold tracking-widest text-blue-100 uppercase">
                    Lock In Your Guesses!
                  </p>
                  <p className="mt-1 text-4xl font-extrabold uppercase sm:text-5xl">
                    Guess the Lesson!
                  </p>
                </div>
              )}

              {stagePhase === 'drumroll' && (
                <div className="rounded-2xl border-[3px] border-[#60A5FA] bg-[#1E293B] p-6 text-center">
                  <p className="font-mono-num text-2xl font-extrabold tracking-widest text-[#60A5FA] uppercase">
                    DRUMROLL...
                  </p>
                </div>
              )}

              {stagePhase === 'revealed' && (
                <div className="animate-stamp-slam space-y-3 rounded-2xl border-[4px] border-[#60A5FA] bg-[#2563EB] p-6 text-center text-white shadow-[8px_8px_0_#FFFFFF]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1 font-mono-num text-xs font-extrabold tracking-widest text-[#60A5FA] uppercase">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Today’s Lesson Is...
                  </span>
                  <h2 className="text-4xl font-extrabold sm:text-6xl">
                    {playingHook.lessonTitle}
                  </h2>
                  {playingHook.revealSubtext && (
                    <p className="mx-auto max-w-2xl text-lg text-blue-100">
                      {playingHook.revealSubtext}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                    {awardDoneMsg ? (
                      <span className="inline-flex items-center gap-2 rounded-md border-[2px] border-[#111111] bg-[#16A34A] px-4 py-2 text-sm font-extrabold text-white">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {awardDoneMsg}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAwardDialogOpen(true)}
                        className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-white px-5 text-sm font-extrabold text-[#111111] shadow-[4px_4px_0_#111111]"
                      >
                        <Award className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                        Award First Guesser ({ctx.activeClass.name})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setView('launcher')}
                      className="tactile-press min-h-12 rounded-md border-[3px] border-white bg-[#111111] px-5 text-sm font-extrabold text-white"
                    >
                      Done — Start Lesson
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Game-Show Bottom Action Bar */}
          {stagePhase !== 'revealed' && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-white/15 bg-[#0B1220] px-6 py-4">
              <span className="font-mono-num text-xs font-bold text-neutral-400">
                STEP {Math.min(stepIdx + 1, totalSteps)} / {totalSteps}
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={triggerDrumrollReveal}
                  className="tactile-press min-h-12 rounded-md border-[2px] border-white/30 bg-white/10 px-4 text-sm font-bold hover:bg-white/20"
                >
                  Drumroll Reveal (R)
                </button>
                <button
                  type="button"
                  onClick={advanceGameShow}
                  className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-white bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#60A5FA]"
                >
                  <span>
                    {stagePhase === 'lock-in'
                      ? 'DRUMROLL & REVEAL!'
                      : stepIdx < totalSteps - 1
                        ? `Open Slot #${stepIdx + 2}`
                        : 'Lock In Guesses!'}
                  </span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* First Guesser Winner Spotlight <NativeDialog> (Name Picker pattern: no totals shown) */}
      <NativeDialog
        open={awardDialogOpen}
        onClose={() => setAwardDialogOpen(false)}
        labelledBy={spotlightTitleId}
        className="w-full max-w-xl"
      >
        <div className="overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] shadow-[8px_8px_0_#111111]">
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3.5 text-white">
            <h2 id={spotlightTitleId} className="text-lg font-extrabold uppercase">
              First Correct Guesser · {ctx.activeClass.name}
            </h2>
            <button
              type="button"
              onClick={() => setAwardDialogOpen(false)}
              aria-label="Close award modal"
              className="flex h-9 w-9 items-center justify-center rounded border-[2px] border-[#111111] bg-white text-[#111111]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4 p-5">
            {!pickedGuesser ? (
              <>
                <p className="text-sm font-bold text-neutral-700">
                  Pick the Student who guessed{' '}
                  <strong>“{playingHook?.lessonTitle}”</strong> first:
                </p>
                <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto">
                  {presentStudents.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setPickedGuesser(st)
                        playHookSound('tap', muted)
                      }}
                      className="tactile-press flex min-h-12 items-center gap-2.5 rounded-lg border-[2px] border-[#111111] bg-white px-3 py-2 text-left text-sm font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF]"
                    >
                      <DoodleAvatar
                        avatar={st.avatar}
                        size={32}
                        className="rounded-full border border-[#111111]"
                      />
                      <span className="truncate">{st.name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-4 text-center">
                <div className="mx-auto inline-flex flex-col items-center gap-2">
                  <DoodleAvatar
                    avatar={pickedGuesser.avatar}
                    size={88}
                    className="rounded-full border-[3px] border-[#111111] shadow-[4px_4px_0_#2563EB]"
                  />
                  <h3 className="text-2xl font-extrabold">{pickedGuesser.name}</h3>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      actions.awardPoint(
                        pickedGuesser.id,
                        2,
                        playingHook?.lessonTitle ?? 'Hook',
                      )
                      playHookSound('point', muted)
                      setAwardDoneMsg(`Nailed it! +2 Points → ${pickedGuesser.name}`)
                      setAwardDialogOpen(false)
                    }}
                    className="tactile-press min-h-14 rounded-lg border-[3px] border-[#111111] bg-[#2563EB] px-3 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111]"
                  >
                    Nailed it +2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      actions.awardPoint(
                        pickedGuesser.id,
                        1,
                        playingHook?.lessonTitle ?? 'Hook',
                      )
                      playHookSound('point', muted)
                      setAwardDoneMsg(`Good try! +1 Point → ${pickedGuesser.name}`)
                      setAwardDialogOpen(false)
                    }}
                    className="tactile-press min-h-14 rounded-lg border-[3px] border-[#111111] bg-[#16A34A] px-3 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111]"
                  >
                    Good try +1
                  </button>
                  <button
                    type="button"
                    onClick={() => setAwardDialogOpen(false)}
                    className="tactile-press min-h-14 rounded-lg border-[3px] border-[#111111] bg-white px-3 text-sm font-extrabold text-[#111111] shadow-[4px_4px_0_#111111]"
                  >
                    Skip
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPickedGuesser(null)}
                  className="text-xs font-bold text-neutral-600 underline"
                >
                  Pick a different Student
                </button>
              </div>
            )}
          </div>
        </div>
      </NativeDialog>
    </AppShell>
  )
}
