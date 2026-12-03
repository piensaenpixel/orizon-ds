import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporCard } from '@opor/ui/card';
import { OporField } from '@opor/ui/field';
import { OporTable } from '@opor/ui/table';
import { OporSearchInput, type OporSearchInputSize } from './search-input';

type Args = { label: string; placeholder: string; size: OporSearchInputSize; disabled: boolean };

const detections = ['Blocking sessions', 'Full table scans', 'Index never used', 'Long-running queries', 'Locked statistics', 'Temp space growth'];

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/SearchInput',
  component: OporSearchInput,
  decorators: [moduleMetadata({ imports: [OporSearchInput, OporField, OporCard, OporTable] }), componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'A search box: a magnifier, the field and, while there is text, a button that empties it. Named by the Field around it, else `label`, else "Search"; the placeholder is "Search…" unless given. A form control (`[(value)]`, `formControlName`, `ngModel`). Escape empties it; with nothing typed Escape goes on to what is around it (a popover closes). `resultCount` is announced to screen readers after the person types ("3 results", "No results"). `size`: xs 24, sm 28, md 32 (default), lg 36px; it is as wide as its container.',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    disabled: { control: 'boolean' },
  },
  args: { label: 'Search detections', placeholder: 'Search detections…', size: 'md', disabled: false },
  render: (args) => ({
    props: { ...args, q: '' },
    template: `<opor-search-input [label]="label" [placeholder]="placeholder" [size]="size" [disabled]="disabled" [(value)]="q" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithResults: Story = {
  name: 'Filtering a list (resultCount)',
  render: () => ({
    props: {
      q: 'lo',
      detections,
      columns: [{ key: 'name', label: 'Detection' }],
      filter: (q: string) => detections.filter((d) => d.toLowerCase().includes(q.trim().toLowerCase())).map((name) => ({ name })),
    },
    template: `
      <div class="sb-stack">
        <opor-search-input label="Search detections" [(value)]="q" [resultCount]="filter(q).length" />
        <opor-card><opor-table caption="Detections" isDense [columns]="columns" [rows]="filter(q)" /></opor-card>
      </div>`,
  }),
};

export const InField: Story = {
  name: 'In a Field',
  render: () => ({
    props: { q: '' },
    template: `<opor-field label="Schema" hint="Type part of the name"><opor-search-input placeholder="CORE, BATCH…" [(value)]="q" /></opor-field>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg'] },
    template: `<div class="sb-stack">
      @for (size of sizes; track size) {
        <opor-search-input [size]="size" [label]="'Search, ' + size" />
      }
    </div>`,
  }),
};

export const Disabled: Story = {
  render: () => ({ template: `<opor-search-input disabled value="core" label="Search schemas" />` }),
};
