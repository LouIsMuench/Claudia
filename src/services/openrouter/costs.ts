import type { ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'

export interface MonthCost {
  /** local 'YYYY-MM' */
  month: string
  usd: number
}

export const monthKey = (now: number) => {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Adds to the running total of the current month; a new month starts at 0. */
export async function addCost(db: ClaudiaDB, usd: number, now: number) {
  const month = monthKey(now)
  await db.transaction('rw', db.settings, async () => {
    const prev = await settingsRepo(db).get<MonthCost>('costs')
    await settingsRepo(db).set('costs', { month, usd: (prev?.month === month ? prev.usd : 0) + usd } satisfies MonthCost)
  })
}
