/** The public address of the site (same host as sitemap.mts and src/utils/seo.ts). */
export const SITE_URL = 'https://happyroam.dizid.com'

/**
 * Base for the links Stripe sends people back to (checkout and billing page).
 *
 * Not simply Netlify's URL variable: that is the site's primary domain in the Netlify
 * dashboard, which still was happyroam.travel after the move (T-1285). That domain
 * expires 15 Jan 2027, and a buyer returning from Stripe would land on a dead page.
 * Only local development keeps its own address.
 */
export function getBaseUrl(): string {
  const url = Netlify.env.get('URL')
  if (!url) return 'http://localhost:8888'
  return /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url) ? url : SITE_URL
}
