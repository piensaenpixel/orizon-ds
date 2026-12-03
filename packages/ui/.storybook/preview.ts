import type { Decorator, Loader, Preview } from '@storybook/angular';

const BOOTSTRAP_ID = 'opor-sb-bootstrap';

// The client's apps load Bootstrap 5 globally. With "Bootstrap reset: on" (the default) its CSS is the last stylesheet
// of the page, after the components' own styles: the harder order, so every story is checked under its Reboot.
//  - The loader runs before each render (and on a toolbar change): it adds or removes the link and waits until the
//    sheet has loaded, so axe (which runs after the render) never checks a story without it.
//  - Angular adds a component's <style> the first time it renders, after the link: an observer moves every style that
//    lands after the link back in front of it, synchronously, before anything paints or axe runs.
let observer: MutationObserver | null = null;

function keepLast(link: HTMLLinkElement): void {
  observer?.disconnect();
  observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        const isSheet = node instanceof HTMLStyleElement || (node instanceof HTMLLinkElement && node.rel === 'stylesheet');
        if (isSheet && node !== link && link.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) {
          document.head.insertBefore(node, link);
        }
      });
    }
  });
  observer.observe(document.head, { childList: true });
}

const bootstrapLoader: Loader = async ({ globals }) => {
  const existing = document.getElementById(BOOTSTRAP_ID) as HTMLLinkElement | null;
  if (globals['bootstrap'] === 'off') {
    observer?.disconnect();
    observer = null;
    existing?.remove();
    return {};
  }
  const link = existing ?? Object.assign(document.createElement('link'), { id: BOOTSTRAP_ID, rel: 'stylesheet', href: 'vendor/bootstrap/bootstrap.min.css' });
  if (link !== document.head.lastElementChild) document.head.appendChild(link);
  keepLast(link);
  if (!link.sheet) {
    await new Promise<void>((resolve) => {
      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener('error', () => resolve(), { once: true });
    });
  }
  return {};
};

const withTheme: Decorator = (story, { globals }) => {
  document.documentElement.dataset['oporTheme'] = globals['theme'] === 'dark' ? 'dark' : 'light';
  return story();
};

const preview: Preview = {
  parameters: {
    layout: 'padded',
    controls: { expanded: true },
    // axe runs on every story; a violation fails the story's a11y check
    a11y: { test: 'error' },
    backgrounds: {
      options: {
        page: { name: 'Page', value: 'var(--opor-color-background-page)' },
        surface: { name: 'Surface', value: 'var(--opor-color-surface)' },
      },
    },
    options: {
      storySort: { order: ['Opor UI', ['Actions', 'Labels', 'Inputs', 'Containers', 'Data', '*']] },
    },
  },
  globalTypes: {
    theme: {
      description: 'Theme (data-opor-theme)',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
    bootstrap: {
      description: 'Load Bootstrap 5 CSS (its Reboot) under the components',
      toolbar: {
        title: 'Bootstrap',
        icon: 'paintbrush',
        items: [
          { value: 'on', title: 'Bootstrap reset: on' },
          { value: 'off', title: 'Bootstrap reset: off' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { backgrounds: { value: 'page' }, theme: 'light', bootstrap: 'on' },
  loaders: [bootstrapLoader],
  decorators: [withTheme],
  tags: ['autodocs'],
};

export default preview;
