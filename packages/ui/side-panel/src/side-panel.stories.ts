import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import type { OporSidePanelSide } from '@opor/primitives/side-panel';
import { OporSidePanel, type OporSidePanelSize } from './side-panel';

type Args = { title: string; description: string; side: OporSidePanelSide; size: OporSidePanelSize; hasClose: boolean; isOpen: boolean };

const body = `
  <section>
    <h3 style="margin: 0 0 var(--opor-space-1); font-size: var(--opor-font-size-md); font-weight: var(--opor-font-weight-medium)">What it does</h3>
    <p style="margin: 0">Finds indexes with no reads in the window and estimates the space and write cost they add.</p>
  </section>
  <section>
    <h3 style="margin: 0 0 var(--opor-space-1); font-size: var(--opor-font-size-md); font-weight: var(--opor-font-weight-medium)">Last runs</h3>
    <p style="margin: 0">Today 06:00 · 12 found · Yesterday 06:00 · 11 found</p>
  </section>`;

const page = (template: string) => `<div [attr.inert]="isOpen ? '' : null"><button opor-button (click)="isOpen = true">Open panel</button></div>${template}`;

const meta: Meta<Args> = {
  title: 'Opor UI/Overlays/SidePanel',
  component: OporSidePanel,
  decorators: [moduleMetadata({ imports: [OporSidePanel, OporButton, OporBadge] })],
  parameters: {
    docs: {
      description: {
        component:
          'Opens on one side to look at one item without leaving the list; its actions sit in `[slot=footer]`, badges above the title in `[slot=tags]`. A modal dialog on CDK Dialog: `[(isOpen)]`, named by its `title` (`description` describes it), focus moves in and stays inside, Escape, the close button and the backdrop emit `isOpenChange(false)` and focus goes back to the opener. `side="start"` docks it on the start side; `size` md (560px) or lg (800px). `isInline` draws it in place as a named region; `isFlush` hands the body’s scroll to its one child. On a phone the end side panel is a bottom sheet you can swipe down (its close button always shows there). The sections inside get heading level 3. In these stories the page behind is `inert` while it is open.',
      },
    },
  },
  argTypes: {
    side: { control: 'inline-radio', options: ['end', 'start'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
  },
  args: { title: 'Full scan on CUENTAS', description: 'No clear cause', side: 'end', size: 'md', hasClose: true, isOpen: true },
  render: (args) => ({
    props: args,
    template: page(`
      <opor-side-panel [title]="title" [description]="description" [side]="side" [size]="size" [hasClose]="hasClose" [(isOpen)]="isOpen">
        <opor-badge slot="tags" tone="amber">Needs analysis</opor-badge>
        ${body}
        <button opor-button slot="footer" (click)="isOpen = false">Mute</button>
        <div slot="footer" class="sb-row"><button opor-button variant="primary">New workflow</button></div>
      </opor-side-panel>`),
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Floating: Story = {};
export const Start: Story = { name: 'side="start"', args: { side: 'start', title: 'Navigation', description: '' } };
export const Large: Story = { name: 'size="lg"', args: { size: 'lg' } };
export const Inline: Story = {
  render: () => ({
    template: `<div style="max-width: 560px">
      <opor-side-panel isInline title="Unused indexes" description="ora_unused_indexes">
        <opor-badge slot="tags" tone="green" hasDot>In use</opor-badge>
        ${body}
        <button opor-button slot="footer" variant="primary">New workflow</button>
      </opor-side-panel>
    </div>`,
  }),
};
export const LongBody: Story = {
  name: 'Body that scrolls (Tab stop)',
  render: (args) => ({
    props: args,
    template: page(`
      <opor-side-panel title="Run log" [hasClose]="false" [(isOpen)]="isOpen">
        @for (n of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30]; track n) {
          <p style="margin: 0">06:{{ n < 10 ? '0' + n : n }} Step {{ n }} finished.</p>
        }
      </opor-side-panel>`),
  }),
};
