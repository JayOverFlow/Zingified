import { expect, test } from '@playwright/test'

test('persists across real page reload and dismisses native <dialog>s with Esc', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  // First-run state: open Create Class dialog and dismiss it with native Esc
  await page.getByRole('button', { name: /create first class/i }).click()
  const createDialog = page.getByRole('dialog', { name: /create class/i })
  await expect(createDialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(createDialog).toBeHidden()

  // Re-open and create a Class
  await page.getByRole('button', { name: /create first class/i }).click()
  await page.getByLabel(/class name/i).fill('Grade 4 Science')
  await page.getByRole('button', { name: /^create class$/i }).click()
  await expect(createDialog).toBeHidden()

  // Switch to Manage Roster and add a Student
  await page.getByRole('button', { name: /^manage roster$/i }).click()
  await page.getByRole('button', { name: /add student/i }).first().click()
  const addStudentDialog = page.getByRole('dialog', { name: /add student/i })
  await expect(addStudentDialog).toBeVisible()
  await page.getByLabel(/student name/i).fill('Ava Patel')
  await page.getByRole('button', { name: /curly/i }).click()
  await page.getByRole('button', { name: /add to roster/i }).click()
  await expect(addStudentDialog).toBeHidden()

  await expect(page.getByText('Ava Patel')).toBeVisible()
  await expect(page.getByRole('banner').getByText('1/1 HERE')).toBeVisible()

  // Open Edit -> Delete Student destructive dialog; Cancel is autofocused and Esc dismisses
  await page.getByRole('button', { name: /edit ava patel/i }).click()
  await page.getByRole('button', { name: /delete student/i }).click()
  const deleteDialog = page.getByRole('dialog', { name: /delete student/i })
  await expect(deleteDialog).toBeVisible()
  await expect(deleteDialog.getByRole('button', { name: /^cancel$/i })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(deleteDialog).toBeHidden()
  // Esc on Edit Student closes it too without deleting Ava Patel
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: /edit student/i })).toBeHidden()
  await expect(page.getByText('Ava Patel', { exact: true })).toBeVisible()

  // Toggle global Mute with M
  await page.keyboard.press('m')
  await expect(page.getByRole('button', { name: /unmute sound effects/i })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // Real browser reload persists Class, Student, 1/1 HERE, and Mute
  await page.reload()
  await expect(page.getByText('Ava Patel', { exact: true })).toBeVisible()
  await expect(page.getByRole('banner').getByText('1/1 HERE')).toBeVisible()
  await expect(page.getByRole('button', { name: /unmute sound effects/i })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
