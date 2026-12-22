import { useEffect, useId, useRef, useState, type MutableRefObject } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ListOrdered,
  Play,
  Plus,
  Scale,
  Smile,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react'
import {
  createStarterDraft,
  DEFAULT_SUBJECTS,
  EMOJI_BANK,
  FORMAT_META_BY_ID,
  HOOK_FORMATS,
  MAX_SUBJECT_LENGTH,
  normalizeHookDraft,
  validateHookDraftStep2,
} from '../model/hooks'
import { playHookSound } from '../model/hooksSound'
import type {
  ClueDropHook,
  EmojiRebusHook,
  HookDraft,
  HookFormat,
  HookRecord,
  HookSubject,
  OddWyrHook,
} from '../model/types'
import { MysteryZoomEditor } from './MysteryZoomEditor'
import { NativeDialog } from './NativeDialog'

export function HookFormatIcon({
  format,
  className = 'h-4 w-4',
}: {
  format: HookFormat
  className?: string
}) {
  switch (format) {
    case 'mystery-zoom':
      return <ZoomIn className={className} aria-hidden="true" />
    case 'emoji-rebus':
      return <Smile className={className} aria-hidden="true" />
    case 'clue-drop':
      return <ListOrdered className={className} aria-hidden="true" />
    case 'odd-wyr':
      return <Scale className={className} aria-hidden="true" />
  }
}

export function HookFormatBadge({
  format,
  compact = false,
}: {
  format: HookFormat
  compact?: boolean
}) {
  const meta = FORMAT_META_BY_ID[format]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded border-2 border-[#111111] px-2 py-0.5 text-xs font-bold tracking-wide uppercase"
      style={{ backgroundColor: meta.accentBg, color: meta.accentText }}
    >
      <HookFormatIcon format={format} className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  )
}

function ClueDropEditor({
  draft,
  onChange,
  onClearError,
}: {
  draft: Omit<ClueDropHook, 'id' | 'createdAt' | 'timesPlayed'>
  onChange: (next: HookDraft) => void
  onClearError: () => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-neutral-700">
        Write 2 to 5 clues ordered from <strong>vague</strong> (Clue 1) to{' '}
        <strong>obvious</strong> (final clue).
      </p>
      {draft.clues.map((clue, idx) => (
        <div
          key={idx}
          className="flex items-start gap-2 rounded-md border-2 border-[#111111] bg-white p-2.5"
        >
          <span className="font-mono-num mt-6 flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-[#0D9488] text-xs font-bold text-white">
            {idx + 1}
          </span>
          <div className="flex-1">
            <label
              htmlFor={`hook-clue-${idx}`}
              className="mb-1 block text-xs font-bold text-neutral-700 uppercase"
            >
              Clue {idx + 1}{' '}
              {idx === 0
                ? '(Most Vague)'
                : idx === draft.clues.length - 1
                  ? '(Most Obvious)'
                  : ''}
            </label>
            <input
              id={`hook-clue-${idx}`}
              type="text"
              value={clue}
              onChange={(e) => {
                const next = [...draft.clues]
                next[idx] = e.target.value
                onChange({ ...draft, clues: next })
                onClearError()
              }}
              className="min-h-11 w-full rounded border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-medium"
            />
          </div>
          <div className="flex flex-col gap-1 pt-5">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => {
                const next = [...draft.clues]
                ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                onChange({ ...draft, clues: next })
              }}
              aria-label={`Move clue ${idx + 1} up`}
              className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF] disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={idx === draft.clues.length - 1}
              onClick={() => {
                const next = [...draft.clues]
                ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                onChange({ ...draft, clues: next })
              }}
              aria-label={`Move clue ${idx + 1} down`}
              className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded border-2 border-[#111111] bg-[#F7F5EE] hover:bg-[#EFF6FF] disabled:opacity-35"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {draft.clues.length > 2 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...draft,
                  clues: draft.clues.filter((_, i) => i !== idx),
                })
              }
              aria-label={`Remove clue ${idx + 1}`}
              className="tactile-press mt-5 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-white text-[#DC2626] hover:bg-[#FEF2F2]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      {draft.clues.length < 5 && (
        <button
          type="button"
          onClick={() => onChange({ ...draft, clues: [...draft.clues, ''] })}
          className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-dashed border-[#111111] bg-white px-3.5 text-xs font-bold hover:bg-[#EFF6FF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Clue ({draft.clues.length}/5)
        </button>
      )}
    </div>
  )
}

function EmojiRebusEditor({
  draft,
  onChange,
  onClearError,
}: {
  draft: Omit<EmojiRebusHook, 'id' | 'createdAt' | 'timesPlayed'>
  onChange: (next: HookDraft) => void
  onClearError: () => void
}) {
  const [emojiCustom, setEmojiCustom] = useState('')

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-bold text-neutral-700 uppercase">
          Selected Emoji Tiles ({draft.emojis.length}/6) — click tile to remove
        </p>
        <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-md border-2 border-[#111111] bg-white p-3">
          {draft.emojis.length === 0 ? (
            <span className="text-xs text-neutral-600">
              Tap emojis below or add your own (2 to 6 tiles)...
            </span>
          ) : (
            draft.emojis.map((em, i) => (
              <button
                key={`${em}-${i}`}
                type="button"
                onClick={() => {
                  onChange({
                    ...draft,
                    emojis: draft.emojis.filter((_, idx) => idx !== i),
                  })
                  onClearError()
                }}
                aria-label={`Remove tile ${i + 1}: ${em}`}
                title="Click to remove"
                className="tactile-press flex min-h-12 min-w-12 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F5F3FF] text-2xl shadow-[2px_2px_0_#111111] hover:bg-[#FEF2F2]"
              >
                {em}
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Curated emoji bank">
        {EMOJI_BANK.map((em) => (
          <button
            key={em}
            type="button"
            disabled={draft.emojis.length >= 6}
            onClick={() => {
              onChange({ ...draft, emojis: [...draft.emojis, em] })
              onClearError()
            }}
            aria-label={`Add emoji ${em}`}
            className="flex min-h-11 min-w-11 items-center justify-center rounded border-2 border-[#111111] bg-white text-xl hover:bg-[#EFF6FF] disabled:opacity-40"
          >
            {em}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <label htmlFor="hook-custom-emoji" className="sr-only">
          Custom emoji
        </label>
        <input
          id="hook-custom-emoji"
          type="text"
          value={emojiCustom}
          onChange={(e) => setEmojiCustom(e.target.value)}
          placeholder="Or type/paste any emoji..."
          className="min-h-11 flex-1 rounded-md border-2 border-[#111111] bg-white px-3 text-sm"
        />
        <button
          type="button"
          disabled={draft.emojis.length >= 6}
          onClick={() => {
            const v = emojiCustom.trim()
            if (v && draft.emojis.length < 6) {
              onChange({ ...draft, emojis: [...draft.emojis, v] })
              setEmojiCustom('')
              onClearError()
            }
          }}
          className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#7C3AED] px-4 text-xs font-bold text-white shadow-[2px_2px_0_#111111] disabled:opacity-40"
        >
          Add Tile
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hook-emoji-mode"
            className="mb-1 block text-xs font-bold uppercase"
          >
            Reveal Pacing
          </label>
          <select
            id="hook-emoji-mode"
            value={draft.revealMode}
            onChange={(e) =>
              onChange({
                ...draft,
                revealMode: e.target.value as 'one-by-one' | 'all-at-once',
              })
            }
            className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-semibold"
          >
            <option value="one-by-one">One-by-one</option>
            <option value="all-at-once">All-at-once</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="hook-emoji-hint"
            className="mb-1 block text-xs font-bold uppercase"
          >
            Optional Bonus Hint
          </label>
          <input
            id="hook-emoji-hint"
            type="text"
            value={draft.hint}
            onChange={(e) => onChange({ ...draft, hint: e.target.value })}
            placeholder="Optional final clue..."
            className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm"
          />
        </div>
      </div>
    </div>
  )
}

function OddWyrEditor({
  draft,
  onChange,
  onClearError,
}: {
  draft: Omit<OddWyrHook, 'id' | 'createdAt' | 'timesPlayed'>
  onChange: (next: HookDraft) => void
  onClearError: () => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2" role="group" aria-label="Debate format">
        {(
          [
            ['odd-one-out', 'Odd One Out (4 tiles)'],
            ['would-you-rather', 'Would You Rather (2 choices)'],
          ] as const
        ).map(([sub, label]) => (
          <button
            key={sub}
            type="button"
            aria-pressed={draft.subMode === sub}
            onClick={() => {
              onChange({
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
                oddIndex: sub === 'odd-one-out' ? (draft.oddIndex ?? 2) : undefined,
              })
              onClearError()
            }}
            className={`tactile-press min-h-11 flex-1 rounded-md border-2 border-[#111111] px-3 text-xs font-bold ${
              draft.subMode === sub
                ? 'bg-[#E11D48] text-white shadow-[3px_3px_0_#111111]'
                : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div>
        <label
          htmlFor="hook-odd-prompt"
          className="mb-1 block text-xs font-bold uppercase"
        >
          Prompt Question
        </label>
        <input
          id="hook-odd-prompt"
          type="text"
          value={draft.prompt}
          onChange={(e) => {
            onChange({ ...draft, prompt: e.target.value })
            onClearError()
          }}
          className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-semibold"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {draft.options.map((opt, idx) => (
          <div
            key={idx}
            className="rounded-md border-2 border-[#111111] bg-white p-2.5"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor={`hook-opt-${idx}`}
                className="text-xs font-bold uppercase"
              >
                Option {String.fromCharCode(65 + idx)}
              </label>
              {draft.subMode === 'odd-one-out' && (
                <label className="flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-bold text-[#E11D48]">
                  <input
                    type="radio"
                    name="hook-odd-index"
                    checked={draft.oddIndex === idx}
                    onChange={() => onChange({ ...draft, oddIndex: idx })}
                    className="h-4 w-4 accent-[#E11D48]"
                  />
                  Odd one
                </label>
              )}
            </div>
            <input
              id={`hook-opt-${idx}`}
              type="text"
              value={opt}
              onChange={(e) => {
                const next = [...draft.options]
                next[idx] = e.target.value
                onChange({ ...draft, options: next })
                onClearError()
              }}
              className="min-h-11 w-full rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm"
            />
          </div>
        ))}
      </div>

      <div>
        <label htmlFor="hook-why-note" className="mb-1 block text-xs font-bold uppercase">
          Connection Note (Shown at Reveal)
        </label>
        <input
          id="hook-why-note"
          type="text"
          value={draft.whyNote}
          onChange={(e) => onChange({ ...draft, whyNote: e.target.value })}
          placeholder="Explain why the odd one stands out or how the debate connects..."
          className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm"
        />
      </div>
    </div>
  )
}

function SubjectDropdown({
  value,
  customSubjects,
  onSelect,
  onAddCustomSubject,
  onDeleteCustomSubject,
  dismissRef,
  muted,
}: {
  value: HookSubject
  customSubjects: string[]
  onSelect: (subject: HookSubject) => void
  onAddCustomSubject: (name: string) => { ok: true; subject: string } | { ok: false; error: string }
  onDeleteCustomSubject: (name: string) => void
  dismissRef: MutableRefObject<(() => boolean) | null>
  muted: boolean
}) {
  const labelId = useId()
  const newSubjectInputId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const addInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setAdding(false)
        setError(null)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  useEffect(() => {
    if (adding) {
      addInputRef.current?.focus()
    }
  }, [adding])

  useEffect(() => {
    dismissRef.current = () => {
      if (adding) {
        setAdding(false)
        setError(null)
        return true
      }
      if (open) {
        setOpen(false)
        setError(null)
        return true
      }
      return false
    }
    return () => {
      dismissRef.current = null
    }
  }, [adding, open, dismissRef])

  const knownLower = new Set(
    [...DEFAULT_SUBJECTS, ...customSubjects].map((s) => s.toLowerCase()),
  )
  const legacySubject =
    value && !knownLower.has(value.toLowerCase()) ? value : null

  const submitAdd = () => {
    const res = onAddCustomSubject(newSubject)
    if (!res.ok) {
      setError(res.error)
      return
    }
    onSelect(res.subject)
    setNewSubject('')
    setError(null)
    setAdding(false)
    setOpen(false)
    playHookSound('save', muted)
  }

  return (
    <div ref={containerRef} className="relative">
      <span id={labelId} className="mb-1 block text-xs font-bold uppercase">
        Subject
      </span>
      <button
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v)
          setAdding(false)
          setError(null)
        }}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border-2 border-[#111111] bg-white px-3 text-left text-sm font-semibold hover:bg-[#EFF6FF]"
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={labelId}
          className="absolute right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-md border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
        >
          {/* Sticky top + Add Subject row */}
          <div className="sticky top-0 z-10 border-b-2 border-[#111111] bg-[#EFF6FF] p-1.5">
            {!adding ? (
              <button
                type="button"
                onClick={() => {
                  setAdding(true)
                  setError(null)
                }}
                className="flex min-h-11 w-full items-center gap-2 rounded border-2 border-dashed border-[#2563EB] bg-white px-3 text-left text-xs font-extrabold text-[#2563EB] uppercase hover:bg-[#EFF6FF]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                Add Subject
              </button>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <label htmlFor={newSubjectInputId} className="sr-only">
                    New subject name
                  </label>
                  <input
                    id={newSubjectInputId}
                    ref={addInputRef}
                    type="text"
                    maxLength={MAX_SUBJECT_LENGTH}
                    value={newSubject}
                    onChange={(e) => {
                      setNewSubject(e.target.value)
                      setError(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        submitAdd()
                      } else if (e.key === 'Escape') {
                        e.preventDefault()
                        e.stopPropagation()
                        setAdding(false)
                        setError(null)
                      }
                    }}
                    placeholder="e.g. Computer Science"
                    className="min-h-11 min-w-0 flex-1 rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-semibold text-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={submitAdd}
                    className="tactile-press min-h-11 shrink-0 rounded border-2 border-[#111111] bg-[#2563EB] px-3 text-xs font-extrabold text-white"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel add subject"
                    onClick={() => {
                      setAdding(false)
                      setError(null)
                    }}
                    className="tactile-press flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded border-2 border-[#111111] bg-white text-[#111111]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {error && (
                  <p role="alert" className="text-xs font-bold text-[#DC2626]">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="p-1">
            {DEFAULT_SUBJECTS.map((subj) => {
              const selected = value.toLowerCase() === subj.toLowerCase()
              return (
                <button
                  key={subj}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSelect(subj)
                    setOpen(false)
                    playHookSound('tap', muted)
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded px-3 text-left text-sm font-semibold ${
                    selected
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'text-[#111111] hover:bg-[#EFF6FF]'
                  }`}
                >
                  <span className="truncate">{subj}</span>
                  {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </button>
              )
            })}

            {legacySubject && (
              <button
                type="button"
                role="option"
                aria-selected={true}
                onClick={() => {
                  onSelect(legacySubject)
                  setOpen(false)
                  playHookSound('tap', muted)
                }}
                className="flex min-h-11 w-full items-center justify-between gap-2 rounded bg-[#111111] px-3 text-left text-sm font-semibold text-[#60A5FA]"
              >
                <span className="truncate">{legacySubject}</span>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            )}

            {customSubjects.length > 0 && (
              <div className="mt-1 border-t-2 border-[#111111]/15 pt-1">
                {customSubjects.map((subj) => {
                  const selected = value.toLowerCase() === subj.toLowerCase()
                  return (
                    <div key={subj} className="flex items-center gap-1">
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSelect(subj)
                          setOpen(false)
                          playHookSound('tap', muted)
                        }}
                        className={`flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded px-3 text-left text-sm font-semibold ${
                          selected
                            ? 'bg-[#111111] text-[#60A5FA]'
                            : 'text-[#111111] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        <span className="truncate">{subj}</span>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete custom subject ${subj}`}
                        onClick={() => {
                          onDeleteCustomSubject(subj)
                          if (selected) {
                            onSelect('Science')
                          }
                          playHookSound('tap', muted)
                        }}
                        className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded border-2 border-transparent text-[#DC2626] hover:border-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

interface HookWizardDialogProps {
  open: boolean
  editingHook: HookRecord | null
  initialFormat: HookFormat
  customSubjects: string[]
  muted: boolean
  onClose: () => void
  onAddCustomSubject: (name: string) => { ok: true; subject: string } | { ok: false; error: string }
  onDeleteCustomSubject: (name: string) => void
  onSave: (
    draft: HookDraft,
    editingId: string | null,
    playNow: boolean,
    pendingBlob: Blob | null,
  ) => Promise<boolean>
}

function buildInitialDraft(editingHook: HookRecord | null, initialFormat: HookFormat): HookDraft {
  if (!editingHook) {
    return createStarterDraft(initialFormat)
  }
  const { id: _id, createdAt: _c, timesPlayed: _t, ...rest } = editingHook
  return rest as HookDraft
}

export function HookWizardDialog({
  open,
  editingHook,
  initialFormat,
  customSubjects,
  muted,
  onClose,
  onAddCustomSubject,
  onDeleteCustomSubject,
  onSave,
}: HookWizardDialogProps) {
  const titleId = useId()
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const dismissSubjectDropdownRef = useRef<(() => boolean) | null>(null)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1)
  const [draft, setDraft] = useState<HookDraft>(() =>
    buildInitialDraft(editingHook, initialFormat),
  )
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setDraft(buildInitialDraft(editingHook, initialFormat))
    setPendingBlob(null)
    setSaving(false)
    setWizardStep(editingHook ? 2 : 1)
    setFormError(null)
  }, [open, editingHook, initialFormat])

  useEffect(() => {
    if (!open) return
    stepHeadingRef.current?.focus()
  }, [open, wizardStep])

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
    setPendingBlob(null)
    setFormError(null)
    playHookSound('tap', muted)
  }

  const handleSave = async (playNow: boolean) => {
    const step2Err = validateHookDraftStep2(draft)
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

    const cleaned = normalizeHookDraft(draft)
    setSaving(true)
    try {
      const ok = await onSave(cleaned, editingHook?.id ?? null, playNow, pendingBlob)
      if (ok) {
        playHookSound('save', muted)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      onCancel={(e) => {
        if (dismissSubjectDropdownRef.current?.()) {
          e.preventDefault()
        }
      }}
      labelledBy={titleId}
      className="w-[min(94vw,680px)]"
    >
      <div className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-xl border-[3px] border-[#111111] bg-[#F7F5EE] text-[#111111] shadow-[8px_8px_0_#111111]">
        <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#2563EB] px-5 py-3.5 text-white">
          <h2 id={titleId} className="text-xl font-bold uppercase">
            {editingHook ? 'Edit Lesson Hook' : 'Create Lesson Hook'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Authoring progress"
          className="border-b-2 border-[#111111] bg-white px-5 py-2.5"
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
                      if (num === 3 && wizardStep === 2) {
                        const err = validateHookDraftStep2(draft)
                        if (err) {
                          setFormError(err)
                          return
                        }
                      }
                      setFormError(null)
                      setWizardStep(num)
                    }}
                    aria-current={active ? 'step' : undefined}
                    className={`min-h-11 w-full rounded border-2 border-[#111111] px-2.5 py-1.5 text-center ${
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

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {formError && (
            <div
              role="alert"
              className="rounded-md border-2 border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-bold text-[#DC2626]"
            >
              {formError}
            </div>
          )}

          {wizardStep === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                    setPendingBlob(null)
                    setFormError(null)
                    playHookSound('tap', muted)
                  }}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-3 text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF]"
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
                        className={`flex min-h-11 cursor-pointer flex-col gap-1.5 rounded-lg border-[3px] border-[#111111] p-3.5 ${
                          checked
                            ? 'bg-[#EFF6FF] shadow-[4px_4px_0_#2563EB]'
                            : 'bg-white hover:bg-[#F7F5EE]'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-bold">
                          <input
                            type="radio"
                            name="wizard-format"
                            value={fmt.id}
                            checked={checked}
                            onChange={() => switchDraftFormat(fmt.id)}
                            className="h-4 w-4 accent-[#2563EB]"
                          />
                          <HookFormatIcon format={fmt.id} className="h-4 w-4" />
                          <span>{fmt.label}</span>
                        </span>
                        <span className="text-xs text-neutral-700">{fmt.tagline}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SubjectDropdown
                  value={draft.subject}
                  customSubjects={customSubjects}
                  onSelect={(subject) => setDraft({ ...draft, subject })}
                  onAddCustomSubject={onAddCustomSubject}
                  onDeleteCustomSubject={onDeleteCustomSubject}
                  dismissRef={dismissSubjectDropdownRef}
                  muted={muted}
                />
                <div>
                  <label
                    htmlFor="hook-teaser-label"
                    className="mb-1 block text-xs font-bold uppercase"
                  >
                    Spoiler-Free Card Label
                  </label>
                  <input
                    id="hook-teaser-label"
                    type="text"
                    value={draft.teaserLabel}
                    onChange={(e) => setDraft({ ...draft, teaserLabel: e.target.value })}
                    placeholder="e.g. Tuesday Science Opener"
                    className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-medium"
                  />
                </div>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="flex items-center gap-2 text-lg font-bold outline-none"
              >
                <span>Build Teaser:</span>
                <HookFormatBadge format={draft.format} compact />
              </h3>

              {draft.format === 'mystery-zoom' && (
                <MysteryZoomEditor
                  draft={draft}
                  pendingBlob={pendingBlob}
                  onChange={setDraft}
                  onChangePendingBlob={setPendingBlob}
                  onClearError={() => setFormError(null)}
                />
              )}

              {draft.format === 'clue-drop' && (
                <ClueDropEditor
                  draft={draft}
                  onChange={setDraft}
                  onClearError={() => setFormError(null)}
                />
              )}

              {draft.format === 'emoji-rebus' && (
                <EmojiRebusEditor
                  draft={draft}
                  onChange={setDraft}
                  onClearError={() => setFormError(null)}
                />
              )}

              {draft.format === 'odd-wyr' && (
                <OddWyrEditor
                  draft={draft}
                  onChange={setDraft}
                  onClearError={() => setFormError(null)}
                />
              )}
            </div>
          )}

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
                  htmlFor="hook-lesson-title"
                  className="mb-1 block text-xs font-bold uppercase"
                >
                  Secret Lesson Title <span aria-hidden="true">*</span>
                </label>
                <input
                  id="hook-lesson-title"
                  type="text"
                  required
                  value={draft.lessonTitle}
                  onChange={(e) => {
                    setDraft({ ...draft, lessonTitle: e.target.value })
                    setFormError(null)
                  }}
                  className="min-h-12 w-full rounded-md border-2 border-[#111111] bg-white px-3.5 text-lg font-bold"
                />
              </div>

              <div>
                <label
                  htmlFor="hook-reveal-subtext"
                  className="mb-1 block text-xs font-bold uppercase"
                >
                  One-Line Lesson Intro (Optional)
                </label>
                <textarea
                  id="hook-reveal-subtext"
                  rows={2}
                  value={draft.revealSubtext}
                  onChange={(e) => setDraft({ ...draft, revealSubtext: e.target.value })}
                  className="w-full rounded-md border-2 border-[#111111] bg-white p-3 text-sm font-medium"
                />
              </div>

              <div className="rounded-lg border-[3px] border-[#111111] bg-[#111111] p-4 text-center text-white shadow-[4px_4px_0_#2563EB]">
                <p className="font-mono-num text-[11px] font-bold tracking-widest text-[#60A5FA] uppercase">
                  Today’s Lesson Reveal Preview
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {draft.lessonTitle.trim() || 'Untitled Lesson'}
                </p>
                {draft.revealSubtext.trim() && (
                  <p className="mt-1 text-xs text-neutral-300">{draft.revealSubtext}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#111111] bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => {
              setFormError(null)
              if (wizardStep === 1) onClose()
              else setWizardStep((s) => (s - 1) as 1 | 2 | 3)
            }}
            className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-4 text-sm font-bold shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {wizardStep === 1 ? 'Cancel' : 'Back'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {wizardStep < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (wizardStep === 2) {
                    const err = validateHookDraftStep2(draft)
                    if (err) {
                      setFormError(err)
                      return
                    }
                  }
                  setFormError(null)
                  setWizardStep((s) => (s + 1) as 1 | 2 | 3)
                }}
                className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(false)}
                  className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                >
                  Save to Library
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(true)}
                  className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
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
  )
}
