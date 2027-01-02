/**
 * Affiliate URL generators for travel partners
 *
 * Sign up for affiliate programs:
 * - Klook: https://affiliate.klook.com
 * - Agoda: https://partners.agoda.com
 * - 12Go Asia: https://12go.asia/affiliate
 * - SafetyWing: https://safetywing.com/partners (travel insurance)
 * - NordVPN: https://nordvpn.com/affiliate (VPN for travelers)
 */

export type AffiliatePartner = 'klook' | 'agoda' | '12go' | 'getyourguide' | 'viator' | 'safetywing' | 'nordvpn' | 'saily'

interface AffiliateConfig {
  baseUrl: string
  buildUrl: (destination: string, attractionName?: string, affiliateId?: string) => string
}

/**
 * Search text for the worldwide activity sites (GetYourGuide, Viator): add "Thailand" so they
 * search the right country, unless the text already says it. The home page and the attractions
 * sidebar pass destination "Thailand", which used to search "Thailand Thailand".
 */
function withCountry(query: string): string {
  return /\bthailand\b/i.test(query) ? query : `${query} Thailand`
}

const affiliateConfigs: Record<AffiliatePartner, AffiliateConfig> = {
  saily: {
    baseUrl: 'https://saily.com',
    // Saily (eSIM) is a Nord Security product. Nord hands out a complete tracking link per
    // product, so VITE_SAILY_AFFILIATE_URL holds that whole link. Until it is set the button
    // goes to Saily without tracking (and earns nothing).
    buildUrl: (_destination, _attractionName, trackingUrl) => {
      return trackingUrl?.startsWith('https://') ? trackingUrl : 'https://saily.com/esim-thailand/'
    },
  },
  klook: {
    baseUrl: 'https://www.klook.com',
    buildUrl: (destination, attractionName, affiliateId) => {
      const query = attractionName
        ? `${attractionName} ${destination}`
        : destination
      // Use affiliate redirect domain to ensure tracking persists through redirects
      const searchUrl = `https://www.klook.com/en-US/search/?query=${encodeURIComponent(query)}`
      if (affiliateId) {
        // Klook's deep-link parameter is k_site; with 'url=' the redirect ignored the page
        // and every click landed on Klook's home page (checked Nov 12 2026, T-0576).
        return `https://affiliate.klook.com/redirect?aid=${affiliateId}&k_site=${encodeURIComponent(searchUrl)}`
      }
      return searchUrl
    },
  },
  agoda: {
    baseUrl: 'https://www.agoda.com',
    buildUrl: (destination, _attractionName, affiliateId) => {
      const params = new URLSearchParams({
        city: destination,
        ...(affiliateId && { cid: affiliateId }),
        pcs: '1',
      })
      return `https://www.agoda.com/partners/partnersearch.aspx?${params.toString()}`
    },
  },
  '12go': {
    baseUrl: 'https://12go.asia',
    buildUrl: (destination, _attractionName, affiliateId) => {
      // 12Go records a partner only through 'z' ('referer=' set no partner cookie; T-0578)
      const slug = destination.toLowerCase().replace(/\s+/g, '-')
      const params = affiliateId ? `?z=${encodeURIComponent(affiliateId)}` : ''
      // /en/travel/<place> is 12Go's page for a place ("Discover Chiang Mai"; "thailand" =
      // "Popular Routes in Thailand"). /en/travel/thailand/<place> is a route FROM "Thailand
      // Border" to the place, and /en/travel/thailand/thailand was a 404 (home page button)
      // until Nov 22 2026 (T-0636). Routes between two places: generateTransportUrl below.
      return `https://12go.asia/en/travel/${slug}${params}`
    },
  },
  getyourguide: {
    baseUrl: 'https://www.getyourguide.com',
    buildUrl: (destination, attractionName, affiliateId) => {
      const query = withCountry(attractionName ? `${attractionName} ${destination}` : destination)
      const params = new URLSearchParams({
        q: query,
        searchSource: '1',
        ...(affiliateId && {
          partner_id: affiliateId,
          utm_medium: 'online_publisher',
        }),
      })
      return `https://www.getyourguide.com/s/?${params.toString()}`
    },
  },
  viator: {
    baseUrl: 'https://www.viator.com',
    buildUrl: (destination, attractionName, affiliateId) => {
      const query = withCountry(attractionName ? `${attractionName} ${destination}` : destination)
      const params = new URLSearchParams({
        q: query,
        ...(affiliateId && {
          pid: affiliateId,
          mcid: '42383',
          medium: 'link',
          campaign: 'happytravel',
        }),
      })
      return `https://www.viator.com/searchResults/all?${params.toString()}`
    },
  },
  safetywing: {
    baseUrl: 'https://safetywing.com',
    buildUrl: (_destination, _attractionName, affiliateId) => {
      // SafetyWing Nomad Insurance - perfect for digital nomads in Thailand
      const params = affiliateId ? `?referenceID=${affiliateId}` : ''
      return `https://safetywing.com/nomad-insurance${params}`
    },
  },
  nordvpn: {
    baseUrl: 'https://go.nordvpn.net',
    buildUrl: (_destination, _attractionName, affiliateId) => {
      // Nord's affiliate tracking link (offer 15 = NordVPN, url_id 902 = the
      // landing page from Marc's Jan 19 2026 welcome email). The ID is the
      // numeric aff_id; anything else (e.g. the old refer-a-friend code, which
      // pays no commission) falls back to the plain site.
      if (affiliateId && /^\d+$/.test(affiliateId)) {
        return `https://go.nordvpn.net/aff_c?offer_id=15&aff_id=${affiliateId}&url_id=902`
      }
      return 'https://nordvpn.com'
    },
  },
}

/**
 * Generate affiliate URL for a partner
 */
export function generateAffiliateUrl(
  partner: AffiliatePartner,
  destination: string,
  attractionName?: string
): string {
  // Get affiliate ID from environment (if available)
  // Saily uses a full tracking link instead of an ID (see its config above)
  const suffix = partner === 'saily' ? 'AFFILIATE_URL' : 'AFFILIATE_ID'
  const envKey = `VITE_${partner.toUpperCase()}_${suffix}`
  const affiliateId = typeof import.meta !== 'undefined'
    ? (import.meta.env?.[envKey] as string | undefined)
    : undefined

  const config = affiliateConfigs[partner]
  return config.buildUrl(destination, attractionName, affiliateId)
}

/**
 * Generate all affiliate links for a destination
 */
export function generateAllAffiliateLinks(
  destination: string,
  attractionName?: string
): Record<AffiliatePartner, string> {
  return {
    klook: generateAffiliateUrl('klook', destination, attractionName),
    agoda: generateAffiliateUrl('agoda', destination),
    '12go': generateAffiliateUrl('12go', destination),
    getyourguide: generateAffiliateUrl('getyourguide', destination, attractionName),
    viator: generateAffiliateUrl('viator', destination, attractionName),
    safetywing: generateAffiliateUrl('safetywing', destination),
    nordvpn: generateAffiliateUrl('nordvpn', destination),
    saily: generateAffiliateUrl('saily', destination),
  }
}

/**
 * Track affiliate click (for analytics)
 */
export function trackAffiliateClick(
  partner: AffiliatePartner,
  destination: string,
  attractionSlug?: string
): void {
  // Send to analytics if available
  if (typeof window !== 'undefined' && (window as any).gtag) {
    (window as any).gtag('event', 'affiliate_click', {
      partner,
      destination,
      attraction: attractionSlug,
    })
  }
}

/**
 * Generate heritage hotel booking URL (Agoda with hotel name)
 */
export function generateHeritageHotelUrl(
  hotelName: string,
  province: string
): string {
  const affiliateId = typeof import.meta !== 'undefined'
    ? (import.meta.env?.VITE_AGODA_AFFILIATE_ID as string | undefined)
    : undefined

  const params = new URLSearchParams({
    textToSearch: `${hotelName} ${province} Thailand`,
    ...(affiliateId && { cid: affiliateId }),
    pcs: '1',
  })
  return `https://www.agoda.com/partners/partnersearch.aspx?${params.toString()}`
}

/**
 * Generate transport booking URL (12Go)
 */
export function generateTransportUrl(
  from: string,
  to: string,
  date?: string
): string {
  const affiliateId = typeof import.meta !== 'undefined'
    ? (import.meta.env?.VITE_12GO_AFFILIATE_ID as string | undefined)
    : undefined

  const fromSlug = from.toLowerCase().replace(/\s+/g, '-')
  const toSlug = to.toLowerCase().replace(/\s+/g, '-')
  // One proper query string (T-0578): '?date=...?z=...' made 12Go fall back to another
  // day and drop the partner cookie; 12Go records a partner only through 'z'.
  const params = new URLSearchParams()
  if (date) params.set('date', date)
  if (affiliateId) params.set('z', affiliateId)
  const query = params.toString()
  return `https://12go.asia/en/travel/${fromSlug}/${toSlug}${query ? `?${query}` : ''}`
}

/**
 * Affiliate link contexts - where to show which partners
 */
export const affiliateContexts = {
  // Attraction detail pages - show both activity booking options
  attractionDetail: ['klook', 'getyourguide', 'viator', 'agoda'] as AffiliatePartner[],

  // Heritage hotels - prioritize Agoda
  heritageHotel: ['agoda'] as AffiliatePartner[],

  // Activities/tours pages
  activities: ['klook', 'getyourguide', 'viator'] as AffiliatePartner[],

  // Transport between cities
  transport: ['12go'] as AffiliatePartner[],

  // Destination overview
  destination: ['klook', 'getyourguide', 'viator', 'agoda', '12go'] as AffiliatePartner[],

  // Itinerary pages
  itinerary: ['klook', 'getyourguide', 'viator', 'agoda', '12go'] as AffiliatePartner[],

  // Dashboard recommendations
  dashboard: ['klook', 'getyourguide', 'viator', 'agoda'] as AffiliatePartner[],

  // Travel essentials (insurance, VPN)
  essentials: ['safetywing', 'nordvpn'] as AffiliatePartner[],

  // Digital nomad specific
  nomad: ['safetywing', 'nordvpn', 'klook'] as AffiliatePartner[],

  // Visa page (insurance is important)
  visa: ['safetywing'] as AffiliatePartner[],
}

/**
 * Travel essentials info for display
 */
export const travelEssentials = [
  {
    partner: 'safetywing' as AffiliatePartner,
    name: 'SafetyWing',
    description: 'Travel insurance for nomads',
    tagline: 'From $42/month',
    icon: '🛡️',
    color: 'bg-blue-500',
  },
  {
    partner: 'nordvpn' as AffiliatePartner,
    name: 'NordVPN',
    description: 'Secure browsing abroad',
    tagline: 'From $3.49/month',
    icon: '🔐',
    color: 'bg-indigo-500',
  },
]

/**
 * Get contextual affiliate CTA based on activity type
 */
export function getContextualAffiliate(
  activityType: string,
  name: string,
  destination: string
): { partner: AffiliatePartner; label: string; url: string } | null {
  const typeMap: Record<string, { partner: AffiliatePartner; labelPrefix: string }> = {
    attraction: { partner: 'klook', labelPrefix: 'Book' },
    sightseeing: { partner: 'klook', labelPrefix: 'Book' },
    activity: { partner: 'klook', labelPrefix: 'Book' },
    tour: { partner: 'getyourguide', labelPrefix: 'Book' },
    accommodation: { partner: 'agoda', labelPrefix: 'Find hotels for' },
    hotel: { partner: 'agoda', labelPrefix: 'Find hotels for' },
    transport: { partner: '12go', labelPrefix: 'Book transport to' },
    food: { partner: 'klook', labelPrefix: 'Food tours in' },
    shopping: { partner: 'klook', labelPrefix: 'Tours near' },
    nightlife: { partner: 'klook', labelPrefix: 'Nightlife in' },
  }

  const match = typeMap[activityType.toLowerCase()]
  if (!match) return null

  const url = generateAffiliateUrl(match.partner, destination, name)
  const label = `${match.labelPrefix} ${name}`
  return { partner: match.partner, label, url }
}

/**
 * Get affiliate links for a specific context
 */
export function getContextAffiliateLinks(
  context: keyof typeof affiliateContexts,
  destination: string,
  attractionName?: string
): Partial<Record<AffiliatePartner, string>> {
  const partners = affiliateContexts[context]
  const links: Partial<Record<AffiliatePartner, string>> = {}

  for (const partner of partners) {
    links[partner] = generateAffiliateUrl(partner, destination, attractionName)
  }

  return links
}
