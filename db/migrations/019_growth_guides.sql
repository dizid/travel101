-- Migration 019: three growth-pack guides (drafted 2026-12-30, drop-in, NOT applied)
-- Thailand trip planner apps compared, a visa/TDAC planning checklist, and HappyRoam Free vs Pro.
-- The guide renderer (src/utils/markdown.ts) has no tables, so the comparison table is a list.
-- Author is "HappyRoam", as in migration 018.
-- Marc approved publishing on 2026-12-30 18:59 (T-1064); applied to the live DB once, insert-only.
-- T-1064 fact fixes vs the app: 90-day tracker, safety, medical and cost calculator are Pro-only
-- (lock screen for free users); 28 live guides, not 46; Wanderlog's Pro price not shown on its own site.

-- ============================================================
-- 1. THAILAND TRIP PLANNER APPS COMPARED
-- ============================================================
INSERT INTO travel_guides (slug, title, subtitle, content, excerpt, category, province, image_url, image_alt, reading_time_min, tags, author) VALUES (
  'thailand-trip-planner-apps-compared',
  'Thailand trip planner apps compared',
  'How HappyRoam, Wanderlog, TripIt, Mindtrip and Baht & Beyond compare for a Thailand trip',
  E'*Prices and features checked 30 December 2026.*

Planning Thailand usually means a dozen tabs: visa rules, the arrival card, where to go, what it costs, and how to get around. Here is how a few popular planners compare, with prices from each company''s own site (checked 30 December 2026).

- **HappyRoam.** Price: Most features free; Pro $10/month after a 7-day free trial. Thailand visa & entry help: Visa wizard, TDAC guide and visa countdown (free); 90-day reporting tracker (Pro). Thailand places & guides: 400+ places, 50+ festivals, 8 UNESCO sites, 30+ guides. AI itinerary: Pro: multi-day plans with budget, ICS & PDF export.
- **Wanderlog.** Price: Free; paid Pro plan. Thailand visa & entry help: Not Thailand-specific. Thailand places & guides: General guides. AI itinerary: Unlimited AI assistance on Pro.
- **TripIt.** Price: Free; TripIt Pro $49/year. Thailand visa & entry help: No. Thailand places & guides: No. AI itinerary: No, it organizes bookings you already made.
- **Mindtrip.** Price: Free for travellers. Thailand visa & entry help: Not Thailand-specific. Thailand places & guides: General. AI itinerary: AI trip planning.
- **Baht & Beyond.** Price: Free. Thailand visa & entry help: Thailand news and guides. Thailand places & guides: Thailand guides. AI itinerary: Not stated.

Prices change; check each site before you decide.

## Where HappyRoam fits

HappyRoam is only about Thailand. It puts visa and arrival-card help, places, festivals, emergency contacts and a 211-phrase Thai phrasebook in one app, and most of it is free. Free accounts can use each AI tool once a day.

Pro adds the AI Itinerary Planner for multi-day plans with a budget, AI packing lists, unlimited AI usage, saved Smart Match favorites, a Travel Alerts dashboard, province safety ratings, a hospital and clinic directory and a cost-of-living calculator. Pro starts with a 7-day free trial, then $10 a month, and you can cancel anytime.

## When another app is the better choice

If you mainly want to keep flight and hotel bookings in one list, TripIt does that well. If you plan road trips across many countries, Wanderlog is built for that.

**[Plan my trip](https://happyroam.travel/)**. Free to start.
',
  'Which trip planner fits a Thailand trip? Compare HappyRoam, Wanderlog, TripIt, Mindtrip and Baht & Beyond on Thailand visa help, itineraries and price.',
  'practical',
  NULL,
  NULL,
  NULL,
  4,
  ARRAY['planning', 'apps', 'comparison', 'itinerary'],
  'HappyRoam'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 2. THAILAND TRIP PLANNING CHECKLIST: VISA, TDAC AND ITINERARY
-- ============================================================
INSERT INTO travel_guides (slug, title, subtitle, content, excerpt, category, province, image_url, image_alt, reading_time_min, tags, author) VALUES (
  'thailand-visa-tdac-trip-planning-checklist',
  'Thailand trip planning checklist: visa, TDAC and itinerary',
  'A simple checklist before you book, and again a few days before you fly',
  E'*Checked 30 December 2026.*

Use this checklist before you book, and again a few days before you fly. Entry rules change, so always confirm details with official sources.

## 1. Check which visa rules apply to you
Your passport and length of stay decide what you need. HappyRoam''s visa wizard walks you through it in about 60 seconds, and the visa guide explains the options. Always verify with the official Thai embassy or immigration site.

## 2. Prepare the TDAC arrival card
Thailand uses a digital arrival card (TDAC). HappyRoam has a TDAC guide that explains what it is and when to fill it in.

## 3. Staying longer? Keep track of 90-day reporting
Long-stay visitors may need to report their address every 90 days. HappyRoam''s visa wizard explains 90-day reporting, and the free visa countdown helps you keep track of dates. Pro adds a 90-day tracker with your deadlines and immigration offices.

## 4. Plan your route
HappyRoam lists 400+ places, 50+ festivals and 8 UNESCO heritage sites, plus city and island guides. Smart Match suggests places that fit your travel style.

## 5. Estimate your budget
HappyRoam Pro has a cost-of-living calculator that compares monthly costs in 5 Thai cities.

## 6. Prepare for the unexpected
HappyRoam has free emergency contacts and a phrasebook with 211 essential Thai phrases. Pro adds a hospital and clinic directory and province safety ratings.

## Free or Pro?
Most of HappyRoam is free forever. Pro ($10/month after a 7-day free trial) adds the AI Itinerary Planner with multi-day plans and budget, AI packing lists, unlimited AI usage, safety ratings, the hospital directory and the cost calculator.

**[Check my visa](https://happyroam.travel/)**
',
  'A simple checklist for planning a Thailand trip: check your visa, prepare the TDAC arrival card, plan your route and budget. Most HappyRoam tools are free.',
  'practical',
  NULL,
  NULL,
  NULL,
  3,
  ARRAY['planning', 'visa', 'tdac', 'checklist'],
  'HappyRoam'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 3. HAPPYROAM FREE VS PRO
-- ============================================================
INSERT INTO travel_guides (slug, title, subtitle, content, excerpt, category, province, image_url, image_alt, reading_time_min, tags, author) VALUES (
  'happyroam-free-vs-pro',
  'HappyRoam Free vs Pro',
  'What is free forever, and what Pro adds for $10 a month after a 7-day free trial',
  E'*Checked 30 December 2026.*

Most of HappyRoam is free forever. Pro unlocks the AI tools and removes the daily limits.

## Free: $0 forever
- 400+ places, 50+ festivals, 8 UNESCO sites, 30+ guides
- Visa wizard, TDAC guide, visa countdown
- Smart Match: a preview of your top matches
- AI chat & tools: 1 use per day per feature
- 211-phrase phrasebook and emergency contacts

## Pro: 7-day free trial, then $10/month
Everything in Free, plus:
- AI Itinerary Planner: multi-day plans with budget, ICS & PDF export
- AI packing lists, aware of weather and activities
- Unlimited AI usage, no daily limits
- Smart Match favorites: save your top destinations
- Travel Alerts dashboard: visa, weather, safety
- 90-day reporting tracker
- Province safety ratings
- Hospital and clinic directory
- Cost-of-living calculator for 5 cities

Cancel anytime. No charge for 7 days.

## Who should upgrade?
Pro is for travellers who want a ready multi-day plan with a budget, or who use the AI tools more than once a day. If you only need visa information, places and guides, the free version is enough.

**[Start 7-Day Free Trial](https://happyroam.travel/)**
',
  'Most of HappyRoam is free. See what Pro adds: AI itineraries with budget, packing lists, unlimited AI usage and travel alerts. 7-day free trial.',
  'practical',
  NULL,
  NULL,
  NULL,
  2,
  ARRAY['happyroam', 'pro', 'planning'],
  'HappyRoam'
)
ON CONFLICT (slug) DO NOTHING;
