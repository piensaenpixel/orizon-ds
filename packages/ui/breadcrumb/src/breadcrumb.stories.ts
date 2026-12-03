import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { LucideFolder } from '@lucide/angular';
import { OporBreadcrumb, OporBreadcrumbItem } from './breadcrumb';

type Args = { label: string; current: string; isMono: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/Breadcrumb',
  component: OporBreadcrumb,
  subcomponents: { OporBreadcrumbItem },
  decorators: [moduleMetadata({ imports: [OporBreadcrumb, OporBreadcrumbItem, LucideFolder] })],
  parameters: {
    docs: {
      description: {
        component:
          'Where you are: a navigation landmark named "Breadcrumb" (in the language of OporI18n, or `label`) with a list of `opor-breadcrumb-item`. The last item is the current page (`isCurrent`, aria-current="page"). Each item holds what the app needs: a link (`<a href>` or `<a routerLink>`), a `<button>` for an action, or plain text for a level that is not a page; the item styles them. `isMono` for a database or table name; an icon goes in `[slot=icon-start]`. The current item can hold more than its name (an InlineEdit, the name and a Badge).',
      },
    },
  },
  argTypes: {
    label: { control: 'text', description: 'Names the landmark. Default: "Breadcrumb", in the language of OporI18n' },
    current: { control: 'text' },
    isMono: { control: 'boolean' },
  },
  args: { label: '', current: 'PROD_ACME_01', isMono: true },
  render: (args) => ({
    props: args,
    template: `<opor-breadcrumb [label]="label || undefined">
      <opor-breadcrumb-item><a href="#">Databases</a></opor-breadcrumb-item>
      <opor-breadcrumb-item isCurrent [isMono]="isMono">{{ current }}</opor-breadcrumb-item>
    </opor-breadcrumb>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithFolder: Story = {
  name: 'With a folder',
  render: () => ({
    template: `<opor-breadcrumb>
      <opor-breadcrumb-item><button type="button">Dashboards</button></opor-breadcrumb-item>
      <opor-breadcrumb-item><svg slot="icon-start" lucideFolder></svg>Team</opor-breadcrumb-item>
      <opor-breadcrumb-item isCurrent>Nightly batch health</opor-breadcrumb-item>
    </opor-breadcrumb>`,
  }),
};

export const CurrentWithMore: Story = {
  name: 'Current item with more than its name',
  render: () => ({
    template: `<opor-breadcrumb>
      <opor-breadcrumb-item><a href="#">Workflows</a></opor-breadcrumb-item>
      <opor-breadcrumb-item><svg slot="icon-start" lucideFolder></svg>By Orizon</opor-breadcrumb-item>
      <opor-breadcrumb-item isCurrent>Assessment <span style="color: var(--opor-color-text-muted); font-weight: var(--opor-font-weight-regular)">· Read-only</span></opor-breadcrumb-item>
    </opor-breadcrumb>`,
  }),
};

export const Wrapping: Story = {
  name: 'A long path (wraps)',
  decorators: [componentWrapperDecorator((story) => `<div style="max-width: 320px">${story}</div>`)],
  render: () => ({
    template: `<opor-breadcrumb>
      <opor-breadcrumb-item><a href="#">Databases</a></opor-breadcrumb-item>
      <opor-breadcrumb-item isMono><a href="#">PROD_ACME_01</a></opor-breadcrumb-item>
      <opor-breadcrumb-item><a href="#">Detections</a></opor-breadcrumb-item>
      <opor-breadcrumb-item isCurrent>Unused indexes on partitioned tables</opor-breadcrumb-item>
    </opor-breadcrumb>`,
  }),
};
