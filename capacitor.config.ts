import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.chessmind.app',
  appName: 'ChessMind',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#141413',
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
