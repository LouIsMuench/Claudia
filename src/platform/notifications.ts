import type { Notifications } from './types'

/** Web/PWA: it cannot schedule notifications; the cards on "Heute" are the reminders. */
export const notifications: Notifications = {
  status: async () => 'unsupported',
  request: async () => false,
  reschedule: async () => undefined,
  onOpen: () => () => undefined,
}
