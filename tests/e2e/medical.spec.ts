import { test, expect } from '@playwright/test'
import { mockSignedIn } from './helpers/session'

// The facility directory is Pro-only; everyone sees the "Why Thailand" intro.
// These tests used to visit the page signed out and look for the directory,
// so they failed once the Pro gate went in (T-0651).
const facilityHeading = (page: import('@playwright/test').Page, name: string) =>
  page.getByRole('heading', { level: 3, name, exact: true })

test.describe('Medical Page (signed out)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/medical')
  })

  test('displays page heading', async ({ page }) => {
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible({ timeout: 10000 })
  })

  test('shows the free intro and the Pro gate instead of the directory', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Why Thailand for Medical Tourism?' })).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('heading', { name: 'Pro Feature' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Upgrade to Pro' })).toHaveAttribute('href', '/dashboard?upgrade=true')
    await expect(facilityHeading(page, 'Bumrungrad International Hospital')).toHaveCount(0)
  })

  test('shows breadcrumb navigation', async ({ page }) => {
    const breadcrumb = page.getByText(/home/i).first()
    await expect(breadcrumb).toBeVisible({ timeout: 10000 })
  })

  test('is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/medical')

    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible({ timeout: 10000 })

    // No horizontal overflow
    const scrollWidth = await page.locator('body').evaluate((el) => el.scrollWidth)
    const clientWidth = await page.locator('body').evaluate((el) => el.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 20)
  })
})

test.describe('Medical Page (Pro member)', () => {
  test.beforeEach(async ({ page }) => {
    await mockSignedIn(page, { pro: true })
    await page.goto('/medical')
    // The directory appears once the session check has switched Pro on
    await expect(page.getByPlaceholder(/search/i)).toBeVisible({ timeout: 10000 })
  })

  test('shows category filter buttons', async ({ page }) => {
    for (const label of ['All', 'Hospitals', 'Dental', 'Wellness', 'Cosmetic']) {
      await expect(page.getByRole('button', { name: new RegExp(`^\\S+ ${label}$`) })).toBeVisible()
    }
  })

  test('displays real hospital facilities', async ({ page }) => {
    await expect(facilityHeading(page, 'Bumrungrad International Hospital')).toBeVisible()
    await expect(facilityHeading(page, 'Bangkok Hospital')).toBeVisible()
    await expect(facilityHeading(page, 'BNH Hospital')).toBeVisible()
  })

  test('shows JCI accreditation badges', async ({ page }) => {
    await expect(page.getByText('JCI', { exact: true }).first()).toBeVisible()
  })

  test('each facility has a Call and a Website link', async ({ page }) => {
    // Star ratings were removed on purpose (unsourced, T-0447); phone and website were checked
    const count = await page.getByRole('link', { name: 'Call' }).count()
    expect(count).toBeGreaterThan(5)
    await expect(page.locator('a[href^="tel:+66"]')).toHaveCount(count)
    await expect(page.getByRole('link', { name: 'Website' })).toHaveCount(count)
  })

  test('shows hospital locations', async ({ page }) => {
    await expect(page.getByText('Chiang Mai').first()).toBeVisible()
  })

  test('filters by category when clicking Dental', async ({ page }) => {
    await page.getByRole('button', { name: /dental/i }).click()
    await expect(facilityHeading(page, 'BIDC Dental Hospital')).toBeVisible()
    await expect(facilityHeading(page, 'Bumrungrad International Hospital')).toHaveCount(0)
  })

  test('has search functionality', async ({ page }) => {
    await page.getByPlaceholder(/search/i).fill('Bumrungrad')
    await expect(facilityHeading(page, 'Bumrungrad International Hospital')).toBeVisible()
    await expect(facilityHeading(page, 'BNH Hospital')).toHaveCount(0)
  })

  test('displays hospital specialties', async ({ page }) => {
    await expect(page.getByText(/cardiology|orthopedics|oncology/i).first()).toBeVisible()
  })

  test('shows phone numbers for facilities', async ({ page }) => {
    // The number sits in the Call button's tel: link
    await expect(page.locator('a[href^="tel:+66"]').first()).toBeVisible()
  })

  test('is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })

    await expect(page.getByRole('button', { name: /hospitals/i })).toBeVisible()

    // No horizontal overflow
    const scrollWidth = await page.locator('body').evaluate((el) => el.scrollWidth)
    const clientWidth = await page.locator('body').evaluate((el) => el.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 20)
  })
})
