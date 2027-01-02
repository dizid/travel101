<script setup lang="ts">
// The two ways to buy Pro: the one-off Trip Pass (selected first) and the monthly plan.
import { computed, ref } from 'vue'
import { LoadingOutlined } from '@ant-design/icons-vue'
import { useSubscription } from '@/composables/useSubscription'
import { PRO_OFFERS, type ProOffer } from '@/data/tripPass'

const props = defineProps<{ groupName: string }>() // unique per page, keeps radio groups apart

const { startCheckout, startTripPassCheckout, loading, error } = useSubscription()

const selectedId = ref<ProOffer['id']>(PRO_OFFERS[0].id)
const selected = computed(() => PRO_OFFERS.find(offer => offer.id === selectedId.value)!)

function buy() {
  return selectedId.value === 'trip-pass' ? startTripPassCheckout() : startCheckout()
}
</script>

<template>
  <div class="text-left">
    <fieldset class="space-y-3" :disabled="loading">
      <legend class="sr-only">Choose how you pay</legend>
      <label
        v-for="offer in PRO_OFFERS"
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
          </span>
        </span>
      </label>
    </fieldset>

    <button
      type="button"
      :disabled="loading"
      data-testid="pro-checkout"
      class="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-4 font-bold text-gray-900 transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
      @click="buy"
    >
      <LoadingOutlined v-if="loading" class="animate-spin" />
      {{ loading ? 'Loading...' : selected.button }}
    </button>
    <p v-if="error" role="alert" class="mt-2 text-center text-sm text-red-700">{{ error }}</p>
  </div>
</template>
