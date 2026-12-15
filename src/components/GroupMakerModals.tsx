import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Bookmark,
  Check,
  SlidersHorizontal,
  Trash2,
  UserMinus,
  UserPlus,
  UserX,
  X,
} from 'lucide-react'
import { countTeamKeepApartViolations } from '../model/groups'
import type { GroupMakerToolSlot, Student } from '../model/types'
import { NativeDialog } from './NativeDialog'

interface RulesDialogProps {
  open: boolean
  onClose: () => void
  slot: GroupMakerToolSlot
  students: Student[]
  onToggleSkipAbsent: () => void
  onTogglePickCaptains: () => void
  onAddKeepApart: (studentAId: string, studentBId: string) => void
  onRemoveKeepApart: (index: number) => void
}

export function RulesDialog({
  open,
  onClose,
  slot,
  students,
  onToggleSkipAbsent,
  onTogglePickCaptains,
  onAddKeepApart,
  onRemoveKeepApart,
}: RulesDialogProps) {
  const [pairA, setPairA] = useState('')
  const [pairB, setPairB] = useState('')

  useEffect(() => {
    if (!open) return
    const validIds = new Set(students.map((s) => s.id))
    setPairA((prev) => (validIds.has(prev) ? prev : (students[0]?.id ?? '')))
    setPairB((prev) => (validIds.has(prev) ? prev : (students[1]?.id ?? '')))
  }, [open, students])

  const studentById = new Map(students.map((s) => [s.id, s]))
  const violatedPairCount = countTeamKeepApartViolations(slot)
  const pairAlreadyExists =
    Boolean(pairA && pairB) &&
    slot.keepApartPairs.some(
      ([a, b]) =>
        (a === pairA && b === pairB) || (a === pairB && b === pairA),
    )
  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="gm-rules-title">
      <div className="w-[min(92vw,520px)] rounded-2xl border-[3px] border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
        <div className="flex items-center justify-between rounded-t-[13px] border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-5 w-5 text-[#60A5FA]"
              aria-hidden="true"
            />
            <h2 id="gm-rules-title" className="text-xl font-bold">
              Rules &amp; Constraints
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rules modal"
            className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-5 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-base font-bold">Skip Absent Students</div>
              <div className="text-xs text-neutral-600">
                Absent Students are omitted; Late Students stay eligible
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={slot.skipAbsent}
              aria-label="Skip Absent Students"
              onClick={onToggleSkipAbsent}
              className="inline-flex min-h-11 items-center justify-center px-1"
            >
              <span
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-[#111111] transition-colors ${
                  slot.skipAbsent ? 'bg-[#111111]' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                    slot.skipAbsent
                      ? 'translate-x-5 bg-[#60A5FA]'
                      : 'translate-x-0.5 bg-white'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-base font-bold">Pick Team Captain</div>
              <div className="text-xs text-neutral-600">
                Assign a Captain badge per team on deals (click any Student crown to change)
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={slot.pickCaptains}
              aria-label="Pick Team Captain"
              onClick={onTogglePickCaptains}
              className="inline-flex min-h-11 items-center justify-center px-1"
            >
              <span
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-[#111111] transition-colors ${
                  slot.pickCaptains ? 'bg-[#111111]' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full border border-[#111111] transition-transform ${
                    slot.pickCaptains
                      ? 'translate-x-5 bg-[#60A5FA]'
                      : 'translate-x-0.5 bg-white'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="border-t-2 border-dashed border-neutral-200 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-base font-bold">Keep-Apart Pairs</div>
                <div className="text-xs text-neutral-600">
                  Avoid placing these pairs on the same team when dealing
                </div>
              </div>
              {slot.keepApartPairs.length > 0 && slot.teams.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 font-mono-num text-xs font-bold ${
                    violatedPairCount === 0
                      ? 'text-[#16A34A]'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {violatedPairCount === 0 ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      All separated
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {violatedPairCount} overlap
                    </>
                  )}
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="gm-ka-a" className="sr-only">
                First Student to keep apart
              </label>
              <select
                id="gm-ka-a"
                value={pairA}
                disabled={students.length < 2}
                onChange={(e) => setPairA(e.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-bold disabled:opacity-50"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <span
                aria-hidden="true"
                className="font-mono-num text-sm font-extrabold text-neutral-500"
              >
                ≠
              </span>
              <label htmlFor="gm-ka-b" className="sr-only">
                Second Student to keep apart
              </label>
              <select
                id="gm-ka-b"
                value={pairB}
                disabled={students.length < 2}
                onChange={(e) => setPairB(e.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-sm font-bold disabled:opacity-50"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!pairA || !pairB || pairA === pairB || pairAlreadyExists}
                onClick={() => onAddKeepApart(pairA, pairB)}
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
              >
                Add
              </button>
            </div>

            {slot.keepApartPairs.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {slot.keepApartPairs.map(([a, b], idx) => {
                  const nameA = studentById.get(a)?.name ?? 'Student'
                  const nameB = studentById.get(b)?.name ?? 'Student'
                  return (
                    <li
                      key={`${a}-${b}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#EFF6FF] pr-1 pl-3 text-xs font-bold"
                    >
                      <span>
                        {nameA} ≠ {nameB}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveKeepApart(idx)}
                        aria-label={`Remove keep-apart pair ${nameA} and ${nameB}`}
                        className="flex h-11 w-11 items-center justify-center rounded text-neutral-600 hover:bg-white hover:text-[#DC2626]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex justify-end border-t-2 border-neutral-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#111111] px-5 text-sm font-bold text-[#60A5FA] shadow-[3px_3px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </NativeDialog>
  )
}

interface SavedPresetsDialogProps {
  open: boolean
  onClose: () => void
  slot: GroupMakerToolSlot
  onSavePreset: (label: string) => void
  onLoadPreset: (presetId: string) => void
  onDeletePreset: (presetId: string) => void
}

export function SavedPresetsDialog({
  open,
  onClose,
  slot,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: SavedPresetsDialogProps) {
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setLabel('')
      setError(null)
    }
  }, [open])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (slot.teams.length === 0) {
      setError('Deal teams first before saving a preset.')
      return
    }
    if (!label.trim()) {
      setError('Enter a preset name.')
      return
    }
    onSavePreset(label.trim())
    setLabel('')
    setError(null)
  }

  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="gm-saved-title">
      <div className="w-[min(92vw,480px)] rounded-2xl border-[3px] border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
        <div className="flex items-center justify-between rounded-t-[13px] border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
            <h2 id="gm-saved-title" className="text-xl font-bold">
              Saved Groupings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Groupings modal"
            className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="gm-preset-name" className="sr-only">
              Grouping preset name
            </label>
            <div className="flex gap-2">
              <input
                id="gm-preset-name"
                type="text"
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="Save current teams as… (e.g. Lab Partners)"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'gm-preset-error' : undefined}
                className="min-h-11 min-w-0 flex-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold"
              />
              <button
                type="submit"
                className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                Save
              </button>
            </div>
            {error && (
              <p
                id="gm-preset-error"
                role="alert"
                className="mt-1.5 text-xs font-bold text-[#DC2626]"
              >
                {error}
              </p>
            )}
          </form>

          {slot.savedPresets.length === 0 ? (
            <p className="rounded-lg border-2 border-dashed border-neutral-300 bg-[#F7F5EE] p-4 text-center text-sm text-neutral-600">
              No saved groupings for this Class yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {slot.savedPresets.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onLoadPreset(p.id)
                      onClose()
                    }}
                    className="min-h-11 min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-base font-bold text-[#111111] hover:text-[#2563EB]">
                      {p.label}
                    </div>
                    <div className="font-mono-num text-xs text-neutral-600">
                      {p.teams.length}{' '}
                      {p.teams.length === 1 ? 'team' : 'teams'}
                      {p.savedAt ? ` · Saved ${p.savedAt}` : ''}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    aria-label={`Delete ${p.label}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-white text-neutral-600 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </NativeDialog>
  )
}

interface AbsentBenchDialogProps {
  open: boolean
  onClose: () => void
  absent: Student[]
  benched: Student[]
  eligible: Student[]
  onToggleBench: (studentId: string) => void
}

export function AbsentBenchDialog({
  open,
  onClose,
  absent,
  benched,
  eligible,
  onToggleBench,
}: AbsentBenchDialogProps) {
  return (
    <NativeDialog open={open} onClose={onClose} labelledBy="gm-bench-title">
      <div className="w-[min(92vw,480px)] rounded-2xl border-[3px] border-[#111111] bg-white shadow-[8px_8px_0_#111111]">
        <div className="flex items-center justify-between rounded-t-[13px] border-b-[3px] border-[#111111] bg-[#111111] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <UserX className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
            <h2 id="gm-bench-title" className="text-xl font-bold">
              Absent &amp; Bench
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Absent and Bench modal"
            className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <div className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
              Marked Absent in Roster ({absent.length})
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {absent.length === 0 ? (
                <span className="text-sm text-neutral-500">
                  No Students marked Absent today.
                </span>
              ) : (
                absent.map((s) => (
                  <span
                    key={s.id}
                    className="bg-absent-hatch inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#DC2626] px-3 py-1 text-xs font-bold text-[#DC2626]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.name} (Absent)
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="border-t-2 border-dashed border-neutral-200 pt-4">
            <div className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
              Benched for This Activity ({benched.length})
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {benched.length === 0 ? (
                <span className="text-sm text-neutral-500">
                  No Students benched.
                </span>
              ) : (
                benched.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onToggleBench(s.id)}
                    className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 py-1 text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <UserPlus
                      className="h-3.5 w-3.5 text-[#16A34A]"
                      aria-hidden="true"
                    />
                    <span>{s.name} · Return to pool</span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="gm-bench-select" className="sr-only">
                Bench a Student temporarily
              </label>
              <select
                id="gm-bench-select"
                value=""
                disabled={eligible.length === 0}
                onChange={(e) => {
                  if (e.target.value) {
                    onToggleBench(e.target.value)
                  }
                }}
                className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-3 text-sm font-bold disabled:opacity-50"
              >
                <option value="">Bench a Student temporarily…</option>
                {eligible.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <UserMinus
                className="h-5 w-5 shrink-0 text-neutral-500"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>
    </NativeDialog>
  )
}
