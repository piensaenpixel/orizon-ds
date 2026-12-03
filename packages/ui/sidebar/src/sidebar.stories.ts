import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import {
  LucideChartLine,
  LucideDatabase,
  LucideFileText,
  LucideLayoutGrid,
  LucideListChecks,
  LucidePlug,
  LucideScanSearch,
  LucideSettings,
  LucideTriangleAlert,
  LucideWorkflow,
} from '@lucide/angular';
import { OporNavGroup } from '@opor/ui/nav-group';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporSidebar } from './sidebar';

const workspaces = [
  { value: 'acme-prod', label: 'Acme · Production' },
  { value: 'acme-lab', label: 'Acme · Lab' },
  { value: 'acme', label: 'Acme Bank' },
];

const logo = `<a slot="logo" href="#" aria-label="Orizon home" style="display: inline-flex; align-items: center; gap: var(--opor-space-2); color: var(--opor-color-text); text-decoration: none; font-weight: var(--opor-font-weight-semibold); font-size: var(--opor-font-size-base)">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /></svg>
  @if (!collapsed) { <span>Orizon</span> }
</a>`;

const menu = `
  <opor-nav-group>
    <a opor-nav-item href="#" label="Overview" [isCurrent]="current === 'overview'" (click)="current = 'overview'"><svg slot="icon-start" lucideLayoutGrid></svg></a>
    <a opor-nav-item href="#" label="Databases" [count]="4" countLabel="4 databases" [isCurrent]="current === 'databases'" (click)="current = 'databases'"><svg slot="icon-start" lucideDatabase></svg></a>
    <a opor-nav-item href="#" label="Workflows" [isCurrent]="current === 'workflows'" (click)="current = 'workflows'"><svg slot="icon-start" lucideWorkflow></svg></a>
    <a opor-nav-item href="#" label="Detections" [count]="12" countLabel="12 detections" [isCurrent]="current === 'detections'" (click)="current = 'detections'"><svg slot="icon-start" lucideScanSearch></svg></a>
    <a opor-nav-item href="#" label="Findings" [count]="3" countLabel="3 new findings" [isCurrent]="current === 'findings'" (click)="current = 'findings'"><svg slot="icon-start" lucideTriangleAlert></svg></a>
    <a opor-nav-item href="#" label="Dashboards" [isCurrent]="current === 'dashboards'" (click)="current = 'dashboards'"><svg slot="icon-start" lucideChartLine></svg></a>
  </opor-nav-group>
  <opor-nav-group label="Management" isCollapsible [count]="2" countLabel="2 open actions">
    <a opor-nav-item href="#" label="Actions" [count]="2" countLabel="2 open" [isCurrent]="current === 'actions'" (click)="current = 'actions'"><svg slot="icon-start" lucideListChecks></svg></a>
    <a opor-nav-item href="#" label="Reports" [isCurrent]="current === 'reports'" (click)="current = 'reports'"><svg slot="icon-start" lucideFileText></svg></a>
  </opor-nav-group>
  <opor-nav-group slot="footer">
    <a opor-nav-item href="#" label="Integrations" [isCurrent]="current === 'integrations'" (click)="current = 'integrations'"><svg slot="icon-start" lucidePlug></svg></a>
    <button opor-nav-item label="Settings" aria-haspopup="dialog"><svg slot="icon-start" lucideSettings></svg></button>
  </opor-nav-group>`;

type Args = { hasToggle: boolean; isCollapsed: boolean; workspaceLabel: string; label: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/Sidebar',
  component: OporSidebar,
  decorators: [
    moduleMetadata({
      imports: [
        OporSidebar,
        OporNavGroup,
        OporNavItem,
        LucideLayoutGrid,
        LucideDatabase,
        LucideWorkflow,
        LucideScanSearch,
        LucideTriangleAlert,
        LucideChartLine,
        LucideListChecks,
        LucideFileText,
        LucidePlug,
        LucideSettings,
      ],
    }),
  ],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The side menu: a navigation landmark ("Main") with the logo (`[slot=logo]`), the workspace selector under its label (`workspaces`, `[(workspace)]`, `workspaceLabel`), NavGroups of NavItems (a count per item with `count`) and a footer (`[slot=footer]`). `hasToggle` adds a "Collapse menu" toggle; `[(isCollapsed)]` shows only icons, collapsing every group and item inside. The current page is a NavItem with `isCurrent`: a fill and medium weight, never a bar on the side.',
      },
    },
  },
  args: { hasToggle: true, isCollapsed: false, workspaceLabel: '', label: '' },
  render: (args) => ({
    props: { ...args, workspaces, workspace: 'acme-prod', current: 'databases', collapsed: args.isCollapsed },
    template: `<div style="display: flex; height: 640px; background: var(--opor-color-surface)">
      <opor-sidebar [hasToggle]="hasToggle" [label]="label" [workspaceLabel]="workspaceLabel" [workspaces]="workspaces" [(workspace)]="workspace" [isCollapsed]="isCollapsed" (isCollapsedChange)="collapsed = $event">
        ${logo}
        ${menu}
      </opor-sidebar>
      <main style="flex: 1; padding: var(--opor-space-6); color: var(--opor-color-text-secondary); font-size: var(--opor-font-size-md)">Workspace: {{ workspace }} · Page: {{ current }}</main>
    </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Onboarding: Story = {
  name: 'The onboarding side menu',
  parameters: {
    docs: {
      description: {
        story: 'The full menu as the onboarding uses it: logo, workspace selector, the main items with counts, a collapsible "Management" group, and Integrations and Settings pinned at the bottom. Press the toggle to collapse it to icons.',
      },
    },
  },
};
export const Collapsed: Story = { name: 'Collapsed (icons only)', args: { isCollapsed: true } };
export const NoWorkspaces: Story = {
  name: 'Without a workspace selector',
  render: () => ({
    props: { current: 'overview', collapsed: false },
    template: `<div style="display: flex; height: 520px"><opor-sidebar>${logo}${menu}</opor-sidebar></div>`,
  }),
};
