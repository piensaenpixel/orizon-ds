import { ChangeDetectionStrategy, Component, afterNextRender, inject, input, signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporButton } from '@opor/ui/button';
import { OporToastService, type OporToastTone } from '@opor/primitives/toast';
import { OporToaster } from './toast';

/** Shows a toast from a button, and one when the story opens (so the a11y check sees it). */
@Component({
  selector: 'opor-toast-demo',
  imports: [OporButton, OporToaster],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button opor-button (click)="show()">Show toast</button>
    <opor-toaster />
  `,
})
class ToastDemo {
  readonly message = input('Workflow saved');
  readonly tone = input<OporToastTone>('green');
  readonly hasAction = input(false);
  readonly showOnLoad = input(true);
  private readonly toasts = inject(OporToastService);

  constructor() {
    afterNextRender(() => {
      if (this.showOnLoad()) this.show();
    });
  }

  show(): void {
    this.toasts.show(this.message(), {
      tone: this.tone(),
      action: this.hasAction() ? { label: 'Undo', run: () => this.toasts.show('Workflow restored') } : undefined,
    });
  }
}

/** A modal dialog (aria-modal): while it is open it owns the toast's region (aria-owns), so the toast is read. */
@Component({
  selector: 'opor-toast-modal-demo',
  imports: [OporButton, OporToaster],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button opor-button (click)="isOpen.set(true)">Open dialog</button>
    @if (isOpen()) {
      <div style="position: fixed; inset: 0; display: grid; place-items: center; background: var(--opor-color-scrim-strong)">
        <div role="dialog" aria-modal="true" aria-labelledby="toast-dialog-title" style="padding: var(--opor-space-5); border-radius: var(--opor-radius-lg); background: var(--opor-color-surface); color: var(--opor-color-text)">
          <h2 id="toast-dialog-title" style="margin: 0 0 var(--opor-space-3); font-size: var(--opor-font-size-lg)">Delete workflow</h2>
          <p style="margin: 0 0 var(--opor-space-4)">The dialog owns the toast's region, so it is read and its Undo can be reached.</p>
          <div style="display: flex; gap: var(--opor-space-2)">
            <button opor-button variant="danger" (click)="remove()">Delete</button>
            <button opor-button (click)="isOpen.set(false)">Close</button>
          </div>
        </div>
      </div>
    }
    <opor-toaster />
  `,
})
class ToastModalDemo {
  protected readonly isOpen = signal(false);
  private readonly toasts = inject(OporToastService);

  remove(): void {
    this.toasts.show('Workflow deleted', { action: { label: 'Undo', run: () => this.toasts.show('Workflow restored') } });
  }
}

type Args = { message: string; tone: OporToastTone; hasAction: boolean };

const meta: Meta<Args> = {
  title: 'Opor UI/Feedback/Toast',
  component: OporToaster,
  decorators: [moduleMetadata({ imports: [ToastDemo, ToastModalDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'A short message at the bottom of the window. Mount `<opor-toaster />` once at the root and call `inject(OporToastService).show(message, { tone, duration, action: { label, run } })`. Tones: **green** (done, the default), **amber** (needs attention), **red** (broken: stays until dismissed) and **neutral** (information). One toast at a time. A plain toast times out and waits while hovered or focused; one with an action (Undo), or a red one, never times out and has a Dismiss button. **Alt+Shift+T** moves focus to the action from anywhere. Plain toasts stay 5 s. The message is read from live regions outside its buttons (an alert for a red toast). While an `aria-modal` dialog is open it owns the region (`aria-owns`); a native `<dialog>` opened with `showModal()` would cover the toast, so give it `aria-modal`.',
      },
    },
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['green', 'amber', 'red', 'neutral'] },
    hasAction: { control: 'boolean', description: 'An Undo action: the toast then stays until dismissed' },
  },
  args: { message: 'Workflow saved', tone: 'green', hasAction: false },
  render: (args) => ({ props: args, template: `<opor-toast-demo [message]="message" [tone]="tone" [hasAction]="hasAction" />` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithUndo: Story = {
  name: 'With an action (Undo)',
  args: { message: 'Workflow deleted', hasAction: true },
};
export const Amber: Story = { args: { message: 'The database answered slowly: the numbers may be late', tone: 'amber', hasAction: true } };
export const Red: Story = {
  name: 'Red (stays until dismissed)',
  args: { message: "Couldn't connect to PROD_ACME_01", tone: 'red' },
};
export const Neutral: Story = { args: { message: 'A new version of the agent is available', tone: 'neutral', hasAction: true } };
export const InAModal: Story = {
  name: 'Inside a modal dialog',
  parameters: { docs: { description: { story: 'Open the dialog and press Delete: the dialog owns the region of the toast (`aria-owns`), so screen readers read it and Alt+Shift+T reaches Undo.' } } },
  render: () => ({ template: `<opor-toast-modal-demo />` }),
};
