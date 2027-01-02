<script setup lang="ts">
/**
 * "Make a countdown card": draws a picture of this festival in the browser, then lets the
 * visitor send it with the phone's share sheet or download it.
 */
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import BodyTeleport from '@/components/common/BodyTeleport.vue'
import { CloseOutlined, DownloadOutlined, ShareAltOutlined, PictureOutlined } from '@ant-design/icons-vue'
import {
  buildFestivalCardContent,
  drawFestivalCard,
  type FestivalCardContent,
  type FestivalCardSource,
} from '@/utils/festivalCard'

const props = defineProps<{
  festival: FestivalCardSource
  emoji: string
}>()

const isOpen = ref(false)
const failed = ref(false)
const imageUrl = ref('')
const imageFile = ref<File | null>(null)
const content = ref<FestivalCardContent | null>(null)
const opener = ref<HTMLButtonElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

// The picture is made before the visitor taps Share: phones only open the share sheet
// straight from a tap, not after waiting for a drawing.
const canShareFile = computed(
  () => !!imageFile.value && typeof navigator.canShare === 'function' && navigator.canShare({ files: [imageFile.value] }),
)

const altText = computed(() => {
  const c = content.value
  if (!c) return ''
  const count = [c.countNumber, c.countLabel].filter(Boolean).join(' ')
  return [c.name, count, c.dateLabel, c.place, c.tip, c.address].filter(Boolean).join('. ')
})

function clearImage() {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
  imageUrl.value = ''
  imageFile.value = null
}

// Only the latest drawing counts (the dialog can be closed or the festival changed meanwhile)
let drawing = 0

async function open() {
  clearImage()
  failed.value = false
  isOpen.value = true
  const run = ++drawing
  await nextTick()
  closeButton.value?.focus()
  try {
    // Counted now, not when the page was built
    const next = buildFestivalCardContent(props.festival)
    const canvas = document.createElement('canvas')
    await drawFestivalCard(canvas, next, props.emoji)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('Could not make the picture')
    if (run !== drawing) return
    content.value = next
    imageFile.value = new File([blob], `${props.festival.slug}-countdown.png`, { type: 'image/png' })
    imageUrl.value = URL.createObjectURL(blob)
  } catch (error) {
    console.error('Countdown card failed:', error)
    if (run === drawing) failed.value = true
  }
}

function close() {
  drawing++
  isOpen.value = false
  opener.value?.focus()
}

async function share() {
  if (!imageFile.value || !content.value) return
  try {
    await navigator.share({ files: [imageFile.value], text: `${content.value.name}: https://${content.value.address}` })
  } catch (error) {
    // Closing the share sheet is not an error; the Download button stays available
    if ((error as Error).name !== 'AbortError') console.error('Share failed:', error)
  }
}

watch(() => props.festival.slug, () => {
  drawing++
  isOpen.value = false
  clearImage()
})

onBeforeUnmount(clearImage)
</script>

<template>
  <div>
    <button
      ref="opener"
      type="button"
      class="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-orange-700 text-white font-semibold hover:bg-orange-800 transition-colors"
      @click="open"
    >
      <PictureOutlined />
      Make a countdown card
    </button>

    <BodyTeleport>
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 overflow-y-auto bg-black/60"
        @click.self="close"
        @keydown.esc="close"
      >
        <div class="min-h-full flex items-center justify-center p-4" @click.self="close">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Countdown card"
            class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-4"
          >
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-semibold text-gray-900">Your countdown card</h3>
              <button
                ref="closeButton"
                type="button"
                aria-label="Close"
                class="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
                @click="close"
              >
                <CloseOutlined />
              </button>
            </div>

            <img v-if="imageUrl" :src="imageUrl" :alt="altText" width="1080" height="1350" class="w-full h-auto rounded-xl" />
            <p v-else-if="failed" role="alert" class="py-12 text-center text-gray-600">
              Sorry, the picture could not be made in this browser.
            </p>
            <p v-else role="status" class="py-12 text-center text-gray-500">Drawing your card…</p>

            <div v-if="imageUrl && imageFile" class="mt-3 flex gap-2">
              <button
                v-if="canShareFile"
                type="button"
                class="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-orange-700 text-white font-semibold hover:bg-orange-800"
                @click="share"
              >
                <ShareAltOutlined />
                Share
              </button>
              <a
                :href="imageUrl"
                :download="imageFile.name"
                class="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-300 text-gray-800 font-semibold hover:bg-gray-50"
              >
                <DownloadOutlined />
                Download
              </a>
            </div>
          </div>
        </div>
      </div>
    </BodyTeleport>
  </div>
</template>
