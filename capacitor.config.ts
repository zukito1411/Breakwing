import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zukito.spaceimpactdefender3d.nightly',
  appName: 'Breakwing-Nightly',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
  },
};

export default config;
