// Coming back from Stripe is a fresh page load: sign-in is confirmed after the page is shown (T-1540)
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createErrorResponse, createMockResponse, mockFetch, mockLocation } from '@/test/setup'
import { useUserStore } from '@/stores/userStore'
import DashboardView from './DashboardView.vue'

const query: { upgrade?: string } = {}
vi.mock('vue-router', () => ({
  RouterLink: { template: '<a><slot /></a>' },
  useRoute: () => ({ query, path: '/dashboard' }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))

let passUntil: string | null = null

beforeEach(() => {
  vi.useFakeTimers()
  passUntil = null
  mockFetch.mockImplementation((url: string, options?: { method?: string }) => {
    if (url === '/api/subscription' && options?.method === 'POST') return createMockResponse({ url: 'https://checkout.stripe.com/pay/x' })
    if (url === '/api/subscription') return createMockResponse({ isPro: !!passUntil, tripPassUntil: passUntil, subscription: null })
    return createErrorResponse('not in this test', 503)
  })
})
afterEach(() => vi.useRealTimers())

const mountDashboard = () => mount(DashboardView, {
  global: { stubs: { WeatherWidget: true, CurrencyCalculator: true, AffiliateCard: true } },
})

describe('Dashboard plan', () => {
  it('shows the pass once sign-in and the late Stripe message are in', async () => {
    query.upgrade = 'trip-pass-success'
    const wrapper = mountDashboard()
    useUserStore().setAuthUser('user-123')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('being switched on')
    passUntil = new Date(Date.now() + 90 * 86_400_000).toISOString()
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('active until')
    expect(wrapper.text()).toContain('Active until')
    expect(wrapper.text()).not.toContain('Manage Subscription')
  })

  it.each([['trip-pass', 'create-trip-pass-checkout'], ['true', 'create-checkout']])(
    'continues a purchase (%s) after sign-in', async (upgrade, action) => {
      query.upgrade = upgrade
      mountDashboard()
      useUserStore().setAuthUser('user-123')
      await flushPromises()
      const posts = mockFetch.mock.calls.filter(([url, options]) => url === '/api/subscription' && options?.method === 'POST')
      expect(posts.map(([, options]) => JSON.parse(options.body).action)).toEqual([action])
      expect(mockLocation.href).toBe('https://checkout.stripe.com/pay/x')
    })

  it('keeps monthly Pro on right after payment while Stripe is late', async () => {
    query.upgrade = 'success'
    mountDashboard()
    useUserStore().setAuthUser('user-123')
    await flushPromises()
    expect(useUserStore().isPro).toBe(true)
  })
})
