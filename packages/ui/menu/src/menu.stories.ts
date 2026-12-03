import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideBox, LucideCopy, LucideDatabase, LucideLayers, LucidePencil, LucideServer, LucideTrash2 } from '@lucide/angular';
import { OporButton } from '@opor/ui/button';
import { OporMenu, OporMenuGrid, OporMenuGroup, OporMenuItem, OporMenuLabel, OporMenuSeparator, OporMenuTrigger } from './menu';

type Args = { side: 'top' | 'bottom' | 'start' | 'end'; align: 'start' | 'center' | 'end'; hasCloseOnSelect: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Overlays/Menu',
  component: OporMenu,
  subcomponents: { OporMenuItem, OporMenuGroup, OporMenuLabel, OporMenuSeparator, OporMenuGrid },
  decorators: [
    moduleMetadata({
      imports: [
        OporMenu,
        OporMenuTrigger,
        OporMenuItem,
        OporMenuGroup,
        OporMenuLabel,
        OporMenuSeparator,
        OporMenuGrid,
        OporButton,
        LucidePencil,
        LucideCopy,
        LucideTrash2,
        LucideDatabase,
        LucideServer,
        LucideLayers,
        LucideBox,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A small layer of actions that opens from a button (W3C APG menu button). Put `[oporMenuTrigger]="menu"` on the button. Focus goes to the first item (ArrowUp on the button: the last); the arrows move, wrapping; Home, End and letters jump; Escape closes and gives focus back; Tab closes and moves on; a click outside closes it. Picking an item closes it unless `hasCloseOnSelect` is off. `side` (bottom) and `align` (start) place it; it flips when there is no room. Items: an icon in `[slot=icon-start]` (`tone` colours it), `hint` at the end, `isDanger` for a destructive action, `isChecked` for a choice (with a check), `isCurrent` for where you are, `disabled` (still reachable). MenuGroup heads a few items and names them; MenuSeparator draws a line; MenuLabel is a visual note. `columns` with an `opor-menu-grid` of `isTile` items: a grid of tiles. For a form or an explanation use Popover.',
      },
    },
  },
  argTypes: {
    side: { control: 'inline-radio', options: ['bottom', 'top', 'start', 'end'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    hasCloseOnSelect: { control: 'boolean' },
  },
  args: { side: 'bottom', align: 'start', hasCloseOnSelect: true },
  render: (args) => ({
    props: args,
    template: `
      <button opor-button [oporMenuTrigger]="menu">Actions</button>
      <opor-menu #menu="oporMenu" [side]="side" [align]="align" [hasCloseOnSelect]="hasCloseOnSelect">
        <button opor-menu-item hint="F2"><svg slot="icon-start" lucidePencil></svg>Rename</button>
        <button opor-menu-item><svg slot="icon-start" lucideCopy></svg>Duplicate</button>
        <button opor-menu-item disabled><svg slot="icon-start" lucideLayers></svg>Move to folder</button>
        <opor-menu-separator />
        <button opor-menu-item isDanger><svg slot="icon-start" lucideTrash2></svg>Delete</button>
      </opor-menu>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Open: Story = {
  name: 'Open (groups, a choice, tones)',
  render: () => ({
    props: { view: 'line', open: true },
    template: `
      <div style="min-height: 320px">
        <button opor-button [oporMenuTrigger]="menu">Chart</button>
        <opor-menu #menu="oporMenu" [(isOpen)]="open">
          <opor-menu-label>Last 7 days</opor-menu-label>
          <opor-menu-group label="Show as">
            <button opor-menu-item [isChecked]="view === 'line'" (click)="view = 'line'">Line</button>
            <button opor-menu-item [isChecked]="view === 'bar'" (click)="view = 'bar'">Bars</button>
          </opor-menu-group>
          <opor-menu-separator />
          <opor-menu-group label="Databases">
            <button opor-menu-item tone="green" hint="OK"><svg slot="icon-start" lucideDatabase></svg>PROD_ACME_01</button>
            <button opor-menu-item tone="amber" hint="2 alerts"><svg slot="icon-start" lucideDatabase></svg>PROD_ACME_02</button>
            <button opor-menu-item tone="red" hint="Down"><svg slot="icon-start" lucideDatabase></svg>DWH_01</button>
          </opor-menu-group>
        </opor-menu>
      </div>`,
  }),
};

export const Grid: Story = {
  name: 'Grid of tiles (columns)',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height: 280px">
        <button opor-button [oporMenuTrigger]="apps">Apps</button>
        <opor-menu #apps="oporMenu" columns="2" [(isOpen)]="open">
          <opor-menu-grid>
            <button opor-menu-item isTile isCurrent hint="Oracle · DB2"><svg slot="icon-start" lucideDatabase></svg>Databases</button>
            <button opor-menu-item isTile hint="Mainframe"><svg slot="icon-start" lucideServer></svg>z/OS</button>
            <button opor-menu-item isTile hint="Jobs"><svg slot="icon-start" lucideLayers></svg>Batch SLA</button>
            <button opor-menu-item isTile hint="AWS, Azure"><svg slot="icon-start" lucideBox></svg>Cloud</button>
          </opor-menu-grid>
        </opor-menu>
      </div>`,
  }),
};

export const AtAPoint: Story = {
  name: 'At a point (at)',
  render: () => ({
    props: { open: false, at: null as { x: number; y: number } | null, last: '' },
    template: `
      <div
        role="application"
        aria-label="Canvas: right-click to add a step"
        tabindex="0"
        style="display: grid; place-items: center; height: 200px; border: 1px dashed currentColor; border-radius: 8px"
        (contextmenu)="$event.preventDefault(); at = { x: $event.clientX, y: $event.clientY }; open = true"
      >
        Right-click here{{ last ? ' (added ' + last + ')' : '' }}
      </div>
      <opor-menu label="Add a step" [at]="at" [(isOpen)]="open">
        <button opor-menu-item (click)="last = 'Source'">Source</button>
        <button opor-menu-item (click)="last = 'Filter'">Filter</button>
        <button opor-menu-item (click)="last = 'Output'">Output</button>
      </opor-menu>`,
  }),
};
