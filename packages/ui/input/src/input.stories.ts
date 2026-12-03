import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporField } from '@opor/ui/field';
import { OporInput } from './input';

type Args = OporInput & { placeholder: string; disabled: boolean; isInvalid: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/Input',
  component: OporInput,
  decorators: [moduleMetadata({ imports: [OporInput, OporField] }), componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'A text field on the native element (`input[opor-input]`, or `textarea[opor-input]` for several lines), so reactive and template forms work through Angular\'s own value accessor. Wrap it in `opor-field` for a label, a hint and an error (see Inputs/Field). `size`: **md** (32px, the default, beside a md Button) or **sm** (28px) for toolbars and headers; xs and lg also exist. `isMono` for SQL, identifiers and numbers. `variant="inline"` for a short value typed inside a sentence (PresetSelect\'s free field); `variant="bare"` for a word edited where it is read, in its own font (InlineEdit\'s name). Outside a Field, give it an `aria-label`, and `isInvalid` sets aria-invalid.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    isMono: { control: 'boolean' },
    isInvalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
  args: { placeholder: 'Workflow name', size: 'md', isMono: false, isInvalid: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<input opor-input aria-label="Workflow name" [size]="size" [isMono]="isMono" [isInvalid]="isInvalid" [disabled]="disabled" [placeholder]="placeholder" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const InAField: Story = {
  name: 'In a Field',
  render: () => ({ template: `<opor-field label="Workflow name" hint="Visible to everyone in the workspace"><input opor-input value="Nightly index review" /></opor-field>` }),
};
export const Mono: Story = { render: () => ({ template: `<input opor-input isMono value="g0dq3zh1x8k2p" aria-label="SQL_ID" />` }) };
export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div class="sb-stack">
      @for (size of sizes; track size) {
        <input opor-input [size]="size" [placeholder]="'Filter (' + size + ')'" [attr.aria-label]="'Filter, ' + size" />
      }
    </div>`,
  }),
};
export const Invalid: Story = {
  name: 'Invalid, outside a Field',
  render: () => ({ template: `<input opor-input isInvalid value="PROD ACME" aria-label="Database name" />` }),
};
export const Disabled: Story = { render: () => ({ template: `<input opor-input disabled value="PROD_ACME_01" aria-label="Database" />` }) };
export const Inline: Story = {
  name: 'Inline (inside a sentence)',
  render: () => ({
    props: { days: '45' },
    template: `<p>Keep for <input opor-input variant="inline" isMono aria-label="Days" [style.width.ch]="days.length + 2" [value]="days" (input)="days = $any($event.target).value" /> days</p>`,
  }),
};
export const Bare: Story = {
  name: 'Bare (a name edited in place)',
  render: () => ({
    props: { name: 'Nightly batch health' },
    template: `<h2 style="margin: 0"><input opor-input variant="bare" aria-label="Dashboard name" [style.width.ch]="name.length + 2" [value]="name" (input)="name = $any($event.target).value" /></h2>`,
  }),
};
export const Readonly: Story = { render: () => ({ template: `<input opor-input readonly value="ora_sql_stats" aria-label="Table" />` }) };
export const Textarea: Story = {
  render: () => ({ template: `<opor-field label="Notes"><textarea opor-input rows="4" placeholder="Why it is not a problem…"></textarea></opor-field>` }),
};
