import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporToasterHarness } from '@opor/ui/toast/testing';
import { OporToastService } from '@opor/primitives/toast';
import { OporToaster } from './toast';

@Component({
  imports: [OporToaster],
  template: `<button type="button" class="page">Delete</button><opor-toaster />`,
})
class Host {}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, service: TestBed.inject(OporToastService), toaster: await loader.getHarness(OporToasterHarness), stable: () => fixture.whenStable() };
}

describe('OporToaster', () => {
  afterEach(() => {
    TestBed.inject(OporToastService).dismiss();
    document.body.innerHTML = '';
  });

  it('shows a green toast by default, with no Dismiss, and it times out', async () => {
    const { service, toaster, stable } = await setup();
    expect(await toaster.isShown()).toBe(false);
    service.show('Link copied', { duration: 20 });
    await stable();
    expect(await toaster.getText()).toBe('Link copied');
    expect(await toaster.getTone()).toBe('green');
    expect(await toaster.isPersistent()).toBe(false);
    await wait(400);
    expect(await toaster.isShown()).toBe(false);
  });

  it('each tone; a red one stays and closes with Dismiss', async () => {
    const { service, toaster, stable } = await setup();
    for (const tone of ['amber', 'neutral', 'red'] as const) {
      service.show(`A ${tone} toast`, { tone });
      await stable();
      expect(await toaster.getTone()).toBe(tone);
    }
    expect(await toaster.isPersistent()).toBe(true);
    await toaster.dismiss();
    expect(await toaster.isShown()).toBe(false);
  });

  it('an action runs once and closes the toast; the hint and Dismiss are there', async () => {
    const { service, toaster, stable, fixture } = await setup();
    const run = jest.fn();
    service.show('Workflow deleted', { action: { label: 'Undo', run } });
    await stable();
    expect(await toaster.getActionLabel()).toBe('Undo');
    expect(await toaster.isPersistent()).toBe(true);
    const root = fixture.nativeElement as HTMLElement;
    await wait(150);
    await stable();
    // The live region reads the message and the hint, never the buttons' names
    expect(root.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Workflow deleted Press Alt+Shift+T to reach it.');
    expect(root.querySelector('.notice')?.closest('[role="status"], [role="alert"]')).toBeNull();
    expect(root.querySelector('.action')?.getAttribute('aria-describedby')).toBe(root.querySelector('.notice .message')?.id);
    expect(root.querySelector('.dismiss')?.getAttribute('aria-label')).toBe('Dismiss');
    await toaster.runAction();
    expect(run).toHaveBeenCalledTimes(1);
    expect(await toaster.isShown()).toBe(false);
  });

  it('an open modal dialog owns the region (aria-owns), which stays in the Toaster', async () => {
    const { service, toaster, stable } = await setup();
    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Settings');
    document.body.appendChild(modal);
    await wait(0);
    service.show('Saved');
    await stable();
    expect(await toaster.isInModal()).toBe(true);
    expect(modal.getAttribute('aria-owns')).toBe(document.querySelector('opor-toaster .region')?.id);
    modal.remove();
    await wait(0);
    await stable();
    expect(await toaster.isInModal()).toBe(false);
  });

  it('has no axe violations with a toast that has an action', async () => {
    const { service, stable, fixture } = await setup();
    service.show('Workflow deleted', { action: { label: 'Undo', run: () => undefined } });
    await stable();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
  });
});
