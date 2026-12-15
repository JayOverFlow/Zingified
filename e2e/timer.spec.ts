import { expect, test } from '@playwright/test'

test('runs live countdown, layers Mini-Timer Pill above overlays, and keeps countdown memory-only across reload', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  // Create a Class
  await page.getByRole('button', { name: /create first class/i }).click()
  await page.getByLabel(/class name/i).fill('Grade 5 Math')
  await page.getByRole('button', { name: /^create class$/i }).click()

  // Navigate to Timer, set Activity Prompt + 1 min preset, and start with Space
  await page.getByRole('button', { name: /^timer$/i }).click()
  const stage = page.getByRole('region', { name: /countdown stage/i })
  await stage.getByRole('button', { name: /add activity prompt/i }).click()
  await stage.getByLabel(/activity prompt/i).fill('Silent Sprint')
  await stage.getByRole('button', { name: /^save$/i }).click()
  await page.getByRole('button', { name: '1 min' }).click()
  await expect(stage.getByText('01:00')).toBeVisible()

  await page.keyboard.press('Space')
  await expect(stage.getByRole('status')).toHaveText('RUNNING')

  // Switch to Roster & Attendance -> Mini-Timer Pill appears and ticks live
  await page.getByRole('button', { name: /roster & attendance/i }).click()
  const pill = page.getByRole('region', { name: /mini-timer/i })
  await expect(pill).toBeVisible()
  await expect(pill.getByText('Silent Sprint')).toBeVisible()
  const isPopoverOpen = await pill.evaluate((el) => el.matches(':popover-open'))
  expect(isPopoverOpen).toBe(true)

  // Wait briefly to observe live countdown tick below 01:00
  await expect(pill.locator('p').first()).not.toHaveText('01:00', { timeout: 3000 })

  // Open a modal <dialog> overlay -> Mini-Timer Pill remains visible and promoted in the top layer
  await page.getByRole('button', { name: /manage classes/i }).click()
  const managerDialog = page.getByRole('dialog', { name: /manage classes/i })
  await expect(managerDialog).toBeVisible()
  await expect(pill).toBeVisible()
  expect(await pill.evaluate((el) => el.matches(':popover-open'))).toBe(true)

  await page.keyboard.press('Escape')
  await expect(managerDialog).toBeHidden()

  // Pause & +1m on Mini-Timer Pill work from another Tool
  await pill.getByRole('button', { name: /pause timer/i }).click()
  await expect(pill.getByRole('button', { name: /resume timer/i })).toBeVisible()
  await pill.getByRole('button', { name: /add 1 minute/i }).click()
  await expect(pill.locator('p').first()).toHaveText(/01:5\d|02:00/)

  // Reload clears active in-memory countdown while preserving Timer settings
  await page.reload()
  await expect(page.getByRole('region', { name: /mini-timer/i })).toBeHidden()
  await page.getByRole('button', { name: /^timer$/i }).click()
  const stageAfter = page.getByRole('region', { name: /countdown stage/i })
  await expect(stageAfter.getByText('01:00')).toBeVisible()
  await expect(stageAfter.getByText('Silent Sprint')).toBeVisible()
  await expect(stageAfter.getByRole('status')).toHaveText('READY')
})
