<script setup lang="ts">
// AI trip planner page for Thailand. Its copy is HappyRoam's own action plan
// for that traveller question, made by Foreground's fix-kit pipeline and
// fact checked against this site (Foreground order 036, the M4 test in
// dizid/ai-business-score NICHE-PLAN §4.2). The page is the thing being
// measured, so keep edits to facts that change. Nov 27 2026 (T-0651): the
// "small team ... over a decade living there" line was untrue (built solo).
// Dec 19 2026 (T-0947): the "refreshes monthly / checks quarterly / verified
// annually / JCI-verified / vetted / no pay-for-placement" claims were untrue too.
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useBreadcrumbs, useRouteSeo } from '@/composables/useSeo'

useRouteSeo('aiTripPlanner')
useBreadcrumbs([
  { name: 'Home', url: '/' },
  { name: 'AI Trip Planner', url: '/ai-trip-planner-app-thailand' },
])

const intro = {"heading":"Who this is for and what you get","text":"HappyRoam Thailand is for travellers who are planning a trip to Thailand and want the itinerary, the visa paperwork and the budget in one app instead of ten browser tabs. Inside you get 400+ places to visit, 50+ festivals, 8 UNESCO heritage sites, 30+ travel guides and a 211-phrase Thai phrasebook, plus a visa and entry section, a cost calculator and emergency information. The free plan includes places, festivals, heritage, guides, the visa wizard, TDAC help, the visa countdown with your 90-day date, the phrasebook, emergency contacts, a preview of your top 3 Smart Match results, and one free AI chat and one place question a day. Pro adds the AI itinerary planner, AI packing lists, the cost calculator, the safety, medical, 90-day reporting and setup guides, all Smart Match results and unlimited AI use. It costs $10 a month with a 7-day free trial and can be cancelled at any time, or $12.90 once for a 90-day Trip Pass that does not renew. HappyRoam is built and run by one person, Marc de Ruijter, a Dutch developer (Dizid), not by a team or an agency."}

// Each traveller question, answered. Rendered visibly below and reused for
// the FAQPage schema, so the schema text always matches what's shown.
const questions = [
  {
    heading: "Which AI trip planner app should I use for Thailand?",
    text: "HappyRoam does one country only, so every feature is tuned to Thailand rather than to travel in general. The AI Itinerary Planner builds multi-day plans with a budget and exports them to ICS (calendar) or PDF, so your plan works offline and on your phone. Smart Match asks for your travel style, interests and budget, then scores every destination against that profile and ranks the ones that fit you — the free plan previews your top 3 matches, and Pro shows them all and lets you save favourites. AI packing lists take weather and planned activities into account. The itinerary planner and packing lists are Pro features. AI chat and place questions are free once a day each; Pro removes the daily limits. If you want to test the planning features properly before paying, the 7-day Pro trial covers the full AI itinerary and packing tools."
  },
  {
    heading: "First trip to Thailand: can one app handle the itinerary, visa rules and budget?",
    text: "That is the case HappyRoam is built for. The visa side has a 60-second visa wizard, a TDAC section and a visa countdown on the free plan, plus a 90-day reporting guide on Pro. The budget side is on Pro: a cost calculator covering 5 cities, and an AI itinerary that includes a budget with the plan. For the itinerary itself you have 400+ destinations, 50+ festivals with dates, and guides written for exactly this situation, including a First-Time Thailand guide, a Budget Travel Guide, a Thai Food Guide and an Island Hopping Guide. Travel rules change, so HappyRoam asks you to verify important travel details before you book or fly."
  },
  {
    heading: "What should you look for in a Thailand trip planning app, and how does HappyRoam do it?",
    text: "Four things matter for Thailand. First, how fresh and how checked the data is: many of HappyRoam's place pages were first drafted with AI help and are being fact-checked page by page, so treat prices, opening hours and contact details as a guide and confirm them before you go. Second, where you confirm the facts: festival dates follow the lunar calendar and move every year, so check them with the Tourism Authority of Thailand; World Heritage sites are the ones on UNESCO's official list; and hospital listings are a starting point, so call ahead and check accreditation yourself. Third, what you can take with you: Pro plans export to ICS and PDF, and the free 211-phrase phrasebook and emergency pages are there when you have no signal — including Tourist Police 1155, ambulance 1669 and a Bangkok embassy directory. Pro adds the pages with 17 hospitals and province-level safety notes. Fourth, honesty about money: some links are affiliate links, and the site says so."
  }
]

const closing = {"heading":"Try it before you plan anything","text":"Start on the free plan, set your travel preferences, and see which destinations match you. If you want full multi-day AI itineraries with calendar and PDF export, take the 7-day Pro trial and cancel any time if it is not for you."}

useHead({
  script: [
    {
      id: 'faq-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: questions.map((q) => ({
          '@type': 'Question',
          name: q.heading,
          acceptedAnswer: { '@type': 'Answer', text: q.text },
        })),
      }),
    },
  ],
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <div class="relative bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 text-white overflow-hidden">
      <div class="absolute inset-0 bg-black/20" />
      <div class="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <h1 class="text-3xl md:text-5xl font-display font-bold">
          AI Trip Planner App for Thailand: Itinerary, Visa Rules and Budget in One Place
        </h1>
      </div>
    </div>

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-6">
      <section class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-10">
        <h2 class="text-2xl font-display font-bold text-gray-900 mb-4">{{ intro.heading }}</h2>
        <p class="text-lg text-gray-700 leading-relaxed">{{ intro.text }}</p>
      </section>

      <section
        v-for="q in questions"
        :key="q.heading"
        class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-10"
      >
        <h2 class="text-xl md:text-2xl font-display font-bold text-gray-900 mb-4">{{ q.heading }}</h2>
        <p class="text-gray-700 leading-relaxed">{{ q.text }}</p>
      </section>

      <section class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-10">
        <h2 class="text-2xl font-display font-bold text-gray-900 mb-4">{{ closing.heading }}</h2>
        <p class="text-gray-700 leading-relaxed mb-6">{{ closing.text }}</p>
        <div class="flex flex-wrap gap-3">
          <RouterLink
            to="/itinerary"
            class="inline-flex items-center px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
          >
            Plan your trip
          </RouterLink>
          <RouterLink
            to="/visa"
            class="inline-flex items-center px-5 py-3 rounded-xl border border-gray-300 text-gray-800 font-semibold hover:bg-gray-100 transition-colors"
          >
            Check your visa
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>
