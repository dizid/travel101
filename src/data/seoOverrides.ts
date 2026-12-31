// Per-page search titles and descriptions (T-1068, fact-checked 30 Dec 2026).
// Keyed by page path. The title is used as-is (brand included), not with the
// usual " | HappyRoam Thailand" suffix; og:title/twitter:title and the
// descriptions follow, because usePageHead (src/utils/seo.ts) copies them.
// Only these pages change: templates for other attractions/guides stay as they are.
// The homepage title/description live in index.html (the home view sets no page head).
export interface SeoOverride {
  title: string
  description: string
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
}
