import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideCopy, LucideEllipsis, LucidePencil, LucideTrash2, LucideX } from '@lucide/angular';
import { OporIconButton } from './icon-button';

type Args = OporIconButton & { label: string; disabled: boolean; loading: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Actions/IconButton',
  component: OporIconButton,
  decorators: [moduleMetadata({ imports: [OporIconButton, LucideX, LucideEllipsis, LucideTrash2, LucideCopy, LucidePencil] })],
  parameters: {
    docs: {
      description: {
        component:
          'A square button with only an icon, in `[slot=icon]`. `label` is required: it is the accessible name, and it shows in a Tooltip on hover and keyboard focus. A `description` that says more than the label shows instead, read as a description; `hasTooltip="false"` drops it, `tooltipSide` moves it. Sizes: xs 18, sm 24, md 28 (default), lg 32px; xs and sm get a hit area of at least 24px, and on touch screens every size gets 44 x 44. `variant="boxed"` adds the surface colour and a hairline edge, beside a field. `isDanger` for a destructive action, never for Close or Cancel. Disabled with "Coming soon": `disabled isDisabledInteractive description="Coming soon"`, so it stays focusable and its own tooltip says why.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['default', 'boxed'] },
    surface: { control: 'inline-radio', options: ['default', 'tint', 'inverse'] },
    tooltipSide: { control: 'inline-radio', options: ['top', 'bottom', 'start', 'end'] },
    isDanger: { control: 'boolean' },
    isStatic: { control: 'boolean' },
    hasTooltip: { control: 'boolean' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { label: 'Close', size: 'md', variant: 'default', surface: 'default', tooltipSide: 'top', isDanger: false, isStatic: false, hasTooltip: true, loading: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<button opor-icon-button [label]="label" [size]="size" [variant]="variant" [surface]="surface" [tooltipSide]="tooltipSide" [isDanger]="isDanger" [isStatic]="isStatic" [hasTooltip]="hasTooltip" [loading]="loading" [disabled]="disabled"><svg slot="icon" lucideX></svg></button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

const one = (attrs: string, icon = 'lucideX'): Story => ({ render: () => ({ template: `<button opor-icon-button ${attrs}><svg slot="icon" ${icon}></svg></button>` }) });

export const Playground: Story = {};
export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div class="sb-row">@for (size of sizes; track size) {<button opor-icon-button [size]="size" [label]="'Close, ' + size"><svg slot="icon" lucideX></svg></button>}</div>`,
  }),
};
export const More = one('label="More actions"', 'lucideEllipsis');
export const Danger = one('label="Delete step" isDanger', 'lucideTrash2');
export const Boxed: Story = { ...one('label="Refresh" variant="boxed"', 'lucideEllipsis'), name: 'Boxed (beside a field)' };
export const WithDescription: Story = { ...one('label="Copy" description="Copy link to this page"', 'lucideCopy'), name: 'With a description that says more' };
export const TooltipBelow: Story = { ...one('label="More actions" tooltipSide="bottom"', 'lucideEllipsis'), name: 'Tooltip below (a top bar)' };
export const NoTooltip: Story = { ...one('label="Close" hasTooltip="false"'), name: 'Without tooltip' };
export const Loading = one('label="Copy" loading', 'lucideCopy');
export const Disabled = one('label="Rename" disabled', 'lucidePencil');
export const ComingSoon: Story = {
  name: 'Disabled, Coming soon',
  render: () => ({ template: `<button opor-icon-button label="Rename" description="Coming soon" disabled isDisabledInteractive><svg slot="icon" lucidePencil></svg></button>` }),
};
export const OnTint: Story = {
  name: 'On a tint (surface="tint")',
  render: () => ({
    template: `<div class="sb-tint">
      <button opor-icon-button label="Rename" surface="tint"><svg slot="icon" lucidePencil></svg></button>
      <button opor-icon-button label="Delete step" surface="tint" isDanger><svg slot="icon" lucideTrash2></svg></button>
    </div>`,
  }),
};
export const OnInverse: Story = {
  name: 'On a dark surface (surface="inverse")',
  render: () => ({
    template: `<div class="sb-inverse">
      <span>Copied</span>
      <button opor-icon-button size="sm" label="Dismiss" surface="inverse" [hasTooltip]="false"><svg slot="icon" lucideX></svg></button>
    </div>`,
  }),
};
export const Toolbar: Story = {
  name: 'A toolbar (warm tooltips)',
  parameters: { docs: { description: { story: 'Hover one button, then move along the row: the next tooltips show at once.' } } },
  render: () => ({
    template: `<div class="sb-row">
      <button opor-icon-button label="Rename"><svg slot="icon" lucidePencil></svg></button>
      <button opor-icon-button label="Copy" description="Copy link to this page"><svg slot="icon" lucideCopy></svg></button>
      <button opor-icon-button label="Delete step" isDanger><svg slot="icon" lucideTrash2></svg></button>
      <button opor-icon-button label="More actions"><svg slot="icon" lucideEllipsis></svg></button>
    </div>`,
  }),
};
