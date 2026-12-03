import baseConfig from '../../eslint.config.mjs';
import { angularConventions, componentStyles, dependencyChecks, restrictedSyntax } from '../../tools/eslint/opor.mjs';

export default [
  ...angularConventions,
  ...baseConfig,
  {
    files: ['**/*.ts'],
    rules: {
      // opor-card, and attribute components on native interactive elements: button[opor-button], input[opor-input]
      '@angular-eslint/component-selector': ['error', { type: ['element', 'attribute'], prefix: 'opor', style: 'kebab-case' }],
      // Emulated encapsulation (the default) and OnPush on every component
      '@angular-eslint/use-component-view-encapsulation': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    },
  },
  {
    // Test hosts and stories may keep a template without styles
    files: ['**/*.ts'],
    ignores: ['**/*.spec.ts', '**/*.stories.ts'],
    rules: { 'no-restricted-syntax': ['error', ...restrictedSyntax, ...componentStyles] },
  },
  {
    // The stories and the harnesses are not part of the components' runtime dependencies
    ...dependencyChecks(['@opor/tokens']),
    languageOptions: { parser: await import('jsonc-eslint-parser') },
  },
];
