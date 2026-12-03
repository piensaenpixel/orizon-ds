import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { OporOpenState, OporShortcutKeys } from '@opor/primitives/core';
import { OporSearchTriggerPrimitive } from './search-trigger';

@Component({
  imports: [OporSearchTriggerPrimitive],
  template: `
    <button oporSearchTriggerPrimitive #t="oporSearchTriggerPrimitive" [controls]="palette" [shortcut]="shortcut()" (click)="clicks = clicks + 1">{{ t.placeholderText() }}</button>
    <button oporSearchTriggerPrimitive class="plain" label="Search Orizon" [shortcut]="null">Search</button>
  `,
})
class Host {
  readonly open = signal(false);
  readonly palette: OporOpenState = { isShown: this.open, panelId: 'palette-1' };
  readonly shortcut = signal<OporShortcutKeys | null | undefined>({ code: 'KeyK', metaKey: true });
  clicks = 0;
}

const press = (init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  document.dispatchEvent(event);
  return event;
};

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const [trigger, plain] = Array.from(el.querySelectorAll('button'));
  return { fixture, host: fixture.componentInstance, el, trigger, plain };
}

describe('OporSearchTriggerPrimitive', () => {
  it('opens a dialog: aria-haspopup, and aria-expanded / aria-controls from what it controls', async () => {
    const { fixture, host, trigger, plain } = await setup();
    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBeNull();
    host.open.set(true);
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe('palette-1');
    expect(plain.getAttribute('aria-expanded')).toBeNull();
    expect(plain.getAttribute('aria-label')).toBe('Search Orizon');
    expect(trigger.textContent?.trim()).toBe('Search…');
  });

  it('its shortcut clicks it from anywhere on the page and goes to aria-keyshortcuts', async () => {
    const { fixture, host, trigger, plain } = await setup();
    expect(trigger.getAttribute('aria-keyshortcuts')).toBe('Meta+K');
    expect(plain.getAttribute('aria-keyshortcuts')).toBeNull();
    const event = press({ code: 'KeyK', key: 'k', metaKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(host.clicks).toBe(1);
    press({ code: 'KeyK', key: 'k', ctrlKey: true });
    expect(host.clicks).toBe(1);
    host.shortcut.set({ code: 'Slash' });
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-keyshortcuts')).toBe('/');
    press({ code: 'Slash', key: '/' });
    expect(host.clicks).toBe(2);
    host.shortcut.set(null);
    await fixture.whenStable();
    expect(press({ code: 'Slash', key: '/' }).defaultPrevented).toBe(false);
    expect(host.clicks).toBe(2);
  });

  it('defaults to Ctrl+K outside Apple platforms', async () => {
    const { fixture, host, trigger } = await setup();
    host.shortcut.set(undefined);
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-keyshortcuts')).toMatch(/^(Control|Meta)\+K$/);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
