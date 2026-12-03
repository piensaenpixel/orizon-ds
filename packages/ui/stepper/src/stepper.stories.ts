import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporStepper } from './stepper';

type Args = OporStepper & { current: number; reached?: number; label?: string };

const steps = ['Connect', 'Choose sources', 'Load', 'Review'];
const side = 'style="display: block; max-width: 256px"';

const meta: Meta<Args> = {
  title: 'Opor UI/Navigation/Stepper',
  component: OporStepper,
  decorators: [moduleMetadata({ imports: [OporStepper] })],
  parameters: {
    docs: {
      description: {
        component:
          'The steps of a wizard, as a navigation with an ordered list. The current step is filled and said as "current step" (`aria-current="step"`); done steps get a green check and a hidden ", done". Steps are buttons that go back (or forward) to a step: `(stepChange)` gives the index, and the page sets `current`. `reached` is the last step the person can go to; later ones are disabled. `orientation="vertical"` is the list for the side column of a long wizard, with an optional `heading` that also names the navigation; otherwise `label` names it ("Steps" by default). Never a bar on the side.',
      },
    },
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    current: { control: { type: 'number', min: 0, max: 3 } },
    reached: { control: { type: 'number', min: 0, max: 3 } },
    heading: { control: 'text' },
    label: { control: 'text' },
  },
  args: { steps, current: 1, orientation: 'vertical', heading: 'Set up Oracle' },
  render: (args) => ({
    props: args,
    template: `<opor-stepper ${side} [steps]="steps" [current]="current" [reached]="reached" [orientation]="orientation" [heading]="heading" [label]="label" (stepChange)="current = $event" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Vertical: Story = {
  name: 'Vertical (side of a wizard)',
  args: { current: 2, orientation: 'vertical', heading: 'Set up Oracle' },
};

export const VerticalReached: Story = {
  name: 'Vertical, going back to a step',
  parameters: { docs: { description: { story: 'On step 2 after reaching step 3: steps 1 to 3 can be picked, step 4 is disabled.' } } },
  args: { current: 1, reached: 2, orientation: 'vertical', heading: 'Set up Oracle' },
};

export const VerticalWithoutHeading: Story = {
  name: 'Vertical, no heading',
  args: { current: 0, orientation: 'vertical', heading: undefined, label: 'Set up Oracle' },
};

export const Horizontal: Story = {
  args: { current: 1, orientation: 'horizontal', heading: undefined },
  render: (args) => ({
    props: args,
    template: `<opor-stepper [steps]="steps" [current]="current" [reached]="reached" orientation="horizontal" (stepChange)="current = $event" />`,
  }),
};

export const HorizontalReached: Story = {
  name: 'Horizontal, going back to a step',
  args: { current: 1, reached: 3, orientation: 'horizontal', heading: undefined },
  render: (args) => ({
    props: args,
    template: `<opor-stepper [steps]="steps" [current]="current" [reached]="reached" orientation="horizontal" (stepChange)="current = $event" />`,
  }),
};
