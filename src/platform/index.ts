import { Capacitor } from '@capacitor/core'
import { backButton as webBackButton } from './back'
import { fileSaver as webFileSaver } from './files'
import { nativeBackButton } from './native/back'
import { nativeFileSaver } from './native/files'
import { nativeNotifications } from './native/notifications'
import { notifications as webNotifications } from './notifications'
import { nativeSecretStore } from './native/secrets'
import { nativePersistentStorage } from './native/storage'
import { secretStore as webSecretStore } from './secrets'
import { persistentStorage as webPersistentStorage } from './storage'

export * from './types'
// Photos and location use the web APIs in the APK too: the WebView opens the camera app and asks for the location itself.
export { photoSource } from './photos'
export { locationSource } from './location'
// The WebView vibrates too once VIBRATE is in the manifest.
export { tick } from './haptics'

// The one switch between the APK (Capacitor WebView) and the web/PWA version.
const native = Capacitor.isNativePlatform()

export const secretStore = native ? nativeSecretStore : webSecretStore
export const persistentStorage = native ? nativePersistentStorage : webPersistentStorage
export const fileSaver = native ? nativeFileSaver : webFileSaver
export const backButton = native ? nativeBackButton : webBackButton
export const notifications = native ? nativeNotifications : webNotifications
