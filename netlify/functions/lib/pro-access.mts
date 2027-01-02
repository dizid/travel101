import type { getDb } from './db.mts'

/**
 * Who has Pro (T-1540): a running monthly subscription (is_pro, set by the Stripe webhook)
 * OR a one-off Trip Pass that has not ended (trip_pass_until). The pass ends by itself when
 * the date passes; no job has to switch it off, and it never touches is_pro.
 * Use this everywhere instead of reading is_pro directly.
 */
export interface ProColumns {
  is_pro?: boolean | null
  trip_pass_until?: Date | string | null
}

/** The end of a Trip Pass that is still running, otherwise null. */
export function activeTripPassEnd(row: ProColumns | undefined): Date | null {
  if (!row?.trip_pass_until) return null
  const end = new Date(row.trip_pass_until)
  return end.getTime() > Date.now() ? end : null
}

export function rowHasPro(row: ProColumns | undefined): boolean {
  return row?.is_pro === true || activeTripPassEnd(row) !== null
}

export async function hasProAccess(db: ReturnType<typeof getDb>, userId: string): Promise<boolean> {
  const rows = await db`SELECT is_pro, trip_pass_until FROM user_profiles WHERE user_id = ${userId}`
  return rowHasPro(rows[0])
}
