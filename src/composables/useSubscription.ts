import { ref, computed } from 'vue'
import { useApi } from './useApi'
import { useUserStore } from '@/stores/userStore'
import { signIn } from './useAuth'

interface SubscriptionStatus {
  isPro: boolean
  subscription: {
    status: string
    currentPeriodEnd: string
    cancelAtPeriodEnd: boolean
  } | null
}

export function useSubscription() {
  const { get, post, loading, error } = useApi()
  const userStore = useUserStore()
  const subscriptionStatus = ref<SubscriptionStatus | null>(null)
  // Why checkout or the billing page didn't open; without it the button just did nothing
  const checkoutError = ref<string | null>(null)

  /** The server's own explanations are shown as they are; technical errors are not */
  function readableError(message: string | null) {
    const technical = !message || /internal server error|^HTTP |failed to fetch|load failed|networkerror|not configured|invalid/i.test(message)
    return technical ? 'Something went wrong opening the payment page. Please try again.' : message
  }

  async function fetchStatus() {
    const status = await get<SubscriptionStatus>('/subscription')
    if (status) {
      subscriptionStatus.value = status
      userStore.setPro(status.isPro)
    }
    return status
  }

  async function startCheckout() {
    // Require authentication for subscription checkout
    if (!userStore.isAuthenticated) {
      signIn('/dashboard?upgrade=true')
      return null
    }

    checkoutError.value = null
    const result = await post<{ url: string }>('/subscription', {
      action: 'create-checkout',
    })
    if (result?.url) {
      window.location.href = result.url
    } else {
      checkoutError.value = readableError(error.value)
    }
    return result
  }

  async function openPortal() {
    // Require authentication for billing portal
    if (!userStore.isAuthenticated) {
      signIn('/dashboard')
      return null
    }

    checkoutError.value = null
    const result = await post<{ url: string }>('/subscription', {
      action: 'create-portal',
    })
    if (result?.url) {
      window.location.href = result.url
    } else {
      checkoutError.value = readableError(error.value)
    }
    return result
  }

  const isPro = computed(() => subscriptionStatus.value?.isPro ?? userStore.isPro)

  const nextBillingDate = computed(() => {
    const end = subscriptionStatus.value?.subscription?.currentPeriodEnd
    return end ? new Date(end).toLocaleDateString() : null
  })

  return {
    loading,
    error,
    checkoutError,
    subscriptionStatus,
    isPro,
    nextBillingDate,
    fetchStatus,
    startCheckout,
    openPortal,
  }
}
