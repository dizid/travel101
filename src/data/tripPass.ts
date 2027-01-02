/**
 * Thailand Trip Pass: PREVIEW ONLY (T-1230, inventor-06-happyroam-one-off-trip-pass-and-offline-pack.md).
 *
 * Everything here is off unless the site is built with VITE_TRIP_PASS_PREVIEW=true. The live
 * build (GitHub Action) doesn't set it, so visitors never see the offer, the preview page is a
 * 404 and the normal Pro checkout is unchanged.
 *
 * needs Marc: the price, the offer itself and the offline pack as a paid feature. There is no
 * Stripe product, price or checkout for the pass; buying is switched off in a preview build.
 */
export const TRIP_PASS_PREVIEW = import.meta.env.VITE_TRIP_PASS_PREVIEW === 'true'

export const TRIP_PASS_PREVIEW_PATH = '/preview/trip-pass'

export interface PassOffer {
  id: 'trip-pass' | 'pro-monthly'
  name: string
  price: string
  period: string
  terms: string
  audience: string
  needsMarc: boolean // new price or paid offer that Marc has not approved yet
}

// The first offer is the one selected when the upgrade window opens
export const PASS_OFFERS: PassOffer[] = [
  {
    id: 'trip-pass',
    name: 'Thailand Trip Pass',
    price: '$12.90', // needs Marc: suggested price (the proposal also names $9.90)
    period: 'once',
    terms: 'Pay once for 90 days of Pro. No subscription, no auto-renewal.',
    audience: 'For holidays and trips of up to 90 days',
    needsMarc: true,
  },
  {
    id: 'pro-monthly',
    name: 'Pro monthly',
    price: '$10', // today's live price, unchanged
    period: 'per month',
    terms: '7-day free trial, then $10 per month. Cancel anytime.',
    audience: 'For expats, digital nomads and long stays',
    needsMarc: false,
  },
]
