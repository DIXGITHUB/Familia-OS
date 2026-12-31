import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'cl.familyapp.app',
  appName: 'FamilyAPP',
  webDir: 'dist',
  backgroundColor: '#f4fbf6',
  android: { allowMixedContent: false },
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_dante', iconColor: '#22c55e' } },
}

export default config
