import { createSecretStore } from '../services/crypto/secretStore'

/** PWA: AES-GCM in IndexedDB. A native build would use the Android Keystore here. */
export const secretStore = createSecretStore()
