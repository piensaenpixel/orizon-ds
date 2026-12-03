import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { LucideChartLine, LucideDatabase, LucideFileText, LucideFolder, LucideHouse, LucideRadar, LucideSettings, LucideWorkflow } from '@lucide/angular';
import { OporNavItem } from './nav-item';

type Args = { label: string; count: number; countLabel: string; shortcut: string; isCurrent: boolean; isCollapsed: boolean; disabled: boolean };

const icons = [LucideHouse, LucideRadar, LucideDatabase, LucideWorkflow, LucideChartLine, LucideSettings, LucideFolder, LucideFileText];

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/NavItem',
  component: OporNavItem,
  decorators: [moduleMetadata({ imports: [OporNavItem, ...icons] }), componentWrapperDecorator((story) => `<div style="max-width: 240px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'One destination in the side navigation, or one row of a library tree, on `<a opor-nav-item>` or `<button opor-nav-item>`. `label` is required (it names the item, also collapsed); the icon goes in `[slot=icon-start]`; content after the label (a Badge). `count` on the end side, read as `countLabel`; `shortcut` shows a key. `isCurrent` marks the page you are on (aria-current="page", a filled background, never a bar on the side). `isCollapsed` (or a collapsed group through `OPOR_NAV_GROUP`) shows only the icon, with the label in a Tooltip; a cut label also shows whole in a Tooltip. Tree rows: `isExpanded` and `level`.',
      },
    },
  },
  argTypes: {
    isCurrent: { control: 'boolean' },
    isCollapsed: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: { label: 'Detections', count: 3, countLabel: '3 new', shortcut: 'D', isCurrent: false, isCollapsed: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<nav aria-label="Main"><button opor-nav-item [label]="label" [count]="count" [countLabel]="countLabel" [shortcut]="shortcut" [isCurrent]="isCurrent" [isCollapsed]="isCollapsed" [disabled]="disabled"><svg slot="icon-start" lucideRadar></svg></button></nav>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

const sidebar = (collapsed: boolean) => `<nav aria-label="Main" style="display: grid; gap: var(--opor-space-0-5)">
  <a opor-nav-item href="#" label="Home" isCurrent ${collapsed ? 'isCollapsed' : ''}><svg slot="icon-start" lucideHouse></svg></a>
  <a opor-nav-item href="#" label="Detections" [count]="3" countLabel="3 new" ${collapsed ? 'isCollapsed' : ''}><svg slot="icon-start" lucideRadar></svg></a>
  <a opor-nav-item href="#" label="Databases" shortcut="B" ${collapsed ? 'isCollapsed' : ''}><svg slot="icon-start" lucideDatabase></svg></a>
  <a opor-nav-item href="#" label="Workflows" ${collapsed ? 'isCollapsed' : ''}><svg slot="icon-start" lucideWorkflow></svg></a>
  <a opor-nav-item href="#" label="Settings" ${collapsed ? 'isCollapsed' : ''}><svg slot="icon-start" lucideSettings></svg></a>
</nav>`;

export const Playground: Story = {};
export const Sidebar: Story = { render: () => ({ template: sidebar(false) }) };
export const Collapsed: Story = {
  name: 'Collapsed (icons only)',
  parameters: { docs: { description: { story: 'Hover or tab through: the label shows in a Tooltip and still names each item; the count sits on the corner.' } } },
  render: () => ({ template: sidebar(true) }),
};
export const Tree: Story = {
  name: 'Folder tree',
  render: () => ({
    props: { open: true },
    template: `<nav aria-label="Library" style="display: grid; gap: var(--opor-space-0-5)">
      <button opor-nav-item label="Team" [isExpanded]="open" (click)="open = !open"><svg slot="icon-start" lucideFolder></svg></button>
      @if (open) {
        <a opor-nav-item href="#" label="Nightly batch health" [level]="1" isCurrent><svg slot="icon-start" lucideFileText></svg></a>
        <a opor-nav-item href="#" label="Weekly CPU review" [level]="1"><svg slot="icon-start" lucideFileText></svg></a>
      }
      <button opor-nav-item label="By Orizon" [isExpanded]="false"><svg slot="icon-start" lucideFolder></svg></button>
    </nav>`,
  }),
};
export const LongLabel: Story = {
  name: 'A long label (cut, whole in a tooltip)',
  render: () => ({
    template: `<nav aria-label="Main"><a opor-nav-item href="#" label="Unused indexes on the largest partitioned tables"><svg slot="icon-start" lucideChartLine></svg></a></nav>`,
  }),
};
export const ComingSoon: Story = {
  name: 'Disabled, Coming soon',
  parameters: { docs: { description: { story: 'A disabled item takes no focus: the tooltip goes on a wrapper, which joins the tab order while the item is disabled.' } } },
  render: () => ({
    template: `<nav aria-label="Main"><button opor-nav-item label="Capacity planning" description="Coming soon" disabled isDisabledInteractive><svg slot="icon-start" lucideChartLine></svg></button></nav>`,
  }),
};
