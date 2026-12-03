import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { LucideChartLine, LucideFileText, LucideHouse, LucideListChecks, LucideRadar } from '@lucide/angular';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporNavGroup } from './nav-group';

type Args = { label: string; count: number; countLabel: string; isCollapsible: boolean; isOpen: boolean; isCollapsed: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/NavGroup',
  component: OporNavGroup,
  decorators: [
    moduleMetadata({ imports: [OporNavGroup, OporNavItem, LucideHouse, LucideRadar, LucideListChecks, LucideFileText, LucideChartLine] }),
    componentWrapperDecorator((story) => `<nav aria-label="Main" style="max-width: 240px">${story}</nav>`),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A block of NavItems under a small heading ("Management"), read as a group named by it; without `label` it only groups. `count` sits at the end of the heading, read as `countLabel`. `isCollapsible` turns the heading into a button that folds the rows (`[(isOpen)]`). `isCollapsed` (or a collapsed Sidebar) hides the heading behind a short line and shows the items as icons. It provides `OPOR_NAV_GROUP`, which NavItem reads.',
      },
    },
  },
  args: { label: 'Management', count: 2, countLabel: '2 open actions', isCollapsible: true, isOpen: true, isCollapsed: false },
  render: (args) => ({
    props: args,
    template: `<opor-nav-group [label]="label" [count]="count" [countLabel]="countLabel" [isCollapsible]="isCollapsible" [isOpen]="isOpen" [isCollapsed]="isCollapsed">
      <a opor-nav-item href="#" label="Actions" [count]="2" countLabel="2 open"><svg slot="icon-start" lucideListChecks></svg></a>
      <a opor-nav-item href="#" label="Reports"><svg slot="icon-start" lucideFileText></svg></a>
      <a opor-nav-item href="#" label="Dashboards"><svg slot="icon-start" lucideChartLine></svg></a>
    </opor-nav-group>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Static: Story = { name: 'A heading that does not fold', args: { isCollapsible: false, count: 0 } };
export const Folded: Story = { args: { isOpen: false } };
export const Collapsed: Story = {
  name: 'Collapsed (icons only)',
  parameters: { docs: { description: { story: 'The heading hides behind a short line and still names the group; the items show their labels in tooltips.' } } },
  args: { isCollapsed: true },
};
export const Unlabelled: Story = {
  name: 'Without a heading (the first block)',
  render: () => ({
    template: `<opor-nav-group>
      <a opor-nav-item href="#" label="Overview" isCurrent><svg slot="icon-start" lucideHouse></svg></a>
      <a opor-nav-item href="#" label="Detections" [count]="3" countLabel="3 new"><svg slot="icon-start" lucideRadar></svg></a>
    </opor-nav-group>`,
  }),
};
