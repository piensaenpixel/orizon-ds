import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporButton } from '@opor/ui/button';
import { OporTooltipHarness } from '@opor/ui/tooltip/testing';
import { OporTooltip } from './tooltip';

@Component({
  imports: [OporTooltip, OporButton],
  // In a landmark: axe checks the whole page once the tip is open
  template: `<main>
    <button opor-button [oporTooltip]="hint()" oporTooltipSide="bottom">Schedule</button>
    <button opor-button oporTooltip="Rename" oporTooltipVariant="label">Edit</button>
    <span oporTooltip="Coming soon"><button opor-button [disabled]="soon()">Export</button></span>
  </main>`,
})
class Host {
  readonly hint = signal<string | null>('Runs every night at 06:00');
  readonly soon = signal(true);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    schedule: await loader.getHarness(OporTooltipHarness.with({ triggerText: 'Schedule' })),
    edit: await loader.getHarness(OporTooltipHarness.with({ triggerText: 'Edit' })),
    soon: await loader.getHarness(OporTooltipHarness.with({ triggerText: 'Export' })),
  };
}

describe('OporTooltip', () => {
  afterEach(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await wait(200);
    document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove());
  });

  it('shows its text in the overlay on keyboard focus, visual only, and hides it on blur', async () => {
    const { schedule } = await setup();
    expect(await schedule.getTooltipText()).toBeNull();
    await schedule.show();
    expect(await schedule.isOpen()).toBe(true);
    expect(await schedule.getTooltipText()).toBe('Runs every night at 06:00');
    expect(document.querySelector('.opor-tooltip-panel')?.getAttribute('aria-hidden')).toBe('true');
    await schedule.hide();
    expect(await schedule.isOpen()).toBe(false);
    await wait(200);
    expect(await schedule.getTooltipText()).toBeNull();
  });

  it('a description is read with the control; a label is not repeated', async () => {
    const { schedule, edit } = await setup();
    expect(await schedule.getDescription()).toBe('Runs every night at 06:00');
    expect(await edit.getDescription()).toBeNull();
    await edit.show();
    expect(await edit.getTooltipText()).toBe('Rename');
  });

  it('Escape closes it', async () => {
    const { schedule } = await setup();
    await schedule.show();
    await schedule.pressEscape();
    expect(await schedule.isOpen()).toBe(false);
  });

  it('follows its text while it is on screen, and an empty text turns it off', async () => {
    const { schedule, host } = await setup();
    await schedule.show();
    host.hint.set('Runs every hour');
    expect(await schedule.getTooltipText()).toBe('Runs every hour');
    expect(await schedule.getDescription()).toBe('Runs every hour');
    host.hint.set(null);
    expect(await schedule.isOpen()).toBe(false);
    expect(await schedule.getDescription()).toBeNull();
  });

  it('places the tip on its side, drawn as the physical side', async () => {
    const { schedule } = await setup();
    await schedule.show();
    expect(document.querySelector('.opor-tooltip-panel')?.getAttribute('data-side')).toBe('bottom');
  });

  it('a disabled control: the wrapper takes focus, shows "Coming soon" and describes the control', async () => {
    const { soon, host, fixture } = await setup();
    expect(await soon.getTabIndex()).toBe('0');
    expect(await soon.getDescription()).toBe('Coming soon');
    const button = (fixture.nativeElement as HTMLElement).querySelector('span button') as HTMLButtonElement;
    expect(button.getAttribute('aria-describedby')).not.toBeNull();
    await soon.show();
    expect(await soon.getTooltipText()).toBe('Coming soon');
    await soon.hide();
    host.soon.set(false);
    await fixture.whenStable();
    await wait(0);
    expect(await soon.getTabIndex()).toBeNull();
  });

  it('has no axe violations, closed and open', async () => {
    const { schedule, soon, fixture } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    await schedule.show();
    await expect(document.body).toHaveNoAxeViolations();
    await soon.show();
    await expect(root).toHaveNoAxeViolations();
  });
});
