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
