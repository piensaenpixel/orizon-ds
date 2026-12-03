import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporCalloutPrimitive, oporCalloutLive, type OporCalloutLive } from './callout';

@Component({
  imports: [OporCalloutPrimitive],
  template: `
    <div oporCalloutPrimitive class="live" #c="oporCalloutPrimitive" [live]="live()" [isVisible]="shown()" isDismissible [dismissLabel]="label()" (dismiss)="dismissed = dismissed + 1">
      <span data-opor-own class="region" [attr.role]="c.liveRole()">{{ c.said() }}</span>
      @if (c.isVisible()) {
        <b>Saved</b> Workflow saved.
        <button slot="actions" type="button">Open</button>
        <button data-opor-own type="button" [attr.aria-label]="c.dismissName()" [attr.lang]="c.dismissLang()" (click)="c.requestDismiss()">x</button>
      }
    </div>
    <div oporCalloutPrimitive class="plain" #p="oporCalloutPrimitive"><span [attr.role]="p.liveRole()">Detections run every night.</span></div>
  `,
})
class Host {
  readonly live = signal<OporCalloutLive>('status');
  readonly shown = signal(false);
  readonly label = signal<string | null>(null);
  dismissed = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, region: el.querySelector('.region') as HTMLElement };
}

describe('OporCalloutPrimitive', () => {
  it('reads live as an attribute: present is status, absent is off', () => {
    expect(oporCalloutLive('')).toBe('status');
    expect(oporCalloutLive(true)).toBe('status');
    expect(oporCalloutLive('alert')).toBe('alert');
    expect(oporCalloutLive(undefined)).toBe('off');
    expect(oporCalloutLive(false)).toBe('off');
  });

  it('has no live region by default', async () => {
    const { el } = await setup();
    expect(el.querySelector('.plain [role]')).toBeNull();
  });

  it('says its text once when it appears after the first render, without its actions or its own parts', async () => {
    const { fixture, host, region, el } = await setup();
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent?.trim()).toBe('');
    expect(el.querySelector('.live')?.hasAttribute('data-hidden')).toBe(true);
    host.shown.set(true);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('Saved Workflow saved.');
    host.shown.set(false);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('');
  });

  it('alert interrupts', async () => {
    const { fixture, host, region } = await setup();
    host.live.set('alert');
    await fixture.whenStable();
    expect(region.getAttribute('role')).toBe('alert');
  });

  it('names the dismiss button in the language of OporI18n, or by dismissLabel, and emits dismiss', async () => {
    const { fixture, host, el } = await setup();
    host.shown.set(true);
    await fixture.whenStable();
    const x = () => el.querySelector('.live button[aria-label]') as HTMLButtonElement;
    expect(x().getAttribute('aria-label')).toBe('Dismiss');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(x().getAttribute('aria-label')).toBe('Descartar');
    expect(x().getAttribute('lang')).toBe('es');
    host.label.set('Close the suggestions');
    await fixture.whenStable();
    expect(x().getAttribute('aria-label')).toBe('Close the suggestions');
    expect(x().hasAttribute('lang')).toBe(false);
    x().click();
    expect(host.dismissed).toBe(1);
  });

  it('says a change of its text again while it shows, and empties what it said a few seconds later', async () => {
    @Component({
      imports: [OporCalloutPrimitive],
      template: `
        <div oporCalloutPrimitive live #c="oporCalloutPrimitive" [isVisible]="shown()">
          <span data-opor-own class="region" [attr.role]="c.liveRole()">{{ c.said() }}</span>
          @if (c.isVisible()) {
            <span>{{ count() }} tables loaded</span>
          }
        </div>
      `,
    })
    class Counter {
      readonly shown = signal(false);
      readonly count = signal(1);
    }
    const fixture = TestBed.createComponent(Counter);
    await fixture.whenStable();
    const region = (fixture.nativeElement as HTMLElement).querySelector('.region') as HTMLElement;
    fixture.componentInstance.shown.set(true);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('1 tables loaded');
    fixture.componentInstance.count.set(2);
    await fixture.whenStable();
    await Promise.resolve();
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('2 tables loaded');
    await new Promise((r) => setTimeout(r, 3100));
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('');
  }, 8000);

  it('once the page hides a dismissed callout, focus goes back to where it was, or to focusAfterDismiss', async () => {
    @Component({
      imports: [OporCalloutPrimitive],
      template: `
        <button type="button" class="before">Save</button>
        <button type="button" id="next">Next</button>
        @if (shown()) {
          <div oporCalloutPrimitive [focusAfterDismiss]="target()" (dismiss)="shown.set(false)" #c="oporCalloutPrimitive">
            Saved. <button type="button" class="x" (click)="c.requestDismiss()">x</button>
          </div>
        }
      `,
    })
    class Page {
      readonly shown = signal(true);
      readonly target = signal<string | null>(null);
    }
    const fixture = TestBed.createComponent(Page);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const before = el.querySelector('.before') as HTMLElement;
    const x = () => el.querySelector('.x') as HTMLButtonElement;
    before.focus();
    x().focus();
    x().dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: before }));
    x().click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(before);
    fixture.componentInstance.target.set('next');
    fixture.componentInstance.shown.set(true);
    await fixture.whenStable();
    x().focus();
    x().click();
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('next');
    document.body.innerHTML = '';
  });

  it('has no axe violations', async () => {
    const { fixture, host, el } = await setup();
    host.shown.set(true);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
