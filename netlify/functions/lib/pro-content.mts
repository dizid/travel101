import type { getDb } from './db.mts'
import { optionalAuth } from './auth.mts'

/** True only for a verified signed-in caller whose profile is Pro. */
export async function callerIsPro(req: Request, db: ReturnType<typeof getDb>): Promise<boolean> {
  const userId = await optionalAuth(req)
  if (!userId) return false
  const rows = await db`SELECT is_pro FROM user_profiles WHERE user_id = ${userId}`
  return rows.length > 0 && rows[0].is_pro === true
}

/**
 * Takes the text out of Pro-only tips and secrets for everyone else (T-1199). The title and
 * the is_pro_only flag stay, so the page can show a locked card. Hiding it only in the page
 * is not enough: the text would still be in the API answer.
 */
export function redactProOnly<T extends { is_pro_only: boolean }>(items: T[], isPro: boolean): T[] {
  if (isPro) return items
  return items.map(item => {
    if (!item.is_pro_only) return item
    return { ...item, content: null, ...('location_hint' in item ? { location_hint: null } : {}) }
  })
}
