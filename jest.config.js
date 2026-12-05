/** @type {import("jest").Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/src/test/svg-mock.tsx',
    '\\.(jpg|jpeg|png|gif|webp)$': '<rootDir>/src/test/asset-mock.js',
    '^react-native-reanimated$': '<rootDir>/src/test/reanimated-mock.tsx',
    '^react-native-gesture-handler$': '<rootDir>/src/test/gesture-handler-mock.tsx',
  },
};
