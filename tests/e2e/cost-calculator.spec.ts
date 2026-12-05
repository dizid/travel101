import { test, expect } from '@playwright/test'
import { mockSignedIn } from './helpers/session'

// The calculator itself is Pro-only; everyone sees the "What drives your monthly
// cost" intro. These tests used to visit the page signed out and look for the
// calculator, so they failed once the Pro gate went in (T-0651).

// The big total under "Total Monthly", e.g. "THB 52,500"
const totalMonthly = (page: import('@playwright/test').Page) =>
  page.getByText('Total Monthly').locator('xpath=..').locator('.text-2xl')

test.describe('Cost Calculator Page (signed out)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cost-calculator')
  })

  test('displays page heading', async ({ page }) => {
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible({ timeout: 10000 })
  })

  test('shows the free intro and the Pro gate instead of the calculator', async ({ page }) => {
    await expect(page.getByText('What drives your monthly cost in Thailand')).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('heading', { name: 'Pro Feature' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Upgrade to Pro' })).toHaveAttribute('href', '/dashboard?upgrade=true')
    await expect(page.getByRole('heading', { name: 'Select City' })).toHaveCount(0)
  })

  test('is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/cost-calculator')

    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible({ timeout: 10000 })

    // No horizontal overflow
    const scrollWidth = await page.locator('body').evaluate((el) => el.scrollWidth)
    const clientWidth = await page.locator('body').evaluate((el) => el.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 20)
  })
})

test.describe('Cost Calculator Page (Pro member)', () => {
  test.beforeEach(async ({ page }) => {
    await mockSignedIn(page, { pro: true })
    await page.goto('/cost-calculator')
    // The calculator appears once the session check has switched Pro on
    await expect(page.getByRole('heading', { name: 'Select City' })).toBeVisible({ timeout: 10000 })
  })

  test('shows city selector with all five cities', async ({ page }) => {
    for (const city of ['Bangkok', 'Chiang Mai', 'Phuket', 'Koh Samui', 'Pattaya']) {
      await expect(page.getByRole('button', { name: city })).toBeVisible()
    }
  })

  test('shows lifestyle selector', async ({ page }) => {
    for (const label of ['Budget', 'Mid-range', 'Luxury']) {
      await expect(page.getByRole('button', { name: new RegExp(`^${label}`) })).toBeVisible()
    }
  })

  test('displays cost breakdown categories', async ({ page }) => {
    for (const category of ['Rent', 'Food', 'Transport', 'Utilities', 'Entertainment']) {
      await expect(page.getByText(category, { exact: true })).toBeVisible()
    }
  })

  test('shows the total for Bangkok, mid-range by default', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Monthly Costs in .*Bangkok/ })).toBeVisible()
    await expect(totalMonthly(page)).toHaveText('THB 52,500')
  })

  test('updates costs when switching cities', async ({ page }) => {
    await page.getByRole('button', { name: 'Chiang Mai' }).click()
    await expect(page.getByRole('heading', { name: /Monthly Costs in .*Chiang Mai/ })).toBeVisible()
    await expect(totalMonthly(page)).toHaveText('THB 40,000')
  })

  test('updates costs when switching lifestyle', async ({ page }) => {
    await page.getByRole('button', { name: /^Budget/ }).click()
    await expect(page.getByText('Budget lifestyle')).toBeVisible()
    await expect(totalMonthly(page)).toHaveText('THB 25,500')
  })

  test('is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })

    await expect(totalMonthly(page)).toBeVisible()

    // No horizontal overflow
    const scrollWidth = await page.locator('body').evaluate((el) => el.scrollWidth)
    const clientWidth = await page.locator('body').evaluate((el) => el.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 20)
  })
})
