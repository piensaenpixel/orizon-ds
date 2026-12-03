import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporStatus, OporStatusDot } from './status';

type Args = OporStatus & { text: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Labels/Status',
  component: OporStatus,
  subcomponents: { OporStatusDot },
  decorators: [moduleMetadata({ imports: [OporStatus, OporStatusDot] })],
  parameters: {
    docs: {
      description: {
        component:
          'A live state written in text with a dot ("In use", "Failed"). The text is required: the dot repeats the state in colour, it never replaces it. Tones: **green** ok, **amber** needs attention, **red** broken, **violet** the agent, **blue** informative, **neutral** idle. `isPulsing` while something runs (still with reduced motion). `opor-status-dot` alone where space is tight, next to a text that says the state; on its own give it a `label`, which makes it an image with that name.',
      },
    },
  },
  argTypes: {
    tone: { control: 'select', options: ['green', 'amber', 'red', 'violet', 'blue', 'neutral'] },
    isPulsing: { control: 'boolean' },
  },
  args: { tone: 'green', text: 'In use', isPulsing: false },
  render: (args) => ({ props: args, template: `<opor-status [tone]="tone" [isPulsing]="isPulsing">{{ text }}</opor-status>` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => ({
    template: `<div class="sb-stack">
      <opor-status tone="green">In use</opor-status>
      <opor-status tone="amber">Source not loaded</opor-status>
      <opor-status tone="red">Failed</opor-status>
      <opor-status tone="violet" isPulsing>Agent running</opor-status>
      <opor-status tone="blue">Preview</opor-status>
      <opor-status tone="neutral">Paused</opor-status>
    </div>`,
  }),
};

export const Dots: Story = {
  name: 'StatusDot',
  parameters: {
    docs: { description: { story: 'Next to a text that says the state the dot is decoration. On its own it needs a `label`. `size="sm"` is 6px.' } },
  },
  render: () => ({
    template: `<div class="sb-stack">
      <div class="sb-row">
        <opor-status-dot tone="green" label="Healthy" /><opor-status-dot tone="amber" label="At risk" /><opor-status-dot tone="red" label="Failed" />
        <opor-status-dot tone="violet" label="Agent" /><opor-status-dot tone="blue" label="Informative" /><opor-status-dot tone="neutral" label="Idle" />
      </div>
      <div class="sb-row"><opor-status-dot tone="green" isPulsing /><span>Nightly batch is running</span></div>
      <div class="sb-row"><opor-status-dot tone="amber" size="sm" /><span>PROD_ACME_01 · source not loaded (sm)</span></div>
    </div>`,
  }),
};
