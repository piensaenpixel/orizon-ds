import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporHealthLight } from './health-light';

type Args = OporHealthLight & { state: 'ok' | 'warning' | 'critical' | 'unknown'; label: string; hasVisibleLabel: boolean; isDecorative: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Labels/HealthLight',
  component: OporHealthLight,
  decorators: [moduleMetadata({ imports: [OporHealthLight] })],
  parameters: {
    docs: {
      description: {
        component:
          'The verdict of a whole thing (a database, the home) as a traffic light, for the hero of a page. `state`: **ok** (green, bottom lamp), **warning** (amber, middle), **critical** (red, top) or **unknown** (no lamp lit). Colour never says it alone: the position of the lit lamp says it too, and the state is always in words. By default the light is an image named by the verdict ("Healthy", "At risk", "Critical", "No data yet"; `label` changes it); `hasVisibleLabel` writes it next to the light; `isDecorative` when the same words are already written beside it. `size="sm"` for a smaller hero. For a state in a list or a row, use Status.',
      },
    },
  },
  argTypes: {
    state: { control: 'inline-radio', options: ['ok', 'warning', 'critical', 'unknown'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    hasVisibleLabel: { control: 'boolean' },
    isDecorative: { control: 'boolean' },
  },
  args: { state: 'warning', size: 'md', label: '', hasVisibleLabel: true, isDecorative: false },
  render: (args) => ({
    props: args,
    template: `<opor-health-light [state]="state" [size]="size" [label]="label" [hasVisibleLabel]="hasVisibleLabel" [isDecorative]="isDecorative" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const States: Story = {
  render: () => ({
    template: `<div class="sb-row" style="gap: var(--opor-space-8)">
      <opor-health-light state="ok" hasVisibleLabel />
      <opor-health-light state="warning" hasVisibleLabel />
      <opor-health-light state="critical" hasVisibleLabel />
      <opor-health-light state="unknown" hasVisibleLabel />
    </div>`,
  }),
};

export const AsImage: Story = {
  name: 'Named as an image',
  parameters: { docs: { description: { story: 'Without a visible label the light is an image named by the verdict.' } } },
  render: () => ({
    template: `<div class="sb-row" style="gap: var(--opor-space-6)">
      <opor-health-light state="ok" /><opor-health-light state="warning" /><opor-health-light state="critical" label="2 databases are failing" />
    </div>`,
  }),
};

export const Hero: Story = {
  name: 'In a hero, decorative',
  parameters: { docs: { description: { story: 'The heading already says the verdict, so the light is decoration.' } } },
  render: () => ({
    template: `<div class="sb-row" style="gap: var(--opor-space-4)">
      <opor-health-light state="critical" isDecorative />
      <div><h2 style="margin: 0; font-size: var(--opor-font-size-xl); font-weight: var(--opor-font-weight-medium)">PROD_ACME_01 is critical</h2><p style="margin: 0">2 detections failing since 06:02.</p></div>
    </div>`,
  }),
};

export const Small: Story = {
  name: 'size="sm"',
  render: () => ({
    template: `<div class="sb-row" style="gap: var(--opor-space-6)"><opor-health-light state="ok" size="sm" hasVisibleLabel /><opor-health-light state="warning" size="sm" hasVisibleLabel /></div>`,
  }),
};
