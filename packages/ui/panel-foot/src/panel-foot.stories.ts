import { signal } from '@angular/core';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { OporButton } from '@opor/ui/button';
import { OporCard } from '@opor/ui/card';
import { OporField } from '@opor/ui/field';
import { OporInput } from '@opor/ui/input';
import { OporModal } from '@opor/ui/modal';
import { OporSidePanel } from '@opor/ui/side-panel';
import { OporPeerCompare } from '@opor/ui/benchmark';
import { OporStat } from '@opor/ui/stat';
import { OporStatus } from '@opor/ui/status';
import { OporFootForm } from './foot-form';
import { OporPanelFoot } from './panel-foot';
import { OporResultSwap } from './result-swap';

const meta: Meta<OporPanelFoot> = {
  title: 'Opor UI/Containers/PanelFoot',
  component: OporPanelFoot,
  subcomponents: { OporFootForm, OporResultSwap },
  decorators: [moduleMetadata({ imports: [OporPanelFoot, OporFootForm, OporResultSwap, OporButton, OporCard, OporField, OporInput, OporModal, OporSidePanel, OporStatus, OporStat, OporPeerCompare] })],
  parameters: {
    docs: {
      description: {
        component:
          'PanelFoot is the footer row of a surface (the `[slot=footer]` of a Modal, a SidePanel or a Card): `[slot=start]` at the start, `[slot=actions]` at the end, or other content (a FootForm). It draws no line: the surface does. With `swapKey` it is a ResultSwap: when its content is replaced, focus moves to the new content instead of falling to the page, and `announce` is said. Give the start and the actions their own `@if`: Angular only sends a single-root block to a named slot. FootForm is a short form that opens in place: focus goes to its first field, Escape cancels without closing the panel, `(submitted)` runs only while `isSubmittable`. ResultSwap wraps any control its result replaces.',
      },
    },
  },
  render: () => {
    const mode = signal<'idle' | 'form' | 'done'>('idle');
    const reason = signal('');
    return {
      props: { mode, reason },
      template: `
        <opor-card title="Full scan on CUENTAS" style="max-width: 520px" isPadded>
          <p style="margin: 0">Every night at 02:00 a full scan reads 41 GB from CUENTAS.</p>
          <opor-panel-foot slot="footer" [swapKey]="mode()" [announce]="mode() === 'done' ? 'Marked as expected pattern' : undefined">
            @if (mode() !== 'form') {
              <opor-status slot="start" [tone]="mode() === 'done' ? 'green' : 'amber'">{{ mode() === 'done' ? 'Expected pattern' : 'Needs review' }}</opor-status>
            }
            @if (mode() === 'idle') {
              <div slot="actions" class="sb-row"><button opor-button (click)="mode.set('form')">Mark as expected</button><button opor-button variant="primary">Open ticket</button></div>
            }
            @if (mode() === 'form') {
              <form opor-foot-form aria-label="Mark as expected pattern" [isSubmittable]="!!reason().trim()" (submitted)="mode.set('done')" (cancelled)="mode.set('idle')">
                <opor-field label="Why is it expected?"><input opor-input [value]="reason()" (input)="reason.set($any($event.target).value)" /></opor-field>
              </form>
            }
            @if (mode() === 'done') {
              <button opor-button slot="actions" variant="ghost" (click)="mode.set('idle'); reason.set('')">Undo</button>
            }
          </opor-panel-foot>
        </opor-card>`,
    };
  },
};
export default meta;
type Story = StoryObj<OporPanelFoot>;

export const Swap: Story = { name: 'Actions → form → result (in a Card)' };

export const Simple: Story = {
  name: 'Start and actions',
  render: () => ({
    template: `
      <opor-card title="Connect a database" style="max-width: 520px" isPadded>
        <p style="margin: 0">Choose how Acme reads the database.</p>
        <opor-panel-foot slot="footer">
          <span slot="start" style="color: var(--opor-color-text-muted)">Step 2 of 4</span>
          <div slot="actions" class="sb-row"><button opor-button variant="ghost">Back</button><button opor-button variant="primary">Next</button></div>
        </opor-panel-foot>
      </opor-card>`,
  }),
};

export const WithAStat: Story = {
  name: 'Under a Stat',
  parameters: {
    docs: { description: { story: 'A Card whose body is a Stat (with a PeerCompare in its `[slot=sub]`) and whose footer is a PanelFoot.' } },
  },
  render: () => ({
    props: { gb: (v: number) => `${v} GB` },
    template: `
      <opor-card title="Full scan on CUENTAS" style="max-width: 360px" isPadded>
        <opor-stat [value]="41" [format]="gb" label="Read per night">
          <opor-peer-compare slot="sub" [value]="41" [peers]="12" [format]="gb" group="312 Acme databases" />
        </opor-stat>
        <opor-panel-foot slot="footer">
          <button opor-button slot="actions" variant="primary">Open ticket</button>
        </opor-panel-foot>
      </opor-card>`,
  }),
};

export const InASidePanel: Story = {
  name: 'In a SidePanel',
  render: () => ({
    props: { muted: false },
    template: `
      <div style="max-width: 560px">
        <opor-side-panel isInline title="Unused indexes" description="ora_unused_indexes">
          <p style="margin: 0">Finds indexes with no reads in the window and estimates the space and write cost they add.</p>
          <opor-panel-foot slot="footer" [swapKey]="muted" [announce]="muted ? 'Detection muted' : 'Detection on'">
            <button opor-button slot="start" variant="ghost" (click)="muted = !muted">{{ muted ? 'Unmute' : 'Mute' }}</button>
            <button opor-button slot="actions" variant="primary">New workflow</button>
          </opor-panel-foot>
        </opor-side-panel>
      </div>`,
  }),
};

export const InAModal: Story = {
  name: 'In a Modal',
  render: () => ({
    props: { isOpen: false },
    template: `
      <div [attr.inert]="isOpen ? '' : null"><button opor-button (click)="isOpen = true">Open</button></div>
      <opor-modal title="Rename workflow" [(isOpen)]="isOpen">
        <opor-field label="Name"><input opor-input data-autofocus value="Nightly full scans" /></opor-field>
        <opor-panel-foot slot="footer">
          <span slot="start" style="color: var(--opor-color-text-muted)">Saved 2 min ago</span>
          <div slot="actions" class="sb-row"><button opor-button (click)="isOpen = false">Cancel</button><button opor-button variant="primary" (click)="isOpen = false">Rename</button></div>
        </opor-panel-foot>
      </opor-modal>`,
  }),
};

export const Result: Story = {
  name: 'ResultSwap',
  render: () => {
    const state = signal<'idle' | 'sent'>('idle');
    return {
      props: { state },
      template: `
        <opor-result-swap [swapKey]="state()" [announce]="state() === 'sent' ? 'Ticket DBA-1287 created' : undefined">
          @if (state() === 'idle') {
            <button opor-button variant="primary" (click)="state.set('sent')">Create ticket</button>
          } @else {
            <span class="sb-row">Ticket DBA-1287 created. <button opor-button variant="ghost" size="sm" (click)="state.set('idle')">Create another</button></span>
          }
        </opor-result-swap>`,
    };
  },
};
