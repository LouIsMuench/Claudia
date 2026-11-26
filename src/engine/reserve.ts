import { addDays } from '../lib/format'
import type { Id, Item, OutfitItems, Plan, Trip } from '../types/domain'
import { TRIP } from './weights'

type TripDates = Pick<Trip, 'id' | 'start' | 'end'>
type TripPlan = Pick<Plan, 'tripId' | 'items'>

export const outfitItemIds = (o: OutfitItems): Id[] => Object.values(o).flat().filter((id): id is Id => typeof id === 'string')

const tripPieces = (tripIds: Set<Id>, plans: TripPlan[]) => new Set(plans.filter((p) => p.tripId && tripIds.has(p.tripId)).flatMap((p) => outfitItemIds(p.items)))

/** Pieces of every trip from TRIP.reserveDaysBefore days before departure to its last day (`today` is a local day). */
export function reservedItemIds(trips: TripDates[], plans: TripPlan[], today: string): Set<Id> {
  const active = trips.filter((t) => addDays(t.start, -TRIP.reserveDaysBefore) <= today && today <= t.end)
  return tripPieces(new Set(active.map((t) => t.id)), plans)
}

/** What everyday suggestions may use: on a trip only its pieces, shortly before a trip everything but them. */
export function everydayItems(items: Item[], trips: TripDates[], plans: TripPlan[], today: string): Item[] {
  const onTrip = trips.filter((t) => t.start <= today && today <= t.end)
  const packed = tripPieces(new Set(onTrip.map((t) => t.id)), plans)
  if (packed.size) return items.filter((i) => packed.has(i.id))
  const reserved = reservedItemIds(trips, plans, today)
  return reserved.size ? items.filter((i) => !reserved.has(i.id)) : items
}
