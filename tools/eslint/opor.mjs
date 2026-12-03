// ESLint rules shared by @opor/primitives and @opor/ui: the Angular conventions of the library.
import nx from '@nx/eslint-plugin';
import angular from 'angular-eslint';

const banned = (name, message) => ({ selector: `Decorator[expression.callee.name='${name}']`, message });

const BOOLEAN_NAME = '/^(is|has)[A-Z]|^(disabled|loading|selected)$/';

/**
 * No NgModules, @HostBinding, @HostListener, decorator inputs/outputs or enums; boolean inputs named isX / hasX (or the
 * native disabled, loading, selected); no ShadowDom or None encapsulation.
 */
export const restrictedSyntax = [
  banned('NgModule', 'No NgModules: everything is standalone.'),
  banned('HostBinding', 'Use the host: {} metadata instead of @HostBinding.'),
  banned('HostListener', 'Use the host: {} metadata instead of @HostListener.'),
  banned('Input', 'Use input() instead of @Input.'),
  {
    selector: "CallExpression[callee.name='model']",
    message: 'Two-way values are input() + output() (xChange) + a linkedSignal, never model(): a value written by a form must not hide the next change.',
  },
  banned('Output', 'Use output() instead of @Output.'),
  { selector: 'TSEnumDeclaration', message: 'No enums: export a union type of string literals.' },
  {
    selector: `PropertyDefinition[value.callee.name='input']:not([key.name=${BOOLEAN_NAME}]):has(Property[key.name='transform'][value.name='booleanAttribute'])`,
    message: 'A boolean input is named isX or hasX (isDanger, hasDivider), or is one of the native disabled, loading, selected.',
  },
  {
    selector: "MemberExpression[object.name='ViewEncapsulation'][property.name=/^(None|ShadowDom|ExperimentalIsolatedShadowDom)$/]",
    message: 'Components use Emulated encapsulation: Shadow DOM breaks the global tokens of the app and None leaks the styles.',
  },
];

/** @opor/ui components: styles in their own .scss file (styleUrl), never inline. */
export const componentStyles = [
  {
    selector: "Decorator[expression.callee.name='Component'] Property[key.name=/^(styles|styleUrls)$/]",
    message: 'Put the styles in the component .scss and point to it with styleUrl (no inline styles, no styleUrls list).',
  },
  {
    selector: "Decorator[expression.callee.name='Component'] > CallExpression > ObjectExpression:not(:has(> Property[key.name='styleUrl']))",
    message: 'Every component has its own .scss file: styleUrl: \'./name.scss\'.',
  },
];

/** Standalone, signals and host metadata. */
export const angularConventions = [
  ...nx.configs['flat/angular'],
  ...nx.configs['flat/angular-template'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'opor', style: 'camelCase' }],
      '@angular-eslint/directive-class-suffix': 'off',
      '@angular-eslint/component-class-suffix': 'off',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/no-input-rename': 'error',
      'no-restricted-syntax': ['error', ...restrictedSyntax],
    },
  },
  // Accessibility of the templates (inline ones are extracted into virtual .html files by the angular config)
  ...angular.configs.templateAccessibility.map((config) => ({ ...config, files: ['**/*.html'] })),
  {
    files: ['**/*.html'],
    rules: {
      // A switch or a bare box has no text: its `label` or `labelledBy` input names it
      '@angular-eslint/template/elements-content': ['error', { allowList: ['label', 'labelledBy'] }],
    },
  },
];

/** The JSON part: dependency checks of package.json against the imports. */
export const dependencyChecks = (ignoredDependencies = []) => ({
  files: ['**/*.json'],
  rules: {
    '@nx/dependency-checks': [
      'error',
      {
        ignoredFiles: [
          '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
          '{projectRoot}/jest.config.{js,cjs,mjs,ts,cts,mts}',
          '{projectRoot}/**/*.spec.ts',
          '{projectRoot}/**/*.stories.ts',
          '{projectRoot}/.storybook/**',
        ],
        ignoredDependencies,
      },
    ],
  },
});
