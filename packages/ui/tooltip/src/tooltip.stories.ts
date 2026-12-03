import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { LucideDownload, LucidePencil } from '@lucide/angular';
import { OporButton } from '@opor/ui/button';
import { OporTooltip } from './tooltip';

type Args = { text: string; side: string; variant: string; delay: number };

const meta: Meta<Args> = {
  title: 'Opor UI/Overlays/Tooltip',
  component: OporTooltip,
  decorators: [
    moduleMetadata({ imports: [OporTooltip, OporButton, LucideDownload, LucidePencil] }),
    // Room around the trigger for the tip on every side
    componentWrapperDecorator((story) => `<div style="padding: 48px 64px">${story}</div>`),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'A short text next to a control, on hover (after 400ms) and on keyboard focus (at once): `[oporTooltip]="text"` on the element itself.',
          '`oporTooltipVariant="description"` (default) says more than the control\'s name and is linked with aria-describedby; `"label"` repeats the name and is visual only.',
          'Escape, a press elsewhere, blur or the pointer leaving closes it; the pointer can move onto the tip. `oporTooltipSide`: top (default), bottom, start, end; it flips when there is no room. Within 300ms of another tooltip the next one shows at once.',
          'An empty or null text turns it off.',
          '',
          '**On a disabled control ("Coming soon").** Give the opor control `isDisabledInteractive`: it stays focusable (aria-disabled, in the tab order) and ignores activation, so the tooltip goes on the control itself:',
          '`<button opor-button disabled isDisabledInteractive oporTooltip="Coming soon">Export</button>` (Button, IconButton, NavItem).',
          'Only a third-party or native control that is really `disabled` needs a wrapper: `<span oporTooltip="Coming soon"><button disabled>Export</button></span>`. While it holds the disabled control the wrapper is a focusable group named by the control, with a focus ring; when the control is enabled again, focus moves to it.',
          '',
          'A trigger that opens something (`aria-expanded="true"`) shows no tip while it is open. Escape closes the tip, and stops there only when focus is on the trigger.',
        ].join('\n'),
      },
    },
  },
  argTypes: {
    side: { control: 'inline-radio', options: ['top', 'bottom', 'start', 'end'] },
    variant: { control: 'inline-radio', options: ['description', 'label'] },
    delay: { control: 'number' },
  },
  args: { text: 'Runs every night at 06:00 on the last load', side: 'top', variant: 'description', delay: 400 },
  render: (args) => ({
    props: args,
    template: `<button opor-button [oporTooltip]="text" [oporTooltipSide]="side" [oporTooltipVariant]="variant" [oporTooltipDelay]="delay">Schedule</button>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Sides: Story = {
  render: () => ({
    template: `<div class="sb-row">
      <button opor-button oporTooltip="Above" oporTooltipSide="top">Top</button>
      <button opor-button oporTooltip="Below" oporTooltipSide="bottom">Bottom</button>
      <button opor-button oporTooltip="Before it" oporTooltipSide="start">Start</button>
      <button opor-button oporTooltip="After it" oporTooltipSide="end">End</button>
    </div>`,
  }),
};

export const ComingSoon: Story = {
  name: 'On a disabled control (Coming soon)',
  parameters: {
    docs: {
      description: {
        story:
          'First: an opor Button with `disabled` and `isDisabledInteractive`, the tooltip on the button itself. Tab to it: it takes focus and shows the tip, ignores clicks, and a screen reader reads "Export, unavailable, Coming soon". Second: a native disabled button, which needs the wrapper.',
      },
    },
  },
  render: () => ({
    template: `<div class="sb-row">
      <button opor-button disabled isDisabledInteractive oporTooltip="Coming soon"><svg slot="icon-start" lucideDownload></svg>Export</button>
      <span oporTooltip="Coming soon"><button disabled>Import (native)</button></span>
      <button opor-button oporTooltip="Rename this workflow"><svg slot="icon-start" lucidePencil></svg>Rename</button>
    </div>`,
  }),
};

export const OnText: Story = {
  name: 'On something that is not a control',
  parameters: { docs: { description: { story: 'Give it tabindex="0" so keyboard users reach it; on a touch screen a tap opens it.' } } },
  render: () => ({
    template: `<span tabindex="0" oporTooltip="ora_tab_mods has not been loaded for this database">Needs analysis</span>`,
  }),
};
