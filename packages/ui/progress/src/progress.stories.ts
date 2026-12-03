import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporMeter, OporProgressBar, type OporProgressSize, type OporProgressTone } from './progress';

type Args = {
  label: string;
  value: number;
  max: number;
  tone: OporProgressTone;
  size: OporProgressSize;
  isLabelVisible: boolean;
  isValueVisible: boolean;
  isInline: boolean;
  hasEndMark: boolean;
  isMono: boolean;
};

const meta: Meta<Args> = {
  title: 'Opor UI/Data/ProgressBar and Meter',
  component: OporProgressBar,
  decorators: [
    moduleMetadata({ imports: [OporProgressBar, OporMeter] }),
    (story) => ({ ...story(), template: `<div style="max-width: 420px">${story().template}</div>` }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'ProgressBar (`role="progressbar"`): how far a task has got; `[value]="null"` when there is no way to tell. Meter (`role="meter"`): how much of something there is; never indeterminate. Named by `label` (on screen with `isLabelVisible`) or `labelledBy`; `valueText` is what is said and shown (default, the percentage); `isValueVisible` writes it. `isInline` puts label, bar and value on a row (`labelWidth` lines up a list); `segments` draws separate pieces; `mark` draws a reference tick. Tones: neutral, green, amber, red, violet (the agent), blue (data). `size` md 6px, sm 4px. `isDecorative` when the number is already written next to it; `hasEndMark=false` only then too.',
      },
    },
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'green', 'amber', 'red', 'violet', 'blue'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    value: { control: { type: 'range', min: 0, max: 7, step: 1 } },
  },
  args: { label: 'Analyzing history', value: 3, max: 7, tone: 'neutral', size: 'md', isLabelVisible: true, isValueVisible: true, isInline: false, hasEndMark: true, isMono: false },
  render: (args) => ({
    props: args,
    template: `<opor-progress-bar [label]="label" [value]="value" [max]="max" [valueText]="value + ' of ' + max + ' steps'" [tone]="tone" [size]="size" [isLabelVisible]="isLabelVisible" [isValueVisible]="isValueVisible" [isInline]="isInline" [hasEndMark]="hasEndMark" [isMono]="isMono" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

const one = (template: string, name?: string): Story => ({ ...(name ? { name } : {}), render: () => ({ template }) });

export const ProgressBar: Story = {};
export const Indeterminate = one(`<opor-progress-bar [value]="null" label="Reading the AWR snapshots" isLabelVisible />`);
export const MeterInlineList = one(
  `<div class="sb-stack">
    <opor-meter label="PROD_ACME_01" isMono isLabelVisible isValueVisible isInline labelWidth="120" [value]="82" tone="red" />
    <opor-meter label="PROD_ACME_02" isMono isLabelVisible isValueVisible isInline labelWidth="120" [value]="54" tone="amber" />
    <opor-meter label="DWH_01" isMono isLabelVisible isValueVisible isInline labelWidth="120" [value]="23" tone="green" />
  </div>`,
  'Meter, inline list',
);
export const Tones = one(
  `<div class="sb-stack">
    <opor-meter label="Neutral" [value]="64" isLabelVisible isValueVisible />
    <opor-meter label="Green" [value]="64" tone="green" isLabelVisible isValueVisible />
    <opor-meter label="Amber" [value]="64" tone="amber" isLabelVisible isValueVisible />
    <opor-meter label="Red" [value]="64" tone="red" isLabelVisible isValueVisible />
    <opor-meter label="Violet (the agent)" [value]="64" tone="violet" isLabelVisible isValueVisible />
    <opor-meter label="Blue (data)" [value]="64" tone="blue" isLabelVisible isValueVisible />
  </div>`,
);
export const Small = one(`<opor-progress-bar label="Load" size="sm" [value]="40" isLabelVisible isValueVisible />`, 'size="sm"');
export const Segments = one(
  `<div class="sb-stack">
    <opor-progress-bar label="Stage" isLabelVisible [value]="2" [max]="5" [segments]="5" valueText="Analysis, 2 of 5" isValueVisible />
    <opor-progress-bar label="Stage" isLabelVisible [value]="5" [max]="5" [segments]="5" valueText="Done" isValueVisible tone="green" />
    <opor-progress-bar label="Stage" isLabelVisible [value]="3" [max]="5" [segments]="5" valueText="Blocked" isValueVisible tone="red" />
  </div>`,
  'Segments (stage)',
);
export const Decorative = one(
  `<div class="sb-row" style="flex-wrap: nowrap"><span style="font-family: var(--opor-font-family-mono)">CORE</span><opor-meter isDecorative [value]="4" [max]="12" [hasEndMark]="false" style="flex: 1" /><span>4 of 12</span></div>`,
  'Decorative, number beside it',
);
export const WithMark = one(
  `<div class="sb-stack">
    <opor-meter label="Your CPU" isLabelVisible isValueVisible [value]="72" [mark]="48" tone="violet" />
    <p style="margin: 0">The mark is the peers’ average, 48%.</p>
  </div>`,
  'Meter with a peers mark',
);
