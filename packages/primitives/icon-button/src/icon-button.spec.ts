import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporButtonPrimitive } from '@opor/primitives/button';
import { OporIconButtonPrimitive } from './icon-button';

@Component({
  imports: [OporButtonPrimitive, OporIconButtonPrimitive],
  template: `
    <button oporButtonPrimitive oporIconButtonPrimitive [label]="label()" [disabled]="disabled()" [loading]="loading()" (click)="clicks = clicks + 1">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
    </button>
  `,
})
class Host {
  readonly label = signal('Close');
  readonly disabled = signal(false);
  readonly loading = signal(false);
  clicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, button: (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement };
}

describe('OporIconButtonPrimitive', () => {
  it('names the button with its label and follows it', async () => {
    const { fixture, host, button } = await setup();
    expect(button.getAttribute('aria-label')).toBe('Close');
    host.label.set('Close panel');
    await fixture.whenStable();
    expect(button.getAttribute('aria-label')).toBe('Close panel');
  });

  it('keeps the button behaviour of OporButtonPrimitive: type="button", disabled, loading', async () => {
    const { fixture, host, button } = await setup();
    expect(button.getAttribute('type')).toBe('button');
    host.loading.set(true);
    await fixture.whenStable();
    button.click();
    expect(host.clicks).toBe(0);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    host.loading.set(false);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
  });

  it('warns in development about an empty label and a native title', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporButtonPrimitive, OporIconButtonPrimitive],
      template: `<button oporButtonPrimitive oporIconButtonPrimitive label="" ><svg aria-hidden="true"></svg></button><button oporButtonPrimitive oporIconButtonPrimitive label="Copy" title="Copy link"><svg aria-hidden="true"></svg></button>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes('needs a label'))).toBe(true);
    expect(messages.some((m) => m.includes('native title'))).toBe(true);
    warn.mockRestore();
  });

  it('has no axe violations, enabled, loading and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.loading.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.loading.set(false);
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
