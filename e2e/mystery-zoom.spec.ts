import { expect, test } from '@playwright/test'

test('uploads image to IndexedDB, renders Mystery Zoom <canvas> steps to Reveal, and persists across reload', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  // Navigate to Lesson Hooks
  await page.getByRole('button', { name: /lesson hooks/i }).click()
  await page.getByRole('button', { name: /new hook/i }).click()

  const wizard = page.getByRole('dialog', { name: /create lesson hook/i })
  await expect(wizard).toBeVisible()
  await wizard.getByRole('radio', { name: /mystery zoom/i }).check()
  const labelInput = wizard.getByLabel(/spoiler-free card label/i)
  await labelInput.fill('Real Canvas Photo')
  await wizard.getByRole('button', { name: /^next$/i }).click()

  // Upload real high-contrast 240x160 PNG generated via <canvas> so pixelation & zoom changes are measurable
  const fileInput = wizard.locator('input[type="file"]')
  await fileInput.evaluate(async (input) => {
    const c = document.createElement('canvas')
    c.width = 240
    c.height = 160
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#2563EB'
    ctx.fillRect(0, 0, 120, 160)
    ctx.fillStyle = '#E11D48'
    ctx.fillRect(120, 0, 120, 160)
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(120, 80, 36, 0, Math.PI * 2)
    ctx.fill()
    const blob = await new Promise<Blob>((resolve) =>
      c.toBlob((b) => resolve(b!), 'image/png'),
    )
    const dt = new DataTransfer()
    dt.items.add(new File([blob], 'photo.png', { type: 'image/png' }))
    const el = input as HTMLInputElement
    el.files = dt.files
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })

  // Wait for upload processing to finish & pick focal point + 3 steps
  await expect(wizard.getByRole('button', { name: /next/i })).toBeEnabled()
  await wizard.getByLabel(/steps before reveal/i).selectOption('3')
  await wizard.getByRole('button', { name: /focal point picker/i }).click()
  await wizard.getByRole('button', { name: /^next$/i }).click()

  await wizard.getByLabel(/secret lesson title/i).fill('Color Contrast')
  await wizard.getByRole('button', { name: /save & play now/i }).click()
  await expect(wizard).toBeHidden()

  // Verify localStorage has no base64 and IndexedDB holds the encoded Blob
  const storageCheck = await page.evaluate(async () => {
    const raw = localStorage.getItem('zingified:state') ?? ''
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('zingified:images', 1)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const keys = await new Promise<unknown[]>((resolve) => {
      const tx = db.transaction('images', 'readonly')
      const req = tx.objectStore('images').getAllKeys()
      req.onsuccess = () => resolve(req.result)
    })
    const firstBlob = await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction('images', 'readonly')
      const req = tx.objectStore('images').get(keys[0] as IDBValidKey)
      req.onsuccess = () => resolve(req.result ?? null)
    })
    db.close()
    return {
      hasDataUrl: raw.includes('data:image/'),
      keyCount: keys.length,
      blobType: firstBlob?.type ?? '',
      blobSize: firstBlob?.size ?? 0,
    }
  })

  expect(storageCheck.hasDataUrl).toBe(false)
  expect(storageCheck.keyCount).toBe(1)
  expect(storageCheck.blobType).toMatch(/^image\/(webp|jpeg)$/)
  expect(storageCheck.blobSize).toBeGreaterThan(0)

  // Verify real <canvas> renders and changes pixels from Step 1 -> Reveal
  const theater = page.getByRole('dialog', { name: /real canvas photo/i })
  await expect(theater).toBeVisible()
  const canvas = theater.locator('canvas')
  await expect(canvas).toBeVisible()

  // Wait for async IndexedDB image draw on canvas
  await expect
    .poll(async () => {
      return await canvas.evaluate((el) => {
        const ctx = (el as HTMLCanvasElement).getContext('2d')
        if (!ctx) return 0
        const data = ctx.getImageData(0, 0, el.clientWidth || 100, 40).data
        return data.reduce((sum, v) => sum + v, 0)
      })
    })
    .toBeGreaterThan(0)

  const step1Snapshot = await canvas.evaluate((el) =>
    (el as HTMLCanvasElement).toDataURL(),
  )

  await page.keyboard.press('Space') // Step 2
  await page.keyboard.press('Space') // Step 3
  await page.keyboard.press('Space') // Guess beat
  await page.keyboard.press('Space') // Reveal
  await expect(
    theater.getByRole('heading', { name: 'Color Contrast' }),
  ).toBeVisible()

  const revealSnapshot = await canvas.evaluate((el) =>
    (el as HTMLCanvasElement).toDataURL(),
  )
  expect(revealSnapshot).not.toBe(step1Snapshot)

  await page.keyboard.press('Escape')
  await expect(theater).toBeHidden()

  // Reload and verify Hook & IndexedDB Blob persist seamlessly
  await page.reload()
  await page.getByRole('button', { name: /lesson hooks/i }).click()
  await expect(
    page.getByRole('heading', { name: 'Color Contrast' }),
  ).toBeVisible()
  await expect(page.getByText(/image missing/i)).toBeHidden()

  await page.getByRole('button', { name: /play hook/i }).click()
  const theaterAfterReload = page.getByRole('dialog', {
    name: /real canvas photo/i,
  })
  await expect(theaterAfterReload).toBeVisible()
  await expect(theaterAfterReload.getByText(/zoom step 1 of 3/i)).toBeVisible()
})
