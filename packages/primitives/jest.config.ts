export default {
  displayName: 'primitives',
  preset: '../../jest.preset.js',
  setupFilesAfterEnv: ['<rootDir>/../../tools/jest/setup.ts'],
  coverageDirectory: '../../coverage/packages/primitives',
  testMatch: ['<rootDir>/**/*.spec.ts'],
};
