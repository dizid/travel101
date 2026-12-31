import type { Page } from '@playwright/test'

// Fake a signed-in Neon Auth session, optionally as a Pro member, for pages that
// are Pro-only (medical directory, cost calculator, ...). Same session mocks as
// onward-ticket.spec.ts: /neon-auth/get-session returns { session, user } and
// the JWT call is refused (every API call a test needs is mocked).
//
// Pro comes from the server: useAuth.syncProfile() POSTs to /api/user and
// switches Pro on when the reply has is_pro: true. That call is always mocked,
// because dev and production share one Neon database and the real endpoint
// would insert a user_profiles row for the fake user.
export async function mockSignedIn(page: Page, { pro = false }: { pro?: boolean } = {}) {
  await page.route(/\/neon-auth\/get-session(\?|$)/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session: {
          id: 'e2e-session',
          userId: 'e2e-test-user',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        },
        user: {
          id: 'e2e-test-user',
          email: 'e2e@happyroam.dizid.com',
          name: 'E2E Traveler',
        },
      }),
    })
  })

  await page.route(/\/neon-auth\/token(\?|$)/, async (route) => {
    await route.fulfill({ status: 401, contentType: 'application/json', body: '{}' })
  })

  await page.route('**/api/user', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, is_pro: pro }),
    })
  })
}
