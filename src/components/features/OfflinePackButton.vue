<script setup lang="ts">
// One tap: the whole trip as an offline PDF. Made in the browser, nothing is uploaded.
import { ref } from 'vue'
import { DownloadOutlined, LoadingOutlined } from '@ant-design/icons-vue'
import { useCountryStore } from '@stores/countryStore'
import { useUserStore } from '@stores/userStore'
import NeedsMarcBadge from '@/components/ui/NeedsMarcBadge.vue'
import { buildOfflinePack, loadPackingForPack, type PackingGroup, type PackTrip } from '@/utils/offlinePack'

const props = defineProps<{
  trip: PackTrip
  // The preview page passes an example; the trip planner uses the traveller's own data
  sample?: { nationality: string; packing: PackingGroup[] }
}>()

const userStore = useUserStore()
const countryStore = useCountryStore()
const creating = ref(false)
const failed = ref(false)

async function download() {
  creating.value = true
  failed.value = false
  try {
    const { prefs } = userStore.profile
    const nationality = props.sample?.nationality ?? prefs.nationality
    const tripDays = props.trip.days?.length || 14
    const { visa, warning } = nationality
      ? countryStore.getVisaForProfile(nationality, props.sample ? 'holiday' : prefs.tripType, tripDays, prefs.ageGroup)
      : { visa: null, warning: undefined }
    const pack = buildOfflinePack({
      trip: props.trip,
      nationality,
      visa,
      visaWarning: warning,
      packing: props.sample?.packing ?? loadPackingForPack(),
    })
    // jsPDF is large: load it only when someone makes a pack
    const { downloadOfflinePack } = await import('@/utils/offlinePackPdf')
    await downloadOfflinePack(pack)
  } catch (error) {
    console.error('Offline pack failed:', error)
    failed.value = true
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
    <div class="flex flex-wrap items-center gap-2">
      <h3 class="font-semibold text-gray-900">Offline Trip Pack</h3>
      <NeedsMarcBadge what="new paid feature" />
    </div>
    <p class="mt-1 text-sm text-gray-700">
      Your plan, visa and arrival checklist, emergency card, packing list and Thai phrases in one PDF.
      Save it on your phone before you fly, or print it.
    </p>
    <p v-if="!sample" class="mt-1 text-sm text-gray-600">
      No packing list yet? <RouterLink to="/packing" class="underline">Make one first</RouterLink> to have it in the PDF.
    </p>
    <button
      type="button"
      :disabled="creating"
      class="btn-thai mt-3 flex items-center gap-2 disabled:opacity-50"
      @click="download"
    >
      <LoadingOutlined v-if="creating" class="animate-spin" />
      <DownloadOutlined v-else />
      {{ creating ? 'Making your PDF...' : 'Download Offline Trip Pack (PDF)' }}
    </button>
    <p v-if="failed" role="alert" class="mt-2 text-sm text-red-700">
      The PDF could not be created. Check your connection and try again.
    </p>
  </div>
</template>
