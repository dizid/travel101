<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useCountryStore } from '@stores/countryStore'
import { useUserStore } from '@stores/userStore'
import { useSubscription } from '@composables/useSubscription'
import AttractionCard from '@components/features/AttractionCard.vue'
import AffiliateButton from '@components/common/AffiliateButton.vue'
import ShareBar from '@components/common/ShareBar.vue'
import UpcomingFestivalBanner from '@components/features/UpcomingFestivalBanner.vue'
import ProBadge from '@components/ui/ProBadge.vue'
import WelcomeWizard from '@components/features/WelcomeWizard.vue'
import HeroScene from '@components/home/HeroScene.vue'
import backpackSticker from '@/assets/stickers/backpack.svg'
import boatSticker from '@/assets/stickers/longtail-boat.svg'
import bungalowSticker from '@/assets/stickers/bungalow.svg'
import firstAidSticker from '@/assets/stickers/first-aid.svg'
import heartPinSticker from '@/assets/stickers/heart-pin.svg'
import motorbikeSticker from '@/assets/stickers/motorbike.svg'
import passportSticker from '@/assets/stickers/passport.svg'
import purseSticker from '@/assets/stickers/coin-purse.svg'
import songthaewSticker from '@/assets/stickers/songthaew.svg'
import tuktukSticker from '@/assets/stickers/tuktuk.svg'
import watSticker from '@/assets/stickers/wat.svg'
import { RightOutlined, StarOutlined } from '@ant-design/icons-vue'
import { generateWebSiteSchema, useStructuredData } from '@/utils/seo'

// SEO: WebSite schema on the home page, where Google looks for the site name
useStructuredData('website-schema', generateWebSiteSchema())

const countryStore = useCountryStore()
const userStore = useUserStore()
const router = useRouter()
const { startCheckout, loading: checkoutLoading } = useSubscription()

// Onboarding wizard: opens only when the visitor asks for it ("Plan my trip",
// "Set My Preferences"). T-1020 (26 Dec 2026): it used to open by itself on a
// first visit, as a full-screen popup over the whole page, so on a phone the
// "Start 7-Day Free Trial" button couldn't be tapped until it was dismissed
// (E2E 25 Dec, P2 #2). Google also counts a popup like that, right after
// landing, as an intrusive interstitial on mobile.
const showWizard = ref(false)
function openWizard() {
  showWizard.value = true
}

// Hero "Plan my trip" — route to itinerary if profile exists, else open wizard
function planMyTrip() {
  if (userStore.hasProfile) router.push('/itinerary')
  else openWizard()
}

type Capability = {
  sticker: string
  title: string
  blurb: string
  route: string
  // Tailwind 3 needs literal class names, so each card names its own tint
  tint: string
  pro?: boolean
}

const heroStats = [
  { count: '400+', label: 'Places' },
  { count: '50+', label: 'Festivals' },
  { count: '8', label: 'UNESCO sites' },
  { count: '30+', label: 'Guides' },
  { count: '211', label: 'Phrases' },
]

const capabilities: Capability[] = [
  {
    sticker: boatSticker,
    title: 'Discover Places',
    blurb: '400+ beaches, temples, islands and quiet corners',
    route: '/attractions',
    tint: 'bg-teal-100',
  },
  {
    sticker: watSticker,
    title: 'Festivals & Heritage',
    blurb: '50+ festivals and 8 UNESCO heritage sites',
    route: '/festivals',
    tint: 'bg-amber-100',
  },
  {
    sticker: passportSticker,
    title: 'Visa & Entry',
    blurb: 'Your visa, arrival card, 90-day report and onward ticket, explained',
    route: '/visa',
    tint: 'bg-sky-100',
  },
  {
    sticker: tuktukSticker,
    title: 'AI Itinerary Planner',
    blurb: 'Day-by-day plans with a budget, saved to your calendar or a PDF',
    route: '/itinerary',
    tint: 'bg-orange-100',
    pro: true,
  },
  {
    sticker: heartPinSticker,
    title: 'Smart Match',
    blurb: 'Tell us what you love and see the places that fit',
    route: '/smart-match',
    tint: 'bg-rose-100',
    pro: true,
  },
  {
    sticker: backpackSticker,
    title: 'Packing & Phrases',
    blurb: 'AI packing lists, plus 211 handy Thai phrases',
    route: '/packing',
    tint: 'bg-emerald-100',
    pro: true,
  },
  {
    sticker: purseSticker,
    title: 'Cost & Safety',
    blurb: 'What a month costs in 5 cities, and safety tips per province',
    route: '/cost-calculator',
    tint: 'bg-yellow-100',
    pro: true,
  },
  {
    sticker: firstAidSticker,
    title: 'Medical & Emergency',
    blurb: '17 vetted hospitals and the emergency numbers to keep close',
    route: '/medical',
    tint: 'bg-red-100',
    pro: true,
  },
]

// T-1264: keep both lists in step with the real Pro gates (v-if="!isPro" / ProGate in the views)
const freeFeatures = [
  '400+ Places, 50+ Festivals, 8 UNESCO sites, 30+ Guides',
  'Visa Wizard, TDAC guide, Visa Countdown with your 90-day date',
  'Smart Match — preview your top 3 matches',
  'AI chat and place questions — 1 free use a day each',
  // T-0910: "Onward Ticket — $12 per booking" removed while onward booking is paused
  '211-phrase Phrasebook and Emergency contacts',
]

const proFeatures = [
  'AI Itinerary Planner — multi-day plans, ICS & PDF export',
  'AI Packing Lists — weather + activity-aware',
  'Unlimited AI usage — no daily limits',
  'Smart Match — all matches and favorites',
  // T-0910: "Onward Tickets — 2 free bookings / month" removed while onward booking is paused
  'Travel Alerts dashboard — visa, weather, safety',
  'Cost Calculator — monthly budget breakdowns',
  'Safety, medical, 90-day reporting and setup guides',
]
// How paying works: matches netlify/functions/subscription.mts (7-day trial for first-time
// members, Stripe Checkout and billing portal) and the Pro part of the Terms page
const paymentSteps = [
  {
    title: 'Look around for free',
    text: 'Open the places, festivals and guides whenever you like. No account and no card needed.',
  },
  {
    title: 'Try Pro for 7 days',
    text: "Make an account and add your card on Stripe's secure payment page. Your first 7 days cost nothing. The free trial is for first-time members.",
  },
  {
    title: 'Stay or cancel, both are fine',
    text: 'After the trial, Pro is $10 a month. Cancel any time with "Manage Subscription" on your dashboard and keep Pro until the end of the paid month. Cancel within the 7 days and you pay nothing.',
  },
]

const bookingPartners = [
  { sticker: motorbikeSticker, title: 'Tours & Activities', text: 'Day trips, tickets and things to do', partner: 'klook' },
  { sticker: bungalowSticker, title: 'Hotels & Stays', text: 'From beach huts to city hotels', partner: 'agoda' },
  { sticker: songthaewSticker, title: 'Transport', text: 'Buses, trains and ferries across Thailand', partner: '12go' },
  { sticker: watSticker, title: 'Guided Tours', text: 'See it with someone who knows the way', partner: 'getyourguide' },
] as const
</script>

<template>
  <!-- Warm 2027 look (T-1270), home page only: cream and peach bands, drawings, brand-deep for
       orange text and buttons (brand-500 with white or on cream is too light to read) -->
  <div class="min-h-screen bg-surface text-ink">
    <!-- Section 1: Hero — intent picker -->
    <section class="bg-gradient-to-b from-[#ffefd6] to-surface">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 md:pt-14 md:pb-20">
        <div class="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div class="text-center lg:text-left">
            <!-- Thai greeting pill -->
            <div class="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-soft mb-5 animate-fade-in">
              <span class="text-2xl">🙏</span>
              <span class="font-thai text-brand-deep font-medium">สวัสดี</span>
              <span class="text-ink-muted" aria-hidden="true">•</span>
              <span class="text-ink-muted text-sm">Welcome to Thailand</span>
            </div>

            <h1 class="text-5xl sm:text-6xl xl:text-7xl font-display font-bold text-ink mb-4 animate-rise-up">
              Thailand,
              <span class="text-brand-deep">sorted.</span>
            </h1>

            <p class="text-lg md:text-xl text-ink-muted max-w-xl mx-auto lg:mx-0 mb-5 animate-slide-up animate-delay-100">
              Your visa, your route, your budget and the festivals along the way.
              One friendly app, and most of it is free.
            </p>

            <p class="text-base text-ink-muted max-w-xl mx-auto lg:mx-0 animate-fade-in animate-delay-300">
              <strong class="text-ink">Looking around is free</strong>, no account needed. The AI planning tools are in
              Pro: $10/month after a 7-day free trial.
              <a href="#pricing" class="inline-block text-brand-deep font-medium hover:text-brand-800 underline underline-offset-4">
                See what's free and what's paid
              </a>
            </p>
          </div>

          <HeroScene class="w-full h-auto max-w-xl mx-auto animate-fade-in" />
        </div>

        <!-- Three "I want to…" intent cards -->
        <h2 class="text-xl md:text-2xl font-display font-bold text-ink text-center mt-10 mb-5">Where shall we start?</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 animate-slide-up animate-delay-200">
            <button
              type="button"
              @click="planMyTrip"
              class="group flex items-center md:flex-col lg:flex-row gap-4 md:gap-3 lg:gap-4 text-left md:text-center lg:text-left bg-white rounded-3xl border-2 border-edge hover:border-brand-300 shadow-soft hover:shadow-thai-lg p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 min-h-[44px]"
            >
              <span class="flex-shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center bg-orange-100">
                <img :src="tuktukSticker" alt="" width="48" height="48" class="w-12 h-12" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-ink group-hover:text-brand-deep transition-colors">Plan my trip</span>
                <span class="block text-sm text-ink-muted mt-0.5">Day by day, with your budget</span>
              </span>
              <RightOutlined class="text-brand-deep md:!hidden lg:!inline-flex" />
            </button>

            <RouterLink
              to="/visa"
              class="group flex items-center md:flex-col lg:flex-row gap-4 md:gap-3 lg:gap-4 text-left md:text-center lg:text-left bg-white rounded-3xl border-2 border-edge hover:border-brand-300 shadow-soft hover:shadow-thai-lg p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 min-h-[44px]"
            >
              <span class="flex-shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center bg-sky-100">
                <img :src="passportSticker" alt="" width="48" height="48" class="w-12 h-12" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-ink group-hover:text-brand-deep transition-colors">Check my visa</span>
                <span class="block text-sm text-ink-muted mt-0.5">Done in about a minute</span>
              </span>
              <RightOutlined class="text-brand-deep md:!hidden lg:!inline-flex" />
            </RouterLink>

            <!-- T-0910: onward booking is paused, so this card opens the free guide
                 instead of promising a booking ("Bookable in 2 minutes") -->
            <RouterLink
              to="/guides/onward-ticket-thailand"
              class="group flex items-center md:flex-col lg:flex-row gap-4 md:gap-3 lg:gap-4 text-left md:text-center lg:text-left bg-white rounded-3xl border-2 border-edge hover:border-brand-300 shadow-soft hover:shadow-thai-lg p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 min-h-[44px]"
            >
              <span class="flex-shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center bg-teal-100">
                <img :src="boatSticker" alt="" width="48" height="48" class="w-12 h-12" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-ink group-hover:text-brand-deep transition-colors">Need an onward ticket?</span>
                <span class="block text-sm text-ink-muted mt-0.5">What airlines may ask</span>
              </span>
              <RightOutlined class="text-brand-deep md:!hidden lg:!inline-flex" />
            </RouterLink>
        </div>

        <!-- What's inside, in numbers -->
        <div class="flex flex-wrap items-center justify-center gap-2 md:gap-3 mt-8 text-sm text-ink-muted animate-fade-in animate-delay-400">
          <span v-for="stat in heroStats" :key="stat.label" class="px-3.5 py-1.5 rounded-full bg-white border border-edge">
            <strong class="text-ink">{{ stat.count }}</strong> {{ stat.label }}
          </span>
        </div>

        <div class="mt-6 text-center animate-fade-in animate-delay-400">
          <a
            href="#capabilities"
            class="text-sm text-brand-deep font-medium hover:text-brand-800 underline underline-offset-4"
          >
            See everything you get
          </a>
        </div>
      </div>
    </section>

    <!-- Section 2: Capabilities grid — replaces Discover Thailand + Plan Your Trip -->
    <section id="capabilities" class="py-14 md:py-20 scroll-mt-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Plain answer a stranger or an AI search engine can quote (T-0698) -->
        <div class="max-w-3xl mx-auto text-center mb-14">
          <h2 class="text-2xl md:text-3xl font-display font-bold text-ink mb-3">What is HappyRoam?</h2>
          <p class="text-base md:text-lg text-ink leading-relaxed">
            HappyRoam (happyroam.dizid.com) is a Thailand-only travel guide and trip planner for first-time
            visitors, digital nomads and long-stay travellers. It puts visa and arrival-card help, 400+ places,
            festivals and UNESCO heritage sites, safety and hospital information, and a Thai phrasebook in one
            app, and most of it is free. Pro adds unlimited AI itineraries, packing lists and travel chat for
            $10/month after a 7-day free trial.
          </p>
        </div>

        <div class="text-center mb-12">
          <h2 class="text-3xl md:text-4xl font-display font-bold text-ink mb-4">
            Everything you need for Thailand
          </h2>
          <p class="text-lg text-ink-muted">
            From your first visa question to your last mango sticky rice. Cards marked PRO include paid features.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <RouterLink
            v-for="cap in capabilities"
            :key="cap.route"
            :to="cap.route"
            class="group relative card-thai !rounded-3xl !p-4 sm:!p-6 flex items-center gap-4 sm:block"
          >
            <ProBadge
              v-if="cap.pro"
              size="sm"
              class="absolute top-4 right-4 !bg-none !bg-brand-deep"
            />
            <div
              class="w-[72px] h-[72px] sm:w-20 sm:h-20 sm:mb-4 rounded-2xl flex flex-shrink-0 items-center justify-center"
              :class="cap.tint"
            >
              <img :src="cap.sticker" alt="" width="60" height="60" class="w-[60px] h-[60px] group-hover:scale-110 transition-transform" />
            </div>
            <div class="min-w-0">
              <!-- pr-14 on phones: room for the PRO badge in the corner -->
              <h3
                class="text-lg font-semibold text-ink mb-1 sm:mb-1.5 group-hover:text-brand-deep transition-colors"
                :class="{ 'pr-14 sm:pr-0': cap.pro }"
              >
                {{ cap.title }}
              </h3>
              <p class="text-ink-muted text-sm leading-relaxed">{{ cap.blurb }}</p>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Section 3: What's Happening in Thailand -->
    <section class="py-14 md:py-20 bg-[#ffefd6]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h2 class="text-2xl md:text-3xl font-display font-bold text-ink mb-2">
              What's Happening in Thailand
            </h2>
            <p class="text-ink-muted">Lanterns, water fights and temple fairs: see what's coming up</p>
          </div>
          <RouterLink
            to="/festivals"
            class="hidden sm:flex items-center gap-2 text-brand-800 font-medium hover:underline"
          >
            View all <RightOutlined class="text-xs" />
          </RouterLink>
        </div>

        <UpcomingFestivalBanner />

        <div class="mt-6 text-center sm:hidden">
          <RouterLink to="/festivals" class="btn-thai-outline">View All Festivals</RouterLink>
        </div>
      </div>
    </section>

    <!-- Section 4: Hidden Gems. Only with places to show: the home page doesn't load places itself,
         so for a new visitor this was a heading above an empty space -->
    <section v-if="countryStore.hiddenGems.length" class="py-14 md:py-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <div class="flex items-center gap-2 mb-2">
              <StarOutlined class="text-brand-deep" />
              <span class="text-sm font-medium text-brand-deep">Hidden Gems</span>
            </div>
            <h2 class="text-2xl md:text-3xl font-display font-bold text-ink mb-2">
              Off the Beaten Path
            </h2>
            <p class="text-ink-muted">Quieter places we think you'll like</p>
          </div>
          <RouterLink
            to="/attractions?hidden=true"
            class="hidden sm:flex items-center gap-2 text-brand-deep font-medium hover:text-brand-800"
          >
            View all
            <RightOutlined class="text-xs" />
          </RouterLink>
        </div>

        <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <AttractionCard
            v-for="attraction in countryStore.hiddenGems.slice(0, 4)"
            :key="attraction.id"
            :attraction="attraction"
          />
        </div>
      </div>
    </section>

    <!-- Section 5: Personalization Invite -->
    <section class="py-14 md:py-20 bg-[#e6f6f1]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <template v-if="!userStore.hasProfile">
          <div class="max-w-3xl mx-auto text-center">
            <div class="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full text-brand-deep text-sm font-medium mb-6">
              <span>✨</span> Personalized for you
            </div>
            <h2 class="text-3xl md:text-4xl font-display font-bold text-ink mb-4">
              Tell us what you love
            </h2>
            <p class="text-lg text-ink-muted mb-8">
              Beaches or temples? Busy or quiet? Three short questions, and we'll show you which places suit you best.
            </p>

            <p class="text-sm text-ink-muted mb-3">Here's an example:</p>
            <div class="flex justify-center gap-4 mb-10">
              <div class="bg-white rounded-3xl shadow-soft p-4 text-center w-32">
                <div class="text-3xl mb-2">🏖️</div>
                <div class="text-sm font-semibold text-green-700">92% match</div>
                <div class="text-xs text-ink-muted">Koh Lanta</div>
              </div>
              <div class="bg-white rounded-3xl shadow-soft p-4 text-center w-32">
                <div class="text-3xl mb-2">🏯</div>
                <div class="text-sm font-semibold text-green-700">87% match</div>
                <div class="text-xs text-ink-muted">Chiang Mai</div>
              </div>
              <div class="bg-white rounded-3xl shadow-soft p-4 text-center w-32 hidden sm:block">
                <div class="text-3xl mb-2">🌴</div>
                <div class="text-sm font-semibold text-brand-deep">74% match</div>
                <div class="text-xs text-ink-muted">Koh Samui</div>
              </div>
            </div>

            <button type="button" class="btn-thai !bg-none !bg-brand-deep text-lg px-8 py-4" @click="openWizard">
              Set My Preferences
              <RightOutlined class="text-sm" />
            </button>
          </div>
        </template>

        <template v-else>
          <div class="max-w-3xl mx-auto text-center">
            <div class="inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-full text-green-700 text-sm font-medium mb-6">
              <span>✨</span> Personalized for you
            </div>
            <h2 class="text-3xl md:text-4xl font-display font-bold text-ink mb-4">
              Your places are ready
            </h2>
            <p class="text-lg text-ink-muted mb-8">
              We matched places to your travel style. Come and have a look.
            </p>
            <RouterLink to="/attractions" class="btn-thai !bg-none !bg-brand-deep text-lg px-8 py-4">
              View My Matches
              <RightOutlined class="text-sm" />
            </RouterLink>
          </div>
        </template>
      </div>
    </section>

    <!-- Section 6: Free vs Pro -->
    <section id="pricing" class="py-14 md:py-20 scroll-mt-20">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-12">
          <h2 class="text-3xl md:text-4xl font-display font-bold text-ink mb-4">Free vs Pro</h2>
          <p class="text-lg text-ink-muted">
            Most of HappyRoam is free forever. Pro is there when you want the AI to do the planning.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <!-- Free plan -->
          <div class="card-thai !rounded-3xl flex flex-col">
            <img :src="boatSticker" alt="" width="84" height="84" loading="lazy" class="w-[84px] h-[84px] mb-3" />
            <div class="mb-6">
              <h3 class="text-xl font-semibold text-ink mb-1">Free</h3>
              <p class="text-sm text-ink-muted">Plenty for a lovely trip</p>
            </div>
            <div class="mb-6">
              <span class="text-4xl font-bold text-ink">$0</span>
              <span class="text-ink-muted ml-1">forever</span>
            </div>
            <ul class="space-y-3 mb-8 flex-1">
              <li
                v-for="item in freeFeatures"
                :key="item"
                class="flex items-start gap-3 text-ink text-sm"
              >
                <span class="w-5 h-5 mt-0.5 rounded-full bg-teal-100 flex items-center justify-center flex-shrink-0">
                  <svg class="w-3 h-3 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span>{{ item }}</span>
              </li>
            </ul>
            <RouterLink to="/attractions" class="btn-thai-outline text-center">
              Start exploring for free
            </RouterLink>
          </div>

          <!-- Pro plan -->
          <div class="card-thai !rounded-3xl flex flex-col relative !border-2 !border-brand-400 !bg-[#fff6e3]">
            <div class="absolute -top-3 left-6">
              <ProBadge size="md" class="!bg-none !bg-brand-deep" />
            </div>
            <img :src="tuktukSticker" alt="" width="84" height="84" loading="lazy" class="w-[84px] h-[84px] mb-3" />
            <div class="mb-6">
              <h3 class="text-xl font-semibold text-ink mb-1">Pro</h3>
              <p class="text-sm text-ink-muted">7-day free trial, then $10/month</p>
            </div>
            <div class="mb-6">
              <span class="text-4xl font-bold text-ink">$10</span>
              <span class="text-ink-muted ml-1">/month</span>
            </div>
            <p class="text-sm font-medium text-ink mb-3">Everything in Free, plus:</p>
            <ul class="space-y-3 mb-8 flex-1">
              <li
                v-for="item in proFeatures"
                :key="item"
                class="flex items-start gap-3 text-ink text-sm"
              >
                <span class="w-5 h-5 mt-0.5 rounded-full bg-brand-deep flex items-center justify-center flex-shrink-0">
                  <svg class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span>{{ item }}</span>
              </li>
            </ul>
            <button
              type="button"
              :disabled="checkoutLoading"
              class="w-full py-3.5 bg-brand-deep hover:bg-brand-800 text-white font-bold rounded-full hover:shadow-lg transition-all disabled:opacity-50"
              @click="startCheckout"
            >
              {{ checkoutLoading ? 'Loading...' : 'Start 7-Day Free Trial' }}
            </button>
            <p class="text-center text-sm text-ink-muted mt-3">
              You sign in first. No charge for 7 days, cancel anytime.
            </p>
          </div>
        </div>

        <!-- How paying works -->
        <div class="max-w-4xl mx-auto mt-8 rounded-3xl bg-[#ffefd6] p-6 md:p-8">
          <div class="flex items-center gap-3 mb-5">
            <img :src="purseSticker" alt="" width="64" height="64" loading="lazy" class="w-16 h-16" />
            <h3 class="text-xl md:text-2xl font-display font-bold text-ink">How paying works</h3>
          </div>
          <ol class="grid md:grid-cols-3 gap-5 md:gap-6">
            <li v-for="(step, index) in paymentSteps" :key="step.title" class="flex md:block gap-3">
              <span class="w-8 h-8 md:mb-2 rounded-full bg-white text-brand-deep font-bold flex items-center justify-center flex-shrink-0" aria-hidden="true">
                {{ index + 1 }}
              </span>
              <div>
                <p class="font-semibold text-ink mb-1">{{ step.title }}</p>
                <p class="text-sm text-ink-muted leading-relaxed">{{ step.text }}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <!-- Section 7: Booking Partners -->
    <section class="pb-14 md:pb-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-10">
          <h2 class="text-2xl md:text-3xl font-display font-bold text-ink mb-3">Ready to Book?</h2>
          <p class="text-ink-muted max-w-2xl mx-auto">
            Four booking sites we recommend. If you book through these links, we may earn a small commission, at no extra cost to you.
          </p>
        </div>

        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div v-for="item in bookingPartners" :key="item.partner" class="card-thai !rounded-3xl text-center">
            <img :src="item.sticker" alt="" width="84" height="84" loading="lazy" class="w-[84px] h-[84px] mx-auto mb-3" />
            <h3 class="font-semibold text-ink mb-2">{{ item.title }}</h3>
            <p class="text-sm text-ink-muted mb-4">{{ item.text }}</p>
            <AffiliateButton :partner="item.partner" destination="Thailand" variant="primary" class="w-full !bg-white !text-brand-deep border-2 border-edge hover:!bg-brand-50" />
          </div>
        </div>
      </div>
    </section>

    <!-- Section 8: Bottom CTA -->
    <section class="py-14 md:py-20 bg-[#ffdfb3]">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <img :src="backpackSticker" alt="" width="120" height="120" loading="lazy" class="w-[120px] h-[120px] mx-auto mb-4" />
        <h2 class="text-3xl md:text-4xl font-display font-bold text-ink mb-4">Ready for Thailand?</h2>
        <p class="text-lg text-ink-muted mb-8 max-w-2xl mx-auto">
          Start with a wander through 400+ places. The AI planner will be here when you need it.
        </p>
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
          <RouterLink
            to="/attractions"
            class="inline-flex items-center gap-2 px-8 py-4 bg-brand-deep hover:bg-brand-800 text-white font-semibold rounded-full shadow-lg hover:shadow-xl transition-all"
          >
            Explore Places
            <RightOutlined class="text-sm" />
          </RouterLink>
          <a
            href="#pricing"
            class="inline-flex items-center gap-2 px-8 py-4 bg-white text-ink font-medium rounded-full border-2 border-white hover:border-brand-deep transition-colors"
          >
            Start 7-Day Pro Trial
          </a>
        </div>

        <!-- Share bar (share-bar--001); neutral text from the DeepSeek
             viral-hooks list (T-0839), onward-ticket mention left out while
             onward tickets are paused. -->
        <ShareBar
          class="mt-12 text-ink"
          url="https://happyroam.dizid.com/"
          title="HappyRoam - Thailand Travel Guide"
          text="Planning Thailand? HappyRoam has 400+ places, 50+ festivals and 211 Thai phrases, plus visa help. Free to start:"
          heading="Share HappyRoam"
        />
      </div>
    </section>

    <!-- First-visit onboarding -->
    <WelcomeWizard :is-open="showWizard" @close="showWizard = false" @complete="showWizard = false" />
  </div>
</template>
