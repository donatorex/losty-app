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
  },
};
