import { test, expect } from '@playwright/test'

test('sign-in page loads without errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.locator('.auth-card')).toBeVisible({ timeout: 90000 })
  expect(errors).toEqual([])
})

test('can switch to sign in and show the password', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByPlaceholder('At least 8 characters')).toHaveAttribute('type', 'text')
})

test('no sideways scrolling on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.auth-card')).toBeVisible({ timeout: 90000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('sign-in page has no serious accessibility problems', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.auth-card')).toBeVisible({ timeout: 90000 })
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ': ' + v.nodes[0].target)).toEqual([])
})
