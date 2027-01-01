import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quotapulse.app',
  appName: '限额记',
  webDir: 'dist',
  android: {
    backgroundColor: '#F6F7F9',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#F6F7F9',
    },
  },
};

export default config;
