import baseConfig from '../../eslint.config.mjs';
import { angularConventions, dependencyChecks, restrictedSyntax } from '../../tools/eslint/opor.mjs';

export default [
  ...angularConventions,
  ...baseConfig,
  {
    files: ['**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      // Headless: directives only. A @Component would bring a template and styles. Primitive directives are Opor…Primitive.
      'no-restricted-syntax': [
        'error',
        ...restrictedSyntax,
        { selector: "Decorator[expression.callee.name='Component']", message: 'Primitives are headless: use a @Directive, no template or styles.' },
      ],
      '@angular-eslint/directive-class-suffix': ['error', { suffixes: ['Primitive'] }],
    },
  },
  {
    // @angular/aria is a peer so a primitive can adopt one of its patterns without a package.json change. Nothing imports
    // it yet (Select, RadioGroup and OptionGroup are plain Angular), so dependency-checks would flag it as unused
    ...dependencyChecks(['@angular/aria']),
    languageOptions: { parser: await import('jsonc-eslint-parser') },
  },
];
