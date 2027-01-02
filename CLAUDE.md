# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Tech Stack

- **Frontend**: Vue 3.4 + Vite 5 + TypeScript 5.4
- **UI**: Tailwind CSS 3.4 + Ant Design Vue 4.1
- **State**: Pinia 2.1 + VueUse Core 10.9
- **Routing**: Vue Router 4.3
- **Database**: Neon PostgreSQL (@neondatabase/serverless)
- **Backend**: Netlify Functions (serverless, Node 20)
- **Auth**: Neon Auth (@neondatabase/neon-js). API calls carry a 15-min Neon Auth JWT minted at /neon-auth/token (src/lib/authToken.ts, sent by useApi with one retry on 401); functions verify it in lib/auth.mts. Unit tests set ALLOW_UNVERIFIED_USER_ID=true (src/test/setup.ts) to keep using x-user-id; never set it on Netlify. Test account: claude-test-t0555@dizid.com (password in ~/.config/dizid-keys/happyroam-test.env)
- **Payments**: Stripe 14.0
- **AI**: Anthropic Claude SDK (claude-sonnet-4-20250514)

## Development Server

**IMPORTANT**: This app uses `@netlify/vite-plugin` which emulates Netlify's platform inside Vite.

| Port | What | Purpose |
|------|------|---------|
| **3000** | Vite dev server | Main entry point (access here) |

### How it works

```
Browser → localhost:3000 (Vite + Netlify plugin)
              ├── /* → Vue app with HMR
              └── /.netlify/functions/* → Serverless functions (emulated by plugin)
```

The `@netlify/vite-plugin` intercepts requests and emulates:
- Serverless functions
- Redirects & rewrites (from netlify.toml)
- Headers and environment variables

### For development:
```bash
npm run dev    # Access app at localhost:3000
```

**Note**: If port 3000 is stuck: `npm run kill-ports` or `lsof -ti:3000 | xargs -r kill -9`

## Commands

```bash
# Build & Deploy
npm run build            # Type-check + production build
npm run preview          # Preview production build locally
netlify deploy           # Deploy to Netlify

# Testing & Quality
npm run test             # Run Vitest unit tests
npm run test:e2e         # Run Playwright E2E tests
npm run lint             # ESLint with auto-fix
npm run typecheck        # Vue-tsc type checking

# Utilities
npm run kill-ports       # Kill processes on ports 8888 and 3000
```

## Architecture

```
src/
├── components/
│   ├── layout/          # AppHeader, AppFooter
│   ├── ui/              # LoadingSpinner, ProBadge, ProGate, EmptyState, SectionHeader,
│   │                    # FeatureCard, AILimitBanner, BreadcrumbNav, SkeletonLoader,
│   │                    # ExitIntentPopup, MatchScoreCard, NewsletterSignup,
│   │                    # PersonalizationBar, ShareButton, UpgradeModal, UsageMeter
│   ├── common/          # AffiliateButton, AffiliateCard
│   └── features/        # AttractionCard, AttractionChat, AIChat, WarningCard,
│                        # CurrencyCalculator, FestivalCard, FlightSearch, GuideCard,
│                        # ItineraryActivityModal, ItineraryCostAnalytics,
│                        # ItineraryGenerateModal, ProfileQuickEdit, ScamAlert,
│                        # TransportSearch, UpcomingFestivalBanner, WeatherWidget
│       └── heritage/    # HeritageCard, HeritageGallery, HeritageTimeline
├── composables/
│   ├── useApi.ts        # HTTP client with auth headers (GET, POST, PUT, DELETE)
│   ├── useAI.ts         # AI chat with conversation caching (30min TTL)
│   ├── useAIUsage.ts    # AI usage tracking and limits
│   ├── useAlerts.ts     # Travel alerts by location
│   ├── useAuth.ts       # Neon Auth session + profile sync
│   ├── useCurrency.ts   # Currency conversion
│   ├── useFavorites.ts  # Saved places/favorites
│   ├── useFestivals.ts  # Thai festivals data (SSG-aware)
│   ├── useFlights.ts    # Flight search
│   ├── useGeolocation.ts # Browser geolocation
│   ├── useGuides.ts     # Travel guides content (SSG-aware)
│   ├── useItinerary.ts  # AI itinerary generation
│   ├── useMatcher.ts    # Profile-based attraction scoring
│   ├── useOnwardTicket.ts # Onward ticket booking
│   ├── useSafety.ts     # Safety information
│   ├── useSeo.ts        # SEO meta tags
│   ├── useSubscription.ts # Stripe subscription status
│   ├── useVisaCountdown.ts # Visa expiry countdown
│   └── useWeather.ts    # Weather forecasts
├── stores/
│   ├── userStore.ts     # Profile, auth, activity (localStorage persist)
│   └── countryStore.ts  # Thailand data, visas, warnings, attractions
├── views/               # 36 page components
│   ├── HomeView.vue             # Landing page
│   ├── DashboardView.vue        # User dashboard
│   ├── ProfileView.vue          # User profile settings
│   ├── AttractionsView.vue      # Attraction listings
│   ├── AttractionDetailView.vue # Single attraction detail
│   ├── SmartMatchView.vue       # AI-powered attraction matching
│   ├── SavedPlacesView.vue      # User's saved places
│   ├── FestivalsView.vue        # Thai festivals listing
│   ├── FestivalDetailView.vue   # Single festival detail
│   ├── HeritageView.vue         # Heritage sites listing
│   ├── HeritageDetailView.vue   # Single heritage site detail
│   ├── GuidesView.vue           # Travel guides listing
│   ├── GuideDetailView.vue      # Guide detail with markdown + TOC
│   ├── VisaWizardView.vue       # Visa requirements wizard
│   ├── VisaCountdownView.vue    # Visa expiry countdown timer
│   ├── NinetyDayView.vue        # 90-day reporting guide
│   ├── TDACGuideView.vue        # TDAC guide
│   ├── SetupGuideView.vue       # Getting started guide
│   ├── OnwardTicketView.vue     # Onward ticket booking
│   ├── ItineraryView.vue        # AI itinerary builder
│   ├── CostCalculatorView.vue   # Trip cost calculator
│   ├── PackingView.vue          # AI packing list
│   ├── SafetyView.vue           # Safety information (enriched)
│   ├── AlertsView.vue           # Travel alerts
│   ├── WarningsView.vue         # Travel warnings
│   ├── EmergencyView.vue        # Emergency contacts + SOS info
│   ├── MedicalView.vue          # Medical information (17 real hospitals)
│   ├── PhrasebookView.vue       # Thai phrasebook
│   ├── PeopleView.vue           # People/culture info
│   ├── AboutView.vue            # About page with editorial credibility
│   ├── ContactView.vue          # Contact page
│   ├── PrivacyView.vue          # Privacy policy
│   ├── TermsView.vue            # Terms of service
│   ├── SignInView.vue           # /auth/sign-in — email + password (Neon Auth SDK)
│   ├── SignUpView.vue           # /auth/sign-up — name + email + password
│   └── NotFoundView.vue         # 404 page
├── router/              # Vue Router with lazy-loaded routes
├── lib/                 # Auth client + SSG data helpers
│   ├── auth.ts          # Auth client wrapper
│   └── ssg-data.ts      # SSG pre-fetched data reader (build-time JSON)
├── types/               # TypeScript interfaces
├── utils/               # Utility modules
│   ├── affiliates.ts    # Affiliate link generation + tracking
│   ├── booking-pdf.ts   # Onward ticket PDF generation
│   ├── export.ts        # Data export utilities
│   ├── markdown.ts      # Lightweight markdown-to-HTML renderer
│   └── seo.ts           # SEO meta tags, JSON-LD schemas
└── styles/              # Tailwind + global CSS

netlify/functions/       # Serverless backend (26 functions)
├── user.mts             # User profile CRUD
├── ai.mts               # Claude API for travel advice
├── attraction-ai.mts    # Personalized attraction AI (intros, tips, chat)
├── attractions.mts      # Attraction queries with filtering
├── alerts.mts           # Travel alerts by location
├── advisories.mts       # Safety advisories
├── currency.mts         # Currency conversion rates
├── festivals.mts        # Thai festivals data
├── flights.mts          # Flight search integration
├── guides.mts           # Travel guides (list, get by slug, categories)
├── heritage.mts         # Heritage sites data
├── itinerary.mts        # AI itinerary generation
├── matches.mts          # Profile-based attraction matching
├── onward-ticket.mts    # Onward ticket booking + PDF
├── packing.mts          # AI packing list generator
├── safety.mts           # Safety information by region
├── usage.mts            # AI usage tracking
├── weather.mts          # Weather forecasts
├── newsletter.mts       # Email newsletter signup
├── sitemap.mts          # Dynamic XML sitemap (includes guide pages)
├── google-places.mts    # Google Places API integration
├── enrich-place.mts     # AI place enrichment pipeline
├── ingest-places.mts    # Bulk place ingestion
├── unsplash-track.mts   # Unsplash image tracking
├── subscription.mts     # Stripe subscription management
├── webhook-stripe.mts   # Stripe webhook handler
├── __tests__/           # Function unit tests (Vitest)
└── lib/
    ├── auth.mts         # Who is calling: ONLY a verified Neon Auth JWT (Authorization: Bearer; public JWKS + issuer in code). A bare x-user-id header is ignored (T-0555, Nov 12 2026; before that anyone could act as any user id)
    ├── db.mts           # Neon database wrapper
    ├── matching.mts     # Backend matching logic
    ├── responses.mts    # HTTP response helpers
    ├── security.mts     # Security utilities
    └── usage.mts        # Usage tracking utilities

scripts/
├── fetch-routes.ts          # Fetch dynamic routes from Neon DB for SSG
└── prefetch-ssg-data.ts     # Pre-fetch all content data for SSG rendering

db/
├── migrations/          # SQL migrations (001-016)
│   ├── 001_attractions.sql
│   ├── 002_places_expansion.sql
│   ├── 003_add_cost_tier.sql
│   ├── 003_pro_features.sql
│   ├── 004_safety_features.sql
│   ├── 005_heritage_features.sql
│   ├── 006_ai_cache.sql
│   ├── 007_ai_usage_tracking.sql
│   ├── 008_ai_usage_fk.sql
│   ├── 009_festivals.sql
│   ├── 010_more_festivals.sql
│   ├── 011_travel_guides.sql
│   ├── 011_unesco_heritage_sites.sql
│   ├── 011_fix_province_and_categories.sql
│   ├── 012_onward_bookings.sql
│   ├── 013_onward_bookings_pro.sql
│   ├── 014_new_guides.sql
│   ├── 015_neighborhood_guides.sql
│   └── 016_more_attractions.sql
└── seed/
    ├── attractions_seed.sql
    ├── heritage_seed.sql
    ├── places_seed.sql
    └── guides_seed.sql   # 8 travel guides (81KB)
```

## Data Model

**Core tables**: `user_profiles` → `attractions` → `attraction_tips` / `attraction_secrets` / `attraction_recommendations`

- **user_profiles**: user_id, prefs (JSONB), is_pro, stripe_customer_id
- **attractions**: slug, name, category, location, province, categories (JSONB), is_hidden_gem, is_pro_only, cost_tier
- **attraction_tips**: timing, transport, money-saving, crowd avoidance, photography, prep
- **attraction_secrets**: hidden spots, local food, experiences, insider tips (Pro-only)
- **attraction_recommendations**: restaurants, cafes, hotels, activities with Google Maps URLs

**Extended tables**:
- **heritage_sites**: Heritage and cultural sites with historical data
- **festivals**: Thai festivals with dates, locations, descriptions
- **travel_guides**: Blog/editorial content with markdown, categories, tags, reading time
- **places**: Expanded place data from Google Places integration
- **ai_cache**: Cached AI responses for performance
- **ai_usage**: Per-user AI usage tracking and limits
- **onward_bookings**: Onward ticket bookings with PDF generation
- **safety_***: Safety information tables by region

**Note**: Migrations 003 and 011 each have numbering conflicts (multiple files). All have been applied.

## SSG (Static Site Generation)

The app uses `vite-ssg` for pre-rendering. At build time:

1. `scripts/prefetch-ssg-data.ts` fetches all content from Neon DB → `.ssg-data/` JSON files
2. Views use `onServerPrefetch()` to call composables that read from `.ssg-data/` during SSR
3. On the client, `onMounted()` guards skip re-fetching if SSG already populated the data
4. Composables check `import.meta.env.SSR` and read from `src/lib/ssg-data.ts` helpers during SSG

**SSG-aware composables**: `useFestivals`, `useGuides`, `countryStore.fetchAttractions/fetchAttractionBySlug`

**SSG-aware views**: AttractionsView, AttractionDetailView, FestivalsView, FestivalDetailView, GuidesView, GuideDetailView, HeritageView, HeritageDetailView

**/attractions prerenders only the API's first page** (since 2026-11-10, T-0178): `scripts/prefetch-ssg-data.ts` also writes `attractions-first-page.json` with the same query as `GET /api/attractions` without filters (50 rows, province-then-name, plus the total). Prerendering all ~1,100 cards made a 4.5 MB page that phones spent ~9 s of main-thread work on, while the browser only ever shows these 50. All attraction detail pages are still prerendered and in the sitemap. If you change the API's default order or page size, change the prefetch query too, or the list will reshuffle after load.

**Unknown URLs are a real 404** (since 2026-11-21, T-0636): `netlify.toml` has no `/*` catch-all any more. Prerendered pages are files; only the app routes that are *not* prerendered (`/dashboard`, `/profile`, `/saved`, `/alerts`, `/smart-match`, `/auth/*`) have a fallback rule to `index.html`. Everything else gets `dist/404.html` (vite-ssg renders the router's catch-all for `/404`; no canonical, noindex) with status 404. Rules that follow: (1) a new route that isn't prerendered needs its own netlify.toml line; (2) a place/guide/festival that is in the DB but not in the last build answers 404 until the next build (push to main runs the Action), so rebuild after content changes; (3) the sitemap query (`netlify/functions/sitemap.mts`) must keep listing only what `scripts/prefetch-ssg-data.ts` prerenders, or sitemap URLs 404 (checked Nov 21: all 914 sitemap URLs have a built file).

### Hydration (since 2026-11-10, T-0170)
vite-ssg's default is to throw the prerendered HTML away and render again in the browser (page drawn twice, hero animation replays, phone LCP ~2 s later). `src/main.ts` `shouldHydrate()` turns hydration on only when it's safe:
- the page was prerendered for this exact path (`onPageRendered` in `vite.config.ts` stamps `data-ssg-route` on `#app`; Netlify's SPA fallback serves the home HTML for `/dashboard`, `/profile`, ...),
- the route isn't /guides (its list still loads in the browser first) or `/visa-countdown` (today's date in the form). Detail pages (guide, attraction, festival, heritage) and the /attractions, /festivals, /heritage lists hydrate: their prerender stores the data it rendered with `useSSGState().put()` (vite-ssg serialises it into the page as `window.__INITIAL_STATE__`), and the browser starts from `take()` instead of fetching first, then refreshes quietly in onMounted (the guide request also counts views). Before 2026-11-10 the content vanished for ~2 s on phones while it re-fetched. A new SSG-aware view should follow the same pattern (`src/lib/ssg-state.ts`),
- the browser has no `user-profile`, `visa-checklist` or `happyroam_visa_countdown` in localStorage (those change the first render).
Rules that keep it working: `ssgOptions.formatting` must stay `'none'` (minify strips Vue's comment markers → every page mismatches); use `<BodyTeleport>` (`src/components/common/BodyTeleport.vue`), never a bare `<Teleport to="body">` (vite-ssg doesn't write teleported HTML, and hydrating one wipes the whole app); don't read localStorage/dates/random ids in a component's first render on a hydrated page (do it in `onMounted`, or add the key to `PERSONAL_STORAGE_KEYS`). To check: build, serve `dist`, and compare the prerendered `h1` node with the one after load (same node = hydrated); a production build logs "Hydration completed but contains mismatches." on any mismatch.

## Festival dates (since 2026-11-20, T-0636)

`thai_festivals` only has `date_2025` / `date_2026` columns. Dates for later years (and corrections) live in code: `FESTIVAL_DATE_OVERRIDES` in `src/data/festivalDates.ts`, keyed by slug and year; a code date wins over the column for the same year (Loy Krathong 2026 is corrected there: 24 Nov, the DB says 25). Everything that needs "the next date" (festivals API, SSG prefetch, banners, heritage pages) uses `nextFestivalOccurrence()` from that file, never `year === 2025 ? date2025 : date2026` (that emptied every upcoming list from 1 Jan 2027).
- Add a year's date only from an official source (Bank of Thailand/cabinet holiday list, TAT, the organiser) and note the source in a comment. Lunar and organiser-set festivals without one show "2027: not announced yet (usually <month>)". As of Nov 20 2026 still missing for 2027: Loy Krathong, Yi Peng, Ok Phansa and the festivals tied to it, the vegetarian festivals, and all organiser-set events.
- Dates travel as `YYYY-MM-DDT00:00:00.000Z` (a calendar day at UTC midnight) and are formatted with `timeZone: 'UTC'`. The Neon driver returns a DATE as local midnight, so `toYmd()` reads it with local getters; never `toISOString()` a raw DB date (wrong day on any server east of UTC).
- Code imports the module as `festivalDates.ts` with the extension: `vue-tsc -b` emits a `festivalDates.js` next to it (tsconfig.node.json includes it for the prefetch script; gitignored), and Vite would otherwise prefer the `.js`.

## Duplicate pages (since 2026-11-20, T-0636)

The DB holds ~30 places/festivals twice (e.g. `phuket` + `phuket-attraction`, an `/attractions/` row next to the curated `/heritage/` page, `bun-bang-fai` + `rocket-festival`). `src/data/duplicatePages.ts` maps each copy to its main page: `usePageHead` (src/utils/seo.ts) writes the main page as canonical/og:url, and `sitemap.mts` leaves the copy out. Rows are untouched (deleting copies is Marc's data call). A new duplicate: add it there (heritage page > human-verified > manual > Google Places > AI-written); the test fails on chains or bad paths. The sitemap's heritage query must keep the same "AI hidden gem not fact-checked" hold as the prefetch, or it lists pages that aren't pre-built.

## Key Patterns

**Composables**: Logic separation - useApi for HTTP, useAI for AI calls with caching, useMatcher for weighted scoring (interests 3x, styles 2.5x, budget 2x)

**Stores**: Pinia with computed getters, localStorage persistence, API fallbacks

**AI Integration**: Claude Sonnet 4, system prompt with visa info, user profile context, conversation history (last 10 messages)

**Matching Algorithm**: Client-side weighted scoring against attraction categories, real-time sorting by match percentage

**API Routing**: `/api/*` redirects to `/.netlify/functions/:splat` via netlify.toml

**Affiliate System**: Klook, Agoda, 12go, GetYourGuide, SafetyWing affiliate links with tracking

**SEO**: JSON-LD schemas (checked Nov 23 2026, all 946 prerendered pages parse): Organization (index.html, every page), WebSite (home only, gives Google the site name), BreadcrumbList, Article (guides), Event (festivals), TouristAttraction (attractions), LandmarksOrHistoricalBuildings (heritage), FAQPage (/ai-trip-planner-app-thailand); HowTo helper exists but is unused. BreadcrumbNav on all hierarchical pages, dynamic sitemap with guide pages, og:image (PNG only — SVG not supported by social crawlers)

**Content System**: Travel guides with markdown rendering, table of contents extraction, related guides cross-linking on guide/attraction/festival detail pages

## Path Aliases

```typescript
@ → src/
@components → src/components/
@composables → src/composables/
@stores → src/stores/
@views → src/views/
@types → src/types/
```

## Environment Variables

```bash
# Database
DATABASE_URL              # Neon PostgreSQL connection string

# Auth
VITE_NEON_AUTH_URL        # Neon Auth endpoint (since T-0493, Nov 12 2026, the browser no longer calls it directly: src/lib/auth.ts uses <origin>/neon-auth, a proxy rewrite in netlify.toml, so the session cookie is first-party; direct calls made it a cross-site cookie that Safari before 26.2 drops. Test account claude-test-t0493@dizid.com)

# Stripe
VITE_STRIPE_PUBLISHABLE_KEY # Stripe publishable key (frontend)
STRIPE_SECRET_KEY         # Stripe API key
STRIPE_WEBHOOK_SECRET     # Stripe webhook signing secret
STRIPE_PRO_PRICE_ID       # Stripe Pro subscription price
STRIPE_WEBHOOK_SECRET_NEW # Optional second webhook endpoint (STRIPE_WEBHOOK_SECRET_DIZID: older name, still accepted)

# AI
ANTHROPIC_API_KEY         # Claude API key
APP_SHARED_SECRET         # Speed bump on AI endpoints for signed-out callers (signed-in users skip it)
VITE_APP_SHARED_SECRET    # Client copy; not passed to the GitHub Action build, so live sends none

# Data providers (server side, optional per feature)
DUFFEL_API_TOKEN          # Onward tickets
GOOGLE_PLACES_API_KEY     # Places search
UNSPLASH_ACCESS_KEY       # Photo download tracking
WEATHERAPI_KEY            # Weather
KIWI_API_KEY              # Flight prices
ADMIN_API_KEY             # Admin-only endpoints (closed when unset)

# Optional overrides / local only
NEON_AUTH_ISSUER          # Default: Neon Auth origin
NEON_AUTH_JWKS_URL        # Default: Neon Auth JWKS
ALLOW_UNVERIFIED_USER_ID  # Unit tests only, never on Netlify
API_URL                   # scripts/ only

# Affiliate Partners
VITE_KLOOK_AFFILIATE_ID           # Klook tours/activities
VITE_AGODA_AFFILIATE_ID           # Agoda hotel bookings
VITE_12GO_AFFILIATE_ID            # 12go transport bookings
VITE_GETYOURGUIDE_AFFILIATE_ID    # GetYourGuide tours
VITE_SAFETYWING_AFFILIATE_ID      # SafetyWing travel insurance
VITE_VIATOR_AFFILIATE_ID          # Viator (plain value in deploy.yml)
VITE_NORDVPN_AFFILIATE_ID         # NordVPN (plain value in deploy.yml)

# The live build runs in GitHub Actions: a VITE_* name (and DATABASE_URL, used by the
# prerender) only reaches it if listed in .github/workflows/deploy.yml.

# System
URL                       # Set by Netlify (primary domain); Stripe return links use lib/site.mts instead (T-1285)
```

## Preferences

- Act like a senior developer
- Write complete, working code - no mocks, stubs, or TODOs
- Use clear comments only when logic isn't self-evident
- Keep existing working code intact when adding features
- Prefer editing existing files over creating new ones
- Use parameterized SQL queries (tagged template syntax) for all database operations
- Follow existing Thai-inspired theming (gold, royal blue, teal, coral palette)
- Use the Neon and Stripe MCP servers for database/payment operations

## Deployment

- **Netlify site**: `travel303` / `happyroam.dizid.com`
- **Canonical host** `https://happyroam.dizid.com` (Marc, 31 Dec 2026, T-1086). `happyroam.travel` is not renewed (expires 15 Jan 2027); `netlify.toml` 301s every page on happyroam.travel (+www) and travel303.netlify.app to the same path on happyroam.dizid.com, except `/api/*` and `/neon-auth/*`, which answer on every host (Stripe doesn't follow redirects). Keep those host rules below the /api rules. Stripe live webhook: `https://happyroam.dizid.com/api/webhook/stripe` (secret `STRIPE_WEBHOOK_SECRET`). ICS calendar UIDs stay `@happyroam.travel` on purpose (ids, not links: changing them doubles imported events).
- **Netlify site ID**: `147e20e5-e01a-46aa-9846-41ab51af4de2`
- **GitHub repo**: `dizid/travel101`
- **Neon project**: `hidden-darkness-69201067` (eu-west-2), database: `neondb`
- **Deploy**: push to `main` with `[skip netlify]`; the GitHub Action "Build & Deploy" (`.github/workflows/deploy.yml`, Node 20) builds and deploys. `netlify.toml`'s build command is only an `echo`, so never rely on a Netlify cloud build. Manual: `npm run build && netlify deploy --dir=dist --functions=netlify/functions` (add `--prod` to publish); never drag-and-drop (no functions get deployed)
