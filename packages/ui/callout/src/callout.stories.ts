import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideClock, LucideLock, LucidePlus, LucideScanSearch } from '@lucide/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import { OporCallout } from './callout';

type Args = OporCallout & { text: string; isVisible: boolean; isDismissible: boolean; live: 'off' | 'status' | 'alert' };

const canvas = 'style="display: grid; gap: var(--opor-space-3); padding: var(--opor-space-4); border-radius: var(--opor-radius-md); background: var(--opor-color-background-page)"';

const meta: Meta<Args> = {
  title: 'Opor UI/Containers/Callout',
  component: OporCallout,
  decorators: [
    moduleMetadata({ imports: [OporCallout, OporButton, OporBadge, LucidePlus, LucideClock, LucideLock, LucideScanSearch] }),
    (story) => ({ ...story(), template: `<div style="max-width: 560px">${story().template}</div>` }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'The one banner. Four tones, no neutral: `info` (context), `warning` (needs attention), `success` (it went well), `danger` (broken). Each tone brings its icon (`[slot=icon-start]` replaces it). Optional `title` and an action in `[slot=actions]` (a secondary Button `size="sm"` or a Badge). No forms, fields or extra buttons in the text. `isDismissible` adds an X ("Dismiss", `dismissLabel` changes it) that emits `dismiss`. Icon, first line and action line up on the first row; the action goes under the text when the callout itself is narrow. `size="sm"` for dense panels, `isFloating` over a canvas. Live region: none by default; `live` (or `live="status"`) after something the person did, `live="alert"` only for a failure they caused, and drive it with `isVisible`.',
      },
    },
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['info', 'warning', 'success', 'danger'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    live: { control: 'inline-radio', options: ['off', 'status', 'alert'] },
    isFloating: { control: 'boolean' },
    isDismissible: { control: 'boolean' },
    isVisible: { control: 'boolean' },
  },
  args: { tone: 'info', title: '', text: 'Detections run every night at 06:00 on the last load.', size: 'md', isFloating: false, isDismissible: false, isVisible: true, live: 'off' },
  render: (args) => ({
    props: args,
    template: `<opor-callout [tone]="tone" [title]="title" [size]="size" [isFloating]="isFloating" [live]="live" [isDismissible]="isDismissible" [isVisible]="isVisible">{{ text }}</opor-callout>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

const one = (template: string, name?: string): Story => ({ ...(name ? { name } : {}), render: () => ({ template }) });

export const Info: Story = {};
export const Warning = one(
  `<opor-callout tone="warning">This agent needs <code>slv_oracle.sqlstats</code> to work.<button opor-button size="sm" slot="actions"><svg slot="icon-start" lucidePlus></svg>Add</button></opor-callout>`,
);
export const Success = one(
  `<opor-callout tone="success">GitHub connected · Orizon app in the acme organization · 3 repositories<opor-badge tone="green" slot="actions">Active</opor-badge></opor-callout>`,
);
export const Danger = one(
  `<opor-callout tone="danger" title="Last load failed">ORA-01017 on PROD_ACME_01 at 06:02. Detections on this database use yesterday’s data.<button opor-button size="sm" slot="actions">Retry</button></opor-callout>`,
);
export const WithTitle = one(`<opor-callout title="Weekly summary">Orizon writes it every Monday at 08:00 from this report’s widgets.</opor-callout>`, 'With title');
export const Wrapping = one(
  `<div style="max-width: 380px"><opor-callout tone="warning">This table hasn’t been loaded for PROD_ACME_01 yet. Detections that use it will have no data until it’s loaded.<button opor-button size="sm" slot="actions">Load</button></opor-callout></div>`,
  'Wrapping text with action',
);
export const NarrowContainer = one(
  `<div class="sb-stack" style="max-width: 260px">
    <opor-callout tone="danger">The user can’t read <code>CONTROL_MANAGEMENT_PACK_ACCESS</code>. Grant SELECT on it and test again.<button opor-button size="sm" slot="actions">Test again</button></opor-callout>
    <opor-callout isDismissible>Orizon answered from the last 7 days of PROD_ACME_01.</opor-callout>
    <opor-callout tone="warning" isDismissible>Some sources are still loading.<button opor-button size="sm" slot="actions">Load</button></opor-callout>
  </div>`,
  'Narrow container',
);
export const CustomIcon = one(
  `<opor-callout><svg slot="icon-start" lucideClock></svg>Not running in any workflow yet. Activate it to start building history and metrics.</opor-callout>`,
  'Custom icon',
);
export const Small = one(`<opor-callout size="sm" tone="success">Connected. The next run uses it.</opor-callout>`, 'size="sm"');
export const Floating = one(
  `<div ${canvas}><opor-callout isFloating><svg slot="icon-start" lucideLock></svg>Orizon runs this on its own when each database’s historical load finishes. To adapt it, duplicate it.</opor-callout></div>`,
  'isFloating',
);
export const AllTones = one(
  `<div class="sb-stack">
    <opor-callout>Info: context and what Orizon explains.</opor-callout>
    <opor-callout tone="warning">Warning: something is missing or needs action.<button opor-button size="sm" slot="actions">Load</button></opor-callout>
    <opor-callout tone="success">Success: it went well.<opor-badge tone="green" slot="actions">Active</opor-badge></opor-callout>
    <opor-callout tone="danger" title="Danger">Something is broken.</opor-callout>
  </div>`,
  'All tones',
);
export const Dismiss: Story = {
  name: 'isDismissible',
  render: () => ({
    props: { shown: [true, true, true] },
    template: `<div ${canvas}>
      @if (shown[0]) {
        <opor-callout isFloating isDismissible (dismiss)="shown[0] = false"><svg slot="icon-start" lucideScanSearch></svg>With <code>ora_sqlstats</code> you can enable 3 detections.<button opor-button size="sm" slot="actions">Enable</button></opor-callout>
      }
      @if (shown[1]) {
        <opor-callout size="sm" isDismissible dismissLabel="Close the suggestions" (dismiss)="shown[1] = false">Two steps fit after this source.</opor-callout>
      }
      @if (shown[2]) {
        <opor-callout tone="warning" isDismissible (dismiss)="shown[2] = false">Some sources are still loading.</opor-callout>
      }
    </div>`,
  }),
};
export const Live: Story = {
  name: 'live, after an action',
  parameters: {
    docs: { description: { story: 'Keep the callout rendered and drive it with `isVisible`: the region is mounted from the start and says the text when it appears.' } },
  },
  render: () => ({
    props: { state: null as null | 'ok' | 'fail' },
    template: `<div class="sb-stack">
      <div class="sb-row"><button opor-button size="sm" (click)="state = 'ok'">Test connection</button><button opor-button size="sm" (click)="state = 'fail'">Test (fails)</button></div>
      <div>
        <opor-callout live size="sm" tone="success" [isVisible]="state === 'ok'">Connected. The next run uses it.</opor-callout>
        <opor-callout live="alert" size="sm" tone="danger" [isVisible]="state === 'fail'">Test failed: ORA-12541, no listener on db01:1521.</opor-callout>
      </div>
    </div>`,
  }),
};
export const InsideContent: Story = {
  name: 'A badge and a link inside',
  render: () => ({
    props: { tones: [['info', 'blue'], ['warning', 'amber'], ['success', 'green'], ['danger', 'red']] },
    template: `<div class="sb-stack">
      @for (t of tones; track t[0]) {
        <opor-callout [tone]="$any(t[0])">Text with <a href="#guide">a link to the guide</a>.<opor-badge [tone]="$any(t[1])" slot="actions">{{ t[0] }}</opor-badge></opor-callout>
      }
      <div ${canvas}>
        @for (t of tones.slice(1); track t[0]) {
          <opor-callout isFloating [tone]="$any(t[0])">Floating with <a href="#guide">a link</a>.</opor-callout>
        }
      </div>
    </div>`,
  }),
};
