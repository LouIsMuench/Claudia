// Device access behind interfaces. Features use these only; a later native build
// (e.g. Capacitor with Android Keystore) swaps the implementation, not the callers.

export interface PhotoSource {
  /** Opens camera or gallery. Resolves with [] if the user cancels. */
  pick(options: { camera: boolean; multiple: boolean }): Promise<File[]>
}

export interface SecretStore {
  get(name: string): Promise<string | undefined>
  set(name: string, value: string): Promise<void>
  remove(name: string): Promise<void>
}

export type PersistStatus = 'persisted' | 'not-persisted' | 'unsupported'

export interface PersistentStorage {
  /** Asks the browser to keep our data; returns the resulting status. */
  request(): Promise<PersistStatus>
  status(): Promise<PersistStatus>
}

export interface LocationSource {
  /** Current position; rejects with a German, user-facing message (denied, unavailable, insecure page). */
  current(): Promise<{ lat: number; lon: number }>
}

export interface FileSaver {
  /** Hands a file to the user: download in the browser, share sheet in the APK. */
  save(name: string, blob: Blob): Promise<'downloaded' | 'shared' | 'canceled'>
}

export interface BackButton {
  /** Android hardware back. `canGoBack` is false on the first history entry. Returns unsubscribe. */
  subscribe(handler: (canGoBack: boolean) => void): () => void
  /** Leaves the app (only from the back handler). */
  exit(): void
}

export interface ScheduledReminder {
  /** small positive integer, unique within one reschedule */
  id: number
  at: Date
  title: string
  body: string
  extra: { tripId: string; kind: 'wash' | 'pack' }
}

export interface Notifications {
  /** whether reminders can be shown, or the system would still ask ('prompt'); web: 'unsupported' */
  status(): Promise<'granted' | 'prompt' | 'denied' | 'unsupported'>
  /** shows the system question; true if she allows it */
  request(): Promise<boolean>
  /** replaces every scheduled reminder with this list (only when granted) */
  reschedule(reminders: ScheduledReminder[]): Promise<void>
  /** a tapped reminder; returns unsubscribe */
  onOpen(handler: (extra: ScheduledReminder['extra']) => void): () => void
}
