import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporCollapsibleSection } from './collapsible-section';

type Args = OporCollapsibleSection & { isExpanded: boolean; isForcedOpen: boolean };

const body = `<button opor-nav-item label="Unused indexes"></button><button opor-nav-item label="Hard parsing"></button><button opor-nav-item label="Full scans"></button>`;

const meta: Meta<Args> = {
  title: 'Opor UI/Containers/CollapsibleSection',
  component: OporCollapsibleSection,
  decorators: [moduleMetadata({ imports: [OporCollapsibleSection, OporBadge, OporNavItem] })],
  parameters: {
    docs: {
      description: {
        component:
          'A header button (`aria-expanded`) that folds what is under it, inside a heading of the surface’s level. `title`, `extra` on the end side (or non-interactive content in `[slot=extra]`), `[(isExpanded)]` (open by default), `isForcedOpen` (stays open; the button gets `aria-disabled` and stays focusable). The chevron turns, and points along the reading direction while folded.',
      },
    },
  },
  argTypes: { isExpanded: { control: 'boolean' }, isForcedOpen: { control: 'boolean' } },
  args: { title: 'Detections', extra: '19', isExpanded: true, isForcedOpen: false },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 280px"><opor-collapsible-section [title]="title" [extra]="extra" [isForcedOpen]="isForcedOpen" [(isExpanded)]="isExpanded">${body}</opor-collapsible-section></div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Open: Story = {};
export const Closed: Story = { args: { isExpanded: false } };
export const ForcedOpen: Story = { name: 'Forced open', args: { isExpanded: false, isForcedOpen: true } };

export const ExtraSlot: Story = {
  name: 'Extra slot',
  render: () => ({
    props: { open: true },
    template: `<div style="max-width: 280px"><opor-collapsible-section title="Detections" [(isExpanded)]="open"><opor-badge slot="extra" tone="amber">3 new</opor-badge>${body}</opor-collapsible-section></div>`,
  }),
};

export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => ({
    template: `<div dir="rtl" class="sb-stack" style="max-width: 280px">
      <opor-collapsible-section title="Detections" extra="19">${body}</opor-collapsible-section>
      <opor-collapsible-section title="Sources" extra="30" [isExpanded]="false">${body}</opor-collapsible-section>
    </div>`,
  }),
};
