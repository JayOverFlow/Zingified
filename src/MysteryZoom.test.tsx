import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as imageProcessing from './model/imageProcessing'
import * as imageStore from './model/imageStore'
import { STORAGE_KEY } from './model/types'

describe('<App /> — Mystery Zoom Hook Format & IndexedDB Image Lifecycle', () => {
  beforeEach(async () => {
    await imageStore.clearAllImageBlobs()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it(
    'authors a built-in scene Mystery Zoom hook, stores structured scene metadata without base64, and plays zoom steps to Reveal in Theater',
    { timeout: 15000 },
    async () => {
      const user = userEvent.setup()
      render(<App />)

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )

      await user.click(screen.getByRole('button', { name: /new hook/i }))
      const wizard = screen.getByRole('dialog', { name: /create lesson hook/i })

      await user.click(within(wizard).getByRole('radio', { name: /mystery zoom/i }))
      const labelInput = within(wizard).getByLabelText(/spoiler-free card label/i)
      await user.clear(labelInput)
      await user.type(labelInput, 'Volcano Zoom')
      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

      // Step 2: select built-in scene, zoomMode, steps, and click focal point
      await user.click(within(wizard).getByRole('button', { name: /erupting volcano/i }))
      await user.selectOptions(within(wizard).getByLabelText(/effect style/i), 'zoom')
      await user.selectOptions(within(wizard).getByLabelText(/steps before reveal/i), '3')

      const focalPicker = within(wizard).getByRole('button', { name: /focal point picker/i })
      await user.click(focalPicker)

      // Step 3: Secret Lesson Title & Save & Play Now
      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))
      const titleInput = within(wizard).getByLabelText(/secret lesson title/i)
      await user.clear(titleInput)
      await user.type(titleInput, 'Plate Tectonics')
      await user.click(within(wizard).getByRole('button', { name: /save & play now/i }))

      // Verify localStorage stores structured Mystery Zoom data with NO base64 data URLs
      const raw = localStorage.getItem(STORAGE_KEY)
      expect(raw).not.toBeNull()
      expect(raw).not.toContain('data:image/')
      const parsed = JSON.parse(raw!)
      expect(parsed.hooks[0]).toMatchObject({
        format: 'mystery-zoom',
        image: { kind: 'scene', sceneId: 'volcano' },
        zoomMode: 'zoom',
        steps: 3,
      })
      expect(typeof parsed.hooks[0].focalX).toBe('number')
      expect(typeof parsed.hooks[0].focalY).toBe('number')

      // Theater steps 1 -> 2 -> 3 -> Guess Beat -> Reveal
      const theater = screen.getByRole('dialog', { name: /volcano zoom/i })
      expect(within(theater).getByText(/zoom step 1 of 3/i)).toBeInTheDocument()
      expect(within(theater).getByLabelText(/mystery zoom clue step 1 of 3/i)).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(theater).getByText(/zoom step 2 of 3/i)).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(theater).getByText(/zoom step 3 of 3/i)).toBeInTheDocument()

      await user.keyboard(' ')
      expect(within(theater).getByText(/guess the lesson!/i)).toBeInTheDocument()

      await user.keyboard(' ')
      expect(
        await within(theater).findByRole('heading', { name: 'Plate Tectonics' }, { timeout: 3000 }),
      ).toBeInTheDocument()
      // Hook image is hidden on Reveal by default; Show Hook reveals 1x full clarity image
      expect(within(theater).queryByLabelText(/full revealed mystery image/i)).not.toBeInTheDocument()
      await user.click(within(theater).getByRole('button', { name: /show hook/i }))
      expect(within(theater).getByLabelText(/full revealed mystery image/i)).toBeInTheDocument()

      await user.click(within(theater).getByRole('button', { name: /exit stage/i }))
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: /volcano zoom/i })).not.toBeInTheDocument()
      })
    },
  )

  it(
    'validates uploads (non-image & >25MB), stores WebP Blobs in IndexedDB, clones on Duplicate, cleans up on replace/scene-switch/Delete, and sweeps orphans on startup',
    { timeout: 15000 },
    async () => {
      const processedWebp1 = new Blob(['webp-1'], { type: 'image/webp' })
      const processedWebp2 = new Blob(['webp-2'], { type: 'image/webp' })
      const processSpy = vi
        .spyOn(imageProcessing, 'processUploadedImage')
        .mockImplementation(async (file) => {
          const err = imageProcessing.validateImageFile(file)
          if (err) throw new Error(err)
          return file.name.includes('two') ? processedWebp2 : processedWebp1
        })

      // Seed an orphan Blob in IndexedDB before startup
      await imageStore.putImageBlob('orphan-blob-on-boot', new Blob(['stale'], { type: 'image/webp' }))

      const user = userEvent.setup({ applyAccept: false })
      const { unmount } = render(<App />)

      // Startup orphan sweep deletes unreferenced Blobs
      await waitFor(async () => {
        expect(await imageStore.getImageBlob('orphan-blob-on-boot')).toBeNull()
      })

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )

      await user.click(screen.getByRole('button', { name: /new hook/i }))
      const wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
      await user.click(within(wizard).getByRole('radio', { name: /mystery zoom/i }))
      const labelInput = within(wizard).getByLabelText(/spoiler-free card label/i)
      await user.clear(labelInput)
      await user.type(labelInput, 'Cell Micrograph')
      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

      // 1. Reject non-image file
      const fileInput = within(wizard).getByLabelText(/upload local image/i)
      await user.upload(
        fileInput,
        new File(['not an image'], 'lesson.txt', { type: 'text/plain' }),
      )
      expect(within(wizard).getByRole('alert')).toHaveTextContent(/unsupported file type/i)

      // 2. Reject >25 MB file
      const oversized = new File(['x'], 'huge.png', { type: 'image/png' })
      Object.defineProperty(oversized, 'size', { value: 25 * 1024 * 1024 + 1 })
      await user.upload(fileInput, oversized)
      expect(within(wizard).getByRole('alert')).toHaveTextContent(/25 mb/i)

      // 3. Accept valid animated GIF (downscaled & encoded via canvas boundary)
      const gifFile = new File(['GIF89a'], 'cell.gif', { type: 'image/gif' })
      await user.upload(fileInput, gifFile)
      await waitFor(() => {
        expect(processSpy).toHaveBeenCalledWith(gifFile)
      })
      expect(within(wizard).queryByRole('alert')).not.toBeInTheDocument()

      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))
      const titleInput = within(wizard).getByLabelText(/secret lesson title/i)
      await user.clear(titleInput)
      await user.type(titleInput, 'Plant Cells')
      await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: /create lesson hook/i })).not.toBeInTheDocument()
      })

      // Check localStorage has upload imageId (no base64) and IndexedDB has the Blob
      const savedRaw = localStorage.getItem(STORAGE_KEY)!
      expect(savedRaw).not.toContain('data:image/')
      const savedHook = JSON.parse(savedRaw).hooks[0]
      expect(savedHook.image.kind).toBe('upload')
      const originalImageId: string = savedHook.image.imageId
      expect(await imageStore.getImageBlob(originalImageId)).not.toBeNull()

      // Duplicate clones Blob to a new imageId
      await user.click(screen.getByRole('button', { name: /duplicate cell micrograph/i }))
      await waitFor(async () => {
        const ids = await imageStore.listImageIds()
        expect(ids).toHaveLength(2)
      })
      const afterDupHooks = JSON.parse(localStorage.getItem(STORAGE_KEY)!).hooks
      const copyHook = afterDupHooks.find((h: { teaserLabel: string }) =>
        h.teaserLabel.includes('(Copy)'),
      )
      const copyImageId: string = copyHook.image.imageId
      expect(copyImageId).not.toBe(originalImageId)
      expect(await imageStore.getImageBlob(copyImageId)).not.toBeNull()

      // Edit the copy and replace its uploaded image -> old copy Blob deleted on save
      await user.click(screen.getByRole('button', { name: /edit cell micrograph \(copy\)/i }))
      const editWizard = screen.getByRole('dialog', { name: /edit lesson hook/i })
      await user.upload(
        within(editWizard).getByLabelText(/upload local image/i),
        new File(['png2'], 'two.png', { type: 'image/png' }),
      )
      await user.click(within(editWizard).getByRole('button', { name: /^next$/i }))
      await user.click(within(editWizard).getByRole('button', { name: /save to library/i }))

      await waitFor(async () => {
        expect(await imageStore.getImageBlob(copyImageId)).toBeNull()
      })
      const replacedHook = JSON.parse(localStorage.getItem(STORAGE_KEY)!).hooks.find(
        (h: { id: string }) => h.id === copyHook.id,
      )
      const replacedImageId: string = replacedHook.image.imageId
      expect(replacedImageId).not.toBe(copyImageId)
      expect(await imageStore.getImageBlob(replacedImageId)).not.toBeNull()
      expect(await imageStore.getImageBlob(originalImageId)).not.toBeNull()

      // Edit the copy again and switch to a built-in scene -> removes replacedImageId Blob on save
      await user.click(screen.getByRole('button', { name: /edit cell micrograph \(copy\)/i }))
      const editWizard2 = screen.getByRole('dialog', { name: /edit lesson hook/i })
      await user.click(within(editWizard2).getByRole('button', { name: /water cycle/i }))
      await user.click(within(editWizard2).getByRole('button', { name: /^next$/i }))
      await user.click(within(editWizard2).getByRole('button', { name: /save to library/i }))

      await waitFor(async () => {
        expect(await imageStore.getImageBlob(replacedImageId)).toBeNull()
      })
      expect(await imageStore.getImageBlob(originalImageId)).not.toBeNull()

      // Two-step Delete original Hook -> removes originalImageId Blob
      await user.click(screen.getByRole('button', { name: /^delete cell micrograph$/i }))
      const delDialog = screen.getByRole('dialog', { name: /delete lesson hook/i })
      await user.click(within(delDialog).getByRole('button', { name: /continue/i }))
      await user.click(within(delDialog).getByRole('button', { name: /yes, delete permanently/i }))

      await waitFor(async () => {
        expect(await imageStore.getImageBlob(originalImageId)).toBeNull()
        expect(await imageStore.listImageIds()).toHaveLength(0)
      })

      unmount()
    },
  )

  it(
    'aborts save on IndexedDB write failure with blocking storage-full warning while keeping wizard draft open, and handles missing Blobs on card, Theater, and Edit',
    { timeout: 15000 },
    async () => {
      vi.spyOn(imageProcessing, 'processUploadedImage').mockResolvedValue(
        new Blob(['ok'], { type: 'image/webp' }),
      )

      // Seed a Hook whose IndexedDB Blob is missing at runtime
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          schemaVersion: 1,
          classes: [],
          hooks: [
            {
              id: 'hook_missing_1',
              format: 'mystery-zoom',
              subject: 'Science',
              teaserLabel: 'Missing Photo Hook',
              lessonTitle: 'Fossil Layers',
              revealSubtext: 'Rock strata over time.',
              createdAt: '2026-12-15T00:00:00Z',
              timesPlayed: 0,
              image: { kind: 'upload', imageId: 'missing-blob-uuid' },
              zoomMode: 'both',
              focalX: 50,
              focalY: 50,
              steps: 4,
            },
          ],
          settings: { muted: false, lastSelectedClassId: null, lastBackupAt: null },
        }),
      )

      const user = userEvent.setup()
      render(<App />)

      await user.click(
        within(screen.getByRole('complementary', { name: /tool dock/i })).getByRole('button', {
          name: /lesson hooks/i,
        }),
      )

      // 1. Missing Blob shows "Image missing" hatched badge on library card
      const card = screen.getByRole('article')
      expect(within(card).getByText(/image missing/i)).toBeInTheDocument()

      // 2. Playing missing-Blob Hook in Theater falls back seamlessly to neutral built-in scene
      await user.click(within(card).getByRole('button', { name: /play hook/i }))
      const theater = screen.getByRole('dialog', { name: /missing photo hook/i })
      expect(within(theater).getByText(/zoom step 1 of 4/i)).toBeInTheDocument()
      expect(within(theater).getByLabelText(/mystery zoom clue step 1 of 4/i)).toBeInTheDocument()
      await user.click(within(theater).getByRole('button', { name: /exit stage/i }))

      // 3. Opening Edit prompts a re-upload
      await user.click(within(card).getByRole('button', { name: /edit missing photo hook/i }))
      const editWizard = screen.getByRole('dialog', { name: /edit lesson hook/i })
      await waitFor(() => {
        expect(within(editWizard).getByRole('alert')).toHaveTextContent(
          /original uploaded image is missing.*re-upload/i,
        )
      })
      await user.click(within(editWizard).getByRole('button', { name: /close dialog/i }))

      // 4. Failed IndexedDB write aborts saving, shows blocking warning, and keeps wizard draft open
      vi.spyOn(imageStore, 'putImageBlob').mockRejectedValueOnce(
        new imageStore.ImageStorageFullError(),
      )

      await user.click(screen.getByRole('button', { name: /new hook/i }))
      const wizard = screen.getByRole('dialog', { name: /create lesson hook/i })
      await user.click(within(wizard).getByRole('radio', { name: /mystery zoom/i }))
      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))

      await user.upload(
        within(wizard).getByLabelText(/upload local image/i),
        new File(['img'], 'volcano.png', { type: 'image/png' }),
      )
      await user.click(within(wizard).getByRole('button', { name: /^next$/i }))
      const titleInput = within(wizard).getByLabelText(/secret lesson title/i)
      await user.clear(titleInput)
      await user.type(titleInput, 'Unsaved Draft Title')
      await user.click(within(wizard).getByRole('button', { name: /save to library/i }))

      // Blocking storage-full warning dialog appears
      const warningDialog = await screen.findByRole('dialog', { name: /storage full/i })
      expect(
        within(warningDialog).getByText(/storage full — export a backup and delete unused hooks/i),
      ).toBeInTheDocument()

      // Hook was NOT saved
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).hooks).toHaveLength(1)

      // Dismiss warning -> wizard draft remains open with title intact
      await user.click(within(warningDialog).getByRole('button', { name: /^ok$/i }))
      expect(screen.getByRole('dialog', { name: /create lesson hook/i })).toBeInTheDocument()
      expect((within(wizard).getByLabelText(/secret lesson title/i) as HTMLInputElement).value).toBe(
        'Unsaved Draft Title',
      )
    },
  )
})
