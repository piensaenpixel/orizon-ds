import { signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporCheckIcon, type OporCheckState } from '@opor/ui/check-icon';
import { OporListRow, OporListRows } from '@opor/ui/list-row';
import { OporDropZone } from './drop-zone';

type Args = { label: string; hint: string; accept: string; isMultiple: boolean; disabled: boolean };
type Upload = { name: string; state: OporCheckState; result: string };

const meta: Meta<Args> = {
  title: 'Opor UI/Inputs/DropZone',
  component: OporDropZone,
  decorators: [moduleMetadata({ imports: [OporDropZone, OporCheckIcon, OporListRows, OporListRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'A dashed button to pick files or drop them on. `label` says what to drop and names the button, `hint` the formats (it describes the button). A click, Enter or Space opens the file picker with `accept` and `isMultiple`, so the keyboard uploads as dragging does; `(files)` gets the files. While files are dragged over it, it takes the AI tint and says “Drop to add”. `[hasPicker]="false"` only emits `(pick)` (a demo that pretends a file was chosen). `[slot=icon]` replaces the upload icon.',
      },
    },
  },
  args: { label: 'Drop an AWR report or click to pick one', hint: 'HTML or TXT, up to 20 MB', accept: '.html,.txt', isMultiple: false, disabled: false },
  render: (args) => ({
    props: { ...args, names: '' },
    template: `
      <div style="max-width: 420px">
        <opor-drop-zone [label]="label" [hint]="hint" [accept]="accept" [isMultiple]="isMultiple" [disabled]="disabled" (files)="names = $event.map(f => f.name).join(', ')" />
        <p style="margin: var(--opor-space-2) 0 0; color: var(--opor-color-text-muted)">{{ names || 'No file yet' }}</p>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const WithUploads: Story = {
  name: 'With the files it took',
  parameters: {
    docs: {
      description: {
        story: 'The files picked or dropped, as static ListRows: a CheckIcon in `[slot=start]` (decorative) and the result in words in `meta`.',
      },
    },
  },
  render: () => {
    const uploads = signal<Upload[]>([]);
    const take = (files: File[]) => {
      const added = files.map((f) => ({ name: f.name, state: 'run' as OporCheckState, result: 'Uploading' }));
      uploads.update((list) => [...list, ...added]);
      setTimeout(() => uploads.update((list) => list.map((u) => (u.state === 'run' ? { ...u, state: 'ok', result: 'Uploaded' } : u))), 1200);
    };
    return {
      props: { uploads, take },
      template: `
        <div class="sb-stack" style="max-width: 420px">
          <opor-drop-zone label="Drop CSV files or click to pick them" hint="CSV, up to 5 MB each" accept=".csv" isMultiple (files)="take($event)" />
          @if (uploads().length) {
            <opor-list-rows label="Files" variant="divided">
              @for (u of uploads(); track $index) {
                <opor-list-row isStatic isMono [title]="u.name" [meta]="u.result"><opor-check-icon slot="start" [state]="u.state" /></opor-list-row>
              }
            </opor-list-rows>
          }
        </div>`,
    };
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
