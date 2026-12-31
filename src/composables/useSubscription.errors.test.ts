import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { ref } from 'vue'

const post = vi.fn()
const error = ref<string | null>(null)
vi.mock('./useApi', () => ({ useApi: () => ({ get: vi.fn(), post, loading: ref(false), error }) }))
vi.mock('./useAuth', () => ({ signIn: vi.fn() }))

import { useSubscription } from './useSubscription'
import { useUserStore } from '@/stores/userStore'

const GENERIC = 'Something went wrong opening the payment page. Please try again.'

describe('useSubscription: failed checkout is visible', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useUserStore().setAuthUser('user-1', 'a@example.com')
    post.mockReset().mockResolvedValue(null)
  })

  it("shows the server's explanation", async () => {
    error.value = 'You already have HappyRoam Pro'
    const { startCheckout, checkoutError } = useSubscription()
    await startCheckout()
    expect(checkoutError.value).toBe('You already have HappyRoam Pro')
  })

  it.each(['Internal server error', 'HTTP 502', 'Failed to fetch', 'Price not configured'])(
    'replaces the technical error "%s" with a plain message',
    async (message) => {
      error.value = message
      const { openPortal, checkoutError } = useSubscription()
      await openPortal()
      expect(checkoutError.value).toBe(GENERIC)
    },
  )
})
