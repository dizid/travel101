/**
 * SEO utilities for meta tags and structured data
 *
 * Schema generators are pure functions (no DOM).
 * Meta tag management uses @unhead/vue for SSR + client compatibility.
 */

import { useHead } from '@unhead/vue'
import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'
import { canonicalPathFor } from '@/data/duplicatePages'
import { SEO_OVERRIDES } from '@/data/seoOverrides'

export interface PageMeta {
  title: string
  description: string
  image?: string
  url?: string
  type?: 'website' | 'article' | 'place'
}

export interface AttractionSchema {
  name: string
  description: string
  image?: string
  address: string
  province: string
  slug: string
  categories?: Record<string, number>
  isHiddenGem?: boolean
}

const BASE_URL = 'https://happyroam.dizid.com'
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`
const SITE_NAME = 'HappyRoam Thailand'

/**
 * Title for a place page: "Name - Province", but just "Name" when the name already
 * says the province ("Phuket", "Ayutthaya Historical Park"), so no "Phuket - Phuket".
 */
export function placeTitle(name: string, province?: string | null): string {
  const where = (province ?? '').trim()
  if (!where || name.toLowerCase().includes(where.toLowerCase())) return name
  return `${name} - ${where}`
}

/**
 * Apply page meta tags via @unhead/vue (SSR-safe).
 * Call inside a component's setup() or <script setup>.
 */
export function usePageHead(meta: MaybeRefOrGetter<PageMeta | null>) {
  const headConfig = computed(() => {
    const m = toValue(meta)
    if (!m) return {}

    const { image = DEFAULT_IMAGE, url, type = 'website' } = m
    // A fact-checked per-page title/description (src/data/seoOverrides.ts) wins
    const override = url ? SEO_OVERRIDES[url] : undefined
    const description = override?.description ?? m.description
    const fullTitle = override?.title ?? `${m.title} | ${SITE_NAME}`
    // A page that shows the same place as another page names that page as canonical
    // (src/data/duplicatePages.ts), so Google ranks one of the two instead of guessing
    const fullUrl = url ? `${BASE_URL}${canonicalPathFor(url)}` : BASE_URL

    return {
      title: fullTitle,
      meta: [
        { name: 'description', content: description },
        // Open Graph
        { property: 'og:title', content: fullTitle },
        { property: 'og:description', content: description },
        { property: 'og:image', content: image },
        { property: 'og:url', content: fullUrl },
        { property: 'og:type', content: type },
        { property: 'og:site_name', content: SITE_NAME },
        // Twitter Card
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: fullTitle },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: image },
      ],
      link: [
        { rel: 'canonical', href: fullUrl },
      ],
    }
  })

  useHead(headConfig)
}

/**
 * Inject JSON-LD structured data via @unhead/vue (SSR-safe).
 * Call inside a component's setup() or <script setup>.
 */
export function useStructuredData(id: string, schema: MaybeRefOrGetter<string | null>) {
  const headConfig = computed(() => {
    const s = toValue(schema)
    if (!s) return {}
    return {
      script: [
        { id, type: 'application/ld+json', innerHTML: s },
      ],
    }
  })

  useHead(headConfig)
}

// ============================================================
// Legacy API — kept for backward compatibility during migration.
// These use DOM directly and only run client-side.
// Prefer usePageHead() and useStructuredData() in new code.
// ============================================================

/**
 * Update document meta tags dynamically (client-side only).
 * @deprecated Use usePageHead() instead for SSR support.
 */
export function updateMetaTags(meta: PageMeta): void {
  if (typeof document === 'undefined') return
  const { title, description, image = DEFAULT_IMAGE, url, type = 'website' } = meta
  const fullTitle = `${title} | ${SITE_NAME}`
  const fullUrl = url ? `${BASE_URL}${url}` : BASE_URL

  document.title = fullTitle
  setMetaTag('description', description)
  setMetaTag('og:title', fullTitle, 'property')
  setMetaTag('og:description', description, 'property')
  setMetaTag('og:image', image, 'property')
  setMetaTag('og:url', fullUrl, 'property')
  setMetaTag('og:type', type, 'property')
  setMetaTag('og:site_name', SITE_NAME, 'property')
  setMetaTag('twitter:card', 'summary_large_image')
  setMetaTag('twitter:title', fullTitle)
  setMetaTag('twitter:description', description)
  setMetaTag('twitter:image', image)
  setCanonical(fullUrl)
}

function setMetaTag(name: string, content: string, attr: 'name' | 'property' = 'name'): void {
  if (typeof document === 'undefined') return
  let tag = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, name)
    document.head.appendChild(tag)
  }
  tag.content = content
}

function setCanonical(url: string): void {
  if (typeof document === 'undefined') return
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = url
}

/**
 * Inject JSON-LD into page (client-side only).
 * @deprecated Use useStructuredData() instead for SSR support.
 */
export function injectStructuredData(id: string, schema: string): void {
  if (typeof document === 'undefined') return
  let script = document.getElementById(id) as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = id
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = schema
}

/**
 * Remove structured data from page (client-side only).
 * @deprecated Cleanup is automatic with useStructuredData().
 */
export function removeStructuredData(id: string): void {
  if (typeof document === 'undefined') return
  const script = document.getElementById(id)
  if (script) {
    script.remove()
  }
}

// ============================================================
// Schema generators — pure functions, no DOM, SSR-safe
// ============================================================

export function generateAttractionSchema(attraction: AttractionSchema): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: attraction.name,
    description: attraction.description,
    image: attraction.image || DEFAULT_IMAGE,
    address: {
      '@type': 'PostalAddress',
      addressLocality: attraction.address,
      addressRegion: attraction.province,
      addressCountry: 'Thailand',
    },
    url: `${BASE_URL}/attractions/${attraction.slug}`,
    isAccessibleForFree: true,
    publicAccess: true,
    ...(attraction.isHiddenGem && {
      additionalType: 'HiddenGem',
    }),
  }

  return JSON.stringify(schema)
}

export function generateOrganizationSchema(): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: BASE_URL,
    logo: `${BASE_URL}/logo.png`,
    description: 'Your personalized Thailand travel guide with AI-powered recommendations',
    // Social links removed — add back when real accounts exist
  }

  return JSON.stringify(schema)
}

export function generateBreadcrumbSchema(items: { name: string; url: string }[]): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.url}`,
    })),
  }

  return JSON.stringify(schema)
}

export interface EventSchema {
  name: string
  description: string
  image?: string
  startDate: string
  endDate?: string
  location: string
  province: string
  slug: string
  eventType?: string
}

export function generateEventSchema(event: EventSchema): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.name,
    description: event.description,
    image: event.image || DEFAULT_IMAGE,
    startDate: event.startDate,
    ...(event.endDate && { endDate: event.endDate }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.location,
      address: {
        '@type': 'PostalAddress',
        addressRegion: event.province,
        addressCountry: 'Thailand',
      },
    },
    url: `${BASE_URL}/festivals/${event.slug}`,
    // No `organizer`: it named HappyRoam as the organiser of every Thai festival, which is
    // false structured data (temples, provinces and TAT run these). Google doesn't require it.
  }
  return JSON.stringify(schema)
}

export interface LandmarkSchema {
  name: string
  description: string
  image?: string
  address: string
  province: string
  slug: string
  isUNESCO?: boolean
  yearBuilt?: number
}

export function generateLandmarkSchema(landmark: LandmarkSchema): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'LandmarksOrHistoricalBuildings',
    name: landmark.name,
    description: landmark.description,
    image: landmark.image || DEFAULT_IMAGE,
    address: {
      '@type': 'PostalAddress',
      addressLocality: landmark.address,
      addressRegion: landmark.province,
      addressCountry: 'Thailand',
    },
    url: `${BASE_URL}/heritage/${landmark.slug}`,
    isAccessibleForFree: false,
    publicAccess: true,
    ...(landmark.isUNESCO && {
      additionalType: 'https://schema.org/WorldHeritageSite',
    }),
    ...(landmark.yearBuilt && {
      foundingDate: String(landmark.yearBuilt),
    }),
  }
  return JSON.stringify(schema)
}

export interface FAQItem {
  question: string
  answer: string
}

export function generateFAQSchema(items: FAQItem[]): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
  return JSON.stringify(schema)
}

export interface ArticleSchema {
  title: string
  description: string
  image?: string
  slug: string
  author: string
  publishedAt: string
  updatedAt: string
  wordCount?: number
}

export function generateArticleSchema(article: ArticleSchema): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: article.image || DEFAULT_IMAGE,
    url: `${BASE_URL}/guides/${article.slug}`,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: {
      '@type': 'Organization',
      name: article.author || SITE_NAME,
      url: BASE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/logo.png`,
      },
    },
    ...(article.wordCount && { wordCount: article.wordCount }),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${BASE_URL}/guides/${article.slug}`,
    },
  }
  return JSON.stringify(schema)
}

/**
 * WebSite schema for the home page only: Google reads it there to pick the site name it
 * shows above results (developers.google.com/search/docs/appearance/site-names).
 * The name matches the title suffix, og:site_name and the Organization schema in
 * index.html. No SearchAction: Google retired the sitelinks search box in Nov 2024, and
 * /attractions never read a ?search= parameter (T-0636, Nov 23 2026).
 */
export function generateWebSiteSchema(): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    // Fixed ids on the canonical host tie this to the Organization in index.html,
    // so AI engines and Google read one site, whichever domain served the page
    '@id': `${BASE_URL}/#website`,
    name: SITE_NAME,
    alternateName: 'HappyRoam',
    url: `${BASE_URL}/`,
    description: 'Your personalized Thailand travel guide with AI-powered recommendations',
    inLanguage: 'en',
    publisher: { '@id': `${BASE_URL}/#organization` },
  }
  return JSON.stringify(schema)
}

export interface HowToStep {
  name: string
  text: string
}

export function generateHowToSchema(name: string, description: string, steps: HowToStep[]): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  }
  return JSON.stringify(schema)
}

/**
 * Page-specific meta configurations
 */
export const pageMeta: Record<string, PageMeta> = {
  home: {
    title: 'Thailand Travel Guide',
    description: 'Discover Thailand with personalized AI recommendations. Find hidden gems, get visa help, and plan your perfect trip with our smart travel guide.',
    type: 'website',
  },
  visa: {
    title: 'Thailand Visa Guide',
    description: 'Find the perfect Thailand visa for your trip. Tourist, retirement, elite, digital nomad visas explained with requirements and timelines.',
    url: '/visa',
  },
  attractions: {
    title: 'Places to Visit in Thailand',
    description: 'Explore 400+ destinations in Thailand. Beaches, temples, islands, hidden gems - find places that match your travel style.',
    url: '/attractions',
  },
  tdac: {
    title: 'Thailand Arrival Card Guide',
    description: 'How to fill in the Thailand Digital Arrival Card (TDAC), the online form that replaced the paper TM6: when to submit, every field explained, and common mistakes.',
    url: '/tdac',
  },
  warnings: {
    title: 'Thailand Travel Tips & Warnings',
    description: 'Essential Thailand travel tips. Scams to avoid, cultural customs, safety advice, and local etiquette for a smooth trip.',
    url: '/warnings',
  },
  dashboard: {
    title: 'My Dashboard',
    description: 'Your personalized Thailand travel dashboard with recommendations matched to your preferences.',
    url: '/dashboard',
  },
  profile: {
    title: 'Travel Profile',
    description: 'Set your travel preferences to get personalized Thailand recommendations.',
    url: '/profile',
  },
  itinerary: {
    title: 'Trip Itinerary Planner',
    description: 'Plan your Thailand itinerary with AI-powered suggestions based on your travel style and interests.',
    url: '/itinerary',
  },
  onwardTicket: {
    title: 'Onward Ticket — Proof of Onward Travel for Thailand',
    // Written so it stays true while booking is paused (status bookingLive false, T-0597):
    // describes the service and its price, no "book now" promise
    description: 'Proof of onward travel for Thailand: a flight reservation with a real airline PNR, valid 48+ hours, for a $12 service fee, or 2 a month included with Pro.',
    url: '/onward-ticket',
  },
  heritage: {
    title: 'Thailand Heritage Sites',
    description: 'Explore Thailand\'s UNESCO World Heritage sites, ancient temples, and historical parks. Ayutthaya, Sukhothai, Grand Palace, and more.',
    url: '/heritage',
  },
  festivals: {
    title: 'Thailand Festivals Calendar & Dates',
    description: 'Thailand festivals calendar with dates and places for 50+ events, including Songkran, Loy Krathong and Yi Peng. Browse by month, type or region.',
    url: '/festivals',
  },
  safety: {
    title: 'Thailand Safety Guide',
    description: 'Stay safe in Thailand with region-specific safety information, scam alerts, and emergency contacts.',
    url: '/safety',
  },
  medical: {
    title: 'Thailand Hospitals & Medical Care for Travelers',
    description: 'Medical care in Thailand for travelers: hospitals and clinics, JCI accreditation, dental and surgery price examples, and what to know before you go.',
    url: '/medical',
  },
  '90day': {
    title: '90-Day Reporting Guide',
    description: 'Complete guide to Thailand\'s 90-day reporting requirement. TM47 form, deadlines, online reporting, and immigration offices.',
    url: '/90-day',
  },
  setupGuide: {
    title: 'Thailand Setup Guide',
    description: 'Essential setup guide for Thailand — SIM cards, banking, transport apps, and getting settled as a traveler or expat.',
    url: '/setup-guide',
  },
  costCalculator: {
    title: 'Thailand Cost of Living Calculator',
    description: 'Calculate your cost of living in Thailand. Compare prices across Bangkok, Chiang Mai, Phuket, and other cities.',
    url: '/cost-calculator',
  },
  packing: {
    title: 'Thailand Packing List',
    description: 'AI-powered packing list for Thailand. Get personalized recommendations based on your trip type, season, and activities.',
    url: '/packing',
  },
  people: {
    title: 'People & Culture in Thailand',
    description: 'Meet the people of Chiang Mai: Thai locals, Western expats, digital nomads and travelers, and what draws each of them to the city.',
    url: '/people',
  },
  contact: {
    title: 'Contact HappyRoam',
    description: 'Get in touch with HappyRoam Thailand. Questions, feedback, and partnership inquiries welcome.',
    url: '/contact',
  },
  about: {
    title: 'About HappyRoam',
    description: 'Learn about HappyRoam Thailand — your AI-powered travel guide with 400+ destinations, 50+ festivals, and personalized recommendations.',
    url: '/about',
  },
  aiTripPlanner: {
    title: 'AI Trip Planner for Thailand: Itinerary, Visa & Budget',
    description: 'HappyRoam Thailand is a Thailand-only travel planner: AI multi-day itineraries with budget, a 60-second visa wizard, TDAC and 90-day help, cost calculator and 400+ places.',
    url: '/ai-trip-planner-app-thailand',
  },
  guides: {
    title: 'Thailand Travel Guides',
    description: 'In-depth travel guides for Thailand. Budget tips, destination guides, food recommendations, and practical advice from experienced travelers.',
    url: '/guides',
  },
  emergency: {
    title: 'Emergency Contacts — Thailand',
    description: 'Thailand emergency numbers, embassy directory, and what to do in an emergency. Tourist Police 1155, ambulance 1669, and 15 embassy contacts in Bangkok.',
    url: '/emergency',
  },
  phrasebook: {
    title: 'Thai Phrasebook — 200+ Essential Phrases',
    description: 'Learn 200+ essential Thai phrases for travel. Greetings, ordering food, bargaining, directions, and emergencies — with Thai script and phonetic pronunciation.',
    url: '/phrasebook',
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How HappyRoam Thailand handles your data: what we collect, how we use it, cookies, the third-party services involved, and your rights, including deletion.',
    url: '/privacy',
  },
  terms: {
    title: 'Terms of Service',
    description: 'The terms for using HappyRoam Thailand: what the service offers, your responsibilities, the Pro subscription, and the limits of our travel and visa information.',
    url: '/terms',
  },
  visaCountdown: {
    title: 'Visa Countdown Timer',
    description: 'Track your Thailand visa expiry with a visual countdown timer. Supports visa exemption, tourist visa, DTV, and more. 90-day reporting reminders included.',
    url: '/visa-countdown',
  },
}

export function getPageMeta(page: keyof typeof pageMeta): PageMeta {
  return pageMeta[page] || pageMeta.home
}
