<script setup lang="ts">
// Three things travellers sort out before they fly: mobile data, insurance, a place to sleep.
// No prices or ratings here on purpose: they change, and each partner shows its own.
import AffiliateButton from './AffiliateButton.vue'
import type { AffiliatePartner } from '@/utils/affiliates'

const essentials: { partner: AffiliatePartner; title: string; text: string; label: string }[] = [
  {
    partner: 'saily',
    title: 'Mobile data',
    text: 'Set up an eSIM at home so maps and ride apps work when you land. Make sure your phone supports eSIM.',
    label: 'Get an eSIM',
  },
  {
    partner: 'safetywing',
    title: 'Travel insurance',
    text: 'Medical cover for trips and longer stays. Read what is excluded, especially the rules on motorbikes.',
    label: 'See insurance',
  },
  {
    partner: 'agoda',
    title: 'Your first nights',
    text: 'Thailand’s arrival card asks where you will stay, so book at least your first night before you fill it in.',
    label: 'Find hotels',
  },
]
</script>

<template>
  <section class="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 text-left" aria-labelledby="trip-essentials-title">
    <h2 id="trip-essentials-title" class="text-lg font-bold text-gray-900 mb-1">Arrange these before you fly</h2>
    <p class="text-sm text-gray-600 mb-5">Three small jobs that make your first day in Thailand easier.</p>

    <ul class="grid gap-4 sm:grid-cols-3">
      <li v-for="item in essentials" :key="item.partner" class="flex flex-col rounded-xl bg-gray-50 p-4">
        <h3 class="font-semibold text-gray-900 mb-1">{{ item.title }}</h3>
        <p class="text-sm text-gray-600 mb-4 flex-1">{{ item.text }}</p>
        <AffiliateButton :partner="item.partner" destination="Thailand" :label="item.label" class="w-full !px-2 text-sm whitespace-nowrap" />
      </li>
    </ul>

    <p class="text-xs text-gray-500 mt-4">
      Some of these are partner links: if you buy through them, HappyRoam may earn a commission at no extra cost to you.
    </p>
  </section>
</template>
