<script setup lang="ts">
// Preview of the two ways to get Pro: the one-off Trip Pass (default) and the monthly plan.
// The button is disabled on purpose: a preview build has no checkout (see src/data/tripPass.ts).
import { computed, ref } from 'vue'
import { PASS_OFFERS, type PassOffer } from '@/data/tripPass'
import NeedsMarcBadge from '@/components/ui/NeedsMarcBadge.vue'

const props = defineProps<{ groupName: string }>() // unique per page, keeps radio groups apart

const selectedId = ref<PassOffer['id']>(PASS_OFFERS[0].id)
const selected = computed(() => PASS_OFFERS.find(offer => offer.id === selectedId.value)!)
</script>

<template>
  <div class="text-left">
    <fieldset class="space-y-3">
      <legend class="sr-only">Choose how you pay</legend>
      <label
        v-for="offer in PASS_OFFERS"
        :key="offer.id"
        :class="[
          'block cursor-pointer rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-amber-500 focus-within:ring-offset-2',
          selectedId === offer.id ? 'border-amber-500 bg-amber-50' : 'border-gray-200 bg-white hover:border-gray-300',
        ]"
      >
        <span class="flex items-start gap-3">
          <input
            v-model="selectedId"
            type="radio"
            :name="props.groupName"
            :value="offer.id"
            class="mt-1 h-4 w-4 shrink-0 accent-amber-600"
          />
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-baseline justify-between gap-x-3">
              <span class="font-semibold text-gray-900">{{ offer.name }}</span>
              <span class="whitespace-nowrap text-gray-900">
                <span class="text-xl font-bold">{{ offer.price }}</span>
                <span class="ml-1 text-sm text-gray-600">{{ offer.period }}</span>
              </span>
            </span>
            <span class="block text-sm text-gray-600">{{ offer.audience }}</span>
            <span class="mt-1 block text-sm text-gray-700">{{ offer.terms }}</span>
            <NeedsMarcBadge v-if="offer.needsMarc" what="new offer and price" class="mt-2" />
          </span>
        </span>
      </label>
    </fieldset>

    <button
      type="button"
      disabled
      data-testid="trip-pass-checkout"
      class="mt-4 w-full cursor-not-allowed rounded-xl bg-gray-200 py-4 font-bold text-gray-600"
    >
      Get {{ selected.name }} (off in this preview)
    </button>
    <p class="mt-2 text-center text-xs text-gray-600">Preview only: nothing can be bought here.</p>
  </div>
</template>
