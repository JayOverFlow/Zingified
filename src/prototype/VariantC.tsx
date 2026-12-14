import { useState } from 'react'
import {
  ArrowLeft,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Star,
  UserX,
  X,
} from 'lucide-react'
import { AppShell } from './AppShell'
import { NativeDialog } from './NativeDialog'
import { OutcomePanel } from './OutcomeButtons'
import { SKINS, getSkinDef, type PickerContext, type SkinId } from './pickerData'
import { SkinStage, SkinThumb } from './skins/SkinRenderer'

// Variant C: Arcade Deck (Side-by-Side 6-Skin Gallery) -> Pure Projector Arena.
// Two-step architecture built for comparing all 6 skins at a glance, pinning favorites/default,
// then launching a zero-chrome projector arena with a native <dialog> Winner Spotlight.
export function VariantC(ctx: PickerContext) {
  const {
    activeClass,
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

  const [view, setView] = useState<'deck' | 'arena'>('deck')
  const [rulesOpen, setRulesOpen] = useState(false)

  const slot = activeClass.pickerSlot
  const skinDef = getSkinDef(activeSkin)

  const openArena = (skinId: SkinId, autoRun = false) => {
    actions.selectSkin(skinId)
    setView('arena')
    if (autoRun) {
      actions.startPick(skinId)
    }
  }

  return (
    <AppShell
      ctx={ctx}
      variantNote="Variant C — Arcade Deck → Pure Projector Arena"
      headerExtra={
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="tactile-press inline-flex min-h-11 items-center gap-1.5 rounded-md border-[3px] border-[#111111] bg-white px-3 text-xs font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Fairness Rules
        </button>
      }
    >
      {view === 'deck' ? (
        <div className="mx-auto max-w-[1220px]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Compare All 6 Name Picker Skins
              </h2>
              <p className="mt-1 text-sm font-medium text-neutral-700">
                Launch any machine into the distraction-free Projector Arena, or star your Class default.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openArena(slot.defaultSkin, true)}
              disabled={pool.eligible.length === 0}
              className="tactile-press inline-flex min-h-12 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-[#2563EB] px-5 text-sm font-extrabold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Quick Pick with Default ({getSkinDef(slot.defaultSkin).shortName})
            </button>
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

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => openArena(skin.id, false)}
                      className="tactile-press inline-flex min-h-11 items-center justify-center rounded-lg border-[3px] border-[#111111] bg-[#F7F5EE] px-3 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      Open Stage
                    </button>
                    <button
                      type="button"
                      onClick={() => openArena(skin.id, true)}
                      disabled={pool.eligible.length === 0}
                      className="tactile-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-[3px] border-[#111111] px-3 text-sm font-extrabold text-white shadow-[3px_3px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      style={{ backgroundColor: skin.accentHex }}
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Try Now
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      ) : (
        /* PURE PROJECTOR ARENA */
        <div className="mx-auto flex max-w-[1060px] flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                actions.dismissReveal()
                setView('deck')
              }}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-lg border-[3px] border-[#111111] bg-white px-4 text-sm font-extrabold shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All 6 Skins
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={phase === 'running'}
                  onClick={() => actions.selectSkin(s.id)}
                  className={`min-h-10 rounded-lg border-2 border-[#111111] px-3 text-xs font-extrabold ${
                    s.id === activeSkin
                      ? 'bg-[#111111] text-[#60A5FA]'
                      : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
                  }`}
                >
                  {s.shortName}
                </button>
              ))}
            </div>
          </div>

          <section
            aria-label={`Projector arena: ${skinDef.name}`}
            className="rounded-3xl border-[4px] border-[#111111] bg-white p-6 shadow-[8px_8px_0_#111111] sm:p-8"
          >
            {pool.eligible.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#111111] bg-[#F7F5EE] p-8 text-center">
                <UserX className="h-10 w-10 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-xl font-extrabold">No eligible Students</p>
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  className="mt-3 rounded-lg border-2 border-[#111111] bg-white px-4 py-2 text-sm font-extrabold"
                >
                  Open Fairness Rules
                </button>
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
      )}

      {/* Native <dialog> Winner Spotlight Overlay for Variant C's Pure Projector Arena */}
      <NativeDialog
        open={view === 'arena' && phase === 'revealed' && currentWinner !== null}
        onClose={actions.dismissReveal}
        labelledBy="winner-spotlight-title"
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
            <h2 id="winner-spotlight-title" className="sr-only">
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

      {/* Native <dialog> Fairness Rules Modal */}
      <NativeDialog
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        labelledBy="fairness-dialog-title"
      >
        <div className="w-[min(92vw,520px)] rounded-2xl border-[4px] border-[#111111] bg-white p-6 shadow-[8px_8px_0_#111111]">
          <div className="flex items-center justify-between border-b-2 border-[#111111]/15 pb-3">
            <h2 id="fairness-dialog-title" className="text-xl font-extrabold uppercase">
              Fairness &amp; Pool Settings
            </h2>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              aria-label="Close fairness settings"
              className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#F7F5EE]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3 text-sm font-bold">
              <span>No repeat until everyone is picked</span>
              <input
                type="checkbox"
                checked={slot.fairNoRepeat}
                onChange={actions.toggleFairNoRepeat}
                className="h-5 w-5 accent-[#2563EB]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3 text-sm font-bold">
              <span>Automatically skip Absent Students</span>
              <input
                type="checkbox"
                checked={slot.skipAbsent}
                onChange={actions.toggleSkipAbsent}
                className="h-5 w-5 accent-[#2563EB]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-3 text-sm font-bold">
              <span>&ldquo;Skip&rdquo; counts Student as picked this round</span>
              <input
                type="checkbox"
                checked={slot.skipCountsAsPicked}
                onChange={actions.toggleSkipCountsAsPicked}
                className="h-5 w-5 accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="mt-5 flex items-center justify-between border-t-2 border-[#111111]/15 pt-4">
            <span className="font-mono-num text-xs font-bold text-neutral-600">
              Round {slot.roundNumber}: {pool.remaining.length} left · {pool.absent.length} absent
            </span>
            <button
              type="button"
              onClick={() => {
                actions.resetRound()
                setRulesOpen(false)
              }}
              className="tactile-press inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#111111] px-4 text-xs font-extrabold text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#60A5FA]" aria-hidden="true" />
              Reset Round
            </button>
          </div>
        </div>
      </NativeDialog>
    </AppShell>
  )
}
