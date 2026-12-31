/** @type {import("jest").Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/src/test/svg-mock.tsx',
    '\\.(jpg|jpeg|png|gif|webp)$': '<rootDir>/src/test/asset-mock.js',
    '^react-native-reanimated$': '<rootDir>/src/test/reanimated-mock.tsx',
    '^react-native-gesture-handler$': '<rootDir>/src/test/gesture-handler-mock.tsx',
    '^react-native-gesture-handler/ReanimatedSwipeable$':
      '<rootDir>/src/test/reanimated-swipeable-mock.tsx',
    '^expo-location$': '<rootDir>/src/test/expo-location-mock.ts',
    '^@maplibre/maplibre-react-native$': '<rootDir>/src/test/maplibre-mock.tsx',
    '^react-native-webview$': '<rootDir>/src/test/webview-mock.tsx',
    '^react-native-view-shot$': '<rootDir>/src/test/view-shot-mock.ts',
    '^expo-print$': '<rootDir>/src/test/expo-print-mock.ts',
    '^expo-sharing$': '<rootDir>/src/test/expo-sharing-mock.ts',
    '\\.(ttf|otf)$': '<rootDir>/src/test/asset-mock.js',
  },
};
