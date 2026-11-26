import { LocalNotifications } from '@capacitor/local-notifications'
import type { Notifications, ScheduledReminder } from '../types'

const isExtra = (v: unknown): v is ScheduledReminder['extra'] =>
  typeof v === 'object' && v !== null && typeof (v as { tripId?: unknown }).tripId === 'string' && ['wash', 'pack'].includes((v as { kind?: unknown }).kind as string)

/** APK: Android notifications via @capacitor/local-notifications, inexact (no "Alarms & reminders" permission needed). */
export const nativeNotifications: Notifications = {
  async status() {
    const { display } = await LocalNotifications.checkPermissions()
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt'
  },
  request: async () => (await LocalNotifications.requestPermissions()).display === 'granted',
  async reschedule(reminders) {
    const { notifications: pending } = await LocalNotifications.getPending()
    if (pending.length) await LocalNotifications.cancel({ notifications: pending.map((n) => ({ id: n.id })) })
    if (!reminders.length) return
    await LocalNotifications.schedule({
      notifications: reminders.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        extra: r.extra,
        // a reminder a few minutes late is fine; exact alarms would open a system settings screen
        isExactNotification: false,
        schedule: { at: r.at, allowWhileIdle: true },
      })),
    })
  },
  onOpen(handler) {
    const sub = LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
      if (isExtra(notification.extra)) handler(notification.extra)
    })
    return () => void sub.then((s) => s.remove())
  },
}
