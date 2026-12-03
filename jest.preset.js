const nxPreset = require('@nx/jest/preset').default;

// Angular libraries: jest-preset-angular transforms TS, HTML and the ESM-only Angular and CDK packages (.mjs).
module.exports = {
  ...nxPreset,
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(ts|mjs|js|html)$': ['jest-preset-angular', { tsconfig: '<rootDir>/tsconfig.spec.json', stringifyContentPathRegex: '\\.(html|svg)$' }],
  },
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
  // dist/ holds built copies of the packages (with their package.json): a build running in parallel must not reach the
  // module map. The opor projects live at packages/<name>, so the workspace dist is two levels up.
  modulePathIgnorePatterns: ['<rootDir>/../../dist'],
  moduleFileExtensions: ['ts', 'html', 'js', 'json', 'mjs'],
  snapshotSerializers: [
    'jest-preset-angular/build/serializers/no-ng-attributes',
    'jest-preset-angular/build/serializers/ng-snapshot',
    'jest-preset-angular/build/serializers/html-comment',
  ],
};
