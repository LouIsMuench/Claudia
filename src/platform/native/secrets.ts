import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import type { SecretStore } from '../types'

/** APK: values encrypted with a key in the Android Keystore, stored outside IndexedDB (never in a backup). */
export const nativeSecretStore: SecretStore = {
  get: async (name) => (await SecureStorage.getItem(name)) ?? undefined,
  set: (name, value) => SecureStorage.setItem(name, value),
  remove: (name) => SecureStorage.removeItem(name),
}
