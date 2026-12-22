import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Copy, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react'
import { shouldIgnoreSpaceShortcut } from '../model/dom'
import {
  FORMAT_META_BY_ID,
  getBuiltInSceneLabel,
  getHookStepCount,
  HOOK_FORMATS,
} from '../model/hooks'
import { playHookSound } from '../model/hooksSound'
import { getImageBlob } from '../model/imageStore'
import type { Classroom, HookDraft, HookFormat, HookRecord } from '../model/types'
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog'
import { HookTheaterDialog } from './HookTheaterDialog'
import {
  HookFormatBadge,
  HookFormatIcon,
  HookWizardDialog,
} from './HookWizardDialog'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface HooksToolProps {
  hooks: HookRecord[]
  customSubjects: string[]
  activeClass: Classroom | null
  muted: boolean
  wizardRequestKey: number
  imageStorageWarning: string | null
  onDismissStorageWarning: () => void
  onAddCustomSubject: (name: string) => { ok: true; subject: string } | { ok: false; error: string }
  onDeleteCustomSubject: (name: string) => void
  onSaveHook: (
    draft: HookDraft,
    editingId: string | null,
    pendingBlob: Blob | null,
  ) => Promise<HookRecord | null>
  onDuplicateHook: (hookId: string) => Promise<void>
  onDeleteHook: (hookId: string) => void
  onMarkPlayed: (hookId: string) => void
  onAwardPoints: (studentId: string, amount: number) => void
}

function renderSpoilerFreePreview(hook: HookRecord, isImageMissing: boolean) {
  switch (hook.format) {
    case 'mystery-zoom': {
      const modeLabel =
        hook.zoomMode === 'both'
          ? 'Zoom + Pixelate'
          : hook.zoomMode === 'zoom'
            ? 'Zoom Only'
            : 'Pixelate Only'
      return (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium">
            Mode: <strong className="uppercase">{modeLabel}</strong> ·{' '}
            {hook.image.kind === 'upload'
              ? 'Custom Upload'
              : getBuiltInSceneLabel(hook.image.sceneId)}
          </p>
          {isImageMissing && (
            <span className="bg-absent-hatch inline-flex items-center gap-1 rounded border-2 border-[#DC2626] px-2 py-0.5 text-[11px] font-extrabold text-[#DC2626] uppercase">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Image missing
            </span>
          )}
        </div>
      )
    }
    case 'clue-drop':
      return (
        <p className="line-clamp-2">
          <strong className="text-[#111111]">Clue 1:</strong> {hook.clues[0]}
        </p>
      )
    case 'emoji-rebus':
      return (
        <p className="text-base tracking-widest" aria-label="Emoji preview">
          {hook.emojis.join(' + ')} = ?
        </p>
      )
    case 'odd-wyr':
      return (
        <p className="line-clamp-2">
          <strong className="text-[#111111]">{hook.prompt}</strong> (
          {hook.options.join(' · ')})
        </p>
      )
  }
}

export function HooksTool({
  hooks,
  customSubjects,
  activeClass,
  muted,
  wizardRequestKey,
  imageStorageWarning,
  onDismissStorageWarning,
  onAddCustomSubject,
  onDeleteCustomSubject,
  onSaveHook,
  onDuplicateHook,
  onDeleteHook,
  onMarkPlayed,
  onAwardPoints,
}: HooksToolProps) {
  const [formatFilter, setFormatFilter] = useState<'all' | HookFormat>('all')
  const [query, setQuery] = useState('')
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardFormat, setWizardFormat] = useState<HookFormat>('clue-drop')
  const [editingHook, setEditingHook] = useState<HookRecord | null>(null)
  const [playingHookId, setPlayingHookId] = useState<string | null>(null)
  const [deletingHook, setDeletingHook] = useState<HookRecord | null>(null)
  const [missingImageIds, setMissingImageIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let cancelled = false
    const uploadIds = Array.from(
      new Set(
        hooks
          .filter(
            (h): h is Extract<HookRecord, { format: 'mystery-zoom' }> =>
              h.format === 'mystery-zoom' && h.image.kind === 'upload',
          )
          .map((h) => (h.image as { kind: 'upload'; imageId: string }).imageId),
      ),
    )

    if (uploadIds.length === 0) {
      setMissingImageIds({})
      return
    }

    void Promise.all(
      uploadIds.map(async (id) => [id, (await getImageBlob(id)) === null] as const),
    ).then((entries) => {
      if (cancelled) return
      const next: Record<string, boolean> = {}
      for (const [id, isMissing] of entries) {
        if (isMissing) next[id] = true
      }
      setMissingImageIds(next)
    })

    return () => {
      cancelled = true
    }
  }, [hooks])

  useEffect(() => {
    if (wizardRequestKey > 0) {
      setEditingHook(null)
      setWizardFormat('clue-drop')
      setWizardOpen(true)
    }
  }, [wizardRequestKey])

  useEffect(() => {
    if (wizardOpen || playingHookId || deletingHook) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreSpaceShortcut(e)) return
      e.preventDefault()
      setEditingHook(null)
      setWizardFormat('clue-drop')
      setWizardOpen(true)
      playHookSound('tap', muted)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [wizardOpen, playingHookId, deletingHook, muted])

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
        h.lessonTitle.toLowerCase().includes(q)
      )
    })
  }, [hooks, formatFilter, query])

  const openNewWizard = (initialFormat: HookFormat = 'clue-drop') => {
    setEditingHook(null)
    setWizardFormat(initialFormat)
    setWizardOpen(true)
    playHookSound('tap', muted)
  }

  const openEditWizard = (hook: HookRecord) => {
    setEditingHook(hook)
    setWizardFormat(hook.format)
    setWizardOpen(true)
    playHookSound('tap', muted)
  }

  const startPlay = (hook: HookRecord) => {
    setPlayingHookId(hook.id)
    onMarkPlayed(hook.id)
    playHookSound('step', muted, 0)
  }

  return (
    <div className="space-y-5">
      {/* Filter + Search Bar */}
      <section className="flex flex-col gap-3 rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]">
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
              className={`tactile-press min-h-11 rounded-md border-2 border-[#111111] px-3.5 text-xs font-bold uppercase ${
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
                  className={`tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] px-3.5 text-xs font-bold uppercase ${
                    active
                      ? 'text-white shadow-[3px_3px_0_#111111]'
                      : 'bg-white text-[#111111] hover:bg-[#F7F5EE]'
                  }`}
                  style={active ? { backgroundColor: fmt.accentBg } : undefined}
                >
                  <HookFormatIcon format={fmt.id} className="h-3.5 w-3.5" />
                  <span>{fmt.shortLabel}</span>
                  <span className="font-mono-num opacity-90">({count})</span>
                </button>
              )
            })}
          </div>

          <div role="search" className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <label htmlFor="hooks-hub-search" className="sr-only">
              Search Hooks
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-600"
              aria-hidden="true"
            />
            <input
              id="hooks-hub-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject, label, or lesson..."
              className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] py-2 pr-3 pl-9 text-sm font-medium placeholder:text-neutral-600"
            />
          </div>
        </div>

        <p className="text-xs font-medium text-neutral-700">
          Teacher-wide Hook library — playable across any Class.
        </p>
      </section>

      {/* Empty States or Card Grid */}
      {hooks.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-white p-10 text-center shadow-[4px_4px_0_#111111]">
          <h2 className="text-xl font-bold">No Hooks yet.</h2>
          <p className="mt-1 text-sm text-neutral-700">
            Create a Lesson Hook teaser in three quick steps to spark curiosity before
            teaching.
          </p>
          <button
            type="button"
            onClick={() => openNewWizard('clue-drop')}
            className="tactile-press mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Hook
          </button>
        </section>
      ) : filteredHooks.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-white p-10 text-center">
          <h2 className="text-xl font-bold">No Hooks match your filter.</h2>
          <p className="mt-1 text-sm text-neutral-700">
            Try clearing your search or create a fresh Hook.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFormatFilter('all')
                setQuery('')
              }}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold shadow-[3px_3px_0_#111111]"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={() =>
                openNewWizard(formatFilter === 'all' ? 'clue-drop' : formatFilter)
              }
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Hook
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredHooks.map((hook) => {
            const meta = FORMAT_META_BY_ID[hook.format]
            const steps = getHookStepCount(hook)
            const isImageMissing =
              hook.format === 'mystery-zoom' &&
              hook.image.kind === 'upload' &&
              Boolean(missingImageIds[hook.image.imageId])
            return (
              <article
                key={hook.id}
                className="flex flex-col overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
              >
                <div
                  className="flex items-center justify-between gap-2 border-b-[3px] border-[#111111] px-4 py-2.5"
                  style={{ backgroundColor: meta.accentTint }}
                >
                  <HookFormatBadge format={hook.format} compact />
                  <div className="flex items-center gap-2">
                    <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 text-xs font-bold">
                      {hook.subject}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-neutral-800">
                      {steps} {steps === 1 ? 'step' : 'steps'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-neutral-600 uppercase">
                      {hook.teaserLabel}
                    </p>
                    <h2 className="mt-1 text-xl font-bold leading-tight text-[#111111]">
                      {hook.lessonTitle}
                    </h2>
                  </div>

                  <div className="rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-xs text-neutral-800">
                    {renderSpoilerFreePreview(hook, isImageMissing)}
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startPlay(hook)}
                      className="tactile-press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Play Hook</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditWizard(hook)}
                      aria-label={`Edit ${hook.teaserLabel}`}
                      title="Edit Hook"
                      className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void onDuplicateHook(hook.id)
                        playHookSound('tap', muted)
                      }}
                      aria-label={`Duplicate ${hook.teaserLabel}`}
                      title="Duplicate Hook"
                      className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingHook(hook)
                        playHookSound('tap', muted)
                      }}
                      aria-label={`Delete ${hook.teaserLabel}`}
                      title="Delete Hook"
                      className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#DC2626] shadow-[3px_3px_0_#111111] hover:bg-[#FEF2F2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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

      <HookWizardDialog
        open={wizardOpen}
        editingHook={editingHook}
        initialFormat={wizardFormat}
        customSubjects={customSubjects}
        muted={muted}
        onClose={() => setWizardOpen(false)}
        onAddCustomSubject={onAddCustomSubject}
        onDeleteCustomSubject={onDeleteCustomSubject}
        onSave={async (draft, editingId, playNow, pendingBlob) => {
          const saved = await onSaveHook(draft, editingId, pendingBlob)
          if (!saved) {
            return false
          }
          setWizardOpen(false)
          if (playNow) {
            startPlay(saved)
          }
          return true
        }}
      />

      <NativeDialog
        open={Boolean(imageStorageWarning)}
        onClose={onDismissStorageWarning}
        labelledBy="hooks-storage-full-title"
        lightDismiss={false}
      >
        <DialogFrame
          titleId="hooks-storage-full-title"
          title="Storage Full"
          onClose={onDismissStorageWarning}
          widthClass="w-[min(92vw,460px)]"
          leading={
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FEF2F2] text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          }
        >
          <div
            role="alert"
            className="mt-4 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-4 text-sm font-bold text-[#DC2626]"
          >
            {imageStorageWarning}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              autoFocus
              onClick={onDismissStorageWarning}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              OK
            </button>
          </div>
        </DialogFrame>
      </NativeDialog>

      <HookTheaterDialog
        hook={playingHook}
        activeClass={activeClass}
        muted={muted}
        onClose={() => setPlayingHookId(null)}
        onAwardPoints={onAwardPoints}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingHook)}
        title="Delete Lesson Hook"
        itemLabel={deletingHook?.lessonTitle ?? 'this Hook'}
        stepOneSummary={`Remove "${deletingHook?.teaserLabel ?? ''}" (${deletingHook?.lessonTitle ?? ''}) from your Teacher-wide Hook library?`}
        stepTwoWarning="This cannot be undone."
        onCancel={() => setDeletingHook(null)}
        onConfirmDelete={() => {
          if (deletingHook) {
            onDeleteHook(deletingHook.id)
          }
        }}
      />
    </div>
  )
}
