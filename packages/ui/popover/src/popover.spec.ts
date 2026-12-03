import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporPopoverHarness, OporToggletipHarness } from '@opor/ui/popover/testing';
import { OporPopover, OporPopoverTrigger, OporToggletip } from './popover';

@Component({
  imports: [OporPopover, OporPopoverTrigger, OporToggletip],
  template: `
    <button type="button" [oporPopoverTrigger]="pop">Schedule</button>
    <opor-popover #pop="oporPopover" title="Schedule" [(isOpen)]="open">
      <input aria-label="Time" />
    </opor-popover>
    <button type="button" [oporPopoverTrigger]="note">Note</button>
    <opor-popover #note="oporPopover" label="Note" size="sm" [hasClose]="false">Saved for 30 days.</opor-popover>
    <div class="row" role="presentation" (click)="rowClicks = rowClicks + 1">
      Preview <opor-toggletip label="About Preview" [(isOpen)]="tip">Runs the workflow on a sample.</opor-toggletip>
    </div>
  `,
})
class Host {
  readonly open = signal(false);
  readonly tip = signal(false);
  rowClicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const schedule = await loader.getHarness(OporPopoverHarness.with({ triggerText: 'Schedule' }));
  const note = await loader.getHarness(OporPopoverHarness.with({ triggerText: 'Note' }));
  const tip = await loader.getHarness(OporToggletipHarness.with({ label: 'About Preview' }));
  return { fixture, host: fixture.componentInstance, schedule, note, tip };
}

describe('OporPopover and OporToggletip', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('opens from its trigger with a title and a close button, and moves focus to the first control', async () => {
    const { schedule, host } = await setup();
    await schedule.open();
    expect(await schedule.isOpen()).toBe(true);
    expect(host.open()).toBe(true);
    expect(await schedule.getTitle()).toBe('Schedule');
    expect(await schedule.hasFocus()).toBe(true);
    expect((document.activeElement as HTMLElement).getAttribute('aria-label')).toBe('Time');
    expect(document.querySelector('[role="dialog"] [data-opor-popover-head] button')?.getAttribute('aria-label')).toBe('Close');
  });

  it('the close button closes it, emits isOpenChange and gives focus back', async () => {
    const { schedule, host } = await setup();
    await schedule.open();
    await schedule.close();
    expect(await schedule.isOpen()).toBe(false);
    expect(host.open()).toBe(false);
    expect(await schedule.isTriggerFocused()).toBe(true);
  });

  it('without a title nor a close button it is named by its label and closes with Escape', async () => {
    const { note } = await setup();
    await note.open();
    expect(await note.getTitle()).toBeNull();
    expect(await note.getLabel()).toBe('Note');
    expect(await note.getText()).toBe('Saved for 30 days.');
    expect(document.querySelector('[role="dialog"]')?.getAttribute('data-size')).toBe('sm');
    await note.close();
    expect(await note.isOpen()).toBe(false);
  });

  it('the Toggletip opens on its button, focuses its text, keeps the click from the row and closes with Escape', async () => {
    const { tip, host } = await setup();
    expect(await tip.getLabel()).toBe('About Preview');
    await tip.open();
    expect(await tip.isOpen()).toBe(true);
    expect(host.tip()).toBe(true);
    expect(host.rowClicks).toBe(0);
    expect(await tip.getText()).toBe('Runs the workflow on a sample.');
    expect(await tip.hasFocus()).toBe(true);
    await tip.close();
    expect(await tip.isOpen()).toBe(false);
    expect(host.tip()).toBe(false);
    expect(await tip.isButtonFocused()).toBe(true);
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, schedule, tip } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await schedule.open();
    await expect(document.querySelector('[role="dialog"]') as HTMLElement).toHaveNoAxeViolations();
    await schedule.close();
    await tip.open();
    await expect(document.querySelector('[role="dialog"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
