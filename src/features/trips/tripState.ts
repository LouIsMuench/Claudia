import type { ClaudiaDB } from '../../db/db'

/** Trips and plans for the reservation rules (engine/reserve.ts). */
export async function tripState(db: ClaudiaDB) {
  const [trips, plans] = await Promise.all([db.trips.toArray(), db.plans.toArray()])
  return { trips, plans }
}
