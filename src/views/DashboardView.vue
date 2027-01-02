<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@stores/userStore'
import { useSubscription } from '@/composables/useSubscription'
import { useAIUsage } from '@/composables/useAIUsage'
import { useProfileCompleteness } from '@/composables/useProfileCompleteness'
import {
  UserOutlined,
  CrownOutlined,
  HistoryOutlined,
  SettingOutlined,
  CheckCircleFilled,
  RightOutlined,
  LoadingOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons-vue'
import AffiliateCard from '@/components/common/AffiliateCard.vue'
import WeatherWidget from '@components/features/WeatherWidget.vue'
import CurrencyCalculator from '@components/features/CurrencyCalculator.vue'
import UsageMeter from '@components/ui/UsageMeter.vue'
import TripPassOffer from '@components/features/TripPassOffer.vue'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const { loading: subLoading, subscriptionStatus, nextBillingDate, tripPassEndDate, startCheckout, startTripPassCheckout, openPortal, fetchStatus } = useSubscription()
const { chatUsage, introUsage, attractionChatUsage, packingUsage, fetchUsage, isPro: isProUsage } = useAIUsage()

// A name with one very long word (e.g. the email name shown when no name is set) may break
// anywhere in the greeting; otherwise it alone would make the page wider than a phone
const greetingHasLongWord = computed(() => userStore.displayName.split(/[\s-]+/).some((word) => word.length > 18))

// A Trip Pass without a subscription: there is no next bill and nothing to manage
const hasOnlyTripPass = computed(() => !!tripPassEndDate.value && !subscriptionStatus.value?.subscription)

// Back from paying for a Trip Pass. Stripe tells our server about the payment separately,
// which can take a few seconds, so ask a few times before showing the fallback text.
const tripPassPaid = ref(false)
async function waitForTripPass() {
  tripPassPaid.value = true
  for (let attempt = 0; attempt < 5 && !tripPassEndDate.value; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    await fetchStatus()
  }
}

// Loads the plan and finishes what the ?upgrade= link started. Needs a signed-in visitor.
async function loadPlan(upgradeParam: unknown) {
  await fetchStatus()
  fetchUsage()

  if (upgradeParam === 'success') {
    userStore.setPro(true) // just paid: Stripe's message to our server may still be on its way
  } else if (upgradeParam === 'trip-pass-success') {
    await waitForTripPass()
  } else if (!userStore.isPro) {
    // (fetchStatus above has set isPro: a Pro user must not buy Pro twice)
    // Resume the purchase that was interrupted by the sign-in redirect (see
    // useSubscription) so the user doesn't have to click it again after logging in.
    if (upgradeParam === 'trip-pass') await startTripPassCheckout()
    else if (upgradeParam === 'true') await startCheckout()
  }
}

onMounted(() => {
  // Capture and clear the upgrade query param up front so a page refresh
  // doesn't re-trigger success handling or a duplicate checkout attempt.
  const upgradeParam = route.query.upgrade
  if (upgradeParam) router.replace({ query: {} })
  if (upgradeParam === 'success') userStore.setPro(true)

  if (userStore.isAuthenticated) {
    loadPlan(upgradeParam)
    return
  }
  // A fresh page load (a refresh, or coming back from Stripe): App.vue confirms the
  // sign-in a moment later, so wait for that once.
  const stop = watch(() => userStore.isAuthenticated, signedIn => {
    if (!signedIn) return
    stop()
    loadPlan(upgradeParam)
  })
})

const quickLinks = [
  { icon: '🛂', label: 'Visa Guide', path: '/visa', description: 'Check requirements' },
  { icon: '📝', label: 'TDAC Form', path: '/tdac', description: 'Arrival card guide' },
  { icon: '💡', label: 'Good to Know', path: '/warnings', description: 'Thai customs' },
  { icon: '🗺️', label: 'Places', path: '/attractions', description: 'Explore Thailand' },
  { icon: '✈️', label: 'Onward Reservation', path: '/onward-ticket', description: 'Flight reservation' },
]

const proFeatures = [
  { icon: '🎯', label: 'AI-Powered Itineraries', description: 'Get personalized trip plans', path: '/itinerary' },
  { icon: '💎', label: 'Smart Matching', description: 'Find places that match your style', path: '/smart-match' },
  { icon: '🔔', label: 'Oversight Alerts', description: 'Visa reminders & travel tips', path: '/alerts' },
  { icon: '💬', label: 'Expert Q&A', description: 'Ask anything about Thailand', path: '/attractions' },
]

// Extended pro features for full feature discovery
const allProFeatures = [
  ...proFeatures,
  { icon: '📅', label: '90-Day Reporting', description: 'Track TM47 deadlines & immigration', path: '/90-day', new: true },
  { icon: '🏥', label: 'Medical Tourism', description: 'Hospitals, dentists & specialists', path: '/medical', new: true },
  { icon: '💰', label: 'Cost Calculator', description: 'Compare living costs by city', path: '/cost-calculator', new: true },
  { icon: '📱', label: 'Setup Guide', description: 'SIM cards, banking & essentials', path: '/setup-guide', new: true },
]

const { profileCompleteness } = useProfileCompleteness()
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-gray-50 to-white">
    <!-- Header -->
    <div class="bg-white border-b border-gray-100">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <!-- "Settings" moves under the greeting only when the two don't fit side by side (a
             320-360 px phone, or a long name); min-w-min makes the row wrap exactly then, so
             wider screens look the same. Before, "Settings" was pushed off screen. -->
        <div class="flex flex-wrap items-center justify-between gap-y-4">
          <div class="flex items-center gap-4 grow basis-0 min-w-min">
            <div class="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white shadow-thai">
              <UserOutlined class="text-2xl" />
            </div>
            <div class="min-w-0">
              <h1
                class="text-2xl font-display font-bold text-gray-900 break-words"
                :class="{ '[overflow-wrap:anywhere]': greetingHasLongWord }"
              >
                Sawasdee, {{ userStore.displayName }}!
              </h1>
              <div class="flex items-center gap-2 mt-1">
                <span
                  v-if="userStore.isPro"
                  class="badge-pro"
                >
                  <CrownOutlined class="text-xs" />
                  Pro Member
                </span>
                <span v-else class="text-sm text-gray-500">
                  Free Plan
                </span>
              </div>
            </div>
          </div>

          <RouterLink
            to="/profile"
            class="btn-thai-ghost"
          >
            <SettingOutlined />
            Settings
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Content -->
    <div class="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div class="grid lg:grid-cols-3 gap-8">
        <!-- Main content -->
        <div class="lg:col-span-2 space-y-8">
          <!-- Profile completeness: one compact row, not a full card -->
          <RouterLink
            v-if="profileCompleteness < 100"
            to="/profile"
            class="card-thai flex items-center gap-4 group"
          >
            <div class="relative w-10 h-10 flex-shrink-0">
              <svg class="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="#e5e7eb" stroke-width="3" />
                <circle
                  cx="18" cy="18" r="15"
                  fill="none"
                  stroke="url(#dashboard-progress-gradient)"
                  stroke-width="3"
                  stroke-linecap="round"
                  :stroke-dasharray="`${profileCompleteness * 0.94} 100`"
                  class="transition-all duration-500"
                />
                <defs>
                  <linearGradient id="dashboard-progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#f59e0b" />
                    <stop offset="100%" stop-color="#fb923c" />
                  </linearGradient>
                </defs>
              </svg>
              <span class="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-gray-600">
                {{ profileCompleteness }}%
              </span>
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
                Complete your profile
              </h3>
              <p class="text-sm text-gray-500">Get personalized recommendations</p>
            </div>
            <RightOutlined class="text-gray-300 group-hover:text-primary-500 transition-colors flex-shrink-0" />
          </RouterLink>

          <!-- Quick links -->
          <div>
            <h2 class="font-semibold text-gray-900 mb-4">Quick Access</h2>
            <div class="grid sm:grid-cols-2 gap-4">
              <RouterLink
                v-for="link in quickLinks"
                :key="link.path"
                :to="link.path"
                class="card-thai flex items-center gap-4 group"
              >
                <span class="text-2xl">{{ link.icon }}</span>
                <div>
                  <h3 class="font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
                    {{ link.label }}
                  </h3>
                  <p class="text-sm text-gray-500">{{ link.description }}</p>
                </div>
              </RouterLink>
            </div>
          </div>

          <!-- Activity history -->
          <div>
            <div class="flex items-center justify-between mb-4">
              <h2 class="font-semibold text-gray-900 flex items-center gap-2">
                <HistoryOutlined class="text-gray-400" />
                Recent Activity
              </h2>
            </div>
            <div v-if="userStore.activities.length === 0" class="card-thai text-center py-8">
              <span class="text-4xl mb-3 block">📋</span>
              <h3 class="text-base font-medium text-gray-700 mb-1">No activity yet</h3>
              <p class="text-sm text-gray-500 max-w-xs mx-auto">
                Start exploring Thailand — visit places, check visa guides, or try the AI chat to get personalized recommendations.
              </p>
            </div>
            <div v-else class="space-y-3">
              <div
                v-for="activity in userStore.activities.slice(0, 5)"
                :key="activity.id"
                class="card-thai py-3 flex items-center gap-3"
              >
                <CheckCircleFilled class="text-green-500" />
                <div>
                  <p class="text-sm text-gray-900">{{ activity.action.replace(/_/g, ' ') }}</p>
                  <p class="text-xs text-gray-400">{{ new Date(activity.createdAt).toLocaleDateString() }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar (shown first on mobile, right on desktop) -->
        <div class="order-first lg:order-last space-y-6">
          <!-- Back from paying for a Trip Pass -->
          <div v-if="tripPassPaid" role="status" class="card-thai border-green-200 bg-green-50 text-green-900">
            <p class="font-semibold">Thank you, your payment was received.</p>
            <p class="mt-1 text-sm">
              <template v-if="tripPassEndDate">Your Trip Pass is active until {{ tripPassEndDate }}.</template>
              <template v-else>Your Trip Pass is being switched on. If you don't see Pro here within a few minutes, refresh this page or reach us through the <RouterLink to="/contact" class="underline">Contact page</RouterLink>.</template>
            </p>
          </div>

          <!-- Pro upgrade card -->
          <div
            v-if="!userStore.isPro"
            id="pro"
            class="card-thai bg-gradient-to-br from-primary-500 to-primary-700 text-white p-6"
          >
            <div class="flex items-center gap-2 mb-3">
              <CrownOutlined class="text-xl" />
              <h3 class="font-semibold">Plan Your Perfect Trip</h3>
            </div>
            <p class="text-primary-100 text-sm mb-4">
              AI creates personalized itineraries, finds hidden gems that match your style, and keeps you visa-compliant.
            </p>

            <ul class="space-y-3 mb-6">
              <li
                v-for="feature in proFeatures"
                :key="feature.label"
                class="flex items-start gap-3"
              >
                <span class="text-lg">{{ feature.icon }}</span>
                <div>
                  <p class="font-medium text-sm">{{ feature.label }}</p>
                  <p class="text-xs text-primary-200">{{ feature.description }}</p>
                </div>
              </li>
            </ul>

            <div class="rounded-xl bg-white p-4">
              <TripPassOffer group-name="dashboard-offer" />
            </div>
          </div>

          <!-- Pro member card -->
          <div
            v-else
            class="card-thai bg-gradient-to-br from-primary-50 to-accent-50 border-primary-200"
          >
            <div class="flex items-center gap-2 mb-3">
              <CrownOutlined class="text-primary-600" />
              <h3 class="font-semibold text-gray-900">Pro Member</h3>
            </div>

            <!-- Pro Feature Quick Access -->
            <div class="space-y-2 mb-4">
              <RouterLink
                v-for="feature in allProFeatures"
                :key="feature.label"
                :to="feature.path"
                class="flex items-center gap-3 p-2 rounded-lg hover:bg-white transition-colors group"
              >
                <span class="text-lg">{{ feature.icon }}</span>
                <span class="text-sm font-medium text-gray-700 group-hover:text-primary-600">{{ feature.label }}</span>
                <span v-if="'new' in feature && feature.new" class="text-xs bg-accent-100 text-accent-700 px-1.5 py-0.5 rounded font-medium">NEW</span>
                <RightOutlined class="text-xs text-gray-400 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </RouterLink>
            </div>

            <div class="pt-4 border-t border-primary-200 space-y-2 text-sm">
              <div class="flex items-center justify-between">
                <span class="text-gray-500">Status</span>
                <span class="font-medium text-green-600">
                  {{ hasOnlyTripPass ? 'Trip Pass' : subscriptionStatus?.subscription?.status || 'Active' }}
                </span>
              </div>
              <div v-if="hasOnlyTripPass" class="flex items-center justify-between">
                <span class="text-gray-500">Active until</span>
                <span class="font-medium">{{ tripPassEndDate }}</span>
              </div>
              <div v-else class="flex items-center justify-between">
                <span class="text-gray-500">Next billing</span>
                <span class="font-medium">{{ nextBillingDate || 'N/A' }}</span>
              </div>
            </div>
            <button
              v-if="!hasOnlyTripPass"
              @click="openPortal"
              :disabled="subLoading"
              class="w-full mt-4 btn-thai-outline text-sm flex items-center justify-center gap-2"
            >
              <LoadingOutlined v-if="subLoading" class="animate-spin" />
              Manage Subscription
            </button>
          </div>

          <!-- AI Usage (free users) -->
          <div v-if="!isProUsage" class="card-thai">
            <h3 class="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <ThunderboltOutlined class="text-primary-500" />
              Today's AI Usage
            </h3>

            <div class="space-y-4">
              <div>
                <div class="flex justify-between text-sm mb-1.5">
                  <span class="text-gray-600">AI Chats</span>
                  <span class="font-medium text-gray-900">{{ chatUsage.used }}/{{ chatUsage.limit }}</span>
                </div>
                <UsageMeter :used="chatUsage.used" :limit="chatUsage.limit" />
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1.5">
                  <span class="text-gray-600">Personalized Intros</span>
                  <span class="font-medium text-gray-900">{{ introUsage.used }}/{{ introUsage.limit }}</span>
                </div>
                <UsageMeter :used="introUsage.used" :limit="introUsage.limit" />
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1.5">
                  <span class="text-gray-600">Attraction Chats</span>
                  <span class="font-medium text-gray-900">{{ attractionChatUsage.used }}/{{ attractionChatUsage.limit }}</span>
                </div>
                <UsageMeter :used="attractionChatUsage.used" :limit="attractionChatUsage.limit" />
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1.5">
                  <span class="text-gray-600">Packing Lists</span>
                  <span class="font-medium text-gray-900">{{ packingUsage.used }}/{{ packingUsage.limit }}</span>
                </div>
                <UsageMeter :used="packingUsage.used" :limit="packingUsage.limit" />
              </div>
            </div>

            <p class="text-xs text-gray-400 mt-4 text-center">
              Limits reset daily at midnight UTC
            </p>
          </div>

          <!-- Trip Tools: destination, booking, weather, currency grouped under
               one card instead of 4 separately-bordered cards -->
          <div class="card-thai">
            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <span class="text-3xl">🇹🇭</span>
              <div>
                <p class="font-medium text-gray-900">Thailand</p>
                <p class="text-sm text-gray-500">Land of Smiles</p>
              </div>
            </div>

            <div class="border-t border-gray-100 mt-4 pt-4">
              <AffiliateCard
                context="dashboard"
                destination="Thailand"
                compact
                :show-availability="true"
              />
            </div>

            <div class="border-t border-gray-100 mt-4 pt-4">
              <WeatherWidget location="Bangkok" compact bare />
            </div>

            <div class="border-t border-gray-100 mt-4 pt-4">
              <CurrencyCalculator bare />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
