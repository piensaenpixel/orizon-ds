import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { LucideBell, LucideBuilding2, LucideKeyRound, LucidePalette, LucideUsers } from '@lucide/angular';
import { OporToastService } from '@opor/primitives/toast';
import { OporUserItem } from '@opor/ui/avatar';
import { OporBadge } from '@opor/ui/badge';
import { OporButton } from '@opor/ui/button';
import { OporField } from '@opor/ui/field';
import { OporInput } from '@opor/ui/input';
import { OporNavGroup } from '@opor/ui/nav-group';
import { OporNavItem } from '@opor/ui/nav-item';
import { OporToaster } from '@opor/ui/toast';
import { OporModal, OporModalNav, type OporModalSize } from './modal';

/** A Modal open over the page with a toaster: a toast shown while it is open is owned by the dialog, so it is read. */
@Component({
  selector: 'opor-modal-toast-demo',
  imports: [OporModal, OporButton, OporToaster],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [attr.inert]="open() ? '' : null"><button opor-button (click)="open.set(true)">Delete workflow</button></div>
    <opor-modal title="Delete workflow" description="Its runs and alerts go with it." [(isOpen)]="open">
      <p style="margin: 0">The toast below says it was saved: the dialog owns its region (aria-owns), so a screen reader reads it.</p>
      <button opor-button slot="footer" (click)="open.set(false)">Cancel</button>
      <button opor-button slot="footer" variant="primary" (click)="toast()">Save a draft</button>
    </opor-modal>
    <opor-toaster />
  `,
})
class ModalToastDemo {
  readonly open = signal(true);
  private readonly toasts = inject(OporToastService);
  constructor() {
    afterNextRender(() => setTimeout(() => this.toast(), 50));
  }
  toast(): void {
    this.toasts.show('Draft saved');
  }
}

type Args = { title: string; description: string; size: OporModalSize; hasClose: boolean; isOpen: boolean };

const page = (template: string) => `<div [attr.inert]="isOpen ? '' : null"><button opor-button (click)="isOpen = true">Open</button></div>${template}`;

const meta: Meta<Args> = {
  title: 'Opor UI/Overlays/Modal',
  component: OporModal,
  subcomponents: { OporModalNav },
  decorators: [moduleMetadata({ imports: [OporModal, OporModalNav, OporButton, OporBadge, OporUserItem, OporField, OporInput, OporNavGroup, OporNavItem, ModalToastDemo, LucideUsers, LucideBuilding2, LucideBell, LucidePalette, LucideKeyRound] })],
  parameters: {
    docs: {
      description: {
        component:
          'A dialog that asks for something short (rename, confirm), on CDK Dialog. `[(isOpen)]`: Escape, the close button and the backdrop emit `isOpenChange(false)`. `title` is its heading (an `h2` that names it), `description` describes it; with no visible title give it a `label`. Focus moves in (`autofocus` or `data-autofocus`, else the title) and back to what opened it. `[slot=footer]`: the actions, Cancel at the start and the main one at the end. `size="lg"` for a large dialog. With an `opor-modal-nav` inside it is the settings dialog: the sections on the start side (the one shown is filled, never a bar), its `[slot=footer]` for the person signed in; a full-screen sheet on a phone. The sections inside get heading level 3. In these stories the page behind is `inert` while the dialog is open.',
      },
    },
  },
  argTypes: { size: { control: 'inline-radio', options: ['md', 'lg'] } },
  args: { title: 'Rename workflow', description: '', size: 'md', hasClose: true, isOpen: true },
  render: (args) => ({
    props: args,
    template: page(`
      <opor-modal [title]="title" [description]="description" [size]="size" [hasClose]="hasClose" [(isOpen)]="isOpen">
        <opor-field label="Name"><input opor-input data-autofocus value="Nightly full scans" /></opor-field>
        <button opor-button slot="footer" (click)="isOpen = false">Cancel</button>
        <button opor-button slot="footer" variant="primary" (click)="isOpen = false">Rename</button>
      </opor-modal>`),
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const WithDescription: Story = {
  name: 'With description',
  args: { title: 'Delete workflow', description: 'Its runs and alerts are deleted too. This can’t be undone.' },
  render: (args) => ({
    props: args,
    template: page(`
      <opor-modal [title]="title" [description]="description" [(isOpen)]="isOpen">
        <p style="margin: 0">Nightly full scans runs every day at 06:00 on PROD_ACME_01.</p>
        <button opor-button slot="footer" (click)="isOpen = false">Cancel</button>
        <button opor-button slot="footer" variant="danger" (click)="isOpen = false">Delete</button>
      </opor-modal>`),
  }),
};

export const Large: Story = {
  name: 'size="lg"',
  args: { title: 'Compare runs', size: 'lg' },
};

export const NoTitle: Story = {
  name: 'No visible title (label)',
  render: (args) => ({
    props: args,
    template: page(`
      <opor-modal label="Session expired" [hasClose]="false" [(isOpen)]="isOpen">
        <p style="margin: 0">Your session expired. Sign in again to keep working.</p>
        <button opor-button slot="footer" variant="primary" (click)="isOpen = false">Sign in</button>
      </opor-modal>`),
  }),
};

export const Settings: Story = {
  name: 'Settings (with nav)',
  render: (args) => ({
    props: { ...args, section: 'members', labels: { profile: 'Organization', members: 'Members', alerts: 'Alerts', theme: 'Appearance', keys: 'API keys' } },
    template: page(`
      <opor-modal title="Settings" [(isOpen)]="isOpen">
        <opor-modal-nav [section]="section" [heading]="labels[section]">
          <opor-nav-group label="Organization">
            <button opor-nav-item label="Organization" [isCurrent]="section === 'profile'" (click)="section = 'profile'"><svg slot="icon-start" lucideBuilding2></svg></button>
            <button opor-nav-item label="Members" [isCurrent]="section === 'members'" (click)="section = 'members'"><svg slot="icon-start" lucideUsers></svg></button>
            <button opor-nav-item label="API keys" [isCurrent]="section === 'keys'" (click)="section = 'keys'"><svg slot="icon-start" lucideKeyRound></svg><opor-badge tone="violet">New</opor-badge></button>
          </opor-nav-group>
          <opor-nav-group label="You">
            <button opor-nav-item label="Alerts" [isCurrent]="section === 'alerts'" (click)="section = 'alerts'"><svg slot="icon-start" lucideBell></svg></button>
            <button opor-nav-item label="Appearance" [isCurrent]="section === 'theme'" (click)="section = 'theme'"><svg slot="icon-start" lucidePalette></svg></button>
          </opor-nav-group>
          <opor-user-item slot="footer" name="Ana García" email="ana@example.com" />
        </opor-modal-nav>
        @switch (section) {
          @case ('members') {
            <p style="margin: 0">12 people in Acme. Admins can invite and remove members.</p>
            <opor-field label="Invite by email"><input opor-input type="email" placeholder="name@example.com" /></opor-field>
          }
          @default {
            <p style="margin: 0">{{ labels[section] }} settings for Acme.</p>
          }
        }
      </opor-modal>`),
  }),
};

export const ToastOverModal: Story = {
  name: 'Toast over an open Modal',
  render: () => ({ template: `<opor-modal-toast-demo />` }),
};
