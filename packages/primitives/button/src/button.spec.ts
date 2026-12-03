import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporAnnouncer } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OporButtonPrimitive, type OporButtonType } from './button';

@Component({
  imports: [OporButtonPrimitive],
  template: `
    <form (submit)="$event.preventDefault(); submits = submits + 1">
      <button oporButtonPrimitive [type]="type()" [disabled]="disabled()" [loading]="loading()" (click)="clicks = clicks + 1">Save</button>
      <a oporButtonPrimitive href="#" [disabled]="disabled()" [loading]="loading()" (click)="$event.preventDefault(); linkClicks = linkClicks + 1">Open the guide</a>
    </form>
  `,
})
class Host {
  readonly type = signal<OporButtonType>('button');
  readonly disabled = signal(false);
  readonly loading = signal(false);
  clicks = 0;
  linkClicks = 0;
  submits = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    button: el.querySelector('button') as HTMLButtonElement,
    link: el.querySelector('a') as HTMLAnchorElement,
  };
}

describe('OporButtonPrimitive', () => {
  it('defaults a <button> to type="button", so it does not submit its form', async () => {
    const { button, host } = await setup();
    expect(button.getAttribute('type')).toBe('button');
    button.click();
    expect(host.clicks).toBe(1);
    expect(host.submits).toBe(0);
  });

  it('submits with type="submit"', async () => {
    const { fixture, button, host } = await setup();
    host.type.set('submit');
    await fixture.whenStable();
    expect(button.getAttribute('type')).toBe('submit');
  });

  it('never writes type on a link', async () => {
    const { link } = await setup();
    expect(link.hasAttribute('type')).toBe(false);
  });

  it('disables a <button> natively, without aria-disabled', async () => {
    const { fixture, button, host } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('aria-disabled')).toBe(false);
  });

  it('disables a link with aria-disabled, takes it out of the tab order and swallows its clicks', async () => {
    const { fixture, link, host } = await setup();
    link.click();
    expect(host.linkClicks).toBe(1);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(host.linkClicks).toBe(1);
  });

  it('isDisabledInteractive: aria-disabled, stays in the tab order and ignores activation (a "Coming soon" action)', async () => {
    @Component({
      imports: [OporButtonPrimitive],
      template: `<button oporButtonPrimitive disabled isDisabledInteractive (click)="clicks = clicks + 1">Export</button>
        <a oporButtonPrimitive href="#" disabled isDisabledInteractive (click)="clicks = clicks + 1">Guide</a>`,
    })
    class Soon {
      clicks = 0;
    }
    const fixture = TestBed.createComponent(Soon);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = el.querySelector('button') as HTMLButtonElement;
    const link = el.querySelector('a') as HTMLAnchorElement;
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('tabindex')).toBeNull();
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBeNull();
    button.click();
    link.click();
    expect(fixture.componentInstance.clicks).toBe(0);
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    link.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
  });

  it('while loading stays focusable, says it is busy and swallows clicks', async () => {
    const { fixture, button, host } = await setup();
    host.loading.set(true);
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    expect(button.hasAttribute('data-loading')).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(host.clicks).toBe(0);
    host.loading.set(false);
    await fixture.whenStable();
    expect(button.hasAttribute('data-loading')).toBe(false);
    expect(button.hasAttribute('aria-disabled')).toBe(false);
    button.click();
    expect(host.clicks).toBe(1);
  });

  it('never uses aria-busy, which hides the content of the control from some screen readers', async () => {
    const { fixture, button, host } = await setup();
    host.loading.set(true);
    await fixture.whenStable();
    expect(button.hasAttribute('aria-busy')).toBe(false);
  });

  it('ignores Enter and middle click on a disabled link, and keeps Enter on a button native', async () => {
    const { fixture, link, button, host } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    link.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    link.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
    const middle = new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true });
    link.dispatchEvent(middle);
    expect(middle.defaultPrevented).toBe(true);
    host.disabled.set(false);
    host.loading.set(true);
    await fixture.whenStable();
    const onButton = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    button.dispatchEvent(onButton);
    expect(onButton.defaultPrevented).toBe(false);
  });

  it('does not submit its form while loading: implicit submission clicks the default button, and that click is swallowed', async () => {
    const { fixture, button, host } = await setup();
    host.type.set('submit');
    host.loading.set(true);
    await fixture.whenStable();
    button.click();
    expect(host.submits).toBe(0);
    host.loading.set(false);
    await fixture.whenStable();
    button.click();
    expect(host.submits).toBe(1);
  });

  it('announces when it starts and when it is done, in the language of OporI18n', async () => {
    const { fixture, host } = await setup();
    jest.useFakeTimers();
    try {
      const announcer = TestBed.inject(OporAnnouncer);
      expect(announcer.text).toBe('');
      host.loading.set(true);
      fixture.detectChanges();
      jest.advanceTimersByTime(150);
      expect(announcer.text).toBe('Working…');
      TestBed.inject(OporI18n).locale.set('es');
      host.loading.set(false);
      fixture.detectChanges();
      jest.advanceTimersByTime(600);
      expect(announcer.text).toBe('Listo');
      const region = document.querySelector('[aria-live="polite"]');
      expect(region?.getAttribute('lang')).toBe('es');
    } finally {
      jest.useRealTimers();
    }
  });

  it('warns in development about a link without href and a control without a name', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporButtonPrimitive],
      template: `<a oporButtonPrimitive>Open</a><button oporButtonPrimitive><svg aria-hidden="true"></svg></button><button oporButtonPrimitive aria-label="Close"></button>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.filter((m) => m.includes('without href'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('no accessible name'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('keeps the native roles and has no axe violations in any state', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
    host.disabled.set(false);
    host.loading.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
