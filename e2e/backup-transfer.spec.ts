import { expect, test } from '@playwright/test'

test('exports and imports Class file and Backup (.zingified.json) across real page reloads', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  // Create first Class and add a Student + Point
  await page.getByRole('button', { name: /create first class/i }).click()
  await page.getByLabel(/class name/i).fill('Room 101')
  await page.getByRole('button', { name: /^create class$/i }).click()

  await page.getByRole('button', { name: /^manage roster$/i }).click()
  await page.getByRole('button', { name: /add student/i }).first().click()
  await page.getByLabel(/student name/i).fill('Zoe Reed')
  await page.getByRole('button', { name: /add to roster/i }).click()
  await page.getByRole('button', { name: /^classroom$/i }).click()

  await page.getByRole('button', { name: /award \+1 point to zoe reed/i }).click()
  await expect(page.getByText('1 pts')).toBeVisible()

  // Set Timer Activity Prompt so multi-Tool state is populated
  await page.getByRole('button', { name: /^timer$/i }).click()
  const stage = page.getByRole('region', { name: /countdown stage/i })
  await stage.getByRole('button', { name: /add activity prompt/i }).click()
  await stage.getByLabel(/activity prompt/i).fill('Lab Sprint')
  await stage.getByRole('button', { name: /^save$/i }).click()

  // Export Class file and re-import to verify fresh-ID copy with (2) collision suffix
  await page.getByRole('button', { name: /manage classes/i }).click()
  const manager = page.getByRole('dialog', { name: /manage classes/i })
  const classDownloadPromise = page.waitForEvent('download')
  await manager.getByRole('button', { name: /export class file for room 101/i }).click()
  const classDownload = await classDownloadPromise
  const classFilePath = await classDownload.path()
  expect(classDownload.suggestedFilename()).toMatch(/\.zingified\.json$/)

  await manager.locator('#import-class-file-input').setInputFiles(classFilePath!)
  await expect(manager.getByText('Room 101 (2)', { exact: true })).toBeVisible()
  await manager.getByRole('button', { name: /^done$/i }).click()

  // Export full Backup (.zingified.json)
  await page.getByRole('button', { name: /^backup$/i }).click()
  const backupDialog = page.getByRole('dialog', { name: /backup & restore/i })
  const backupDownloadPromise = page.waitForEvent('download')
  await backupDialog.getByRole('button', { name: /export backup/i }).click()
  const backupDownload = await backupDownloadPromise
  const backupPath = await backupDownload.path()
  expect(backupDownload.suggestedFilename()).toMatch(/\.zingified\.json$/)
  await backupDialog.getByRole('button', { name: /^done$/i }).click()

  // Wipe browser storage and reload to simulate a clean browser
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('button', { name: /create first class/i })).toBeVisible()

  // Import Backup -> destructive confirmation autofocuses Cancel -> confirm Replace Everything
  await page.getByRole('button', { name: /^backup$/i }).click()
  const restoreDialog = page.getByRole('dialog', { name: /backup & restore/i })
  await restoreDialog.locator('#import-backup-input').setInputFiles(backupPath!)

  const confirmDialog = page.getByRole('dialog', { name: /replace everything/i })
  await expect(confirmDialog).toBeVisible()
  await expect(confirmDialog.getByRole('button', { name: /^cancel$/i })).toBeFocused()
  await confirmDialog.getByRole('button', { name: /replace everything/i }).click()
  await expect(confirmDialog).toBeHidden()
  await restoreDialog.getByRole('button', { name: /^done$/i }).click()

  // Reload and verify all Classes, Students, Points, and Timer state persist
  await page.reload()
  await expect(page.getByRole('button', { name: /roster & attendance/i })).toBeVisible()
  await expect(page.getByText('Zoe Reed')).toBeVisible()
  await expect(page.getByText('1 pts')).toBeVisible()

  const classSelect = page.getByLabel(/active class/i)
  await expect(classSelect.locator('option', { hasText: 'Room 101 (2)' })).toHaveCount(1)

  await page.getByRole('button', { name: /^timer$/i }).click()
  await expect(page.getByText('Lab Sprint')).toBeVisible()
})
