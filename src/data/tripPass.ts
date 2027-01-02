/**
 * The two ways to buy Pro (T-1230, T-1540). The prices shown here must match the Stripe
 * prices behind STRIPE_TRIP_PASS_PRICE_ID and STRIPE_PRO_PRICE_ID: Stripe charges those.
 */
export interface ProOffer {
  id: 'trip-pass' | 'pro-monthly'
  name: string
  price: string
  period: string
  terms: string
  audience: string
  button: string
}

// The first offer is the one selected when the upgrade window opens
export const PRO_OFFERS: ProOffer[] = [
  {
    id: 'trip-pass',
    name: 'Thailand Trip Pass',
    price: '$12.90',
    period: 'once',
    terms: 'Pay once for 90 days of Pro. No subscription, no auto-renewal.',
    audience: 'For holidays and trips of up to 90 days',
    button: 'Get the Trip Pass',
  },
  {
    id: 'pro-monthly',
    name: 'Pro monthly',
    price: '$10',
    period: 'per month',
    terms: '7-day free trial for new members, then $10 per month. Cancel anytime.',
    audience: 'For expats, digital nomads and long stays',
    button: 'Start with Pro monthly',
  },
]
