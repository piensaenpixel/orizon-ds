import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporKbd } from './kbd';

const meta: Meta<OporKbd & { text: string }> = {
  title: 'Opor UI/Labels/Kbd',
  component: OporKbd,
  decorators: [moduleMetadata({ imports: [OporKbd] })],
  parameters: {
    docs: {
      description: {
        component:
          'One key of a keyboard shortcut, drawn as a key cap: one Kbd per key, the text is yours. It is a `<kbd>`, so its text is read; hide a decorative hint with `aria-hidden="true"`. It binds no key: put `aria-keyshortcuts` on the control the app binds.',
      },
    },
  },
  args: { text: 'K' },
  render: (args) => ({ props: args, template: `<opor-kbd>{{ text }}</opor-kbd>` }),
};
export default meta;
type Story = StoryObj<OporKbd & { text: string }>;

export const Default: Story = {};
export const Shortcut: Story = {
  render: () => ({ template: `<span class="sb-row"><span><opor-kbd>⌘</opor-kbd> <opor-kbd>K</opor-kbd></span> <span>to search</span></span>` }),
};
export const Keys: Story = {
  render: () => ({ template: `<span class="sb-row"><opor-kbd>Esc</opor-kbd><opor-kbd>↑</opor-kbd><opor-kbd>↓</opor-kbd><opor-kbd>↵</opor-kbd><opor-kbd>Shift</opor-kbd><opor-kbd>/</opor-kbd></span>` }),
};
