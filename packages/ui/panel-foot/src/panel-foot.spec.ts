import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporFootFormHarness, OporPanelFootHarness, OporResultSwapHarness } from '@opor/ui/panel-foot/testing';
import { OporFootForm } from './foot-form';
import { OporPanelFoot } from './panel-foot';
import { OporResultSwap } from './result-swap';

@Component({
  imports: [OporPanelFoot, OporFootForm, OporResultSwap],
  template: `
    <opor-panel-foot class="swap" [swapKey]="mode()" [announce]="mode() === 'done' ? 'Marked as expected' : undefined">
      @if (mode() === 'idle') {
        <span slot="start">3 findings</span>
      }
      @if (mode() === 'idle') {
        <button slot="actions" id="open" (click)="mode.set('form')">Mark as expected</button>
      }
      @if (mode() === 'form') {
        <form opor-foot-form aria-label="Mark as expected" [isSubmittable]="isSubmittable()" (submitted)="mode.set('done')" (cancelled)="mode.set('idle')">
          <input id="reason" aria-label="Reason" />
        </form>
      }
      @if (mode() === 'done') {
        <span>Done</span>
      }
    </opor-panel-foot>
    <opor-panel-foot class="plain"><span slot="start">Step 2 of 4</span><button slot="actions">Next</button></opor-panel-foot>
    <opor-result-swap [swapKey]="ticket()" [announce]="ticket() === 'sent' ? 'Ticket DBA-1287 created' : undefined">
      @if (ticket() === 'idle') {
        <button id="create" (click)="ticket.set('sent')">Create ticket</button>
      } @else {
        <span>Ticket DBA-1287 created</span>
      }
    </opor-result-swap>
  `,
})
class Host {
  readonly mode = signal<'idle' | 'form' | 'done'>('idle');
  readonly isSubmittable = signal(true);
  readonly ticket = signal<'idle' | 'sent'>('idle');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

const settle = async (fixture: { whenStable(): Promise<unknown> }) => {
  await fixture.whenStable();
  await new Promise((r) => setTimeout(r));
};

describe('OporPanelFoot, OporFootForm and OporResultSwap', () => {
  afterEach(() => document.body.replaceChildren());

  it('PanelFoot lays out the start and the actions; without a swapKey it is not a focus target', async () => {
    const { loader, el } = await setup();
    const plain = await loader.getHarness(OporPanelFootHarness.with({ selector: '.plain' }));
    expect(await plain.getStartText()).toBe('Step 2 of 4');
    expect(await plain.getActionsText()).toBe('Next');
    expect(await plain.isSwapping()).toBe(false);
    expect(el.querySelector('opor-panel-foot.plain')?.hasAttribute('tabindex')).toBe(false);
    const swap = await loader.getHarness(OporPanelFootHarness.with({ selector: '.swap' }));
    expect(await swap.isSwapping()).toBe(true);
  });

  it('opening the form moves focus to its first field; Escape cancels and focus comes back to the new content', async () => {
    const { loader, el, fixture, host } = await setup();
    const open = el.querySelector('#open') as HTMLButtonElement;
    open.focus();
    open.click();
    await settle(fixture);
    expect(document.activeElement?.id).toBe('reason');
    const form = await loader.getHarness(OporFootFormHarness.with({ label: 'Mark as expected' }));
    expect(await form.getSubmitText()).toBe('Save');
    expect(await form.getCancelText()).toBe('Cancel');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    const outside = jest.fn();
    document.addEventListener('keydown', outside);
    document.activeElement?.dispatchEvent(esc);
    document.removeEventListener('keydown', outside);
    expect(esc.defaultPrevented).toBe(true);
    expect(outside).not.toHaveBeenCalled();
    await settle(fixture);
    expect(host.mode()).toBe('idle');
    expect(document.activeElement?.id).toBe('open');
  });

  it('submits only when isSubmittable; the result is announced and takes focus', async () => {
    const { loader, el, fixture, host } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    (el.querySelector('#open') as HTMLButtonElement).click();
    await settle(fixture);
    host.isSubmittable.set(false);
    await fixture.whenStable();
    const form = await loader.getHarness(OporFootFormHarness);
    expect(await form.isSubmitDisabled()).toBe(true);
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    expect(host.mode()).toBe('form');
    host.isSubmittable.set(true);
    await fixture.whenStable();
    await form.submit();
    await settle(fixture);
    expect(host.mode()).toBe('done');
    expect(spy).toHaveBeenCalledWith('Marked as expected', null, expect.any(HTMLElement));
    const swap = await loader.getHarness(OporPanelFootHarness.with({ selector: '.swap' }));
    expect(await swap.isFocused()).toBe(true);
  });

  it('ResultSwap: the result replaces the control, takes focus and is announced', async () => {
    const { loader, el, fixture } = await setup();
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    const create = el.querySelector('#create') as HTMLButtonElement;
    create.focus();
    create.click();
    await settle(fixture);
    const swap = await loader.getHarness(OporResultSwapHarness);
    expect(await swap.getText()).toBe('Ticket DBA-1287 created');
    expect(await swap.isFocused()).toBe(true);
    expect(spy).toHaveBeenCalledWith('Ticket DBA-1287 created', null, expect.any(HTMLElement));
  });

  it('nothing is announced on the first render', async () => {
    const spy = jest.spyOn(TestBed.inject(OporAnnouncer), 'announce');
    await setup();
    expect(spy).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    const { el, fixture } = await setup();
    (el.querySelector('#open') as HTMLButtonElement).click();
    await settle(fixture);
    await expect(el).toHaveNoAxeViolations();
  });
});
