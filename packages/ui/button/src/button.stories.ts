import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideArrowRight, LucidePlay, LucidePlus, LucideSparkles, LucideTrash2 } from '@lucide/angular';
import { OporButton } from './button';

type Args = OporButton & { label: string; disabled: boolean; loading: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Actions/Button',
  component: OporButton,
  decorators: [moduleMetadata({ imports: [OporButton, LucidePlus, LucidePlay, LucideSparkles, LucideTrash2, LucideArrowRight] })],
  parameters: {
    docs: {
      description: {
        component:
          'One **primary** per surface. **Secondary** for the rest, **ghost** in dense areas, **ai** and **ai-cta** for what the agent does, **danger** (filled) to confirm something that cannot be undone. `isDanger` on ghost or secondary writes the label in the destructive colour, for an action that deletes or cuts off a service; never for Cancel or Close. `loading` shows a spinner, stays focusable and tells screen readers it is working. Icons go in `[slot=icon-start]` and `[slot=icon-end]`. Use it on `<button opor-button>` or `<a opor-button>`.',
      },
    },
  },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'ai', 'ai-cta', 'danger'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    surface: { control: 'inline-radio', options: ['default', 'tint', 'inverse'] },
    isDanger: { control: 'boolean' },
    isStatic: { control: 'boolean', description: 'No press scale (canvas toolbars, a button that moves)' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { label: 'New workflow', variant: 'secondary', size: 'md', surface: 'default', isDanger: false, isStatic: false, loading: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<button opor-button [variant]="variant" [size]="size" [surface]="surface" [isDanger]="isDanger" [isStatic]="isStatic" [loading]="loading" [disabled]="disabled">{{ label }}</button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

const one = (attrs: string, label: string, icon?: string, tag: 'button' | 'a' = 'button'): Story => ({
  render: () => ({
    template: `<${tag} opor-button ${attrs}>${icon ? `<svg slot="icon-start" ${icon}></svg>` : ''}${label}</${tag}>`,
  }),
});

export const Playground: Story = {};
export const Primary = one('variant="primary"', 'New workflow', 'lucidePlus');
export const Secondary = one('', 'Run now', 'lucidePlay');
export const Ghost = one('variant="ghost"', 'Cancel');
export const AI = one('variant="ai"', 'Analyze with the agent', 'lucideSparkles');
export const AICta: Story = { ...one('variant="ai-cta"', 'Ask the agent', 'lucideSparkles'), name: 'AI call to action' };
export const Danger = one('variant="danger"', 'Delete', 'lucideTrash2');
export const GhostDanger: Story = { ...one('variant="ghost" isDanger', 'Stop sending'), name: 'Ghost, isDanger' };
export const SecondaryDanger: Story = { ...one('isDanger', 'Disconnect'), name: 'Secondary, isDanger' };
export const IconEnd: Story = {
  name: 'Icon at the end',
  render: () => ({ template: `<button opor-button variant="primary">Continue<svg slot="icon-end" lucideArrowRight></svg></button>` }),
};
export const Loading = one('variant="primary" loading', 'Analyzing', 'lucideSparkles');
export const Disabled = one('variant="primary" disabled', 'New workflow');
export const AsLink: Story = { ...one('href="#"', 'Open the guide', undefined, 'a'), name: 'On a link (a[opor-button])' };
export const DisabledLink: Story = { ...one('href="#" disabled', 'Open the guide', undefined, 'a'), name: 'Disabled link' };
export const OnTint: Story = {
  name: 'On a tint (surface="tint")',
  render: () => ({
    template: `<div class="sb-tint">
      <button opor-button size="sm" surface="tint">Edit</button>
      <button opor-button size="sm" surface="tint" variant="primary"><svg slot="icon-start" lucidePlus></svg>Add next</button>
      <button opor-button size="sm" surface="tint" isDanger>Disconnect</button>
    </div>`,
  }),
};
export const OnInverse: Story = {
  name: 'On a dark surface (surface="inverse")',
  parameters: { docs: { description: { story: 'For a surface that is dark in both themes: a toast, a code block. Ghost stays transparent until hover, secondary rests on a light wash; the focus ring is the inverse one.' } } },
  render: () => ({
    template: `<div class="sb-inverse">
      <span>Workflow deleted</span>
      <button opor-button size="xs" variant="ghost" surface="inverse">Undo</button>
      <button opor-button size="xs" surface="inverse">Restore</button>
    </div>`,
  }),
};
export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div class="sb-row">
      @for (size of sizes; track size) {
        <button opor-button [size]="size" variant="primary"><svg slot="icon-start" lucidePlus></svg>{{ size }}</button>
      }
    </div>`,
  }),
};
export const AllVariants: Story = {
  name: 'All variants',
  render: () => ({
    props: { sizes: ['md', 'sm'] },
    template: `<div class="sb-stack">
      @for (size of sizes; track size) {
        <div class="sb-row">
          <button opor-button [size]="size" variant="primary"><svg slot="icon-start" lucidePlus></svg>Primary</button>
          <button opor-button [size]="size">Secondary</button>
          <button opor-button [size]="size" variant="ghost">Ghost</button>
          <button opor-button [size]="size" variant="ai"><svg slot="icon-start" lucideSparkles></svg>AI</button>
          <button opor-button [size]="size" variant="ai-cta"><svg slot="icon-start" lucideSparkles></svg>AI CTA</button>
          <button opor-button [size]="size" variant="danger"><svg slot="icon-start" lucideTrash2></svg>Danger</button>
          <button opor-button [size]="size" disabled>Disabled</button>
        </div>
      }
    </div>`,
  }),
};
