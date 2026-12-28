import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Losty',
  slug: 'losty',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'losty',
  userInterfaceStyle: 'light',
  backgroundColor: '#FBFAF7',
  platforms: ['ios'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.donatorex.losty',
    infoPlist: {
      CADisableMinimumFrameDurationOnPhone: true,
    },
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FBFAF7',
        image: './assets/images/splash-icon.png',
        imageWidth: 180,
      },
    ],
    'expo-dev-client',
    '@maplibre/maplibre-react-native',
    '@react-native-community/datetimepicker',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Разрешите Losty доступ к вашему местоположению, чтобы показать, где вы находитесь, и центрировать карту.',
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        locationFullAccuracyPermission: false,
        motionUsagePermission: false,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Разрешите Losty доступ к фото, чтобы добавить снимки питомца в объявление.',
        cameraPermission: 'Разрешите Losty доступ к камере, чтобы сфотографировать питомца.',
        microphonePermission: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
