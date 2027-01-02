import { ref, computed } from 'vue'
import { useApi } from './useApi'
import { useUserStore } from '@/stores/userStore'
import { signIn } from './useAuth'

interface SubscriptionStatus {
  isPro: boolean
  tripPassUntil: string | null // end of a running one-off Trip Pass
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

  async function fetchStatus() {
    const status = await get<SubscriptionStatus>('/subscription')
    if (status) {
      subscriptionStatus.value = status
      userStore.setPro(status.isPro)
    }
    return status
  }

  // afterSignIn: the dashboard picks the purchase up again when someone had to sign in first
  async function checkout(action: 'create-checkout' | 'create-trip-pass-checkout', afterSignIn: string) {
    // Require authentication for every checkout
    if (!userStore.isAuthenticated) {
      signIn(afterSignIn)
      return null
    }

    const result = await post<{ url: string }>('/subscription', { action })
    if (result?.url) {
      window.location.href = result.url
    }
    return result
  }

  /** The monthly plan */
  const startCheckout = () => checkout('create-checkout', '/dashboard?upgrade=true')
  /** The one-off 90-day Trip Pass */
  const startTripPassCheckout = () => checkout('create-trip-pass-checkout', '/dashboard?upgrade=trip-pass')

  async function openPortal() {
    // Require authentication for billing portal
    if (!userStore.isAuthenticated) {
      signIn('/dashboard')
      return null
    }

    const result = await post<{ url: string }>('/subscription', {
      action: 'create-portal',
    })
    if (result?.url) {
      window.location.href = result.url
    }
    return result
  }

  const isPro = computed(() => subscriptionStatus.value?.isPro ?? userStore.isPro)

  const nextBillingDate = computed(() => {
    const end = subscriptionStatus.value?.subscription?.currentPeriodEnd
    return end ? new Date(end).toLocaleDateString() : null
  })

  const tripPassEndDate = computed(() => {
    const end = subscriptionStatus.value?.tripPassUntil
    return end ? new Date(end).toLocaleDateString(undefined, { dateStyle: 'long' }) : null
  })

  return {
    loading,
    error,
    subscriptionStatus,
    isPro,
    nextBillingDate,
    tripPassEndDate,
    fetchStatus,
    startCheckout,
    startTripPassCheckout,
    openPortal,
  }
}
