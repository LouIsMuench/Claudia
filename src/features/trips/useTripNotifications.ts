import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { db } from '../../db/db'
import { localDay } from '../../lib/format'
import { notifications } from '../../platform'
import { tripNotifications } from './notifications'

const clock = () => Date.now()

/** Phase 7.12: on app start and on every trip change the reminders are planned anew; a tapped one opens the trip. */
export function useTripNotifications() {
  const navigate = useNavigate()
  const trips = useLiveQuery(() => db.trips.where('end').aboveOrEqual(localDay(clock())).toArray())

  useEffect(() => {
    if (!trips) return
    void notifications
      .status()
      .then((s) => (s === 'granted' ? notifications.reschedule(tripNotifications(trips, clock())) : undefined))
      .catch(() => undefined) // the cards on "Heute" stay as the reminder
  }, [trips])

  useEffect(
    () => notifications.onOpen(({ tripId, kind }) => void navigate(kind === 'pack' ? `/kalender/reise/${tripId}/packliste` : `/kalender/reise/${tripId}`)),
    [navigate],
  )
}
