import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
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
import { playHookSound } from './sound'

// Variant B: Split Studio (Spoiler-Safe Hook Shelf + Live Projector Stage / Side-by-Side Live-Preview Authoring)
// - Zero modal wizards: left shelf picks a Hook, right pane presents immediately OR flips to WYSIWYG Split Editor
// - Presenter Deck includes Space stepping, Reveal, quick "Call Random Student" guesser picker, and 1-tap Point award
export function VariantB({ ctx }: { ctx: HooksContext }) {
  const { hooks, presentStudents, muted, projectorFocus, hideTitles, actions } = ctx

  const [selectedId, setSelectedId] = useState<string>(hooks[0]?.id ?? '')
  const [shelfFilter, setShelfFilter] = useState<'all' | HookFormat>('all')
  const [peekedId, setPeekedId] = useState<string | null>(null)

  // Right pane mode: 'stage' (present live) or 'studio' (live-preview authoring)
  const [paneMode, setPaneMode] = useState<'stage' | 'studio'>('stage')

  // Stage playback state
  const [stepIdx, setStepIdx] = useState(0)
  const [phase, setPhase] = useState<'stepping' | 'guess' | 'revealed'>('stepping')
  const [burstKey, setBurstKey] = useState(0)
  const [calledStudent, setCalledStudent] = useState<Student | null>(null)
  const [awardAmount, setAwardAmount] = useState<1 | 2>(2)
  const [awardedMessage, setAwardedMessage] = useState<string | null>(null)
  const [wyrVotes, setWyrVotes] = useState<[number, number]>([0, 0])
  const [crossedTiles, setCrossedTiles] = useState<number[]>([])

  // Studio authoring state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<HookDraft>(() =>
    createStarterDraft('clue-drop'),
  )
  const [previewStep, setPreviewStep] = useState<number>(0)
  const [previewRevealed, setPreviewRevealed] = useState(false)
  const [studioError, setStudioError] = useState<string | null>(null)

  const activeHook = useMemo(
    () => hooks.find((h) => h.id === selectedId) ?? hooks[0] ?? null,
    [hooks, selectedId],
  )

  const shelfHooks = useMemo(
    () =>
      shelfFilter === 'all'
        ? hooks
        : hooks.filter((h) => h.format === shelfFilter),
    [hooks, shelfFilter],
  )

  const selectHookForStage = (hook: HookItem) => {
    setSelectedId(hook.id)
    setPaneMode('stage')
    setStepIdx(0)
    setPhase('stepping')
    setCalledStudent(null)
    setAwardedMessage(null)
    setWyrVotes([0, 0])
    setCrossedTiles([])
    playHookSound('tap', muted)
  }

  const openStudioNew = (fmt: HookFormat = 'clue-drop') => {
    setEditingId(null)
    setDraft(createStarterDraft(fmt))
    setPreviewStep(0)
    setPreviewRevealed(false)
    setStudioError(null)
    setPaneMode('studio')
    playHookSound('tap', muted)
  }

  const openStudioEdit = (hook: HookItem) => {
    setEditingId(hook.id)
    const { id: _id, createdAt: _c, timesPlayed: _t, ...rest } = hook
    setDraft(rest as HookDraft)
    setPreviewStep(0)
    setPreviewRevealed(false)
    setStudioError(null)
    setPaneMode('studio')
    playHookSound('tap', muted)
  }

  const totalSteps = activeHook ? getHookStepCount(activeHook) : 1

  const advanceStage = () => {
    if (!activeHook) return
    if (phase === 'stepping') {
      if (stepIdx < totalSteps - 1) {
        const next = stepIdx + 1
        setStepIdx(next)
        playHookSound('step', muted, next)
      } else {
        setPhase('guess')
        playHookSound('guessBeat', muted)
      }
    } else if (phase === 'guess') {
      setPhase('revealed')
      setBurstKey((k) => k + 1)
      actions.markPlayed(activeHook.id)
      actions.logEvent(`Revealed "${activeHook.lessonTitle}" in Split Studio`)
      playHookSound('reveal', muted)
    }
  }

  const stepBackStage = () => {
    if (!activeHook) return
    if (phase === 'revealed') {
      setPhase('guess')
    } else if (phase === 'guess') {
      setPhase('stepping')
    } else if (stepIdx > 0) {
      setStepIdx((s) => s - 1)
    }
    playHookSound('tap', muted)
  }

  const revealNow = () => {
    if (!activeHook) return
    setStepIdx(totalSteps - 1)
    setPhase('revealed')
    setBurstKey((k) => k + 1)
    actions.markPlayed(activeHook.id)
    actions.logEvent(`Revealed "${activeHook.lessonTitle}" in Split Studio`)
    playHookSound('reveal', muted)
  }

  const callRandomStudent = () => {
    if (presentStudents.length === 0) return
    const pool =
      presentStudents.length > 1 && calledStudent
        ? presentStudents.filter((s) => s.id !== calledStudent.id)
        : presentStudents
    const pick = pool[Math.floor(Math.random() * pool.length)]
    setCalledStudent(pick)
    playHookSound('step', muted, 2)
    actions.logEvent(`Called on ${pick.name} to guess!`)
  }

  // Space / R shortcuts in Stage mode (without hijacking Left/Right from PrototypeSwitcher)
  useEffect(() => {
    if (paneMode !== 'stage' || !activeHook) return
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
      if (e.key === ' ' && phase !== 'revealed') {
        e.preventDefault()
        advanceStage()
      } else if (e.key.toLowerCase() === 'r' && phase !== 'revealed') {
        e.preventDefault()
        revealNow()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const switchDraftFormat = (fmt: HookFormat) => {
    const starter = createStarterDraft(fmt)
    setDraft({
      ...starter,
      subject: draft.subject,
      lessonTitle: draft.lessonTitle || starter.lessonTitle,
      teaserLabel: draft.teaserLabel || starter.teaserLabel,
      revealSubtext: draft.revealSubtext || starter.revealSubtext,
    })
    setPreviewStep(0)
    setPreviewRevealed(false)
    setStudioError(null)
    playHookSound('tap', muted)
  }

  const handleSaveStudio = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.lessonTitle.trim()) {
      setStudioError('Secret Lesson Title is required.')
      return
    }
    if (
      draft.format === 'clue-drop' &&
      draft.clues.filter((c) => c.trim()).length < 2
    ) {
      setStudioError('Enter at least 2 clues for Clue Drop.')
      return
    }
    if (draft.format === 'emoji-rebus' && draft.emojis.length < 2) {
      setStudioError('Pick at least 2 emojis.')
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
    selectHookForStage(saved)
  }

  const handleImageUpload = (file: File | undefined) => {
    if (!file || draft.format !== 'mystery-zoom') return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft({ ...draft, customImageDataUrl: reader.result })
        actions.logEvent(`Uploaded "${file.name}" in Split Studio`)
      }
    }
    reader.readAsDataURL(file)
  }

  const draftPreviewHook = {
    ...(draft as HookItem),
    id: 'preview',
    createdAt: '',
    timesPlayed: 0,
  }
  const draftStepCount = getHookStepCount(draftPreviewHook)

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant B — Split Workbench: Spoiler-Safe Shelf + Live Stage & Side-by-Side Live-Preview Studio"
      headerExtra={
        <button
          type="button"
          onClick={() => openStudioNew('clue-drop')}
          className="tactile-press flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#111111] px-3.5 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New in Studio</span>
        </button>
      }
    >
      <div className="flex flex-1 flex-col gap-5 lg:flex-row">
        {/* LEFT SHELF: Compact Spoiler-Safe Hook Picker (hidden in Projector Focus) */}
        {!projectorFocus && (
          <aside
            aria-label="Teacher Hook Shelf"
            className="flex w-full shrink-0 flex-col rounded-lg border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111] lg:w-80"
          >
            <div className="border-b-[3px] border-[#111111] bg-[#111111] p-3 text-white">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-wider text-[#60A5FA] uppercase">
                  Hook Shelf ({hooks.length})
                </h2>
                <span className="font-mono-num text-[11px] text-neutral-300">
                  Teacher-wide
                </span>
              </div>

              {/* Compact format filter pills */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShelfFilter('all')}
                  className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${
                    shelfFilter === 'all'
                      ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                      : 'border-white/25 bg-white/10 text-neutral-300 hover:bg-white/20'
                  }`}
                >
                  All
                </button>
                {HOOK_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setShelfFilter(fmt.id)}
                    className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${
                      shelfFilter === fmt.id
                        ? 'border-white bg-white text-[#111111]'
                        : 'border-white/25 bg-white/10 text-neutral-300 hover:bg-white/20'
                    }`}
                  >
                    {fmt.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Shelf List */}
            <div className="flex-1 divide-y-2 divide-[#111111] overflow-y-auto">
              {shelfHooks.map((hook) => {
                const isSelected = activeHook?.id === hook.id && paneMode === 'stage'
                const meta = FORMAT_META_BY_ID[hook.format]
                const showSecret = !hideTitles || peekedId === hook.id
                return (
                  <div
                    key={hook.id}
                    className={`flex items-stretch transition-colors ${
                      isSelected ? 'bg-[#EFF6FF]' : 'bg-white hover:bg-[#F7F5EE]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectHookForStage(hook)}
                      className="flex flex-1 flex-col gap-1 p-3 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] text-white"
                          style={{ backgroundColor: meta.accentBg }}
                        >
                          <FormatIcon format={hook.format} className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate text-xs font-bold text-neutral-500 uppercase">
                          {hook.subject} · {meta.shortLabel}
                        </span>
                      </div>
                      <p className="text-sm font-bold leading-snug text-[#111111]">
                        {hook.teaserLabel}
                      </p>
                      <p className="font-mono-num text-[11px] font-semibold text-neutral-600">
                        {showSecret ? `Answer: ${hook.lessonTitle}` : 'Answer: ••••••••'}
                      </p>
                    </button>

                    <div className="flex flex-col justify-center gap-1 border-l border-neutral-200 px-1.5">
                      {hideTitles && (
                        <button
                          type="button"
                          onClick={() =>
                            setPeekedId((cur) => (cur === hook.id ? null : hook.id))
                          }
                          aria-label={`Peek lesson title for ${hook.teaserLabel}`}
                          title="Peek secret answer"
                          className="flex h-8 w-8 items-center justify-center rounded border border-[#111111] bg-[#F7F5EE] hover:bg-white"
                        >
                          {showSecret ? (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openStudioEdit(hook)}
                        aria-label={`Edit ${hook.teaserLabel} in Studio`}
                        title="Edit in Studio"
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </aside>
        )}

        {/* RIGHT PANE: Either Live Projector Stage OR Side-by-Side Live-Preview Studio */}
        <section className="flex min-w-0 flex-1 flex-col rounded-lg border-[3px] border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
          {paneMode === 'stage' && activeHook ? (
            <>
              {/* Stage Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#111111] bg-[#F7F5EE] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <FormatBadge format={activeHook.format} />
                  <span className="rounded border-[2px] border-[#111111] bg-white px-2 py-0.5 text-xs font-bold uppercase">
                    {activeHook.subject}
                  </span>
                  <span className="text-sm font-bold text-neutral-700">
                    {activeHook.teaserLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openStudioEdit(activeHook)}
                    className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-white px-3 text-xs font-bold hover:bg-[#EFF6FF]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit in Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => selectHookForStage(activeHook)}
                    className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-white px-3 text-xs font-bold hover:bg-[#EFF6FF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Main Stage Body */}
              <div className="bg-paper-dots relative flex flex-1 flex-col items-center justify-center p-5 sm:p-8">
                {phase === 'revealed' && <ConfettiBurst burstKey={burstKey} />}

                {/* Optional Called Random Student Banner */}
                {calledStudent && phase !== 'revealed' && (
                  <div className="mb-4 flex items-center gap-3 rounded-full border-[3px] border-[#111111] bg-[#EFF6FF] py-1.5 pr-4 pl-2 shadow-[3px_3px_0_#111111]">
                    <DoodleAvatar
                      avatar={calledStudent.avatar}
                      size={32}
                      className="rounded-full border-2 border-[#111111]"
                    />
                    <span className="text-sm font-bold">
                      Guessing now:{' '}
                      <strong className="text-[#2563EB]">
                        {calledStudent.name}
                      </strong>
                    </span>
                  </div>
                )}

                <div className="w-full max-w-3xl space-y-5">
                  <StageFormatView
                    hook={activeHook}
                    stepIdx={stepIdx}
                    totalSteps={totalSteps}
                    revealed={phase === 'revealed'}
                    wyrVotes={wyrVotes}
                    onVoteWyr={(idx) => {
                      setWyrVotes((prev) =>
                        idx === 0
                          ? [prev[0] + 1, prev[1]]
                          : [prev[0], prev[1] + 1],
                      )
                      playHookSound('vote', muted, idx)
                    }}
                    crossedTiles={crossedTiles}
                    onToggleCrossTile={(idx) => {
                      setCrossedTiles((prev) =>
                        prev.includes(idx)
                          ? prev.filter((i) => i !== idx)
                          : [...prev, idx],
                      )
                      playHookSound('tap', muted)
                    }}
                  />

                  {phase === 'guess' && (
                    <div className="animate-stamp-slam rounded-xl border-[3px] border-[#111111] bg-[#2563EB] p-5 text-center text-white shadow-[6px_6px_0_#111111]">
                      <p className="font-mono-num text-xs font-bold tracking-widest text-blue-100 uppercase">
                        Final Call
                      </p>
                      <p className="mt-1 text-3xl font-extrabold uppercase sm:text-5xl">
                        Guess the Lesson!
                      </p>
                    </div>
                  )}

                  {phase === 'revealed' && (
                    <div className="animate-stamp-slam space-y-4 rounded-xl border-[3px] border-[#111111] bg-[#111111] p-6 text-center text-white shadow-[6px_6px_0_#2563EB]">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-3 py-1 text-xs font-bold tracking-widest uppercase">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Today’s Lesson
                      </span>
                      <h2 className="text-3xl font-extrabold sm:text-5xl">
                        {activeHook.lessonTitle}
                      </h2>
                      {activeHook.revealSubtext && (
                        <p className="text-base text-blue-100 sm:text-lg">
                          {activeHook.revealSubtext}
                        </p>
                      )}

                      {/* 1-Tap First Guesser Award Deck */}
                      <div className="rounded-lg border-[2px] border-white/20 bg-white/10 p-3.5 text-left">
                        {awardedMessage ? (
                          <div className="flex items-center justify-between text-sm font-bold text-[#86EFAC]">
                            <span className="flex items-center gap-2">
                              <Check className="h-4 w-4" aria-hidden="true" />
                              {awardedMessage}
                            </span>
                            <button
                              type="button"
                              onClick={() => setAwardedMessage(null)}
                              className="rounded border border-white/30 px-2.5 py-1 text-xs text-white"
                            >
                              Award another
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-xs font-bold text-[#60A5FA] uppercase">
                                <Award className="h-4 w-4" aria-hidden="true" />
                                1-Tap First Guesser Point ({ctx.activeClass.name})
                              </span>
                              <div className="flex items-center gap-1">
                                {([1, 2] as const).map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => setAwardAmount(amt)}
                                    className={`rounded border px-2.5 py-0.5 font-mono-num text-xs font-bold ${
                                      awardAmount === amt
                                        ? 'border-white bg-[#16A34A] text-white'
                                        : 'border-white/25 bg-transparent text-neutral-300'
                                    }`}
                                  >
                                    +{amt} pt{amt > 1 ? 's' : ''}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {presentStudents.map((st) => {
                                const highlight = calledStudent?.id === st.id
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => {
                                      actions.awardPoint(
                                        st.id,
                                        awardAmount,
                                        activeHook.lessonTitle,
                                      )
                                      playHookSound('point', muted)
                                      setAwardedMessage(
                                        `+${awardAmount} Point${awardAmount > 1 ? 's' : ''} awarded to ${st.name}!`,
                                      )
                                    }}
                                    className={`flex min-h-9 items-center gap-1.5 rounded-md border-[2px] px-2.5 py-1 text-xs font-bold transition hover:bg-[#16A34A] hover:text-white ${
                                      highlight
                                        ? 'border-[#60A5FA] bg-[#2563EB] text-white'
                                        : 'border-white/25 bg-[#1E293B] text-white'
                                    }`}
                                  >
                                    <DoodleAvatar
                                      avatar={st.avatar}
                                      size={20}
                                      className="rounded-full"
                                    />
                                    <span>{st.name}</span>
                                    <span className="font-mono-num text-[11px] opacity-80">
                                      +{awardAmount}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Presenter Deck */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-[#111111] px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={callRandomStudent}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#60A5FA] bg-white/10 px-3 text-xs font-bold text-[#60A5FA] hover:bg-white/20"
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                    Call Random Student
                  </button>
                  <span className="hidden font-mono-num text-xs text-neutral-400 sm:inline">
                    Step {Math.min(stepIdx + 1, totalSteps)}/{totalSteps}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={phase === 'stepping' && stepIdx === 0}
                    onClick={stepBackStage}
                    className="tactile-press inline-flex min-h-11 items-center gap-1 rounded-md border-[2px] border-white/30 bg-white/10 px-3 text-xs font-bold disabled:opacity-35"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Prev
                  </button>

                  {phase !== 'revealed' ? (
                    <>
                      <button
                        type="button"
                        onClick={revealNow}
                        className="tactile-press min-h-11 rounded-md border-[2px] border-white/40 bg-white/10 px-3.5 text-xs font-bold hover:bg-white/20"
                      >
                        Reveal (R)
                      </button>
                      <button
                        type="button"
                        onClick={advanceStage}
                        className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-[2px] border-white bg-[#2563EB] px-5 text-sm font-extrabold text-white shadow-[3px_3px_0_#60A5FA]"
                      >
                        <span>
                          {phase === 'guess'
                            ? 'Reveal Lesson!'
                            : stepIdx < totalSteps - 1
                              ? 'Next Clue'
                              : 'Guess the Lesson!'}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectHookForStage(activeHook)}
                      className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-white bg-[#16A34A] px-4 text-sm font-bold text-white"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Play Again
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* SIDE-BY-SIDE LIVE-PREVIEW STUDIO (AUTHORING) */
            <div className="flex flex-1 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#111111] bg-[#2563EB] px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#111111] px-2 py-0.5 font-mono-num text-xs font-bold text-[#60A5FA]">
                    LIVE STUDIO
                  </span>
                  <h2 className="text-lg font-bold">
                    {editingId ? 'Edit Hook with Live Preview' : 'Author New Hook'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        actions.deleteHook(editingId)
                        setPaneMode('stage')
                        playHookSound('tap', muted)
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded border-[2px] border-[#111111] bg-[#FEF2F2] px-2.5 text-xs font-bold text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPaneMode('stage')}
                    className="min-h-9 rounded border-[2px] border-[#111111] bg-white px-3 text-xs font-bold text-[#111111]"
                  >
                    Back to Stage
                  </button>
                </div>
              </div>

              <div className="grid flex-1 grid-cols-1 divide-y-[3px] divide-[#111111] xl:grid-cols-2 xl:divide-x-[3px] xl:divide-y-0">
                {/* Left: Authoring Form */}
                <form
                  onSubmit={handleSaveStudio}
                  className="flex flex-col gap-4 overflow-y-auto p-5"
                >
                  {studioError && (
                    <div
                      role="alert"
                      className="rounded border-[2px] border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#DC2626]"
                    >
                      {studioError}
                    </div>
                  )}

                  {/* Format selector bar */}
                  <div>
                    <span className="mb-1.5 block text-xs font-bold uppercase">
                      Format
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {HOOK_FORMATS.map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => switchDraftFormat(fmt.id)}
                          className={`flex min-h-10 items-center gap-2 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold ${
                            draft.format === fmt.id
                              ? 'text-white shadow-[2px_2px_0_#111111]'
                              : 'bg-[#F7F5EE] text-[#111111]'
                          }`}
                          style={
                            draft.format === fmt.id
                              ? { backgroundColor: fmt.accentBg }
                              : undefined
                          }
                        >
                          <FormatIcon format={fmt.id} className="h-4 w-4" />
                          <span>{fmt.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Secret Lesson Title + Subject */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wb-title"
                        className="mb-1 block text-xs font-bold uppercase"
                      >
                        Secret Lesson Title *
                      </label>
                      <input
                        id="wb-title"
                        type="text"
                        required
                        value={draft.lessonTitle}
                        onChange={(e) => {
                          setDraft({ ...draft, lessonTitle: e.target.value })
                          setStudioError(null)
                        }}
                        className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="wb-subject"
                        className="mb-1 block text-xs font-bold uppercase"
                      >
                        Subject
                      </label>
                      <select
                        id="wb-subject"
                        value={draft.subject}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            subject: e.target.value as HookSubject,
                          })
                        }
                        className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-semibold"
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="wb-label"
                      className="mb-1 block text-xs font-bold uppercase"
                    >
                      Spoiler-Safe Shelf Label
                    </label>
                    <input
                      id="wb-label"
                      type="text"
                      value={draft.teaserLabel}
                      onChange={(e) =>
                        setDraft({ ...draft, teaserLabel: e.target.value })
                      }
                      className="min-h-10 w-full rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm"
                    />
                  </div>

                  {/* Format-specific live fields */}
                  {draft.format === 'clue-drop' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase">
                          Clues (Vague → Obvious)
                        </span>
                        {draft.clues.length < 5 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({ ...draft, clues: [...draft.clues, ''] })
                            }
                            className="rounded border border-[#111111] bg-[#F0FDFA] px-2 py-0.5 text-xs font-bold text-[#0D9488]"
                          >
                            + Add Clue
                          </button>
                        )}
                      </div>
                      {draft.clues.map((c, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-[#0D9488] font-mono-num text-xs font-bold text-white">
                            {idx + 1}
                          </span>
                          <label htmlFor={`wb-clue-${idx}`} className="sr-only">
                            Clue {idx + 1}
                          </label>
                          <input
                            id={`wb-clue-${idx}`}
                            type="text"
                            value={c}
                            onFocus={() => {
                              setPreviewRevealed(false)
                              setPreviewStep(idx)
                            }}
                            onChange={(e) => {
                              const next = [...draft.clues]
                              next[idx] = e.target.value
                              setDraft({ ...draft, clues: next })
                            }}
                            className="min-h-10 flex-1 rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
                          />
                          {draft.clues.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  clues: draft.clues.filter((_, i) => i !== idx),
                                })
                              }
                              aria-label={`Remove clue ${idx + 1}`}
                              className="flex h-9 w-9 items-center justify-center rounded border border-[#111111] text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {draft.format === 'mystery-zoom' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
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
                            className={`rounded border-[2px] border-[#111111] px-2.5 py-1 text-xs font-bold ${
                              !draft.customImageDataUrl && draft.sceneId === sc.id
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-[#F7F5EE]'
                            }`}
                          >
                            {sc.label}
                          </button>
                        ))}
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border-[2px] border-[#111111] bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#EFF6FF]">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => handleImageUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="wb-zoom-mode"
                            className="mb-1 block text-xs font-bold uppercase"
                          >
                            Effect
                          </label>
                          <select
                            id="wb-zoom-mode"
                            value={draft.zoomMode}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                zoomMode: e.target.value as
                                  | 'both'
                                  | 'zoom'
                                  | 'pixelate',
                              })
                            }
                            className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2 text-xs font-bold"
                          >
                            <option value="both">Zoom + Pixelate</option>
                            <option value="zoom">Zoom Only</option>
                            <option value="pixelate">Pixelate Only</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="wb-zoom-steps"
                            className="mb-1 block text-xs font-bold uppercase"
                          >
                            Steps
                          </label>
                          <select
                            id="wb-zoom-steps"
                            value={draft.steps}
                            onChange={(e) =>
                              setDraft({ ...draft, steps: Number(e.target.value) })
                            }
                            className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2 text-xs font-bold"
                          >
                            <option value={3}>3 steps</option>
                            <option value={4}>4 steps</option>
                            <option value={5}>5 steps</option>
                          </select>
                        </div>
                      </div>
                      <p className="text-xs text-neutral-600">
                        Tip: Click directly on the Revealed preview image on the right
                        to move the zoom focal crosshair ({draft.focalX}%,{' '}
                        {draft.focalY}%).
                      </p>
                    </div>
                  )}

                  {draft.format === 'emoji-rebus' && (
                    <div className="space-y-2.5">
                      <span className="block text-xs font-bold uppercase">
                        Tap emojis to add (click chosen tiles to remove)
                      </span>
                      <div className="flex flex-wrap gap-1.5 rounded border-[2px] border-[#111111] bg-[#F5F3FF] p-2">
                        {draft.emojis.map((em, idx) => (
                          <button
                            key={`${em}-${idx}`}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                emojis: draft.emojis.filter((_, i) => i !== idx),
                              })
                            }
                            className="flex h-10 w-10 items-center justify-center rounded border-[2px] border-[#111111] bg-white text-xl"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {EMOJI_BANK.slice(0, 16).map((em) => (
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
                      <div>
                        <label
                          htmlFor="wb-hint"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Optional Hint
                        </label>
                        <input
                          id="wb-hint"
                          type="text"
                          value={draft.hint}
                          onChange={(e) =>
                            setDraft({ ...draft, hint: e.target.value })
                          }
                          className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
                        />
                      </div>
                    </div>
                  )}

                  {draft.format === 'odd-wyr' && (
                    <div className="space-y-2.5">
                      <div className="flex gap-2">
                        {(
                          [
                            ['odd-one-out', 'Odd One Out'],
                            ['would-you-rather', 'Would You Rather'],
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
                                        draft.options[0] ?? 'Choice A',
                                        draft.options[1] ?? 'Choice B',
                                      ],
                              })
                            }
                            className={`min-h-9 flex-1 rounded border-[2px] border-[#111111] text-xs font-bold ${
                              draft.subMode === sub
                                ? 'bg-[#E11D48] text-white'
                                : 'bg-[#F7F5EE]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label
                          htmlFor="wb-prompt"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Prompt
                        </label>
                        <input
                          id="wb-prompt"
                          type="text"
                          value={draft.prompt}
                          onChange={(e) =>
                            setDraft({ ...draft, prompt: e.target.value })
                          }
                          className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {draft.options.map((opt, idx) => (
                          <input
                            key={idx}
                            aria-label={`Option ${idx + 1}`}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...draft.options]
                              next[idx] = e.target.value
                              setDraft({ ...draft, options: next })
                            }}
                            className="min-h-10 rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="wb-subtext"
                      className="mb-1 block text-xs font-bold uppercase"
                    >
                      Reveal Intro Line
                    </label>
                    <input
                      id="wb-subtext"
                      type="text"
                      value={draft.revealSubtext}
                      onChange={(e) =>
                        setDraft({ ...draft, revealSubtext: e.target.value })
                      }
                      className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="tactile-press mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-5 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Save &amp; Present on Stage
                  </button>
                </form>

                {/* Right: Real-Time Student Projector Preview */}
                <div className="bg-paper-dots flex flex-col justify-between p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border-[2px] border-[#111111] bg-[#111111] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#60A5FA] uppercase">
                      Live Student View Preview
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {Array.from({ length: draftStepCount }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPreviewRevealed(false)
                            setPreviewStep(idx)
                          }}
                          className={`rounded border-[2px] border-[#111111] px-2 py-0.5 font-mono-num text-xs font-bold ${
                            !previewRevealed && previewStep === idx
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-white'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPreviewRevealed(true)}
                        className={`rounded border-[2px] border-[#111111] px-2.5 py-0.5 text-xs font-bold ${
                          previewRevealed
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-white'
                        }`}
                      >
                        Reveal
                      </button>
                    </div>
                  </div>

                  <div className="my-auto space-y-4">
                    {draft.format === 'mystery-zoom' ? (
                      <MysteryZoomCanvas
                        sceneId={draft.sceneId}
                        customImageDataUrl={draft.customImageDataUrl}
                        zoomMode={draft.zoomMode}
                        focalX={draft.focalX}
                        focalY={draft.focalY}
                        stepIndex={Math.min(previewStep, draftStepCount - 1)}
                        totalSteps={draftStepCount}
                        revealed={previewRevealed}
                        interactiveFocal={previewRevealed}
                        onPickFocal={(x, y) =>
                          setDraft({ ...draft, focalX: x, focalY: y })
                        }
                        heightClass="h-64"
                      />
                    ) : (
                      <StageFormatView
                        hook={draftPreviewHook}
                        stepIdx={Math.min(previewStep, draftStepCount - 1)}
                        totalSteps={draftStepCount}
                        revealed={previewRevealed}
                        wyrVotes={[0, 0]}
                        onVoteWyr={() => {}}
                        crossedTiles={[]}
                        onToggleCrossTile={() => {}}
                        compact
                      />
                    )}

                    {previewRevealed && (
                      <div className="rounded-xl border-[3px] border-[#111111] bg-[#111111] p-4 text-center text-white shadow-[4px_4px_0_#2563EB]">
                        <p className="font-mono-num text-[11px] font-bold text-[#60A5FA] uppercase">
                          Today’s Lesson
                        </p>
                        <p className="mt-1 text-2xl font-extrabold">
                          {draft.lessonTitle.trim() || 'Untitled Lesson'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}

function StageFormatView({
  hook,
  stepIdx,
  totalSteps,
  revealed,
  wyrVotes,
  onVoteWyr,
  crossedTiles,
  onToggleCrossTile,
  compact = false,
}: {
  hook: HookItem
  stepIdx: number
  totalSteps: number
  revealed: boolean
  wyrVotes: [number, number]
  onVoteWyr: (idx: 0 | 1) => void
  crossedTiles: number[]
  onToggleCrossTile: (idx: number) => void
  compact?: boolean
}) {
  if (hook.format === 'clue-drop') {
    const visible = hook.clues.filter((c) => c.trim()).slice(0, stepIdx + 1)
    return (
      <div className="space-y-2.5">
        {visible.map((clue, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-3 rounded-xl border-[3px] border-[#111111] bg-white ${
              compact ? 'p-3' : 'p-4 sm:p-5'
            } ${
              idx === visible.length - 1 && !revealed
                ? 'shadow-[5px_5px_0_#2563EB]'
                : 'shadow-[3px_3px_0_#111111]'
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-[2px] border-[#111111] bg-[#0D9488] font-mono-num text-base font-extrabold text-white">
              {idx + 1}
            </span>
            <p
              className={`font-bold leading-snug ${
                compact ? 'text-base' : 'text-xl sm:text-2xl'
              }`}
            >
              {clue}
            </p>
          </div>
        ))}
      </div>
    )
  }

  if (hook.format === 'mystery-zoom') {
    return (
      <MysteryZoomCanvas
        sceneId={hook.sceneId}
        customImageDataUrl={hook.customImageDataUrl}
        zoomMode={hook.zoomMode}
        focalX={hook.focalX}
        focalY={hook.focalY}
        stepIndex={stepIdx}
        totalSteps={totalSteps}
        revealed={revealed}
        heightClass={compact ? 'h-56' : 'h-72 sm:h-96'}
      />
    )
  }

  if (hook.format === 'emoji-rebus') {
    return (
      <div className="space-y-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {hook.emojis.map((em, idx) => {
            const shown =
              hook.revealMode === 'all-at-once' || revealed || idx <= stepIdx
            return (
              <div
                key={idx}
                className={`flex items-center justify-center rounded-xl border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] ${
                  compact
                    ? 'h-16 w-16 text-3xl'
                    : 'h-24 w-24 text-5xl sm:h-28 sm:w-28 sm:text-6xl'
                } ${shown ? 'bg-white' : 'bg-[#111111] text-[#60A5FA]'}`}
              >
                {shown ? em : '?'}
              </div>
            )
          })}
        </div>
        {hook.hint.trim() &&
          (revealed ||
            (hook.revealMode === 'all-at-once'
              ? stepIdx >= 1
              : stepIdx >= hook.emojis.length)) && (
            <p className="inline-block rounded-lg border-[2px] border-[#111111] bg-[#F5F3FF] px-4 py-2 text-base font-bold">
              Hint: {hook.hint}
            </p>
          )}
      </div>
    )
  }

  // odd-wyr
  return (
    <div className="space-y-3">
      <h3
        className={`text-center font-bold ${
          compact ? 'text-xl' : 'text-2xl sm:text-3xl'
        }`}
      >
        {hook.prompt}
      </h3>
      {hook.subMode === 'odd-one-out' ? (
        <div className="grid grid-cols-2 gap-3">
          {hook.options.map((opt, idx) => {
            const isOdd = revealed && hook.oddIndex === idx
            const crossed = crossedTiles.includes(idx)
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onToggleCrossTile(idx)}
                className={`tactile-press flex items-center gap-3 rounded-xl border-[3px] border-[#111111] p-4 text-left font-bold shadow-[4px_4px_0_#111111] ${
                  isOdd
                    ? 'bg-[#16A34A] text-white'
                    : crossed
                      ? 'bg-neutral-200 text-neutral-500 line-through'
                      : 'bg-white hover:bg-[#EFF6FF]'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-[#111111] font-mono-num text-base text-[#60A5FA]">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className={compact ? 'text-base' : 'text-xl'}>{opt}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {hook.options.slice(0, 2).map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onVoteWyr(idx as 0 | 1)}
              className={`tactile-press flex min-h-36 flex-col items-center justify-between rounded-xl border-[3px] border-[#111111] p-4 text-center text-white shadow-[4px_4px_0_#111111] ${
                idx === 0 ? 'bg-[#2563EB]' : 'bg-[#E11D48]'
              }`}
            >
              <span className="text-xs font-bold uppercase opacity-90">
                Tap to tally
              </span>
              <span className={compact ? 'text-base font-bold' : 'text-xl font-bold'}>
                {opt}
              </span>
              <span className="rounded bg-[#111111] px-3 py-0.5 font-mono-num text-sm font-extrabold">
                {wyrVotes[idx]}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
