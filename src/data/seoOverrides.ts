// Per-page search titles and descriptions (T-1068, fact-checked 30 Dec 2026).
// Keyed by page path. The title is used as-is (brand included), not with the
// usual " | HappyRoam Thailand" suffix; og:title/twitter:title and the
// descriptions follow, because usePageHead (src/utils/seo.ts) copies them.
// Only these pages change: templates for other attractions/guides stay as they are.
// The homepage title/description live in index.html (the home view sets no page head).
export interface SeoOverride {
  title: string
  description: string
  // Optional short factual intro, shown on the page instead of the stored one-liner
  intro?: string
}

export const SEO_OVERRIDES: Record<string, SeoOverride> = {
  '/tdac': {
    title: 'Thailand Digital Arrival Card (TDAC): How to Fill It In | HappyRoam',
    description: 'What the Thailand Digital Arrival Card (TDAC) is, when you need it, and how to complete it before you fly. Free step-by-step guide from HappyRoam.',
  },
  '/guides/onward-ticket-thailand': {
    title: 'Onward Ticket for Thailand: What Airlines & Immigration Ask | HappyRoam',
    description: 'What an onward ticket is, when Thailand immigration or your airline may ask for proof of onward travel, and the options travellers use. Info only.',
  },
  '/attractions/blue-garden-yoga-and-massage-training-attraction': {
    title: 'Blue Garden Yoga and Massage Training, Chiang Mai | HappyRoam',
    description: 'Blue Garden Yoga and Massage Training is a massage service in Chiang Mai, at 4 Ratchamanka Road Soi 4, Phra Singh. See the location and nearby stays.',
  },
  '/attractions/full-moon-party-rock-signboard-attraction': {
    title: 'Full Moon Party Rock Signboard, Koh Phangan | HappyRoam',
    description: 'The Full Moon Party Rock Signboard is on Koh Phangan (Ban Tai), Surat Thani. See where it is, what it is listed as, and places to stay nearby.',
  },
  // T-1076 (31 Dec 2026): facts taken from what each page already shows
  '/attractions/do-you-ever-social-club-restaurant': {
    title: 'Do You Ever Social Club Chiang Mai: Address & Map',
    description: 'Do You Ever Social Club is a bar in Chiang Mai for nightlife and parties. Find its Siri Mangkalajarn Road address, open the map and see nearby hotels.',
    intro: 'Do You Ever Social Club is a bar at 56 Siri Mangkalajarn Rd, Tambon Su Thep, Chiang Mai, listed for nightlife, parties and budget visits. Confirm opening hours with the venue.',
  },
  '/attractions/rsm-international-academy-recreation-sports-medicine-massage-attraction': {
    title: 'RSM International Academy Chiang Mai: Address & Info',
    description: 'Find RSM International Academy (Recreation/Sports Medicine/Massage) on Charuensuk Road in Chiang Mai. See the address, map and nearby hotels.',
    intro: 'RSM International Academy (Recreation/Sports Medicine/Massage) is at Chang Peauk 30/10-11 Charuensuk Road, Mueang Chiang Mai. Contact the academy for current courses and schedules.',
  },
  '/heritage/sukhothai-historical-park': {
    title: 'Sukhothai Historical Park: History and Visiting Guide',
    description: 'Explore Sukhothai Historical Park, home to over 190 ruins of the first Thai kingdom. See Wat Mahathat, Wat Si Chum and Wat Sa Si.',
    intro: 'At a glance: a UNESCO World Heritage site with over 190 ruins across 70 square kilometres. Highlights are Wat Mahathat, Wat Si Chum (home of the 15-metre Phra Achana Buddha) and Wat Sa Si. Explore by foot, bicycle or tram.',
  },
  '/attractions/thara-massage-attraction': {
    title: 'Thara Massage Chiang Mai: Wat Ket Address & Map',
    description: 'Find Thara Massage on Rattanakosin Soi 1 in Wat Ket, Chiang Mai. Open the map for directions and see nearby Chiang Mai hotels and activities.',
  },
  '/attractions/flip-flop-divers-attraction': {
    title: 'Flip Flop Divers Koh Lanta: Krabi Address and Map',
    description: 'Find Flip Flop Divers in Phra Ae, Saladan, on Koh Lanta in Krabi. Open the map for directions and see nearby activities and hotels.',
  },
}
