import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OporTooltipPrimitive, type OporTooltipVariant } from './tooltip';

@Component({
  imports: [OporTooltipPrimitive],
  template: `
    <button type="button" class="schedule" [oporTooltipPrimitive]="text()" [oporTooltipVariant]="variant()">Schedule</button>
    <button type="button" class="other" oporTooltipPrimitive="Another hint">Other</button>
    <span class="badge" oporTooltipPrimitive="Not loaded for this database">Needs analysis</span>
    <span class="soon" oporTooltipPrimitive="Coming soon"><button type="button" [disabled]="off()">Export</button></span>
    <span class="own" tabindex="-1" oporTooltipPrimitive="Coming soon"><button type="button" disabled>Share</button></span>
    <button type="button" class="menu" oporTooltipPrimitive="More actions" [attr.aria-expanded]="expanded()">More</button>
  `,
})
class Host {
  readonly text = signal<string | null>('Runs every night at 06:00');
  readonly variant = signal<OporTooltipVariant>('description');
  readonly off = signal(true);
  readonly expanded = signal<'true' | 'false'>('false');
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  await fixture.whenStable();
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, schedule: q('.schedule'), other: q('.other'), badge: q('.badge'), soon: q('.soon'), own: q('.own'), menu: q('.menu') };
}

const isOpen = (el: HTMLElement) => el.hasAttribute('data-tooltip-open');
const description = (el: HTMLElement) => {
  const ids = el.getAttribute('aria-describedby');
  return ids ? ids.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ') : null;
};
const keyboardFocus = (el: HTMLElement) => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

describe('OporTooltipPrimitive', () => {
  afterEach(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });

  it('links a description with aria-describedby and follows its text', async () => {
    const { fixture, host, schedule } = await setup();
    expect(description(schedule)).toBe('Runs every night at 06:00');
    host.text.set('Runs every hour');
    await fixture.whenStable();
    expect(description(schedule)).toBe('Runs every hour');
  });

  it('a label variant is visual only: nothing is described', async () => {
    const { fixture, host, schedule } = await setup();
    host.variant.set('label');
    await fixture.whenStable();
    expect(schedule.getAttribute('aria-describedby')).toBeNull();
  });

  it('opens at once on keyboard focus, closes on blur', async () => {
    const { fixture, schedule } = await setup();
    keyboardFocus(schedule);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(true);
    schedule.blur();
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
  });

  it('opens on hover after the delay, closes after a grace when the pointer leaves', async () => {
    const { fixture, schedule } = await setup();
    await wait(350);
    schedule.dispatchEvent(new MouseEvent('mouseenter'));
    await wait(200);
    expect(isOpen(schedule)).toBe(false);
    await wait(250);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(true);
    schedule.dispatchEvent(new MouseEvent('mouseleave'));
    await wait(150);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
  });

  it('Escape closes only the tooltip: the press does not reach anything around it', async () => {
    const { fixture, schedule } = await setup();
    const outer = jest.fn();
    document.body.addEventListener('keydown', outer);
    keyboardFocus(schedule);
    await fixture.whenStable();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    schedule.dispatchEvent(esc);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
    expect(esc.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    // Closed, Escape goes through
    schedule.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(outer).toHaveBeenCalledTimes(1);
    document.body.removeEventListener('keydown', outer);
  });

  it('only one shows at a time, and the next one opens at once without the entrance (warm)', async () => {
    const { fixture, schedule, other } = await setup();
    keyboardFocus(schedule);
    await fixture.whenStable();
    other.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    expect(isOpen(other)).toBe(true);
    expect(isOpen(schedule)).toBe(false);
    const tip = fixture.debugElement.query(By.css('.other')).injector.get(OporTooltipPrimitive);
    expect(tip.trigger.isInstant()).toBe(true);
    const first = fixture.debugElement.query(By.css('.schedule')).injector.get(OporTooltipPrimitive);
    expect(first.trigger.isClosedAtOnce()).toBe(true);
  });

  it('opens with a tap on something that is not a control, and not with a tap on a control', async () => {
    const { fixture, badge, schedule } = await setup();
    const tap = () => Object.assign(new MouseEvent('pointerdown', { bubbles: true }), { pointerType: 'touch' });
    badge.dispatchEvent(tap());
    await fixture.whenStable();
    expect(isOpen(badge)).toBe(true);
    badge.dispatchEvent(tap());
    await fixture.whenStable();
    expect(isOpen(badge)).toBe(false);
    schedule.dispatchEvent(tap());
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
  });

  it('closes when its text goes away', async () => {
    const { fixture, host, schedule } = await setup();
    keyboardFocus(schedule);
    await fixture.whenStable();
    host.text.set(null);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
    keyboardFocus(schedule);
    await fixture.whenStable();
    expect(isOpen(schedule)).toBe(false);
  });

  it('a wrapper of a disabled control joins the tab order, describes the control and leaves once it is enabled', async () => {
    const { fixture, host, soon } = await setup();
    const button = soon.querySelector('button') as HTMLButtonElement;
    expect(soon.getAttribute('tabindex')).toBe('0');
    expect(description(soon)).toBe('Coming soon');
    expect(description(button)).toBe('Coming soon');
    keyboardFocus(soon);
    await fixture.whenStable();
    expect(isOpen(soon)).toBe(true);
    soon.blur();
    host.off.set(false);
    await fixture.whenStable();
    await wait(0);
    expect(soon.hasAttribute('tabindex')).toBe(false);
    expect(button.getAttribute('aria-describedby')).toBeNull();
  });

  it('Escape with focus elsewhere hides the tip but goes through (a dialog behind it still closes)', async () => {
    const { fixture, badge, other } = await setup();
    const outer = jest.fn();
    document.body.addEventListener('keydown', outer);
    badge.dispatchEvent(new MouseEvent('mouseenter'));
    await wait(450);
    await fixture.whenStable();
    expect(isOpen(badge)).toBe(true);
    other.focus();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    other.dispatchEvent(esc);
    await fixture.whenStable();
    expect(isOpen(badge)).toBe(false);
    expect(esc.defaultPrevented).toBe(false);
    expect(outer).toHaveBeenCalledTimes(1);
    document.body.removeEventListener('keydown', outer);
  });

  it('hides as soon as its trigger opens something (aria-expanded="true"), and shows no tip while it is open', async () => {
    const { fixture, host, menu } = await setup();
    keyboardFocus(menu);
    await fixture.whenStable();
    expect(isOpen(menu)).toBe(true);
    host.expanded.set('true');
    await fixture.whenStable();
    await wait(0);
    expect(isOpen(menu)).toBe(false);
    menu.dispatchEvent(new MouseEvent('mouseenter'));
    await wait(450);
    await fixture.whenStable();
    expect(isOpen(menu)).toBe(false);
    menu.dispatchEvent(new MouseEvent('mouseleave'));
    host.expanded.set('false');
    await fixture.whenStable();
    await wait(0);
    menu.blur();
    keyboardFocus(menu);
    await fixture.whenStable();
    expect(isOpen(menu)).toBe(true);
  });

  it('a wrapper of a disabled control is a group named by the control; focus moves to the control once it is enabled', async () => {
    const { fixture, host, soon } = await setup();
    const button = soon.querySelector('button') as HTMLButtonElement;
    expect(soon.getAttribute('role')).toBe('group');
    expect(soon.getAttribute('aria-labelledby')).toBe(button.id);
    expect(button.id).toBeTruthy();
    soon.focus();
    host.off.set(false);
    await fixture.whenStable();
    await wait(0);
    expect(document.activeElement).toBe(button);
    expect(soon.hasAttribute('tabindex')).toBe(false);
    expect(soon.hasAttribute('role')).toBe(false);
  });

  it('keeps a tabindex the wrapper already has', async () => {
    const { own } = await setup();
    expect(own.getAttribute('tabindex')).toBe('-1');
  });

  it('warns in development about a tooltip on a disabled control itself', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporTooltipPrimitive], template: `<button type="button" disabled oporTooltipPrimitive="Coming soon">Export</button>` })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    expect(warn.mock.calls.some((c) => String(c[0]).includes('put the tooltip on a wrapper'))).toBe(true);
    warn.mockRestore();
  });

  it('has no axe violations, closed and open, with a wrapper of a disabled control', async () => {
    const { fixture, el, schedule } = await setup();
    await expect(el).toHaveNoAxeViolations();
    keyboardFocus(schedule);
    await fixture.whenStable();
    await expect(el).toHaveNoAxeViolations();
  });
});
