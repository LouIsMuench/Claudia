import { App } from '@capacitor/app'
import type { BackButton } from '../types'

export const nativeBackButton: BackButton = {
  subscribe(handler) {
    const sub = App.addListener('backButton', ({ canGoBack }) => handler(canGoBack))
    return () => void sub.then((s) => s.remove())
  },
  exit: () => void App.exitApp(),
}
