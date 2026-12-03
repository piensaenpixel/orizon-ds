import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideHash } from '@lucide/angular';
import { OporField } from '@opor/ui/field';
import { OporSegmented, OporSegment } from '@opor/ui/segmented';
import { OporAiPrompt, type OporAiPromptSize, type OporAiPromptVariant } from './ai-prompt';

type Args = {
  label: string;
  placeholder: string;
  variant: OporAiPromptVariant;
  size: OporAiPromptSize;
  loading: boolean;
  disabled: boolean;
  isMono: boolean;
  hint: string;
  error: string;
  rows?: number;
};

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/AiPrompt',
  component: OporAiPrompt,
  decorators: [
    moduleMetadata({ imports: [OporAiPrompt, OporField, OporSegmented, OporSegment, LucideHash] }),
    (story) => ({ ...story(), template: `<div style="max-width: 560px">${story().template}</div>` }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A text field and its send button in one box: ask the agent, write a SQL_ID, a chat input. A form control (`[(value)]`, `formControlName`, `ngModel`); a Field names and describes it, or `label`. One line by default (Enter sends); `rows` makes it a textarea (Shift+Enter is a new line) with `hint` under it. `variant="ai"` (the default) draws the AI edge and the sparkles icon; `variant="default"` is for input that is not for the agent. The round send button is named “Send” and is off while the field is empty; `submitVariant="text"` shows `submitLabel` as a primary Button, `[hasSubmit]="false"` removes it. `loading` shows a spinner and blocks sending without moving focus. `error` says what is wrong under the box, and is announced when it appears later. Slots: `[slot=header]` above the field, `[slot=start]` before it, `[slot=icon-start]` replaces the icon.',
      },
    },
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['ai', 'default'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  args: { label: 'Ask Acme', placeholder: 'Ask about this database…', variant: 'ai', size: 'md', loading: false, disabled: false, isMono: false, hint: '', error: '' },
  render: (args) => ({
    props: { ...args, v: '', sent: '' },
    template: `
      <opor-ai-prompt [label]="label" [placeholder]="placeholder" [variant]="variant" [size]="size" [loading]="loading" [disabled]="disabled" [isMono]="isMono" [hint]="hint" [error]="error" [rows]="rows" [(value)]="v" (send)="sent = $event; v = ''" />
      <p style="margin: var(--opor-space-2) 0 0; color: var(--opor-color-text-muted)">{{ sent ? 'Sent: ' + sent : 'Type and press Enter' }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Multiline: Story = {
  name: 'Several lines',
  args: { rows: 3, hint: 'Shift+Enter for a new line' },
};

export const InAField: Story = {
  name: 'In a Field (not AI)',
  render: () => ({
    props: { v: '' },
    template: `
      <opor-field label="SQL_ID" hint="13 characters, from V$SQL">
        <opor-ai-prompt variant="default" isMono placeholder="g0dq3zh1x8k2p" submitVariant="text" submitLabel="Look up" [(value)]="v">
          <svg slot="icon-start" lucideHash></svg>
        </opor-ai-prompt>
      </opor-field>`,
  }),
};

export const WithError: Story = {
  name: 'With an error',
  render: () => ({
    template: `<opor-ai-prompt label="SQL_ID" variant="default" isMono value="g0dq3" error="A SQL_ID has 13 characters." />`,
  }),
};

export const Loading: Story = {
  render: () => ({
    template: `<opor-ai-prompt label="Ask Acme" placeholder="Ask about this database…" loading />`,
  }),
};

export const WithModes: Story = {
  name: 'With a mode switch (slots)',
  render: () => ({
    props: { mode: 'ask', v: '' },
    template: `
      <opor-ai-prompt label="Message" [placeholder]="mode === 'ask' ? 'Ask about this database…' : 'Describe the workflow…'" [(value)]="v">
        <opor-segmented slot="start" size="sm" label="Mode" [(value)]="mode">
          <button opor-segment value="ask">Ask</button>
          <button opor-segment value="build">Build</button>
        </opor-segmented>
      </opor-ai-prompt>`,
  }),
};
