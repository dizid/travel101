import type { Context, Config } from '@netlify/functions'
import { checkRateLimit, getClientIp } from './lib/rate-limit.mts'

// Unsplash photo ids are short: letters, digits, - and _. Anything else (a slash, dots, a ?)
// could point our key at another Unsplash address (T-1199).
const PHOTO_ID = /^[A-Za-z0-9_-]{1,40}$/

/**
 * Tracks Unsplash photo downloads for API compliance.
 * Unsplash requires triggering this endpoint when users view/use photos.
 */
export default async (req: Request, context: Context) => {
  const url = new URL(req.url)
  const photoId = url.searchParams.get('id')

  if (!photoId) {
    return new Response(JSON.stringify({ error: 'Missing photo id' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!PHOTO_ID.test(photoId)) {
    return new Response(JSON.stringify({ error: 'Invalid photo id' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Unsplash allows our key a limited number of calls per hour (per instance; see lib/rate-limit.mts)
  if (!checkRateLimit(`${getClientIp(req, context)}:unsplash-track`, 20, 60_000).allowed) {
    return new Response(JSON.stringify({ error: 'Too many requests, please slow down' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const accessKey = Netlify.env.get('UNSPLASH_ACCESS_KEY')
  if (!accessKey) {
    console.warn('UNSPLASH_ACCESS_KEY not configured')
    return new Response(JSON.stringify({ error: 'Unsplash not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    // Trigger Unsplash download tracking endpoint
    const response = await fetch(
      `https://api.unsplash.com/photos/${photoId}/download`,
      {
        headers: {
          Authorization: `Client-ID ${accessKey}`,
        },
      }
    )

    if (!response.ok) {
      console.error('Unsplash tracking failed:', response.status, await response.text())
      return new Response(JSON.stringify({ error: 'Tracking failed' }), {
        status: response.status,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Unsplash tracking error:', error)
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

