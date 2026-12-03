import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporButton } from '@opor/ui/button';
import { OporField } from '@opor/ui/field';
import { OporInput } from '@opor/ui/input';
import { OporPopover, OporPopoverTrigger, OporToggletip } from './popover';

type Args = { title: string; hasClose: boolean; side: 'top' | 'bottom' | 'start' | 'end'; align: 'start' | 'center' | 'end'; size: 'sm' | 'md' };

const meta: Meta<Args> = {
  title: 'Opor UI/Overlays/Popover',
  component: OporPopover,
  subcomponents: { OporToggletip },
  decorators: [moduleMetadata({ imports: [OporPopover, OporPopoverTrigger, OporToggletip, OporButton, OporField, OporInput] })],
  parameters: {
    docs: {
      description: {
        component:
          'A small non-modal dialog anchored to its trigger: a schedule picker, a short form, an explanation with a link. Put `[oporPopoverTrigger]="pop"` on the button. Focus moves to the first control on open (not the close button); Escape, a click outside or Tab out closes it, and focus goes back to the trigger (Tab out moves on from it). `title` draws a compact head and names the dialog (else `label`); `hasClose` (default true) adds a close button. `side` (bottom) and `align` (start) place it; `size` md 280px (default) or sm 200px. For actions use Menu. Toggletip: an Info button that opens a short explanation (`label` names it), on click, on touch and with the keyboard; focus moves onto the text so it is read.',
      },
    },
  },
  argTypes: {
    title: { control: 'text' },
    hasClose: { control: 'boolean' },
    side: { control: 'inline-radio', options: ['bottom', 'top', 'start', 'end'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  args: { title: 'Schedule', hasClose: true, side: 'bottom', align: 'start', size: 'md' },
  render: (args) => ({
    props: args,
    template: `
      <button opor-button [oporPopoverTrigger]="pop">Schedule</button>
      <opor-popover #pop="oporPopover" label="Schedule" [title]="title" [hasClose]="hasClose" [side]="side" [align]="align" [size]="size">
        <div class="sb-stack">
          <opor-field label="Every day at"><input opor-input value="06:00" /></opor-field>
          <button opor-button variant="primary" (click)="pop.close()">Save</button>
        </div>
      </opor-popover>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Open: Story = {
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height: 240px">
        <button opor-button [oporPopoverTrigger]="pop">Retention</button>
        <opor-popover #pop="oporPopover" title="Retention" [(isOpen)]="open">
          <p style="margin: 0">Findings are kept for 30 days. Older findings are summarised in the weekly report.</p>
        </opor-popover>
      </div>`,
  }),
};

export const NoHead: Story = {
  name: 'No head (label, hasClose false, sm)',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height: 160px">
        <button opor-button [oporPopoverTrigger]="pop">Saved</button>
        <opor-popover #pop="oporPopover" label="Saved" size="sm" [hasClose]="false" [(isOpen)]="open">Saved 2 minutes ago by Ana García.</opor-popover>
      </div>`,
  }),
};

export const Toggletip: Story = {
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height: 200px">
        <span>Preview</span>
        <opor-toggletip label="About Preview" [(isOpen)]="open">Runs the workflow on a sample of 1,000 rows. Nothing is written to the target tables.</opor-toggletip>
      </div>`,
  }),
};
