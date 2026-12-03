import { Component, EventEmitter, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { OporTabPanelPrimitive, OporTabPrimitive, OporTabsPrimitive } from './tabs';

@Component({
  imports: [OporTabsPrimitive, OporTabPrimitive, OporTabPanelPrimitive],
  template: `
    <div oporTabsPrimitive #tabs="oporTabsPrimitive" label="Database views" [value]="view()" (valueChange)="changes.push($event); view.set($event)">
      <button oporTabPrimitive value="findings">Findings</button>
      <button oporTabPrimitive value="alerts" [disabled]="alertsDisabled()">Alerts</button>
      <button oporTabPrimitive value="sources">Sources</button>
    </div>
    <div oporTabPanelPrimitive [tabs]="tabs">
      @switch (view()) {
        @case ('findings') { <button type="button" class="in-findings">Open finding</button> }
        @case ('sources') { <button type="button" class="in-sources">Load</button> }
        @default { <p>Nothing here yet.</p> }
      }
    </div>
  `,
})
class Host {
  readonly view = signal<string | undefined>('findings');
  readonly alertsDisabled = signal(true);
  readonly changes: string[] = [];
}

@Component({
  imports: [OporTabsPrimitive, OporTabPrimitive, OporTabPanelPrimitive],
  template: `
    <div oporTabsPrimitive #tabs="oporTabsPrimitive" label="Settings" [(value)]="view">
      <button oporTabPrimitive value="general">General</button>
      <button oporTabPrimitive value="team">Team</button>
    </div>
    <div oporTabPanelPrimitive class="general" [tabs]="tabs" value="general">General settings</div>
    <div oporTabPanelPrimitive class="team" [tabs]="tabs" value="team"><input aria-label="Invite" /></div>
  `,
})
class PanelsHost {
  view = 'general';
}

const key = (el: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    list: el.querySelector('[role=tablist]') as HTMLElement,
    tabs: Array.from(el.querySelectorAll<HTMLButtonElement>('[role=tab]')),
    panel: el.querySelector('[role=tabpanel]') as HTMLElement,
  };
}

describe('OporTabsPrimitive, OporTabPrimitive and OporTabPanelPrimitive', () => {
  afterEach(() => document.body.querySelectorAll('[ng-version]').forEach((n) => n.remove()));

  it('a named tablist of buttons that never submit; the selected tab is the one Tab stop and points at the panel', async () => {
    const { list, tabs, panel } = await setup();
    expect(list.getAttribute('aria-label')).toBe('Database views');
    expect(tabs.every((t) => t.getAttribute('type') === 'button')).toBe(true);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(tabs[2].hasAttribute('aria-controls')).toBe(false);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
  });

  it('a click selects and emits; binding the value does not emit; a disabled tab is not selected', async () => {
    const { fixture, host, tabs, panel } = await setup();
    tabs[2].click();
    await fixture.whenStable();
    expect(host.changes).toEqual(['sources']);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[2].id);
    tabs[1].click();
    await fixture.whenStable();
    expect(host.changes).toEqual(['sources']);
    expect(tabs[1].getAttribute('aria-disabled')).toBe('true');
    host.view.set('findings');
    await fixture.whenStable();
    expect(host.changes).toEqual(['sources']);
  });

  it('the arrows, Home and End move focus and select, wrapping; a disabled tab is reached but not selected', async () => {
    const { fixture, host, tabs } = await setup();
    tabs[0].focus();
    key(tabs[0], 'ArrowRight');
    await fixture.whenStable();
    expect(document.activeElement).toBe(tabs[1]);
    expect(host.view()).toBe('findings');
    key(tabs[1], 'ArrowRight');
    await fixture.whenStable();
    expect(document.activeElement).toBe(tabs[2]);
    expect(host.view()).toBe('sources');
    key(tabs[2], 'ArrowRight');
    await fixture.whenStable();
    expect(host.view()).toBe('findings');
    key(tabs[0], 'End');
    await fixture.whenStable();
    expect(host.view()).toBe('sources');
    key(tabs[2], 'Home');
    await fixture.whenStable();
    expect(host.view()).toBe('findings');
    expect(key(tabs[0], 'ArrowDown').defaultPrevented).toBe(false);
  });

  it('follows the reading direction: in RTL ArrowLeft goes to the next tab', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'rtl', change: new EventEmitter() } }] });
    const { fixture, host, tabs } = await setup();
    tabs[0].focus();
    key(tabs[0], 'ArrowLeft');
    key(tabs[1], 'ArrowLeft');
    await fixture.whenStable();
    expect(host.view()).toBe('sources');
  });

  it('the panel is a Tab stop only while nothing inside can take focus', async () => {
    const { fixture, host, panel } = await setup();
    expect(panel.hasAttribute('tabindex')).toBe(false);
    host.view.set(undefined);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(panel.getAttribute('tabindex')).toBe('0');
  });

  it('focus inside the panel moves to the new content when the content is swapped, not to the page', async () => {
    const { fixture, host, el } = await setup();
    (el.querySelector('.in-findings') as HTMLElement).focus();
    host.view.set('sources');
    await fixture.whenStable();
    await fixture.whenStable();
    expect(document.activeElement).toBe(el.querySelector('.in-sources'));
  });

  it('one panel per tab: the others are hidden, each named by its tab', async () => {
    const fixture = TestBed.createComponent(PanelsHost);
    await fixture.whenStable();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(el.querySelectorAll<HTMLButtonElement>('[role=tab]'));
    const general = el.querySelector('.general') as HTMLElement;
    const team = el.querySelector('.team') as HTMLElement;
    expect(general.hidden).toBe(false);
    expect(team.hidden).toBe(true);
    expect(tabs[1].getAttribute('aria-controls')).toBe(team.id);
    expect(team.getAttribute('aria-labelledby')).toBe(tabs[1].id);
    tabs[1].click();
    await fixture.whenStable();
    expect(general.hidden).toBe(true);
    expect(team.hidden).toBe(false);
    expect(fixture.componentInstance.view).toBe('team');
    await expect(el).toHaveNoAxeViolations();
  });

  it('warns in development about a list without a name and a tab without a value', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [OporTabsPrimitive, OporTabPrimitive],
      template: `<div oporTabsPrimitive><button oporTabPrimitive>No value</button></div>`,
    })
    class Bad {}
    const fixture = TestBed.createComponent(Bad);
    await fixture.whenStable();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.filter((m) => m.includes('need a name'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('needs a value'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
