import { TRIP } from '../../engine/weights'
import { addDays } from '../../lib/format'
import type { Trip } from '../../types/domain'

/** Cards on "Heute" (Phase 7.11): wash from TRIP.washReminderDaysBefore days before, "Morgen geht's los" the day before. */
export function dueReminders(trips: Pick<Trip, 'id' | 'start' | 'doneReminders'>[], today: string): { tripId: string; kind: 'wash' | 'pack' }[] {
  return trips.flatMap((t) => {
    const dayBefore = addDays(t.start, -1)
    const kind = today === dayBefore ? 'pack' : addDays(t.start, -TRIP.washReminderDaysBefore) <= today && today < dayBefore ? 'wash' : undefined
    return kind && !t.doneReminders.includes(kind) ? [{ tripId: t.id, kind }] : []
  })
}
