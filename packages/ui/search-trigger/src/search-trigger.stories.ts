import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { signal } from '@angular/core';
import type { OporOpenState } from '@opor/primitives/core';
import { OporSearchTrigger, type OporSearchTriggerSize } from './search-trigger';

type Args = { placeholder: string; size: OporSearchTriggerSize };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/SearchTrigger',
  component: OporSearchTrigger,
  decorators: [moduleMetadata({ imports: [OporSearchTrigger] }), componentWrapperDecorator((story) => `<div style="max-width: 560px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'A button dressed as a search box that opens the global search (a CommandPalette). It is not a field: it opens a dialog where the person types (`aria-haspopup="dialog"`). `[controls]` takes what it opens (any `OporOpenState`) for aria-expanded and aria-controls; opening it is the page\'s, on `(click)`. `shortcut` is the page-wide key that clicks it, ⌘K on a Mac and Ctrl+K elsewhere by default (`null` for none); the keys show at the end, hidden from screen readers, which read aria-keyshortcuts. Its name is the text it shows (`placeholder`, "Search…" by default) or `label`. `size`: md 48px (default, the hero of a home) or sm 40px (a page header).',
      },
    },
  },
  argTypes: {
    placeholder: { control: 'text' },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  args: { placeholder: 'Search…', size: 'md' },
  render: (args) => ({ props: args, template: `<button opor-search-trigger [placeholder]="placeholder" [size]="size"></button>` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Header: Story = {
  name: 'In a page header (size="sm")',
  render: () => ({ template: `<button opor-search-trigger size="sm" placeholder="Search for a detection, a finding or a SQL_ID"></button>` }),
};

export const Controls: Story = {
  name: 'Linked to what it opens (controls)',
  render: () => {
    const open = signal(false);
    const palette: OporOpenState = { isShown: open, panelId: 'sb-palette' };
    return {
      props: { open, palette },
      template: `
        <div class="sb-stack">
          <button opor-search-trigger [controls]="palette" (click)="open.set(!open())"></button>
          <p style="margin: 0">aria-expanded: {{ open() }} (press the shortcut, or click it)</p>
        </div>`,
    };
  },
};

export const NoShortcut: Story = {
  name: 'Without a shortcut',
  render: () => ({ template: `<button opor-search-trigger [shortcut]="null" placeholder="Search workflows"></button>` }),
};
