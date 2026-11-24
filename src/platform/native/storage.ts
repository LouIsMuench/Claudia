import type { PersistentStorage } from '../types'

/** APK: the WebView data lives in the app's private storage; Android never evicts it (only uninstall deletes it). */
export const nativePersistentStorage: PersistentStorage = {
  request: async () => 'persisted',
  status: async () => 'persisted',
}
