import {
  Check,
  Clock,
  History,
  RotateCcw,
  ShieldCheck,
  Star,
  UserMinus,
  UserPlus,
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

// Variant B: Split Stage + Live Pool Rail (Mission Control / Transparent Fairness).
// Two-column asymmetric layout: Left holds the Skin Stage + quick switcher + outcome tray;
// Right keeps the live Fairness Pool (Remaining / Picked / Absent + 1-click Bench/Return)
// and recent pick history visible at all times.
export function VariantB(ctx: PickerContext) {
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

  const slot = activeClass.pickerSlot
  const skinDef = getSkinDef(activeSkin)

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant B — Split Stage + Live Fairness Pool Rail"
    >
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_390px]">
        {/* LEFT COLUMN: Skin Stage + Inline Award Tray */}
        <div className="flex flex-col gap-5">
          {/* Compact 6-Skin Grid Selector */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {SKINS.map((skin) => {
              const selected = skin.id === activeSkin
              const isDef = slot.defaultSkin === skin.id
              return (
                <button
                  key={skin.id}
                  type="button"
                  disabled={phase === 'running'}
                  onClick={() => actions.selectSkin(skin.id)}
                  className={`tactile-press flex flex-col items-start rounded-xl border-[3px] border-[#111111] p-2.5 text-left ${
                    selected
                      ? 'bg-[#111111] text-white shadow-[4px_4px_0_#2563EB]'
                      : 'bg-white text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className="h-3.5 w-3.5 rounded-sm border-2 border-[#111111]"
                      style={{ backgroundColor: skin.accentHex }}
                    />
                    {isDef && (
                      <Star
                        className="h-3.5 w-3.5 fill-current text-[#60A5FA]"
                        aria-label="Default skin"
                      />
                    )}
                  </div>
                  <span className="mt-1.5 text-sm leading-tight font-extrabold">
                    {skin.shortName}
                  </span>
                  <span
                    className={`mt-0.5 font-mono-num text-[10px] font-bold ${
                      selected ? 'text-[#60A5FA]' : 'text-neutral-500'
                    }`}
                  >
                    {skin.paceLabel.split(' · ')[0]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Active Skin Stage */}
          <section
            aria-label={`${skinDef.name} active stage`}
            className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[6px_6px_0_#111111] sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111]/15 pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-sm border-2 border-[#111111]"
                  style={{ backgroundColor: skinDef.accentHex }}
                />
                <h2 className="text-xl font-extrabold">{skinDef.name}</h2>
                <span className="hidden text-xs font-semibold text-neutral-500 sm:inline">
                  — {skinDef.tagline}
                </span>
              </div>

              <button
                type="button"
                onClick={() => actions.setDefaultSkin(activeSkin)}
                disabled={slot.defaultSkin === activeSkin}
                className="inline-flex min-h-9 items-center gap-1 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-extrabold hover:bg-[#EFF6FF] disabled:bg-[#EFF6FF] disabled:text-[#2563EB]"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    slot.defaultSkin === activeSkin ? 'fill-current' : ''
                  }`}
                  aria-hidden="true"
                />
                {slot.defaultSkin === activeSkin ? 'Default' : 'Make Default'}
              </button>
            </div>

            {pool.eligible.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] p-8 text-center">
                <UserX className="h-10 w-10 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-lg font-extrabold">No eligible Students</p>
                <p className="text-sm text-neutral-600">
                  Un-bench a Student or toggle Skip Absent in the pool rail.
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

          {/* Inline Outcome Panel */}
          {phase === 'revealed' && currentWinner && (
            <OutcomePanel
              winner={currentWinner}
              outcomeRecorded={outcomeRecorded}
              skipCountsAsPicked={slot.skipCountsAsPicked}
              compact
              onRecord={actions.recordOutcome}
              onPickAgain={() => actions.startPick()}
            />
          )}
        </div>

        {/* RIGHT COLUMN: Always-Visible Live Fairness Pool Rail */}
        <aside
          aria-label="Live fairness pool and rules"
          className="flex flex-col gap-4"
        >
          {/* Fairness Controls Card */}
          <div className="rounded-2xl border-[3px] border-[#111111] bg-white p-4 shadow-[5px_5px_0_#111111]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold uppercase">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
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
                <span>&ldquo;Skip&rdquo; still counts Student as picked</span>
                <input
                  type="checkbox"
                  checked={slot.skipCountsAsPicked}
                  onChange={actions.toggleSkipCountsAsPicked}
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            </div>
          </div>

          {/* Live Pool Buckets */}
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
                const late = getStudentStatus(activeClass, date, s.id) === 'late'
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
                      <Clock className="h-3 w-3 text-[#C2410C]" aria-label="Late (eligible)" />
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
                  Round complete! Next pick auto-starts Round {slot.roundNumber + 1}.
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
                  <span className="text-xs text-neutral-500">Nobody picked yet.</span>
                )}
              </div>
            </div>

            {/* Absent & Benched */}
            {(pool.absent.length > 0 || pool.excluded.length > 0) && (
              <div className="mt-4 border-t-2 border-[#111111]/15 pt-3">
                <h3 className="font-mono-num text-xs font-extrabold tracking-wider text-[#DC2626] uppercase">
                  Skipped ({pool.absent.length} Absent · {pool.excluded.length} Benched)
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
                      <UserPlus className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
                      {s.name.split(' ')[0]} (Benched)
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recent Picks Log */}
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
    </AppShell>
  )
}
