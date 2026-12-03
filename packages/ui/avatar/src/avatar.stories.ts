import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporAvatar, OporUserItem } from './avatar';
import { OporBadge } from '@opor/ui/badge';

const meta: Meta<OporAvatar> = {
  title: 'Opor UI/Labels/Avatar',
  component: OporAvatar,
  subcomponents: { OporUserItem },
  decorators: [moduleMetadata({ imports: [OporAvatar, OporUserItem, OporBadge] })],
  parameters: {
    docs: {
      description: {
        component:
          'The initials of `name` in a circle; `shape="square"` for a workspace. `size` `md` (32px) or `sm` (24px). Decorative when the name is written next to it; pass `label` when it stands alone and it is read as an image. `opor-user-item` is an Avatar with the name and the email under it; its default slot goes after the name (a Badge); `isBare` drops the padding (table cells).',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    shape: { control: 'inline-radio', options: ['circle', 'square'] },
  },
  args: { name: 'Grace Hopper', label: 'Grace Hopper', size: 'md', shape: 'circle' },
  render: (args) => ({ props: args, template: `<opor-avatar [name]="name" [label]="label" [size]="size" [shape]="shape" />` }),
};
export default meta;
type Story = StoryObj<OporAvatar>;

export const Playground: Story = {};

export const Variants: Story = {
  name: 'Sizes and shapes',
  render: () => ({
    template: `<div class="sb-row">
      <opor-avatar name="Grace Hopper" label="Grace Hopper" />
      <opor-avatar name="Alan Turing" label="Alan Turing" size="sm" />
      <opor-avatar name="Acme Bank" label="Acme Bank" shape="square" />
      <opor-avatar name="Acme Bank" label="Acme Bank" shape="square" size="sm" />
    </div>`,
  }),
};

export const UserItem: Story = {
  name: 'UserItem',
  render: () => ({
    template: `<div class="sb-stack" style="max-width: 260px">
      <opor-user-item name="Ada Lovelace" email="ada.lovelace@example.com"><opor-badge>You</opor-badge></opor-user-item>
      <opor-user-item name="Grace Hopper" email="grace.hopper@example.com"><opor-badge tone="violet">Admin</opor-badge></opor-user-item>
      <opor-user-item isBare name="A very long name that does not fit in the column" email="a.very.long.address@a-long-domain.example" />
    </div>`,
  }),
};
