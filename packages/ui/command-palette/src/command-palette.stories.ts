import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideDatabase, LucideDynamicIcon, LucideFileSearch, LucideScanSearch, LucideWorkflow, type LucideIconInput } from '@lucide/angular';
import { OporButton } from '@opor/ui/button';
import type { OporCommandGroup, OporCommandItem } from '@opor/primitives/command-palette';
import { OporCommandPalette, OporCommandPaletteIcon, type OporCommandPaletteAnchor } from './command-palette';

const GROUPS: OporCommandGroup[] = [
  {
    title: 'Detections',
    items: [
      { id: 'unused', label: 'Unused indexes', meta: 'Indexes' },
      { id: 'full', label: 'Full scans on large tables', meta: 'Plans' },
      { id: 'locked', label: 'Locked accounts', meta: 'Coming soon', isDisabled: true },
    ],
  },
  {
    title: 'Workflows',
    items: [
      { id: 'nightly', label: 'Nightly load', meta: 'Every day 06:00' },
      { id: 'weekly', label: 'Weekly summary', meta: 'Mondays 08:00' },
    ],
  },
  { title: 'Databases', items: [{ id: 'prod', label: 'PROD_ACME_01', meta: 'Oracle 19c' }] },
];

const ICONS: Record<string, LucideIconInput> = {
  unused: LucideScanSearch,
  full: LucideFileSearch,
  locked: LucideScanSearch,
  nightly: LucideWorkflow,
  weekly: LucideWorkflow,
  prod: LucideDatabase,
};

/** A palette that filters its groups by the query, opened from a button (the page behind is inert while it is open). */
@Component({
  selector: 'opor-command-palette-demo',
  imports: [OporCommandPalette, OporCommandPaletteIcon, OporButton, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [attr.inert]="open() ? '' : null" style="display: flex; gap: var(--opor-space-3); align-items: center">
      <button opor-button (click)="open.set(true)">Search</button>
      @if (picked()) {
        <span>Opened {{ picked() }}</span>
      }
    </div>
    <opor-command-palette [(isOpen)]="open" [(query)]="query" [groups]="groups()" [anchor]="anchor()" (itemSelect)="picked.set($event.label)">
      @if (withIcons()) {
        <ng-template oporCommandPaletteIcon let-item><svg [lucideIcon]="icon(item)"></svg></ng-template>
      }
    </opor-command-palette>
  `,
})
class CommandPaletteDemo {
  readonly withIcons = input(true);
  readonly startQuery = input('');
  readonly anchor = input<OporCommandPaletteAnchor | null>(null);
  readonly open = signal(true);
  readonly query = signal('');
  readonly picked = signal('');
  readonly groups = computed(() => {
    const q = (this.query() || this.startQuery()).toLowerCase();
    return GROUPS.map((g) => ({ ...g, items: g.items.filter((it) => it.label.toLowerCase().includes(q)) }));
  });
  icon(item: OporCommandItem): LucideIconInput {
    return ICONS[item.id];
  }
}

const meta: Meta<CommandPaletteDemo> = {
  title: 'Opor UI/Overlays/CommandPalette',
  component: OporCommandPalette,
  decorators: [moduleMetadata({ imports: [CommandPaletteDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'The ⌘K search over everything: a modal dialog with a field (a combobox) over the results in groups (a listbox). `[(isOpen)]`, `[(query)]`: filter `groups` yourself as the query changes. Up and Down move the active result (`aria-activedescendant`, focus stays in the field, disabled results are skipped), Enter or a click picks it: `itemSelect` gives the item and the palette closes (`isOpenChange(false)`). Escape and the backdrop close it. `label` and `placeholder` default to "Search" and "Search…". An icon per result with `<ng-template oporCommandPaletteIcon let-item>`. `anchor` opens it over the search field it came from. The count of results is announced once typing pauses. It implements `OporOpenState`, so a SearchTrigger points at it with `[controls]`.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<CommandPaletteDemo>;

export const Default: Story = { render: () => ({ template: `<opor-command-palette-demo />` }) };
export const NoIcons: Story = { name: 'Without icons', render: () => ({ template: `<opor-command-palette-demo [withIcons]="false" />` }) };
export const NoResults: Story = { name: 'No results', render: () => ({ template: `<opor-command-palette-demo startQuery="zzz" />` }) };
export const Anchored: Story = {
  name: 'Anchored over its field',
  render: () => ({ template: `<opor-command-palette-demo [anchor]="{ top: 16, left: 120, width: 420 }" />` }),
};
