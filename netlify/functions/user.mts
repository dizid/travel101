import type { Context, Config } from '@netlify/functions'
import { getDb, type DbUserProfile } from './lib/db.mts'
import { requireAuth } from './lib/auth.mts'
import { rowHasPro } from './lib/pro-access.mts'

// Saved preferences are a few short choices (the longest stored one is under 300 characters)
const MAX_PREFS_CHARS = 5000

/** The preferences as JSON text, or null when they are not an object or far too big (T-1199). */
function prefsJson(prefs: unknown): string | null {
  if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) return null
  const text = JSON.stringify(prefs)
  return text.length <= MAX_PREFS_CHARS ? text : null
}

/** The profile as the app sees it: is_pro is also true while a Trip Pass runs (T-1540). */
const withProStatus = (row: Record<string, unknown>) => ({ ...row, is_pro: rowHasPro(row) })

const invalidPrefs = () =>
  new Response(JSON.stringify({ error: 'Invalid preferences' }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })

export default async (req: Request, context: Context) => {
  const db = await getDb()

  // Validate authentication and get user ID
  let userId: string
  try {
    userId = await requireAuth(req)
  } catch (response) {
    return response as Response
  }

  try {
    switch (req.method) {
      case 'GET': {
        const result = await db`
          SELECT * FROM user_profiles WHERE user_id = ${userId}
        `
        if (result.length === 0) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(withProStatus(result[0])), {
          headers: { 'Content-Type': 'application/json' },
        })
      }

      case 'POST': {
        const body = await req.json()
        const prefs = prefsJson(body?.prefs ?? {})
        if (prefs === null) return invalidPrefs()

        const result = await db`
          INSERT INTO user_profiles (user_id, prefs, is_pro)
          VALUES (${userId}, ${prefs}, false)
          ON CONFLICT (user_id) DO UPDATE SET
            prefs = EXCLUDED.prefs,
            updated_at = NOW()
          RETURNING *
        `
        return new Response(JSON.stringify(withProStatus(result[0])), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      case 'PUT': {
        const body = await req.json()
        const prefs = prefsJson(body?.prefs)
        if (prefs === null) return invalidPrefs()

        const result = await db`
          UPDATE user_profiles
          SET prefs = ${prefs}, updated_at = NOW()
          WHERE user_id = ${userId}
          RETURNING *
        `
        if (result.length === 0) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(withProStatus(result[0])), {
          headers: { 'Content-Type': 'application/json' },
        })
      }

      case 'DELETE': {
        // Deleting the row also deletes its ai_usage rows (foreign key, ON DELETE CASCADE) and
        // the link to the Stripe customer. So delete and sign in again gave a fresh daily AI
        // allowance and a fresh free trial, and left a paying member's subscription running
        // without a way to manage it (T-1199). The row goes when neither applies; otherwise
        // the personal details are cleared and only the counter and billing link stay.
        const deleted = await db`
          DELETE FROM user_profiles
          WHERE user_id = ${userId}
            AND stripe_customer_id IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM ai_usage WHERE ai_usage.user_id = ${userId} AND usage_date = CURRENT_DATE
            )
          RETURNING user_id
        `
        if (deleted.length === 0) {
          await db`
            UPDATE user_profiles
            SET prefs = '{}', current_visa_type = NULL, entry_date = NULL, visa_expiry_date = NULL,
                notification_preferences = NULL, updated_at = NOW()
            WHERE user_id = ${userId}
          `
        }
        return new Response(null, { status: 204 })
      }

      default:
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' },
        })
    }
  } catch (error) {
    console.error('User function error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

