<script setup lang="ts">
// Marks a price or paid offer in a preview build that Marc has not approved yet
withDefaults(defineProps<{ what?: string }>(), { what: '' })
</script>

<template>
  <span
    data-testid="needs-marc"
    class="inline-block rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700"
  >needs Marc<template v-if="what">: {{ what }}</template></span>
</template>
