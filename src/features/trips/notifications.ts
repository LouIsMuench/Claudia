import { TRIP } from '../../engine/weights'
import { addDays } from '../../lib/format'
import type { ScheduledReminder } from '../../platform'
import type { Trip } from '../../types/domain'

/** Local time of both trip reminders: evening, when there is time to wash or pack. */
const HOUR = '18:00'

/** Android notifications for the same reminders as the cards on "Heute" (Phase 7.12); past and finished ones are left out. */
export function tripNotifications(trips: Pick<Trip, 'id' | 'start' | 'place' | 'doneReminders'>[], now: number): ScheduledReminder[] {
  return trips.flatMap((t, i) =>
    (
      [
        ['wash', addDays(t.start, -TRIP.washReminderDaysBefore), `In einer Woche geht's nach ${t.place.name}`, 'Denk dran, deine Reiseteile noch zu waschen.'],
        ['pack', addDays(t.start, -1), `Morgen geht's los nach ${t.place.name}!`, 'Deine Packliste wartet auf dich.'],
      ] as const
    ).flatMap(([kind, day, title, body], k) => {
      const at = new Date(`${day}T${HOUR}`)
      return at.getTime() > now && !t.doneReminders.includes(kind) ? [{ id: i * 2 + k + 1, at, title, body, extra: { tripId: t.id, kind } }] : []
    }),
  )
}
