import type { CapacitorConfig } from '@capacitor/cli'

// appId must never change: updates, data and permissions are bound to it (SPEC 0).
const config: CapacitorConfig = {
  appId: 'app.claudia',
  appName: 'Claudia',
  webDir: 'dist',
}

export default config
