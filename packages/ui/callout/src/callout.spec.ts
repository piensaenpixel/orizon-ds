import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporI18n } from '@opor/primitives/i18n';
import { OporCalloutHarness } from '@opor/ui/callout/testing';
import { OporCallout, type OporCalloutTone } from './callout';

@Component({
  imports: [OporCallout],
  template: `
    <opor-callout [tone]="tone()" title="Last load failed" isDismissible (dismiss)="dismissed = dismissed + 1">
      ORA-01017 on PROD_ACME_01.
      <button slot="actions" type="button">Retry</button>
    </opor-callout>
    <opor-callout size="sm">Detections run every night.</opor-callout>
    <opor-callout tone="success" live [isVisible]="saved()">Workflow saved.</opor-callout>
    <opor-callout tone="warning" isFloating dismissLabel="Close the suggestions" isDismissible>
      <svg slot="icon-start" class="custom" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>
      Two steps fit after this source.
    </opor-callout>
  `,
})
class Host {
  readonly tone = signal<OporCalloutTone>('danger');
  readonly saved = signal(false);
  dismissed = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [danger, info, live, floating] = await loader.getAllHarnesses(OporCalloutHarness);
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, loader, danger, info, live, floating };
}

describe('OporCallout', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('lays out tone, title, text and action, with no live region by default; info and md by default', async () => {
    const { danger, info, el } = await setup();
    expect(await danger.getTone()).toBe('danger');
    expect(await danger.getTitle()).toBe('Last load failed');
    expect(await danger.getText()).toBe('ORA-01017 on PROD_ACME_01.');
    expect(await danger.getActionsText()).toBe('Retry');
    expect(await danger.getLive()).toBe('off');
    expect(await info.getTone()).toBe('info');
    expect(await info.getSize()).toBe('sm');
    expect(await danger.getSize()).toBe('md');
    expect(el.querySelector('opor-callout')?.hasAttribute('title')).toBe(false);
  });

  it('each tone brings its own icon, hidden from screen readers; [slot=icon-start] replaces it', async () => {
    const { el, floating } = await setup();
    const [first, , , fourth] = Array.from(el.querySelectorAll('opor-callout'));
    expect(first.querySelector('.icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(first.querySelector('.tone-icon')).toBeTruthy();
    expect(fourth.querySelector('.tone-icon')).toBeNull();
    expect(fourth.querySelector('.custom')).toBeTruthy();
    expect(await floating.isFloating()).toBe(true);
  });

  it('dismiss is a named icon button that emits; dismissLabel renames it; Spanish from OporI18n', async () => {
    const { fixture, host, danger, floating, info } = await setup();
    expect(await info.isDismissible()).toBe(false);
    expect(await danger.getDismissLabel()).toBe('Dismiss');
    expect(await floating.getDismissLabel()).toBe('Close the suggestions');
    await danger.dismiss();
    expect(host.dismissed).toBe(1);
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(await danger.getDismissLabel()).toBe('Descartar');
  });

  it('live keeps a status region mounted and says the text when the callout appears', async () => {
    const { fixture, host, live } = await setup();
    expect(await live.getLive()).toBe('status');
    expect(await live.isVisible()).toBe(false);
    expect(await live.getAnnouncement()).toBe('');
    expect(await live.getText()).toBe('');
    host.saved.set(true);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(await live.isVisible()).toBe(true);
    expect(await live.getAnnouncement()).toBe('Success: Workflow saved.');
  });

  it('the title is part of what the region says', async () => {
    @Component({
      imports: [OporCallout],
      template: `<opor-callout live="alert" tone="danger" title="Test failed" [isVisible]="failed()">ORA-12541.<button slot="actions" type="button">Retry</button></opor-callout>`,
    })
    class Alert {
      readonly failed = signal(false);
    }
    const fixture = TestBed.createComponent(Alert);
    await fixture.whenStable();
    const callout = await TestbedHarnessEnvironment.loader(fixture).getHarness(OporCalloutHarness);
    expect(await callout.getLive()).toBe('alert');
    fixture.componentInstance.failed.set(true);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(await callout.getAnnouncement()).toBe('Error: Test failed ORA-12541.');
  });

  it('has no axe violations', async () => {
    const { el, host, fixture } = await setup();
    host.saved.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
