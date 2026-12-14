<!--
  ShareBar: small reusable share bar (share-bar--001, Dec 2026).

  The phone's own share sheet (Web Share API, only shown where the browser
  has one), plain share links that open in a new tab (WhatsApp, X,
  Facebook, LinkedIn, Telegram, Bluesky) and a "Copy link" button with a
  short "Copied" confirmation. No SDKs, no tracking pixels: plain URLs only.
  Every shared link carries ?utm_source=share&utm_medium=<network>. A GA4
  'share' event is sent only when gtag is already on the page; the parent
  can also listen to @share.

  Colours follow the surrounding text (currentColor), so it fits light and
  dark sections. Same file is copied into each app (no shared package).
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

type Network = 'native' | 'whatsapp' | 'x' | 'facebook' | 'linkedin' | 'telegram' | 'bluesky' | 'copy'

const props = withDefaults(
  defineProps<{
    /** Canonical URL to share (always the main domain). */
    url: string
    /** Share text (from the approved share texts, never invented here). */
    text: string
    /** Title for the native share sheet. */
    title?: string
    /** Optional visible label above the buttons. */
    heading?: string
    /** UI language for the button labels. */
    lang?: 'en' | 'nl'
  }>(),
  { title: '', heading: '', lang: 'en' },
)

const emit = defineEmits<{ share: [network: Network] }>()

const LABELS = {
  en: { share: 'Share…', copy: 'Copy link', copied: 'Copied', newTab: 'opens in a new tab', group: 'Share this page', on: 'Share on' },
  nl: { share: 'Delen…', copy: 'Link kopiëren', copied: 'Gekopieerd', newTab: 'opent in een nieuw tabblad', group: 'Deel deze pagina', on: 'Delen via' },
}
const labels = computed(() => LABELS[props.lang])

/** The canonical URL plus the share UTM tags for one network. */
function withUtm(network: Network): string {
  try {
    const parsed = new URL(props.url)
    parsed.searchParams.set('utm_source', 'share')
    parsed.searchParams.set('utm_medium', network)
    return parsed.toString()
  } catch {
    return props.url
  }
}

/** Plain share-intent URLs, one per network (no SDKs). */
const links = computed(() => {
  const enc = encodeURIComponent
  const text = props.text
  return [
    { id: 'whatsapp' as const, name: 'WhatsApp', href: `https://wa.me/?text=${enc(`${text} ${withUtm('whatsapp')}`)}` },
    { id: 'x' as const, name: 'X', href: `https://x.com/intent/tweet?text=${enc(text)}&url=${enc(withUtm('x'))}` },
    { id: 'facebook' as const, name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(withUtm('facebook'))}` },
    { id: 'linkedin' as const, name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(withUtm('linkedin'))}` },
    { id: 'telegram' as const, name: 'Telegram', href: `https://t.me/share/url?url=${enc(withUtm('telegram'))}&text=${enc(text)}` },
    { id: 'bluesky' as const, name: 'Bluesky', href: `https://bsky.app/intent/compose?text=${enc(`${text} ${withUtm('bluesky')}`)}` },
  ]
})

/** Counts the share: parent event + GA4 'share' event when gtag exists. */
function track(network: Network): void {
  emit('share', network)
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
  if (typeof gtag === 'function') gtag('event', 'share', { method: network, item_id: props.url })
}

// Native share sheet: only known in the browser (not during pre-rendering).
const canNativeShare = ref(false)
onMounted(() => {
  canNativeShare.value = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
})

async function nativeShare(): Promise<void> {
  try {
    await navigator.share({ title: props.title || document.title, text: props.text, url: withUtm('native') })
    track('native')
  } catch {
    // Visitor closed the share sheet: nothing to do.
  }
}

/** Clipboard API first; select-and-copy for older browsers. True when copied. */
async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = value
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {
      copied = false
    }
    area.remove()
    return copied
  }
}

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copyLink(): Promise<void> {
  const link = withUtm('copy')
  if (!(await copyText(link))) {
    // No clipboard access at all: show the link so it can be copied by hand.
    window.prompt(labels.value.copy, link)
    return
  }
  copied.value = true
  track('copy')
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
  }, 2000)
}

onBeforeUnmount(() => clearTimeout(copiedTimer))
</script>

<template>
  <div class="share-bar" role="group" :aria-label="heading || labels.group">
    <p v-if="heading" class="share-bar__heading">{{ heading }}</p>
    <div class="share-bar__buttons">
      <button v-if="canNativeShare" type="button" class="share-bar__btn share-bar__btn--primary" @click="nativeShare">
        {{ labels.share }}
      </button>
      <a
        v-for="link in links"
        :key="link.id"
        class="share-bar__btn"
        :href="link.href"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${labels.on} ${link.name} (${labels.newTab})`"
        @click="track(link.id)"
      >{{ link.name }}</a>
      <button type="button" class="share-bar__btn" @click="copyLink">
        {{ copied ? labels.copied : labels.copy }}
      </button>
    </div>
    <span class="share-bar__sr" role="status">{{ copied ? labels.copied : '' }}</span>
  </div>
</template>

<style scoped>
.share-bar {
  text-align: center;
}
.share-bar__heading {
  margin: 0 0 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
}
.share-bar__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
.share-bar__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  padding: 0 1rem;
  border: 1px solid currentColor; /* fallback for browsers without color-mix */
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.share-bar__btn:hover {
  border-color: currentColor;
}
.share-bar__btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.share-bar__btn--primary {
  border-color: currentColor;
}
.share-bar__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
