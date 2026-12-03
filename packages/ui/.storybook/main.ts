import type { StorybookConfig } from '@storybook/angular';

const config: StorybookConfig = {
  stories: ['../**/src/**/*.stories.ts'],
  addons: ['@storybook/addon-a11y'],
  // Bootstrap 5's CSS, served next to the stories: the preview loads it to check every component under its reset
  staticDirs: [{ from: '../../../node_modules/bootstrap/dist/css', to: '/vendor/bootstrap' }],
  framework: {
    name: '@storybook/angular',
    options: {},
  },
};

export default config;
