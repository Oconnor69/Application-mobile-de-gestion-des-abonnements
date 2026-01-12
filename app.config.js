import 'dotenv/config';

/**
 * Expo config with public API URL injected via EXPO_PUBLIC_API_URL.
 * Keep app.json in sync if you also use it for tooling.
 */
export default ({ config }) => ({
  ...config,
  expo: {
    name: 'Subz',
    slug: 'Subz',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      package: 'com.anonymous.Subz',
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: ['@react-native-community/datetimepicker', 'expo-sqlite'],
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
    },
  },
});
