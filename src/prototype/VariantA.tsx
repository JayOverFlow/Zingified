import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Check,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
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
  type BuiltInSceneId,
  type HookDraft,
  type HookFormat,
  type HookItem,
  type HooksContext,
  type HookSubject,
} from './hooksData'
import { NativeDialog } from './NativeDialog'
import { playHookSound } from './sound'

// Variant A: Card Library + 3-Step Modal Wizard + Full-Stage Theater
// - Hub: Searchable format-filtered card grid with Spoiler Shield (masks Lesson Titles on projector)
// - Authoring: Structured 3-step <dialog> wizard (1. Format -> 2. Teaser Content -> 3. Secret Reveal)
// - Play: Full-stage theater with Space stepping, "Guess the Lesson!" lock-in beat, Reveal finale & inline First Guesser Point strip
export function VariantA({ ctx }: { ctx: HooksContext }) {
  const { hooks, presentStudents, muted, hideTitles, actions } = ctx

  const [formatFilter, setFormatFilter] = useState<'all' | HookFormat>('all')
  const [query, setQuery] = useState('')
  const [peekedIds, setPeekedIds] = useState<Record<string, boolean>>({})

  // Wizard authoring modal state
  const [wizardOpen, setWizardOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1)
  const [draft, setDraft] = useState<HookDraft>(() =>
    createStarterDraft('clue-drop'),
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [emojiCustom, setEmojiCustom] = useState('')

  // Theater play stage state
  const [playingHookId, setPlayingHookId] = useState<string | null>(null)
  const [playPhase, setPlayPhase] = useState<'stepping' | 'guess' | 'revealed'>('stepping')
  const [stepIdx, setStepIdx] = useState(0)
  const [burstKey, setBurstKey] = useState(0)
  const [eliminatedTiles, setEliminatedTiles] = useState<number[]>([])
  const [wyrVotes, setWyrVotes] = useState<[number, number]>([0, 0])
  const [awardSearch, setAwardSearch] = useState('')
  const [selectedGuesserId, setSelectedGuesserId] = useState<string | null>(null)
  const [awardedGuesser, setAwardedGuesser] = useState<string | null>(null)

  const wizardTitleId = useId()
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)

  const playingHook = useMemo(
    () => hooks.find((h) => h.id === playingHookId) ?? null,
    [hooks, playingHookId],
  )

  const filteredHooks = useMemo(() => {
    const q = query.trim().toLowerCase()
    return hooks.filter((h) => {
      if (formatFilter !== 'all' && h.format !== formatFilter) return false
      if (!q) return true
      return (
        h.teaserLabel.toLowerCase().includes(q) ||
        h.subject.toLowerCase().includes(q) ||
        (!hideTitles && h.lessonTitle.toLowerCase().includes(q))
      )
    })
  }, [hooks, formatFilter, query, hideTitles])

  const openNewWizard = (initialFormat: HookFormat = 'clue-drop') => {
    setEditingId(null)
    setDraft(createStarterDraft(initialFormat))
    setWizardStep(1)
    setFormError(null)
    setWizardOpen(true)
    playHookSound('tap', muted)
  }

  const openEditWizard = (hook: HookItem) => {
    setEditingId(hook.id)
    const { id: _id, createdAt: _c, timesPlayed: _t, ...rest } = hook
    setDraft(rest as HookDraft)
    setWizardStep(2)
    setFormError(null)
    setWizardOpen(true)
    playHookSound('tap', muted)
  }

  const startPlay = (hook: HookItem) => {
    setPlayingHookId(hook.id)
    setStepIdx(0)
    setPlayPhase('stepping')
    setEliminatedTiles([])
    setWyrVotes([0, 0])
    setAwardSearch('')
    setSelectedGuesserId(null)
    setAwardedGuesser(null)
    actions.markPlayed(hook.id)
    playHookSound('step', muted, 0)
  }

  const closePlay = () => {
    setPlayingHookId(null)
    playHookSound('tap', muted)
  }

  const totalSteps = playingHook ? getHookStepCount(playingHook) : 1

  const advancePlay = () => {
    if (!playingHook) return
    if (playPhase === 'stepping') {
      if (stepIdx < totalSteps - 1) {
        const next = stepIdx + 1
        setStepIdx(next)
        playHookSound('step', muted, next)
      } else {
        setPlayPhase('guess')
        playHookSound('guessBeat', muted)
      }
    } else if (playPhase === 'guess') {
      setPlayPhase('revealed')
      setBurstKey((k) => k + 1)
      playHookSound('reveal', muted)
      actions.logEvent(`Revealed "${playingHook.lessonTitle}"`)
    }
  }

  const stepBackPlay = () => {
    if (!playingHook) return
    if (playPhase === 'revealed') {
      setPlayPhase('guess')
      playHookSound('tap', muted)
    } else if (playPhase === 'guess') {
      setPlayPhase('stepping')
      playHookSound('tap', muted)
    } else if (stepIdx > 0) {
      setStepIdx((s) => s - 1)
      playHookSound('tap', muted)
    }
  }

  const triggerRevealNow = () => {
    if (!playingHook) return
    setStepIdx(totalSteps - 1)
    setPlayPhase('revealed')
    setBurstKey((k) => k + 1)
    playHookSound('reveal', muted)
    actions.logEvent(`Revealed "${playingHook.lessonTitle}"`)
  }

  // Keyboard controls while Theater Stage is open
  useEffect(() => {
    if (!playingHook) return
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
        closePlay()
      } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') {
        if (playPhase !== 'revealed') {
          e.preventDefault()
          advancePlay()
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepBackPlay()
      } else if (e.key.toLowerCase() === 'r' && playPhase !== 'revealed') {
        e.preventDefault()
        triggerRevealNow()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Move focus to wizard step heading when transitioning steps (Modern Web Guidance)
  useEffect(() => {
    if (wizardOpen) {
      stepHeadingRef.current?.focus()
    }
  }, [wizardStep, wizardOpen])

  const switchDraftFormat = (nextFormat: HookFormat) => {
    if (draft.format === nextFormat) return
    const starter = createStarterDraft(nextFormat)
    setDraft({
      ...starter,
      subject: draft.subject,
      teaserLabel: draft.teaserLabel || starter.teaserLabel,
      lessonTitle: draft.lessonTitle || starter.lessonTitle,
      revealSubtext: draft.revealSubtext || starter.revealSubtext,
    })
    setFormError(null)
    playHookSound('tap', muted)
  }

  const validateStep2 = (): string | null => {
    if (draft.format === 'clue-drop') {
      const filled = draft.clues.filter((c) => c.trim().length > 0)
      if (filled.length < 2) {
        return 'Add at least 2 clues (vague to obvious) before continuing.'
      }
    } else if (draft.format === 'emoji-rebus') {
      if (draft.emojis.length < 2) {
        return 'Pick at least 2 emojis for your Emoji Rebus.'
      }
    } else if (draft.format === 'odd-wyr') {
      if (!draft.prompt.trim()) return 'Enter a question prompt for the class.'
      const filled = draft.options.filter((o) => o.trim().length > 0)
      const needed = draft.subMode === 'odd-one-out' ? 4 : 2
      if (filled.length < needed) {
        return `Fill in all ${needed} options before continuing.`
      }
    }
    return null
  }

  const handleSaveWizard = (andPlay: boolean) => {
    const step2Err = validateStep2()
    if (step2Err) {
      setWizardStep(2)
      setFormError(step2Err)
      return
    }
    if (!draft.lessonTitle.trim()) {
      setWizardStep(3)
      setFormError('Enter the Secret Lesson Title to reveal at the finale.')
      return
    }

    const cleanedDraft =
      draft.format === 'clue-drop'
        ? { ...draft, clues: draft.clues.map((c) => c.trim()).filter(Boolean) }
        : draft

    let saved: HookItem
    if (editingId) {
      const prev = hooks.find((h) => h.id === editingId)
      saved = {
        ...(cleanedDraft as HookItem),
        id: editingId,
        createdAt: prev?.createdAt ?? new Date().toISOString(),
        timesPlayed: prev?.timesPlayed ?? 0,
      }
      actions.updateHook(saved)
    } else {
      saved = actions.createHook({
        ...cleanedDraft,
        teaserLabel:
          cleanedDraft.teaserLabel.trim() ||
          `${FORMAT_META_BY_ID[cleanedDraft.format].shortLabel} · ${cleanedDraft.subject}`,
      })
    }

    playHookSound('save', muted)
    setWizardOpen(false)
    if (andPlay) {
      startPlay(saved)
    }
  }

  const handleImageUpload = (file: File | undefined) => {
    if (!file || draft.format !== 'mystery-zoom') return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft({ ...draft, customImageDataUrl: reader.result })
        actions.logEvent(`Loaded custom image "${file.name}" for Mystery Zoom`)
      }
    }
    reader.readAsDataURL(file)
  }

  const filteredAwardStudents = useMemo(() => {
    const q = awardSearch.trim().toLowerCase()
    if (!q) return presentStudents
    return presentStudents.filter((s) => s.name.toLowerCase().includes(q))
  }, [presentStudents, awardSearch])

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant A — Card Library + 3-Step Modal Wizard + Full-Stage Theater"
      headerExtra={
        <button
          type="button"
          onClick={() => openNewWizard('clue-drop')}
          className="tactile-press flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#111111] px-3.5 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Hook</span>
        </button>
      }
    >
      {/* Top Filter + Search Bar */}
      <section className="mb-5 flex flex-col gap-3 rounded-lg border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter Hooks by format"
          >
            <button
              type="button"
              onClick={() => setFormatFilter('all')}
              aria-pressed={formatFilter === 'all'}
              className={`tactile-press min-h-10 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold uppercase ${
                formatFilter === 'all'
                  ? 'bg-[#111111] text-[#60A5FA] shadow-[3px_3px_0_#2563EB]'
                  : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              All ({hooks.length})
            </button>
            {HOOK_FORMATS.map((fmt) => {
              const count = hooks.filter((h) => h.format === fmt.id).length
              const active = formatFilter === fmt.id
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setFormatFilter(fmt.id)}
                  aria-pressed={active}
                  className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold uppercase ${
                    active
                      ? 'text-white shadow-[3px_3px_0_#111111]'
                      : 'bg-white text-[#111111] hover:bg-[#F7F5EE]'
                  }`}
                  style={active ? { backgroundColor: fmt.accentBg } : undefined}
                >
                  <FormatIcon format={fmt.id} className="h-3.5 w-3.5" />
                  <span>{fmt.shortLabel}</span>
                  <span className="font-mono-num opacity-85">({count})</span>
                </button>
              )
            })}
          </div>

          <search className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <label htmlFor="variant-a-search" className="sr-only">
              Search Hooks
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              id="variant-a-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject or label..."
              className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-medium placeholder:text-neutral-500"
            />
          </search>
        </div>

        <p className="text-xs font-medium text-neutral-600">
          Teacher-wide Hook library — playable in any Class.{' '}
          {hideTitles
            ? 'Spoiler Shield is ON: secret Lesson Titles stay masked on the projector until you peek or Reveal.'
            : 'Titles Visible mode: great for prep before students arrive.'}
        </p>
      </section>

      {/* Hook Card Grid */}
      {filteredHooks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border-[3px] border-dashed border-[#111111] bg-white p-10 text-center">
          <p className="text-xl font-bold">No Hooks match your filter.</p>
          <p className="mt-1 text-sm text-neutral-600">
            Create a fresh Lesson Hook in under a minute.
          </p>
          <button
            type="button"
            onClick={() =>
              openNewWizard(formatFilter === 'all' ? 'clue-drop' : formatFilter)
            }
            className="tactile-press mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Hook
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredHooks.map((hook) => {
            const meta = FORMAT_META_BY_ID[hook.format]
            const steps = getHookStepCount(hook)
            const titleVisible = !hideTitles || Boolean(peekedIds[hook.id])
            return (
              <article
                key={hook.id}
                className="flex flex-col overflow-hidden rounded-lg border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
              >
                {/* Color-block top bar */}
                <div
                  className="flex items-center justify-between border-b-[3px] border-[#111111] px-4 py-2.5"
                  style={{ backgroundColor: meta.accentTint }}
                >
                  <FormatBadge format={hook.format} compact />
                  <div className="flex items-center gap-2">
                    <span className="rounded border-[2px] border-[#111111] bg-white px-2 py-0.5 text-xs font-bold">
                      {hook.subject}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-neutral-700">
                      {hook.format === 'clue-drop' && `${steps} clues`}
                      {hook.format === 'mystery-zoom' && `${steps} zooms`}
                      {hook.format === 'emoji-rebus' && `${hook.emojis.length} emojis`}
                      {hook.format === 'odd-wyr' &&
                        (hook.subMode === 'odd-one-out' ? '4 tiles' : '2 choices')}
                    </span>
                  </div>
                </div>

                {/* Card body */}
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-neutral-500 uppercase">
                      {hook.teaserLabel}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      {titleVisible ? (
                        <h2 className="text-xl font-bold leading-tight text-[#111111]">
                          {hook.lessonTitle}
                        </h2>
                      ) : (
                        <div className="bg-stealth-hatch flex flex-1 items-center gap-2 rounded border-[2px] border-[#111111] px-3 py-1.5 text-xs font-bold tracking-wider text-[#60A5FA] uppercase">
                          <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Secret Lesson Hidden</span>
                        </div>
                      )}
                      {hideTitles && (
                        <button
                          type="button"
                          onClick={() =>
                            setPeekedIds((prev) => ({
                              ...prev,
                              [hook.id]: !prev[hook.id],
                            }))
                          }
                          aria-label={
                            titleVisible
                              ? `Hide secret title for ${hook.teaserLabel}`
                              : `Peek secret title for ${hook.teaserLabel}`
                          }
                          title={titleVisible ? 'Hide title' : 'Peek secret title'}
                          className="tactile-press flex h-9 w-9 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF]"
                        >
                          {titleVisible ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mini format preview strip (spoiler-free!) */}
                  <div className="rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-3 py-2 text-xs text-neutral-700">
                    {hook.format === 'clue-drop' && (
                      <p className="line-clamp-2">
                        <strong className="text-[#111111]">Clue 1:</strong>{' '}
                        {hook.clues[0]}
                      </p>
                    )}
                    {hook.format === 'emoji-rebus' && (
                      <p className="text-base tracking-widest" aria-label="Emoji preview">
                        {hook.emojis.join(' + ')} = ?
                      </p>
                    )}
                    {hook.format === 'mystery-zoom' && (
                      <p className="font-medium">
                        Mode: <strong className="uppercase">{hook.zoomMode}</strong> ·{' '}
                        {hook.customImageDataUrl ? 'Custom Upload' : `Built-in scene`}
                      </p>
                    )}
                    {hook.format === 'odd-wyr' && (
                      <p className="line-clamp-2">
                        <strong className="text-[#111111]">{hook.prompt}</strong>{' '}
                        ({hook.options.join(' · ')})
                      </p>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-auto flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startPlay(hook)}
                      className="tactile-press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Play Hook</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditWizard(hook)}
                      aria-label={`Edit ${hook.teaserLabel}`}
                      title="Edit Hook"
                      className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        actions.duplicateHook(hook.id)
                        playHookSound('tap', muted)
                      }}
                      aria-label={`Duplicate ${hook.teaserLabel}`}
                      title="Duplicate Hook"
                      className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        actions.deleteHook(hook.id)
                        playHookSound('tap', muted)
                      }}
                      aria-label={`Delete ${hook.teaserLabel}`}
                      title="Delete Hook"
                      className="tactile-press flex h-11 w-11 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white text-[#DC2626] shadow-[3px_3px_0_#111111] hover:bg-[#FEF2F2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* 3-Step Authoring Modal Wizard (<dialog>) */}
      <NativeDialog
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        labelledBy={wizardTitleId}
        className="w-full max-w-2xl"
      >
        <div className="flex max-h-[88vh] flex-col overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] shadow-[8px_8px_0_#111111]">
          {/* Wizard Header */}
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3.5 text-white">
            <h2 id={wizardTitleId} className="text-xl font-bold uppercase">
              {editingId ? 'Edit Lesson Hook' : 'Create Lesson Hook'}
            </h2>
            <button
              type="button"
              onClick={() => setWizardOpen(false)}
              aria-label="Close wizard"
              className="flex h-9 w-9 items-center justify-center rounded-md border-[2px] border-[#111111] bg-white text-[#111111]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Stepper Nav (Modern Web Guidance accessible multi-step progress) */}
          <nav
            aria-label="Authoring progress"
            className="border-b-[2px] border-[#111111] bg-white px-5 py-2.5"
          >
            <ol className="flex items-center gap-2 text-xs font-bold uppercase">
              {(
                [
                  [1, '1. Format'],
                  [2, '2. Teaser Content'],
                  [3, '3. Secret Reveal'],
                ] as const
              ).map(([num, label]) => {
                const active = wizardStep === num
                return (
                  <li key={num} className="flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null)
                        setWizardStep(num)
                      }}
                      aria-current={active ? 'step' : undefined}
                      className={`w-full rounded border-[2px] border-[#111111] px-2.5 py-1.5 text-center ${
                        active
                          ? 'bg-[#111111] text-[#60A5FA]'
                          : 'bg-[#F7F5EE] text-neutral-700 hover:bg-[#EFF6FF]'
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>

          {/* Wizard Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {formError && (
              <div
                role="alert"
                className="rounded-md border-[2px] border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-bold text-[#DC2626]"
              >
                {formError}
              </div>
            )}

            {/* STEP 1: Format + Meta */}
            {wizardStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    className="text-lg font-bold outline-none"
                  >
                    Choose a Hook Format
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(createStarterDraft(draft.format))
                      playHookSound('tap', muted)
                    }}
                    className="rounded border-[2px] border-[#111111] bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#EFF6FF]"
                  >
                    Fill starter example
                  </button>
                </div>

                <fieldset>
                  <legend className="sr-only">Hook format</legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {HOOK_FORMATS.map((fmt) => {
                      const checked = draft.format === fmt.id
                      return (
                        <label
                          key={fmt.id}
                          className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border-[3px] border-[#111111] p-3.5 ${
                            checked
                              ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]'
                              : 'bg-white hover:bg-[#F7F5EE]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 font-bold">
                              <input
                                type="radio"
                                name="wizard-format"
                                value={fmt.id}
                                checked={checked}
                                onChange={() => switchDraftFormat(fmt.id)}
                                className="h-4 w-4 accent-[#2563EB]"
                              />
                              <FormatIcon format={fmt.id} className="h-4 w-4" />
                              <span>{fmt.label}</span>
                            </span>
                          </div>
                          <span className="text-xs text-neutral-700">
                            {fmt.tagline}
                          </span>
                          <span className="font-mono-num text-[11px] font-semibold text-neutral-500">
                            {fmt.storageNote}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wa-subject"
                      className="mb-1 block text-xs font-bold uppercase"
                    >
                      Subject
                    </label>
                    <select
                      id="wa-subject"
                      value={draft.subject}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          subject: e.target.value as HookSubject,
                        })
                      }
                      className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-semibold"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="wa-teaser-label"
                      className="mb-1 block text-xs font-bold uppercase"
                    >
                      Spoiler-Free Card Label
                    </label>
                    <input
                      id="wa-teaser-label"
                      type="text"
                      value={draft.teaserLabel}
                      onChange={(e) =>
                        setDraft({ ...draft, teaserLabel: e.target.value })
                      }
                      placeholder="e.g. Tuesday Science Warm-Up"
                      className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-medium"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Format-Specific Content Builder */}
            {wizardStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    className="flex items-center gap-2 text-lg font-bold outline-none"
                  >
                    <span>Build Teaser:</span>
                    <FormatBadge format={draft.format} compact />
                  </h3>
                </div>

                {/* CLUE DROP AUTHORING */}
                {draft.format === 'clue-drop' && (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-neutral-600">
                      Write 2 to 5 clues ordered from <strong>vague</strong> (Clue 1)
                      to <strong>obvious</strong> (final clue).
                    </p>
                    {draft.clues.map((clue, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 rounded-md border-[2px] border-[#111111] bg-white p-2.5"
                      >
                        <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-[#0D9488] font-mono-num text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div className="flex-1">
                          <label
                            htmlFor={`wa-clue-${idx}`}
                            className="mb-1 block text-[11px] font-bold text-neutral-600 uppercase"
                          >
                            Clue {idx + 1}{' '}
                            {idx === 0
                              ? '(Most Vague)'
                              : idx === draft.clues.length - 1
                                ? '(Most Obvious)'
                                : ''}
                          </label>
                          <input
                            id={`wa-clue-${idx}`}
                            type="text"
                            value={clue}
                            onChange={(e) => {
                              const next = [...draft.clues]
                              next[idx] = e.target.value
                              setDraft({ ...draft, clues: next })
                              setFormError(null)
                            }}
                            className="min-h-11 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-3 text-sm font-medium"
                          />
                        </div>
                        <div className="flex flex-col gap-1 pt-5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const next = [...draft.clues]
                              ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                              setDraft({ ...draft, clues: next })
                            }}
                            aria-label={`Move clue ${idx + 1} up`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#111111] bg-[#F7F5EE] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.clues.length - 1}
                            onClick={() => {
                              const next = [...draft.clues]
                              ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                              setDraft({ ...draft, clues: next })
                            }}
                            aria-label={`Move clue ${idx + 1} down`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-[#111111] bg-[#F7F5EE] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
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
                            className="mt-5 flex h-9 w-9 shrink-0 items-center justify-center rounded border-[2px] border-[#111111] bg-white text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                    {draft.clues.length < 5 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, clues: [...draft.clues, ''] })
                        }
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-dashed border-[#111111] bg-white px-3 text-xs font-bold hover:bg-[#EFF6FF]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add Clue ({draft.clues.length}/5)
                      </button>
                    )}
                  </div>
                )}

                {/* MYSTERY ZOOM AUTHORING */}
                {draft.format === 'mystery-zoom' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase">
                        Image Source (Click image to set zoom focal point)
                      </span>
                      <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-white px-3 text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF]">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Upload Local Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => handleImageUpload(e.target.files?.[0])}
                        />
                      </label>
                    </div>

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
                          className={`rounded border-[2px] border-[#111111] px-2.5 py-1 text-xs font-bold ${
                            !draft.customImageDataUrl && draft.sceneId === sc.id
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-white text-[#111111]'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[11px] font-bold text-neutral-600 uppercase">
                          Focal Point ({draft.focalX}%, {draft.focalY}%) — Click to move
                        </p>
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
                      </div>
                      <div>
                        <p className="mb-1 text-[11px] font-bold text-neutral-600 uppercase">
                          Step 1 Preview (What students see first)
                        </p>
                        <MysteryZoomCanvas
                          sceneId={draft.sceneId}
                          customImageDataUrl={draft.customImageDataUrl}
                          zoomMode={draft.zoomMode}
                          focalX={draft.focalX}
                          focalY={draft.focalY}
                          stepIndex={0}
                          totalSteps={draft.steps}
                          revealed={false}
                          heightClass="h-44"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="wa-zoom-mode"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Effect Style
                        </label>
                        <select
                          id="wa-zoom-mode"
                          value={draft.zoomMode}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              zoomMode: e.target.value as 'both' | 'zoom' | 'pixelate',
                            })
                          }
                          className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-semibold"
                        >
                          <option value="both">Zoom Out + Pixelate</option>
                          <option value="zoom">Zoom Out Only</option>
                          <option value="pixelate">Pixelate Only</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="wa-zoom-steps"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Steps Before Reveal
                        </label>
                        <select
                          id="wa-zoom-steps"
                          value={draft.steps}
                          onChange={(e) =>
                            setDraft({ ...draft, steps: Number(e.target.value) })
                          }
                          className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-semibold"
                        >
                          <option value={3}>3 steps (Fast)</option>
                          <option value={4}>4 steps (Balanced)</option>
                          <option value={5}>5 steps (Suspenseful)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* EMOJI REBUS AUTHORING */}
                {draft.format === 'emoji-rebus' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 rounded-md border-[2px] border-[#111111] bg-white p-3">
                      {draft.emojis.length === 0 ? (
                        <span className="text-xs text-neutral-500">
                          Tap emojis below to build your puzzle...
                        </span>
                      ) : (
                        draft.emojis.map((em, i) => (
                          <button
                            key={`${em}-${i}`}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                emojis: draft.emojis.filter((_, idx) => idx !== i),
                              })
                            }
                            title="Click to remove"
                            className="flex h-12 w-12 items-center justify-center rounded-md border-[2px] border-[#111111] bg-[#F5F3FF] text-2xl shadow-[2px_2px_0_#111111] hover:bg-[#FEF2F2]"
                          >
                            {em}
                          </button>
                        ))
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {EMOJI_BANK.map((em) => (
                        <button
                          key={em}
                          type="button"
                          disabled={draft.emojis.length >= 6}
                          onClick={() =>
                            setDraft({ ...draft, emojis: [...draft.emojis, em] })
                          }
                          className="flex h-10 w-10 items-center justify-center rounded border-[2px] border-[#111111] bg-white text-xl hover:bg-[#EFF6FF] disabled:opacity-40"
                        >
                          {em}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <label htmlFor="wa-custom-emoji" className="sr-only">
                        Add custom emoji
                      </label>
                      <input
                        id="wa-custom-emoji"
                        type="text"
                        value={emojiCustom}
                        onChange={(e) => setEmojiCustom(e.target.value)}
                        placeholder="Or type/paste any emoji..."
                        className="min-h-10 flex-1 rounded border-[2px] border-[#111111] bg-white px-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const v = emojiCustom.trim()
                          if (v && draft.emojis.length < 6) {
                            setDraft({ ...draft, emojis: [...draft.emojis, v] })
                            setEmojiCustom('')
                          }
                        }}
                        className="min-h-10 rounded border-[2px] border-[#111111] bg-[#7C3AED] px-3 text-xs font-bold text-white"
                      >
                        Add Tile
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="wa-emoji-mode"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Reveal Pacing
                        </label>
                        <select
                          id="wa-emoji-mode"
                          value={draft.revealMode}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              revealMode: e.target.value as
                                | 'one-by-one'
                                | 'all-at-once',
                            })
                          }
                          className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-semibold"
                        >
                          <option value="one-by-one">Flip tiles one by one</option>
                          <option value="all-at-once">Show full equation at once</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="wa-emoji-hint"
                          className="mb-1 block text-xs font-bold uppercase"
                        >
                          Optional Bonus Hint
                        </label>
                        <input
                          id="wa-emoji-hint"
                          type="text"
                          value={draft.hint}
                          onChange={(e) =>
                            setDraft({ ...draft, hint: e.target.value })
                          }
                          className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* ODD ONE OUT / WYR AUTHORING */}
                {draft.format === 'odd-wyr' && (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      {(
                        [
                          ['odd-one-out', 'Odd One Out (4 tiles)'],
                          ['would-you-rather', 'Would You Rather (2 choices)'],
                        ] as const
                      ).map(([sub, label]) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              subMode: sub,
                              prompt:
                                sub === 'odd-one-out'
                                  ? 'Which one does NOT belong?'
                                  : 'Would you rather...',
                              options:
                                sub === 'odd-one-out'
                                  ? [
                                      draft.options[0] ?? 'Option A',
                                      draft.options[1] ?? 'Option B',
                                      draft.options[2] ?? 'Option C',
                                      draft.options[3] ?? 'Option D',
                                    ]
                                  : [
                                      draft.options[0] ?? 'Choice A',
                                      draft.options[1] ?? 'Choice B',
                                    ],
                              oddIndex: sub === 'odd-one-out' ? 2 : undefined,
                            })
                          }
                          className={`min-h-10 flex-1 rounded-md border-[2px] border-[#111111] px-3 text-xs font-bold ${
                            draft.subMode === sub
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-white text-[#111111]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <label
                        htmlFor="wa-odd-prompt"
                        className="mb-1 block text-xs font-bold uppercase"
                      >
                        Prompt Question
                      </label>
                      <input
                        id="wa-odd-prompt"
                        type="text"
                        value={draft.prompt}
                        onChange={(e) =>
                          setDraft({ ...draft, prompt: e.target.value })
                        }
                        className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm font-semibold"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {draft.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className="rounded-md border-[2px] border-[#111111] bg-white p-2.5"
                        >
                          <div className="mb-1 flex items-center justify-between">
                            <label
                              htmlFor={`wa-opt-${idx}`}
                              className="text-[11px] font-bold uppercase"
                            >
                              Option {String.fromCharCode(65 + idx)}
                            </label>
                            {draft.subMode === 'odd-one-out' && (
                              <label className="flex items-center gap-1 text-[11px] font-bold text-[#E11D48]">
                                <input
                                  type="radio"
                                  name="wa-odd-index"
                                  checked={draft.oddIndex === idx}
                                  onChange={() =>
                                    setDraft({ ...draft, oddIndex: idx })
                                  }
                                  className="accent-[#E11D48]"
                                />
                                Odd one
                              </label>
                            )}
                          </div>
                          <input
                            id={`wa-opt-${idx}`}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...draft.options]
                              next[idx] = e.target.value
                              setDraft({ ...draft, options: next })
                            }}
                            className="min-h-10 w-full rounded border-[2px] border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label
                        htmlFor="wa-why"
                        className="mb-1 block text-xs font-bold uppercase"
                      >
                        Connection Note (Shown at Reveal)
                      </label>
                      <input
                        id="wa-why"
                        type="text"
                        value={draft.whyNote}
                        onChange={(e) =>
                          setDraft({ ...draft, whyNote: e.target.value })
                        }
                        className="min-h-11 w-full rounded-md border-[2px] border-[#111111] bg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: Secret Lesson Reveal */}
            {wizardStep === 3 && (
              <div className="space-y-4">
                <h3
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="text-lg font-bold outline-none"
                >
                  Set the Secret Lesson Reveal
                </h3>

                <div>
                  <label
                    htmlFor="wa-lesson-title"
                    className="mb-1 block text-xs font-bold uppercase"
                  >
                    Secret Lesson Title <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="wa-lesson-title"
                    type="text"
                    required
                    value={draft.lessonTitle}
                    onChange={(e) => {
                      setDraft({ ...draft, lessonTitle: e.target.value })
                      setFormError(null)
                    }}
                    className="min-h-12 w-full rounded-md border-[2px] border-[#111111] bg-white px-3.5 text-lg font-bold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wa-reveal-subtext"
                    className="mb-1 block text-xs font-bold uppercase"
                  >
                    One-Line Lesson Intro (Optional)
                  </label>
                  <textarea
                    id="wa-reveal-subtext"
                    rows={2}
                    value={draft.revealSubtext}
                    onChange={(e) =>
                      setDraft({ ...draft, revealSubtext: e.target.value })
                    }
                    className="w-full rounded-md border-[2px] border-[#111111] bg-white p-3 text-sm font-medium"
                  />
                </div>

                {/* Compact Reveal Card Preview */}
                <div className="rounded-lg border-[3px] border-[#111111] bg-[#111111] p-4 text-center text-white shadow-[4px_4px_0_#2563EB]">
                  <p className="font-mono-num text-[11px] font-bold tracking-widest text-[#60A5FA] uppercase">
                    Today’s Lesson Reveal Preview
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {draft.lessonTitle.trim() || 'Untitled Lesson'}
                  </p>
                  {draft.revealSubtext.trim() && (
                    <p className="mt-1 text-xs text-neutral-300">
                      {draft.revealSubtext}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Wizard Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#111111] bg-white px-5 py-3">
            <button
              type="button"
              onClick={() => {
                setFormError(null)
                if (wizardStep === 1) setWizardOpen(false)
                else setWizardStep((s) => (s - 1) as 1 | 2 | 3)
              }}
              className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {wizardStep === 1 ? 'Cancel' : 'Back'}
            </button>

            <div className="flex items-center gap-2">
              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 2) {
                      const err = validateStep2()
                      if (err) {
                        setFormError(err)
                        return
                      }
                    }
                    setFormError(null)
                    setWizardStep((s) => (s + 1) as 1 | 2 | 3)
                  }}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleSaveWizard(false)}
                    className="tactile-press min-h-11 rounded-md border-[2px] border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111]"
                  >
                    Save to Library
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveWizard(true)}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Save &amp; Play Now
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </NativeDialog>

      {/* Full-Stage Theater Overlay (Play-to-Reveal) */}
      {playingHook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Playing Lesson Hook: ${playingHook.teaserLabel}`}
          data-lock-switcher="true"
          className="fixed inset-0 z-40 flex flex-col bg-[#F7F5EE] text-[#111111]"
        >
          {/* Theater Top Strip */}
          <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#2563EB] px-6 py-3 text-white">
            <div className="flex items-center gap-3">
              <FormatBadge format={playingHook.format} />
              <span className="rounded border-[2px] border-[#111111] bg-white px-2.5 py-0.5 text-xs font-bold text-[#111111] uppercase">
                {playingHook.subject}
              </span>
              <span className="hidden text-sm font-bold text-blue-100 sm:inline">
                {playingHook.teaserLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStepIdx(0)
                  setPlayPhase('stepping')
                  setEliminatedTiles([])
                  setAwardedGuesser(null)
                  setSelectedGuesserId(null)
                  playHookSound('tap', muted)
                }}
                className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-white px-3 text-xs font-bold text-[#111111]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restart
              </button>
              <button
                type="button"
                onClick={closePlay}
                className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#111111] px-3.5 text-xs font-bold text-[#60A5FA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Exit Stage (Esc)
              </button>
            </div>
          </div>

          {/* Theater Center Stage */}
          <div className="bg-paper-dots relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-6">
            {playPhase === 'revealed' && <ConfettiBurst burstKey={burstKey} />}

            <div className="w-full max-w-4xl space-y-5">
              {/* Format Visual Stage */}
              {playingHook.format === 'clue-drop' && (
                <div className="space-y-3">
                  {playingHook.clues.slice(0, stepIdx + 1).map((clue, idx) => {
                    const isLatest = idx === stepIdx && playPhase === 'stepping'
                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-4 rounded-xl border-[3px] border-[#111111] p-4 sm:p-5 ${
                          isLatest
                            ? 'bg-white shadow-[6px_6px_0_#2563EB]'
                            : 'bg-white/90 shadow-[3px_3px_0_#111111]'
                        }`}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-[2px] border-[#111111] bg-[#0D9488] font-mono-num text-xl font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <p className="text-xl font-bold leading-snug sm:text-3xl">
                          {clue}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}

              {playingHook.format === 'mystery-zoom' && (
                <div className="mx-auto max-w-3xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold uppercase">
                    <span className="rounded border-[2px] border-[#111111] bg-white px-2.5 py-1 font-mono-num">
                      {playPhase === 'revealed'
                        ? '1x FULL CLARITY'
                        : `ZOOM STEP ${stepIdx + 1} OF ${totalSteps}`}
                    </span>
                    <span className="text-neutral-600">
                      Mode: {playingHook.zoomMode}
                    </span>
                  </div>
                  <MysteryZoomCanvas
                    sceneId={playingHook.sceneId}
                    customImageDataUrl={playingHook.customImageDataUrl}
                    zoomMode={playingHook.zoomMode}
                    focalX={playingHook.focalX}
                    focalY={playingHook.focalY}
                    stepIndex={stepIdx}
                    totalSteps={totalSteps}
                    revealed={playPhase === 'revealed'}
                    heightClass="h-72 sm:h-[420px]"
                  />
                </div>
              )}

              {playingHook.format === 'emoji-rebus' && (
                <div className="space-y-5 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                    {playingHook.emojis.map((em, idx) => {
                      const shown =
                        playingHook.revealMode === 'all-at-once' ||
                        playPhase !== 'stepping' ||
                        idx <= stepIdx
                      return (
                        <div key={idx} className="flex items-center gap-3">
                          <div
                            className={`flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-[#111111] text-5xl shadow-[5px_5px_0_#111111] sm:h-32 sm:w-32 sm:text-7xl ${
                              shown ? 'bg-white' : 'bg-[#111111] text-[#60A5FA]'
                            }`}
                          >
                            {shown ? (
                              <span role="img" aria-label={`Clue emoji ${idx + 1}`}>
                                {em}
                              </span>
                            ) : (
                              <span className="font-mono-num text-4xl font-extrabold">
                                ?
                              </span>
                            )}
                          </div>
                          {idx < playingHook.emojis.length - 1 && (
                            <span className="font-mono-num text-3xl font-extrabold text-neutral-500">
                              +
                            </span>
                          )}
                        </div>
                      )
                    })}
                    <span className="font-mono-num text-3xl font-extrabold text-neutral-500">
                      =
                    </span>
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-[3px] border-[#111111] bg-[#7C3AED] font-mono-num text-5xl font-extrabold text-white shadow-[5px_5px_0_#111111] sm:h-32 sm:w-32">
                      ?
                    </div>
                  </div>

                  {playingHook.hint.trim() &&
                    (playPhase !== 'stepping' ||
                      (playingHook.revealMode === 'all-at-once'
                        ? stepIdx >= 1
                        : stepIdx >= playingHook.emojis.length)) && (
                      <div className="mx-auto inline-flex items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#F5F3FF] px-5 py-3 text-lg font-bold shadow-[4px_4px_0_#111111]">
                        <HelpCircle className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
                        <span>Hint: {playingHook.hint}</span>
                      </div>
                    )}
                </div>
              )}

              {playingHook.format === 'odd-wyr' && (
                <div className="space-y-4">
                  <h2 className="text-center text-3xl font-bold sm:text-4xl">
                    {playingHook.prompt}
                  </h2>

                  {playingHook.subMode === 'odd-one-out' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {playingHook.options.map((opt, idx) => {
                        const isOdd =
                          playPhase === 'revealed' && playingHook.oddIndex === idx
                        const isEliminated = eliminatedTiles.includes(idx)
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setEliminatedTiles((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((i) => i !== idx)
                                  : [...prev, idx],
                              )
                              playHookSound('tap', muted)
                            }}
                            className={`tactile-press flex min-h-28 items-center gap-4 rounded-xl border-[3px] border-[#111111] p-5 text-left shadow-[5px_5px_0_#111111] ${
                              isOdd
                                ? 'bg-[#16A34A] text-white'
                                : isEliminated
                                  ? 'bg-neutral-200 text-neutral-500 line-through opacity-70'
                                  : 'bg-white hover:bg-[#EFF6FF]'
                            }`}
                          >
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-[2px] border-[#111111] bg-[#111111] font-mono-num text-2xl font-extrabold text-[#60A5FA]">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="text-2xl font-bold sm:text-3xl">
                              {opt}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
                          className={`tactile-press flex min-h-48 flex-col items-center justify-between rounded-xl border-[3px] border-[#111111] p-6 text-center shadow-[6px_6px_0_#111111] ${
                            idx === 0
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#E11D48] text-white'
                          }`}
                        >
                          <span className="rounded border-[2px] border-[#111111] bg-white px-3 py-0.5 text-xs font-extrabold text-[#111111] uppercase">
                            Option {idx === 0 ? 'A' : 'B'} · Tap to count hands
                          </span>
                          <span className="my-3 text-2xl font-bold sm:text-3xl">
                            {opt}
                          </span>
                          <span className="rounded-md border-[2px] border-[#111111] bg-[#111111] px-4 py-1 font-mono-num text-xl font-extrabold text-white">
                            {wyrVotes[idx]} hands
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {playPhase === 'revealed' && playingHook.whyNote && (
                    <p className="rounded-lg border-[2px] border-[#111111] bg-white px-4 py-3 text-center text-lg font-bold">
                      {playingHook.whyNote}
                    </p>
                  )}
                </div>
              )}

              {/* GUESS THE LESSON Lock-in Beat */}
              {playPhase === 'guess' && (
                <div className="animate-stamp-slam rounded-2xl border-[4px] border-[#111111] bg-[#2563EB] p-6 text-center text-white shadow-[8px_8px_0_#111111]">
                  <p className="font-mono-num text-sm font-bold tracking-widest text-blue-100 uppercase">
                    All Clues Out — Hands Up!
                  </p>
                  <p className="mt-1 text-4xl font-extrabold tracking-tight uppercase sm:text-6xl">
                    Guess the Lesson!
                  </p>
                </div>
              )}

              {/* REVEAL FINALE CARD */}
              {playPhase === 'revealed' && (
                <div className="animate-stamp-slam space-y-4 rounded-2xl border-[4px] border-[#111111] bg-[#111111] p-6 text-center text-white shadow-[8px_8px_0_#2563EB] sm:p-8">
                  <div className="inline-flex items-center gap-2 rounded-full border-[2px] border-[#60A5FA] bg-[#2563EB] px-4 py-1 text-xs font-extrabold tracking-widest uppercase">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Today’s Lesson Is...
                  </div>
                  <h2 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
                    {playingHook.lessonTitle}
                  </h2>
                  {playingHook.revealSubtext && (
                    <p className="mx-auto max-w-2xl text-lg font-medium text-blue-100 sm:text-xl">
                      {playingHook.revealSubtext}
                    </p>
                  )}

                  {/* Optional Inline First Guesser Point Strip */}
                  <div className="mt-4 rounded-xl border-[2px] border-white/25 bg-white/10 p-4 text-left">
                    {awardedGuesser ? (
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-base font-bold text-[#86EFAC]">
                          <Check className="h-5 w-5" aria-hidden="true" />
                          {awardedGuesser}
                        </span>
                        <button
                          type="button"
                          onClick={closePlay}
                          className="min-h-10 rounded-md border-[2px] border-[#111111] bg-white px-4 text-sm font-bold text-[#111111]"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#60A5FA] uppercase">
                            <Award className="h-4 w-4" aria-hidden="true" />
                            Optional: Award First Correct Guesser ({ctx.activeClass.name})
                          </span>
                          <input
                            type="search"
                            aria-label="Filter present Students"
                            value={awardSearch}
                            onChange={(e) => setAwardSearch(e.target.value)}
                            placeholder="Filter student..."
                            className="min-h-9 rounded border border-white/30 bg-[#111111] px-2.5 text-xs text-white placeholder:text-neutral-400"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {filteredAwardStudents.map((st) => {
                            const selected = selectedGuesserId === st.id
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setSelectedGuesserId(st.id)}
                                className={`flex min-h-10 items-center gap-2 rounded-md border-[2px] px-2.5 py-1 text-xs font-bold ${
                                  selected
                                    ? 'border-white bg-[#2563EB] text-white'
                                    : 'border-white/25 bg-[#1E293B] text-white hover:border-white'
                                }`}
                              >
                                <DoodleAvatar
                                  avatar={st.avatar}
                                  size={24}
                                  className="rounded-full border border-[#111111]"
                                />
                                <span>{st.name}</span>
                              </button>
                            )
                          })}
                        </div>

                        {selectedGuesserId && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {[
                              { pts: 1, label: 'Good Try +1' },
                              { pts: 2, label: 'First Guesser +2' },
                              { pts: 3, label: 'Brilliant +3' },
                            ].map((opt) => (
                              <button
                                key={opt.pts}
                                type="button"
                                onClick={() => {
                                  const st = presentStudents.find(
                                    (s) => s.id === selectedGuesserId,
                                  )
                                  if (!st) return
                                  actions.awardPoint(
                                    st.id,
                                    opt.pts,
                                    playingHook.lessonTitle,
                                  )
                                  playHookSound('point', muted)
                                  setAwardedGuesser(
                                    `Awarded +${opt.pts} Point${opt.pts > 1 ? 's' : ''} to ${st.name}!`,
                                  )
                                }}
                                className="tactile-press min-h-10 rounded-md border-[2px] border-[#111111] bg-[#16A34A] px-3.5 text-xs font-extrabold text-white shadow-[2px_2px_0_#000]"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Theater Bottom Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#111111] bg-white px-6 py-3.5">
            {/* Progress Pips */}
            <div className="flex items-center gap-1.5" aria-label="Hook progress">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-8 rounded-sm border-[2px] border-[#111111] ${
                    playPhase !== 'stepping' || i <= stepIdx
                      ? 'bg-[#2563EB]'
                      : 'bg-[#F7F5EE]'
                  }`}
                />
              ))}
              <span
                className={`h-3.5 w-8 rounded-sm border-[2px] border-[#111111] ${
                  playPhase === 'revealed'
                    ? 'bg-[#16A34A]'
                    : playPhase === 'guess'
                      ? 'bg-[#111111]'
                      : 'bg-[#F7F5EE]'
                }`}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={playPhase === 'stepping' && stepIdx === 0}
                onClick={stepBackPlay}
                className="tactile-press inline-flex min-h-12 items-center gap-1.5 rounded-md border-[2px] border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>

              {playPhase !== 'revealed' && (
                <>
                  <button
                    type="button"
                    onClick={triggerRevealNow}
                    className="tactile-press min-h-12 rounded-md border-[2px] border-[#111111] bg-white px-4 text-sm font-bold hover:bg-[#EFF6FF]"
                  >
                    Skip to Reveal (R)
                  </button>
                  <button
                    type="button"
                    onClick={advancePlay}
                    className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-md border-[3px] border-[#111111] bg-[#2563EB] px-6 text-base font-extrabold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span>
                      {playPhase === 'guess'
                        ? 'REVEAL LESSON!'
                        : stepIdx < totalSteps - 1
                          ? `Next Step (${stepIdx + 2}/${totalSteps})`
                          : 'Guess the Lesson!'}
                    </span>
                    <kbd className="rounded bg-[#111111] px-1.5 py-0.5 font-mono-num text-[11px] text-[#60A5FA]">
                      Space
                    </kbd>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
