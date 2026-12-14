import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldCheck,
  Star,
  UserX,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { OutcomePanel } from './OutcomeButtons'
import {
  SKINS,
  getSkinDef,
  getStudentStatus,
  type PickerContext,
} from './pickerData'
import { SkinStage } from './skins/SkinRenderer'

// Variant A: Center Stage + Top Skin Bar (Projector-first single-column layout).
// Giant centered skin stage, 1-tap top skin pills, inline winner award banner,
// and a slim collapsible Fairness Dock at the bottom so the projector stays clean.
export function VariantA(ctx: PickerContext) {
  const {
    activeClass,
    date,
    activeSkin,
    phase,
    currentWinner,
    outcomeRecorded,
    muted,
    reducedMotion,
    fastPreview,
    pool,
    actions,
  } = ctx
  const [poolOpen, setPoolOpen] = useState(false)

  const slot = activeClass.pickerSlot
  const skinDef = getSkinDef(activeSkin)
  const isDefault = slot.defaultSkin === activeSkin
  const progressPct =
    pool.eligible.length > 0
      ? Math.round((pool.pickedInRound.length / pool.eligible.length) * 100)
      : 0

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant A — Center Stage + Top Skin Bar"
    >
      <div className="mx-auto flex max-w-[1040px] flex-col gap-5">
        {/* Top 1-Tap Skin Switcher Bar */}
        <section
          aria-label="Choose Name Picker skin"
          className="rounded-xl border-[3px] border-[#111111] bg-white p-3 shadow-[5px_5px_0_#111111]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Skins">
              {SKINS.map((skin) => {
                const selected = skin.id === activeSkin
                const defaultMark = slot.defaultSkin === skin.id
                return (
                  <button
                    key={skin.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    disabled={phase === 'running'}
                    onClick={() => actions.selectSkin(skin.id)}
                    className={`tactile-press inline-flex min-h-11 items-center gap-2 rounded-lg border-[3px] border-[#111111] px-3.5 text-sm font-extrabold active:translate-x-0.5 active:translate-y-0.5 ${
                      selected
                        ? 'bg-[#111111] text-[#60A5FA] shadow-[3px_3px_0_#2563EB]'
                        : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border-2 border-[#111111]"
                      style={{ backgroundColor: skin.accentHex }}
                    />
                    {skin.name}
                    {defaultMark && (
                      <Star
                        className="h-3.5 w-3.5 fill-current text-[#60A5FA]"
                        aria-label="Default skin"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => actions.setDefaultSkin(activeSkin)}
              disabled={isDefault}
              className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                isDefault
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${isDefault ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              {isDefault ? 'Default for Class' : `Set ${skinDef.shortName} Default`}
            </button>
          </div>
        </section>

        {/* Hero Stage Card */}
        <section
          aria-label={`${skinDef.name} stage`}
          className="relative rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[6px_6px_0_#111111] sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111]/15 pb-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl">
                {skinDef.name}
              </h2>
              <p className="text-sm font-medium text-neutral-600">{skinDef.tagline}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 font-mono-num text-xs font-extrabold">
                {skinDef.paceLabel}
              </span>
              <span
                className="rounded border-2 border-[#111111] px-2.5 py-1 font-mono-num text-xs font-extrabold text-white"
                style={{ backgroundColor: skinDef.accentHex }}
              >
                {skinDef.vibeTag}
              </span>
            </div>
          </div>

          {pool.eligible.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] p-8 text-center">
              <UserX className="h-10 w-10 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-3 text-xl font-extrabold">No eligible Students to pick</p>
              <p className="mt-1 text-sm text-neutral-600">
                Everyone is marked Absent or benched. Toggle &ldquo;Skip Absent&rdquo; below or reset exclusions.
              </p>
            </div>
          ) : (
            <SkinStage
              skin={activeSkin}
              eligible={pool.eligible}
              remaining={pool.remaining}
              winner={currentWinner}
              phase={phase}
              muted={muted}
              instant={reducedMotion || fastPreview}
              onTrigger={() => actions.startPick()}
              onRevealComplete={actions.completeReveal}
            />
          )}
        </section>

        {/* Inline Winner Award Banner */}
        {phase === 'revealed' && currentWinner && (
          <OutcomePanel
            winner={currentWinner}
            outcomeRecorded={outcomeRecorded}
            skipCountsAsPicked={slot.skipCountsAsPicked}
            onRecord={actions.recordOutcome}
            onPickAgain={() => actions.startPick()}
          />
        )}

        {/* Slim Bottom Fairness Dock */}
        <section
          aria-label="Fairness rules and pool"
          className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-[220px] flex-1 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#EFF6FF] text-[#2563EB]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs font-extrabold uppercase">
                  <span>
                    Round {slot.roundNumber} Progress ({pool.pickedInRound.length}/{pool.eligible.length} picked)
                  </span>
                  <span className="font-mono-num text-[#2563EB]">
                    {pool.remaining.length} left
                  </span>
                </div>
                <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F7F5EE]">
                  <div
                    className="h-full bg-[#2563EB] transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={slot.fairNoRepeat}
                onClick={actions.toggleFairNoRepeat}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                  slot.fairNoRepeat
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'bg-[#F7F5EE] text-[#111111]'
                }`}
              >
                No Repeats: {slot.fairNoRepeat ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={slot.skipAbsent}
                onClick={actions.toggleSkipAbsent}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                  slot.skipAbsent
                    ? 'bg-[#111111] text-[#60A5FA]'
                    : 'bg-[#F7F5EE] text-[#111111]'
                }`}
              >
                Skip Absent: {slot.skipAbsent ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={slot.skipCountsAsPicked}
                onClick={actions.toggleSkipCountsAsPicked}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                  slot.skipCountsAsPicked
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : 'bg-[#F7F5EE] text-[#111111]'
                }`}
              >
                Skip Action: {slot.skipCountsAsPicked ? 'Counts as Picked' : 'Returns to Pool'}
              </button>

              <button
                type="button"
                onClick={actions.resetRound}
                className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-white px-3 text-xs font-extrabold hover:bg-[#EFF6FF]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Round
              </button>

              <button
                type="button"
                onClick={() => setPoolOpen((v) => !v)}
                aria-expanded={poolOpen}
                className="inline-flex min-h-10 items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 text-xs font-extrabold hover:bg-[#EFF6FF]"
              >
                Peek Pool
                {poolOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {poolOpen && (
            <div className="mt-4 grid grid-cols-1 gap-3 border-t-2 border-[#111111]/15 pt-4 md:grid-cols-3">
              <div className="rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3">
                <h3 className="font-mono-num text-xs font-extrabold text-[#2563EB] uppercase">
                  Up Next ({pool.remaining.length})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pool.remaining.map((s) => {
                    const late = getStudentStatus(activeClass, date, s.id) === 'late'
                    return (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-2 py-1 text-xs font-bold"
                      >
                        <DoodleAvatar avatar={s.avatar} size={20} />
                        {s.name.split(' ')[0]}
                        {late && (
                          <span className="rounded bg-[#C2410C] px-1 text-[10px] font-extrabold text-white">
                            LATE
                          </span>
                        )}
                      </span>
                    )
                  })}
                  {pool.remaining.length === 0 && (
                    <span className="text-xs text-neutral-600">
                      Everyone picked — next spin starts Round {slot.roundNumber + 1}.
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-lg border-2 border-[#111111] bg-white p-3">
                <h3 className="font-mono-num text-xs font-extrabold text-[#16A34A] uppercase">
                  Picked This Round ({pool.pickedInRound.length})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pool.pickedInRound.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => actions.returnStudentToPool(s.id)}
                      title="Click to return Student to this round's pool"
                      className="inline-flex items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F0FDF4] px-2 py-1 text-xs font-bold text-[#166534] hover:bg-white"
                    >
                      {s.name.split(' ')[0]} ↺
                    </button>
                  ))}
                  {pool.pickedInRound.length === 0 && (
                    <span className="text-xs text-neutral-500">None yet.</span>
                  )}
                </div>
              </div>

              <div className="bg-absent-hatch rounded-lg border-2 border-[#111111] p-3">
                <h3 className="font-mono-num text-xs font-extrabold text-[#DC2626] uppercase">
                  Absent Skipped ({pool.absent.length})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pool.absent.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-md border-2 border-[#DC2626] bg-white px-2 py-1 text-xs font-bold text-[#DC2626] line-through"
                    >
                      {s.name.split(' ')[0]}
                    </span>
                  ))}
                  {pool.absent.length === 0 && (
                    <span className="text-xs text-neutral-600">No absent Students.</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}
