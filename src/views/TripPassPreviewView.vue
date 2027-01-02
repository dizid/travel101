<script setup lang="ts">
// Preview page for Marc (T-1230). Only exists in a build with VITE_TRIP_PASS_PREVIEW=true.
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import OfflinePackButton from '@/components/features/OfflinePackButton.vue'
import TripPassOffer from '@/components/features/TripPassOffer.vue'
import UpgradeModal from '@/components/ui/UpgradeModal.vue'
import { SAMPLE_PACKING, SAMPLE_TRIP } from '@/data/tripPassSample'

useHead({
  title: 'Thailand Trip Pass (preview) | HappyRoam',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const showUpgradeModal = ref(false)
// Nationality with the standard 30-day visa exemption and an embassy in our list
const sample = { nationality: 'NL', packing: SAMPLE_PACKING }
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-gray-50 to-white">
    <div class="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:px-6">
      <div class="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
        <p class="font-semibold">Preview, not live</p>
        <p class="mt-1">
          Nothing can be bought here. Everything marked "needs Marc" waits for a yes or no:
        </p>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li>Sell a one-off Thailand Trip Pass next to monthly Pro?</li>
          <li>Price: $12.90 (suggested) or $9.90?</li>
          <li>Add the Offline Trip Pack to the pass and to Pro?</li>
        </ul>
      </div>

      <header>
        <h1 class="font-display text-3xl font-bold text-gray-900">Thailand Trip Pass</h1>
        <p class="mt-2 text-gray-700">
          All Pro tools for one trip: the AI itinerary planner, AI packing lists, AI chat with no daily limit
          and an offline PDF of your whole trip. You pay once.
        </p>
      </header>

      <section aria-label="Offers" class="card-thai">
        <TripPassOffer group-name="preview-page-offer" />
      </section>

      <section aria-label="Offline Trip Pack example">
        <h2 class="font-display text-xl font-bold text-gray-900">Try the pack with an example trip</h2>
        <OfflinePackButton :trip="SAMPLE_TRIP" :sample="sample" />
      </section>

      <section aria-label="Upgrade window">
        <h2 class="font-display text-xl font-bold text-gray-900">The upgrade window</h2>
        <p class="mt-1 text-sm text-gray-700">What visitors would see when they reach the daily AI limit.</p>
        <button type="button" class="btn-thai-outline mt-3" @click="showUpgradeModal = true">
          Open the upgrade window
        </button>
      </section>
    </div>

    <UpgradeModal :is-open="showUpgradeModal" trigger-reason="limit_reached" @close="showUpgradeModal = false" />
  </div>
</template>
