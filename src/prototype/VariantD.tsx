import { useState } from 'react'
import {
  ArrowLeft,
  Check,
  Clock,
  History,
  RotateCcw,
  ShieldCheck,
  Star,
  UserMinus,
  UserPlus,
  UserX,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { DoodleAvatar } from './DoodleAvatar'
import { NativeDialog } from './NativeDialog'
import { OutcomePanel } from './OutcomeButtons'
import {
  SKINS,
  getSkinDef,
  getStudentStatus,
  type PickerContext,
  type SkinId,
} from './pickerData'
import { SkinStage, SkinThumb } from './skins/SkinRenderer'

// Variant D (Converged A+B+C Hybrid):
// - Landing view (from C): 6-skin Name Picker grid (Open Stage only + Set Default for other Tools).
// - Active Stage (from A + B): ← All 6 Skins back button ONLY (no quick skin nav pills),
//   Hero Stage on the left, Fairness Rules + Live Pool (benching & return-to-pool) + Pick Log on right.
// - Winner reveal (from C): Native <dialog> Winner Spotlight modal with Nailed it +2 / Good try +1 / Skip.
export function VariantD(ctx: PickerContext) {
  const {
    activeClass,
    date,
    activeSkin,
    phase,
    currentWinner,
    outcomeRecorded,
    history,
    muted,
    reducedMotion,
    fastPreview,
    pool,
    actions,
  } = ctx

  const [view, setView] = useState<'grid' | 'stage'>('grid')

  const slot = activeClass.pickerSlot
  const skinDef = getSkinDef(activeSkin)

  const openStage = (skinId: SkinId) => {
    actions.selectSkin(skinId)
    setView('stage')
  }

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant D — Converged A+B+C Hybrid"
    >
      {view === 'grid' ? (
        <div
          data-disable-space="true"
          className="mx-auto max-w-[1220px]"
        >
          <div className="mb-5">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Choose a Name Picker Skin
            </h2>
            <p className="mt-1 text-sm font-medium text-neutral-700">
              All 6 skins share the same fair no-repeat pool for{' '}
              <span className="font-bold text-[#111111]">{activeClass.name}</span>.
              Star a default skin for other Tools (like Lesson Hooks).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {SKINS.map((skin) => {
              const isDefault = slot.defaultSkin === skin.id
              return (
                <article
                  key={skin.id}
                  className={`flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-5 shadow-[6px_6px_0_#111111] ${
                    isDefault ? 'ring-4 ring-[#2563EB]' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="rounded-md border-2 border-[#111111] px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-white uppercase"
                        style={{ backgroundColor: skin.accentHex }}
                      >
                        {skin.vibeTag}
                      </span>
                      <button
                        type="button"
                        onClick={() => actions.setDefaultSkin(skin.id)}
                        aria-label={`Set ${skin.name} as default`}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-md border-2 border-[#111111] px-2.5 text-xs font-extrabold ${
                          isDefault
                            ? 'bg-[#111111] text-[#60A5FA]'
                            : 'bg-[#F7F5EE] text-[#111111] hover:bg-[#EFF6FF]'
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${isDefault ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        {isDefault ? 'Default' : 'Set Default'}
                      </button>
                    </div>

                    <div className="my-4 rounded-xl border-2 border-[#111111] bg-[#F7F5EE] p-3">
                      <SkinThumb skin={skin.id} />
                    </div>

                    <h3 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                      {skin.name}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-neutral-600">
                      {skin.tagline}
                    </p>
                    <p className="mt-2 font-mono-num text-xs font-bold text-neutral-500">
                      Pacing: {skin.paceLabel}
                    </p>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => openStage(skin.id)}
                      className="tactile-press inline-flex min-h-11 w-full items-center justify-center rounded-lg border-[3px] border-[#111111] px-4 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] hover:opacity-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      style={{ backgroundColor: skin.accentHex }}
                    >
                      Open Stage
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      ) : (
        /* ACTIVE STAGE (A's Stage + B's Split Fairness & Benching Rail; NO quick skin nav buttons) */
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={phase === 'running'}
              onClick={() => {
                actions.dismissReveal()
                setView('grid')
              }}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-white px-4 text-sm font-extrabold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All 6 Skins
            </button>

            <button
              type="button"
              onClick={() => actions.setDefaultSkin(activeSkin)}
              disabled={slot.defaultSkin === activeSkin}
              className={`tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                slot.defaultSkin === activeSkin
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  slot.defaultSkin === activeSkin ? 'fill-current' : ''
                }`}
                aria-hidden="true"
              />
              {slot.defaultSkin === activeSkin
                ? 'Default Skin for Class'
                : `Set ${skinDef.shortName} Default`}
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_390px]">
            {/* LEFT COLUMN: Hero Stage (from A) + Inline OutcomePanel (from A/B) */}
            <div className="flex flex-col gap-5">
              <section
                aria-label={`${skinDef.name} stage`}
                className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[6px_6px_0_#111111] sm:p-6"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111]/15 pb-3">
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight text-[#111111] sm:text-2xl">
                      {skinDef.name}
                    </h2>
                    <p className="text-sm font-medium text-neutral-600">
                      {skinDef.tagline}
                    </p>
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
                    <p className="mt-2 text-lg font-extrabold">No eligible Students</p>
                    <p className="text-sm text-neutral-600">
                      Un-bench a Student or toggle Skip Absent in the fairness rail.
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
            </div>

            {/* RIGHT COLUMN (from B): Always-Visible Fairness Rules + Live Pool & Benching */}
            <aside
              aria-label="Live fairness pool and rules"
              className="flex flex-col gap-4"
            >
              {/* Fairness Rules */}
              <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-extrabold uppercase">
                    <ShieldCheck
                      className="h-5 w-5 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    Fairness Rules
                  </h2>
                  <button
                    type="button"
                    onClick={actions.resetRound}
                    className="tactile-press inline-flex min-h-9 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-extrabold hover:bg-[#EFF6FF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    New Round
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-xs font-bold">
                    <span>No repeats until everyone is picked</span>
                    <input
                      type="checkbox"
                      checked={slot.fairNoRepeat}
                      onChange={actions.toggleFairNoRepeat}
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-xs font-bold">
                    <span>Skip Absent Students (Late stays in)</span>
                    <input
                      type="checkbox"
                      checked={slot.skipAbsent}
                      onChange={actions.toggleSkipAbsent}
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-3 py-2 text-xs font-bold">
                    <span>&ldquo;Skip&rdquo; counts Student as picked</span>
                    <input
                      type="checkbox"
                      checked={slot.skipCountsAsPicked}
                      onChange={actions.toggleSkipCountsAsPicked}
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                  </label>
                </div>
              </div>

              {/* Live Pool & Benching */}
              <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
                <div className="flex items-center justify-between border-b-2 border-[#111111]/15 pb-2">
                  <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#2563EB] uppercase">
                    Up Next · Round {slot.roundNumber} ({pool.remaining.length})
                  </h3>
                  <span className="text-[11px] font-semibold text-neutral-500">
                    Click chip to bench
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {pool.remaining.map((s) => {
                    const late =
                      getStudentStatus(activeClass, date, s.id) === 'late'
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => actions.toggleStudentExcluded(s.id)}
                        title={`Temporarily bench ${s.name} (stepped out)`}
                        className="group inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold hover:border-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <DoodleAvatar avatar={s.avatar} size={20} />
                        <span>{s.name.split(' ')[0]}</span>
                        {late && (
                          <Clock
                            className="h-3 w-3 text-[#C2410C]"
                            aria-label="Late (eligible)"
                          />
                        )}
                        <UserMinus
                          className="h-3 w-3 text-neutral-400 group-hover:text-[#DC2626]"
                          aria-hidden="true"
                        />
                      </button>
                    )
                  })}
                  {pool.remaining.length === 0 && (
                    <p className="text-xs font-semibold text-neutral-600">
                      Round complete! Next pick auto-starts Round{' '}
                      {slot.roundNumber + 1}.
                    </p>
                  )}
                </div>

                {/* Picked This Round */}
                <div className="mt-4 border-t-2 border-[#111111]/15 pt-3">
                  <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#16A34A] uppercase">
                    Picked This Round ({pool.pickedInRound.length})
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pool.pickedInRound.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => actions.returnStudentToPool(s.id)}
                        title={`Return ${s.name} to remaining pool`}
                        className="inline-flex items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#F0FDF4] px-2.5 py-1 text-xs font-bold text-[#166534] hover:bg-white"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {s.name.split(' ')[0]}
                        <span className="ml-0.5 text-[10px] opacity-70">↺</span>
                      </button>
                    ))}
                    {pool.pickedInRound.length === 0 && (
                      <span className="text-xs text-neutral-500">
                        Nobody picked yet.
                      </span>
                    )}
                  </div>
                </div>

                {/* Absent & Benched */}
                {(pool.absent.length > 0 || pool.excluded.length > 0) && (
                  <div className="mt-4 border-t-2 border-[#111111]/15 pt-3">
                    <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#DC2626] uppercase">
                      Skipped ({pool.absent.length} Absent ·{' '}
                      {pool.excluded.length} Benched)
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {pool.absent.map((s) => (
                        <span
                          key={s.id}
                          className="bg-absent-hatch inline-flex items-center gap-1 rounded-lg border-2 border-[#DC2626] px-2.5 py-1 text-xs font-bold text-[#DC2626] line-through"
                        >
                          {s.name.split(' ')[0]} (Absent)
                        </span>
                      ))}
                      {pool.excluded.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => actions.toggleStudentExcluded(s.id)}
                          title={`Put ${s.name} back into eligible pool`}
                          className="inline-flex items-center gap-1 rounded-lg border-2 border-dashed border-[#111111] bg-[#F7F5EE] px-2.5 py-1 text-xs font-bold text-neutral-700 hover:bg-[#EFF6FF]"
                        >
                          <UserPlus
                            className="h-3 w-3 text-[#2563EB]"
                            aria-hidden="true"
                          />
                          {s.name.split(' ')[0]} (Benched)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Session Pick Log */}
              <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
                <h3 className="flex items-center gap-1.5 font-mono-num text-xs font-extrabold tracking-wider text-neutral-700 uppercase">
                  <History className="h-4 w-4" aria-hidden="true" />
                  Session Pick Log ({history.length})
                </h3>
                {history.length === 0 ? (
                  <p className="mt-2 text-xs text-neutral-500">
                    Picks appear here as you run spins.
                  </p>
                ) : (
                  <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                    {history.slice(0, 8).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between rounded-md border border-[#111111]/25 bg-[#F7F5EE] px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-bold">
                          {item.studentName.split(' ')[0]}{' '}
                          <span className="font-normal text-neutral-500">
                            via {getSkinDef(item.skin).shortName}
                          </span>
                        </span>
                        <span className="font-mono-num font-extrabold">
                          {item.outcome === 'nailed' && (
                            <span className="text-[#16A34A]">+2 Nailed it</span>
                          )}
                          {item.outcome === 'good' && (
                            <span className="text-[#2563EB]">+1 Good try</span>
                          )}
                          {item.outcome === 'skip' && (
                            <span className="text-neutral-500">Skip</span>
                          )}
                          {item.outcome === 'pending' && (
                            <span className="text-[#C2410C]">Waiting…</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Native <dialog> Winner Spotlight Modal (from Variant C) */}
      <NativeDialog
        open={view === 'stage' && phase === 'revealed' && currentWinner !== null}
        onClose={actions.dismissReveal}
        labelledBy="variant-d-winner-title"
      >
        {currentWinner && (
          <div className="w-[min(92vw,640px)]">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={actions.dismissReveal}
                aria-label="Close winner spotlight"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <h2 id="variant-d-winner-title" className="sr-only">
              Selected Student: {currentWinner.name}
            </h2>
            <OutcomePanel
              winner={currentWinner}
              outcomeRecorded={outcomeRecorded}
              skipCountsAsPicked={slot.skipCountsAsPicked}
              onRecord={actions.recordOutcome}
              onPickAgain={() => actions.startPick()}
            />
          </div>
        )}
      </NativeDialog>
    </AppShell>
  )
}
