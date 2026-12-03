export default {
  displayName: 'ui',
  preset: '../../jest.preset.js',
  setupFilesAfterEnv: ['<rootDir>/../../tools/jest/setup.ts'],
  coverageDirectory: '../../coverage/packages/ui',
  testMatch: ['<rootDir>/**/*.spec.ts'],
};
