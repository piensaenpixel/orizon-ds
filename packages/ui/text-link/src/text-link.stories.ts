import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideArrowRight, LucidePlus } from '@lucide/angular';
import { OporTextLink } from './text-link';

type Args = OporTextLink & { text: string; isExternal: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Actions/TextLink',
  component: OporTextLink,
  decorators: [moduleMetadata({ imports: [OporTextLink, LucidePlus, LucideArrowRight] })],
  parameters: {
    docs: {
      description: {
        component:
          'An action that reads as text, on a `<button>` or an `<a href>`. `inherit` (default) takes the colour and weight around it and underlines on hover: only for the main control of a clickable row or card (add `hasStopPropagation` when the row listens to clicks). `accent` is the accent colour, underlined, for a secondary action in running text. `size` `md` keeps the font size around it, `sm` is the small text. On an `<a>`, `isExternal` opens a new tab, shows an arrow and tells screen readers.',
      },
    },
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['inherit', 'accent'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  args: { text: 'Nightly index review', variant: 'inherit', size: 'md' },
  render: (args) => ({ props: args, template: `<button opor-text-link [variant]="variant" [size]="size">{{ text }}</button>` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const InText: Story = {
  name: 'Accent, in running text',
  render: () => ({
    template: `<p style="max-width: 420px; margin: 0">Three views need SELECT before Orizon can read them. <button opor-text-link variant="accent">Copy the grants</button> or <a opor-text-link variant="accent" href="https://docs.oracle.com" isExternal>read how to grant them</a>.</p>`,
  }),
};

export const WithIcons: Story = {
  name: 'With icons',
  render: () => ({
    template: `<div class="sb-row">
      <button opor-text-link variant="accent" size="sm"><svg slot="icon-start" lucidePlus></svg>Add a source</button>
      <button opor-text-link variant="accent" size="sm">See all<svg slot="icon-end" lucideArrowRight></svg></button>
    </div>`,
  }),
};

export const External: Story = {
  render: () => ({
    template: `<a opor-text-link variant="accent" size="sm" href="https://docs.oracle.com" isExternal>View the instructions</a>`,
  }),
};
