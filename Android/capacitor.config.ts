import type { CapacitorConfig } from '@capacitor/cli';

// The UI is bundled from ../public into the APK, so the app works fully offline.
const config: CapacitorConfig = {
  appId: 'com.studyos.app',
  appName: 'StudyOS',
  webDir: '../public',
  server: {
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
