import { useEffect, useState } from 'react'
import { AlertTriangle, Upload } from 'lucide-react'
import { BUILT_IN_SCENES } from '../model/hooks'
import { processUploadedImage } from '../model/imageProcessing'
import { getImageBlob } from '../model/imageStore'
import type {
  HookDraft,
  MysteryZoomHook,
  MysteryZoomMode,
} from '../model/types'
import { MysteryZoomCanvas } from './MysteryZoomCanvas'

interface MysteryZoomEditorProps {
  draft: Omit<MysteryZoomHook, 'id' | 'createdAt' | 'timesPlayed'>
  pendingBlob: Blob | null
  onChange: (next: HookDraft) => void
  onChangePendingBlob: (blob: Blob | null) => void
  onClearError: () => void
}

export function MysteryZoomEditor({
  draft,
  pendingBlob,
  onChange,
  onChangePendingBlob,
  onClearError,
}: MysteryZoomEditorProps) {
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [missingExistingBlob, setMissingExistingBlob] = useState(false)

  const existingImageId =
    draft.image.kind === 'upload' ? draft.image.imageId : null

  useEffect(() => {
    let cancelled = false
    if (!existingImageId || pendingBlob) {
      setMissingExistingBlob(false)
      return
    }
    void getImageBlob(existingImageId).then((blob) => {
      if (!cancelled) {
        setMissingExistingBlob(blob === null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [existingImageId, pendingBlob])

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return
    setUploadError(null)
    onClearError()
    setProcessing(true)
    try {
      const processedBlob = await processUploadedImage(file)
      onChangePendingBlob(processedBlob)
      setMissingExistingBlob(false)
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not process uploaded image.',
      )
    } finally {
      setProcessing(false)
    }
  }

  const isUploadActive = Boolean(pendingBlob) || draft.image.kind === 'upload'

  return (
    <div className="space-y-3">
      {missingExistingBlob && (
        <div
          role="alert"
          className="bg-absent-hatch flex flex-wrap items-center justify-between gap-2 rounded-md border-2 border-[#DC2626] px-3.5 py-2.5 text-sm font-bold text-[#DC2626]"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Original uploaded image is missing — please re-upload an image or
              choose a built-in scene.
            </span>
          </span>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="rounded-md border-2 border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2 text-sm font-bold text-[#DC2626]"
        >
          {uploadError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase">
          Image Source (Click image to set zoom focal point)
        </span>
        <label className="tactile-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border-2 border-[#111111] bg-white px-3.5 text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#EFF6FF]">
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>
            {processing
              ? 'Processing...'
              : missingExistingBlob
                ? 'Re-upload Image'
                : 'Upload Local Image'}
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={processing}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              void handleFileChange(file)
            }}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Built-in scenes">
        {BUILT_IN_SCENES.map((sc) => {
          const active = !isUploadActive && draft.image.kind === 'scene' && draft.image.sceneId === sc.id
          return (
            <button
              key={sc.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setUploadError(null)
                setMissingExistingBlob(false)
                onChangePendingBlob(null)
                onChange({
                  ...draft,
                  image: { kind: 'scene', sceneId: sc.id },
                })
                onClearError()
              }}
              className={`tactile-press min-h-11 rounded-md border-2 border-[#111111] px-3 text-xs font-bold ${
                active
                  ? 'bg-[#2563EB] text-white shadow-[2px_2px_0_#111111]'
                  : 'bg-white text-[#111111] hover:bg-[#EFF6FF]'
              }`}
            >
              {sc.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-bold text-neutral-700 uppercase">
            Focal Point ({draft.focalX}%, {draft.focalY}%) — Click to move
          </p>
          <MysteryZoomCanvas
            image={draft.image}
            previewBlob={pendingBlob}
            zoomMode="zoom"
            focalX={draft.focalX}
            focalY={draft.focalY}
            stepIndex={0}
            totalSteps={draft.steps}
            revealed={true}
            interactiveFocal
            onPickFocal={(x, y) => onChange({ ...draft, focalX: x, focalY: y })}
            heightClass="h-44"
          />
        </div>
        <div>
          <p className="mb-1 text-xs font-bold text-neutral-700 uppercase">
            Step 1 Preview (What students see first)
          </p>
          <MysteryZoomCanvas
            image={draft.image}
            previewBlob={pendingBlob}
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hook-zoom-mode"
            className="mb-1 block text-xs font-bold uppercase"
          >
            Effect Style
          </label>
          <select
            id="hook-zoom-mode"
            value={draft.zoomMode}
            onChange={(e) =>
              onChange({
                ...draft,
                zoomMode: e.target.value as MysteryZoomMode,
              })
            }
            className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-semibold"
          >
            <option value="both">Zoom Out + Pixelate</option>
            <option value="zoom">Zoom Out Only</option>
            <option value="pixelate">Pixelate Only</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="hook-zoom-steps"
            className="mb-1 block text-xs font-bold uppercase"
          >
            Steps Before Reveal
          </label>
          <select
            id="hook-zoom-steps"
            value={draft.steps}
            onChange={(e) =>
              onChange({ ...draft, steps: Number(e.target.value) })
            }
            className="min-h-11 w-full rounded-md border-2 border-[#111111] bg-white px-3 text-sm font-semibold"
          >
            <option value={3}>3 steps (Fast)</option>
            <option value={4}>4 steps (Balanced)</option>
            <option value={5}>5 steps (Suspenseful)</option>
          </select>
        </div>
      </div>
    </div>
  )
}
