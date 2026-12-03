import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import { OporInput } from '@opor/ui/input';
import { OporSearchInput } from '@opor/ui/search-input';
import { OporSegment, OporSegmented } from '@opor/ui/segmented';
import { OporSelect } from '@opor/ui/select';
import { OporSettingBar, OporSettingBlock, OporSettingGroup, OporSettingRow } from './setting';

type Args = OporSettingGroup & { title: string; level: number | undefined };

const meta: Meta<Args> = {
  title: 'Opor UI/Containers/Settings',
  component: OporSettingGroup,
  subcomponents: { OporSettingRow, OporSettingBlock, OporSettingBar },
  decorators: [
    moduleMetadata({
      imports: [OporSettingGroup, OporSettingRow, OporSettingBlock, OporSettingBar, OporBadge, OporButton, OporInput, OporSelect, OporSegmented, OporSegment, OporSearchInput],
    }),
    (story) => ({ ...story(), template: `<div style="max-width: 640px">${story().template}</div>` }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'SettingGroup is a section of settings: a heading (a real h2 to h6 from the surface, h3 in a Modal; or `level`), a `description` and `[slot=actions]` on the end side, over one card split by hairlines. SettingRow is one setting: a title, a description and its control. It names its control the way a Field does: `[(isChecked)]` brings its own Toggle; one control that works in a Field (Input, Select, Segmented…) is named by the title and described by the description; a button, an InlineEdit or several controls keep their own names, and the row is a group named by the title and described by the description (so do not point the controls at the description again). Settings groups are not landmarks unless `isRegion`. SettingBlock is free content with a row\'s padding; SettingBar a row of controls (filters, an inline form; on `<form opor-setting-bar>` Enter submits).',
      },
    },
  },
  args: { title: 'Notifications', description: 'Where Orizon tells you about new findings.', level: undefined },
  argTypes: { level: { control: 'select', options: [undefined, 2, 3, 4, 5, 6] } },
  render: (args) => ({
    props: { ...args, email: true, digest: false, channel: 'Chat', retention: '90 days' },
    template: `
      <opor-setting-group [title]="title" [description]="description" [level]="level">
        <opor-badge slot="actions" tone="green">On</opor-badge>
        <opor-setting-row title="Email me" description="One email per new finding." [(isChecked)]="email" />
        <opor-setting-row title="Weekly digest" description="A summary every Monday at 08:00." [(isChecked)]="digest" />
        <opor-setting-row title="Channel" description="Where alerts go.">
          <opor-segmented [(value)]="channel">
            <button opor-segment value="Chat">Chat</button>
            <button opor-segment value="Email">Email</button>
            <button opor-segment value="Webhook">Webhook</button>
          </opor-segmented>
        </opor-setting-row>
        <opor-setting-row title="Retention" description="How long findings are kept.">
          <opor-select [options]="['30 days', '90 days', '1 year']" [(value)]="retention" />
        </opor-setting-row>
        <opor-setting-row title="Webhook URL" description="Called on every new finding.">
          <input opor-input placeholder="https://hooks.example.com/acme" />
        </opor-setting-row>
        <opor-setting-row title="API key" description="Used by the agent to send data.">
          <button opor-button size="sm">Rotate key</button>
        </opor-setting-row>
      </opor-setting-group>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const BarAndBlock: Story = {
  name: 'SettingBar and SettingBlock',
  render: () => ({
    props: { invites: ['ana@example.com'], draft: '', q: '' },
    template: `
      <opor-setting-group title="Members">
        <form opor-setting-bar (submit)="$event.preventDefault(); draft && invites.push(draft); draft = ''">
          <input opor-input aria-label="Email to invite" placeholder="name@example.com" [value]="draft" (input)="draft = $any($event.target).value" />
          <button opor-button type="submit" variant="primary" size="sm">Invite</button>
        </form>
        <opor-setting-bar>
          <opor-search-input label="Filter members" [(value)]="q" />
        </opor-setting-bar>
        <opor-setting-block>
          <p style="margin: 0">{{ invites.length }} invited: {{ invites.join(', ') }}</p>
        </opor-setting-block>
      </opor-setting-group>`,
  }),
};

export const StandaloneCard: Story = {
  name: 'A row on its own (hasCard)',
  render: () => ({
    props: { on: true },
    template: `<opor-setting-row hasCard title="Let the agent act" description="It can open tickets and pause loads without asking." [(isChecked)]="on" />`,
  }),
};
