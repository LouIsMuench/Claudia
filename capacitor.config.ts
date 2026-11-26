import type { CapacitorConfig } from '@capacitor/cli'

// appId must never change: updates, data and permissions are bound to it (SPEC 0).
const config: CapacitorConfig = {
  appId: 'app.claudia',
  appName: 'Claudia',
  webDir: 'dist',
  plugins: {
    // the white hanger from the logo; Android tints it in the status bar
    LocalNotifications: { smallIcon: 'ic_claudia_logo_inner', iconColor: '#b84a6e' },
  },
}

export default config
