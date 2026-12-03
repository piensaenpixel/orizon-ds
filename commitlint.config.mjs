// Conventional Commits. The scope is the package (tokens, primitives, ui) or, for work on the repo itself, one of the
// tooling scopes; no scope for a change that spans everything. nx release reads these to version and write changelogs.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', ['tokens', 'primitives', 'ui', 'storybook', 'eslint', 'stylelint', 'ci', 'deps', 'release']],
    // Component and tool names keep their case (Button, README, Storybook)
    'subject-case': [0],
    // Long lines are a warning: the type, the scope and the format are what nx release needs
    'header-max-length': [1, 'always', 100],
    'body-max-line-length': [1, 'always', 120],
    'footer-max-line-length': [1, 'always', 120],
  },
};
