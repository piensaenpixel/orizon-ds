import { Component, type TemplateRef, afterNextRender, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporMenuGroupPrimitive, OporMenuItemPrimitive, OporMenuPanelPrimitive, OporMenuPrimitive, OporMenuTriggerPrimitive } from './menu';

@Component({
  imports: [OporMenuPrimitive, OporMenuPanelPrimitive, OporMenuTriggerPrimitive, OporMenuItemPrimitive, OporMenuGroupPrimitive],
  template: `
    <button type="button" class="trigger" [oporMenuTriggerPrimitive]="m.target">Actions</button>
    <button type="button" class="after">After</button>
    <div oporMenuPrimitive #m="oporMenuPrimitive" [columns]="columns()" [hasCloseOnSelect]="closeOnSelect()" [(isOpen)]="open">
      <ng-template #panel>
        <div oporMenuPanelPrimitive>
          <div oporMenuGroupPrimitive label="Edit" #group="oporMenuGroupPrimitive">
            <span [id]="group.labelId">Edit</span>
            <button oporMenuItemPrimitive (click)="picked.set('rename')">Rename</button>
            <button oporMenuItemPrimitive disabled (click)="picked.set('move')">Move</button>
            <button oporMenuItemPrimitive [isChecked]="true">Pinned</button>
            <button oporMenuItemPrimitive [isChecked]="false" selection="checkbox">Grid</button>
          </div>
          <button oporMenuItemPrimitive>Delete</button>
        </div>
      </ng-template>
    </div>
    <button oporMenuItemPrimitive class="loose" [isChecked]="true">Loose</button>
  `,
})
class Host {
  readonly picked = signal('');
  readonly columns = signal(1);
  readonly closeOnSelect = signal(true);
  readonly open = signal(false);
  changes: boolean[] = [];
  private readonly menu = viewChild.required(OporMenuPrimitive);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  constructor() {
    afterNextRender(() => {
      this.menu().useTemplate(() => this.panel());
      this.menu().isOpenChange.subscribe((v) => this.changes.push(v));
    });
  }
}

const key = (el: Element, k: string, extra: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra });
  el.dispatchEvent(event);
  return event;
};
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const focused = () => document.activeElement?.textContent?.trim();

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector('.trigger') as HTMLButtonElement;
  const panel = () => document.querySelector('[role="menu"]') as HTMLElement | null;
  const settle = async () => {
    await fixture.whenStable();
    await wait();
    await fixture.whenStable();
  };
  const open = async () => {
    trigger.focus();
    trigger.click();
    await settle();
    return panel() as HTMLElement;
  };
  return { fixture, host: fixture.componentInstance, el, trigger, panel, open, settle };
}

describe('OporMenuPrimitive', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('wires the trigger, names the menu by it and focuses the first item on open', async () => {
    const { trigger, open, host } = await setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.id).toMatch(/^opor-menu-trigger-/);
    const menu = await open();
    expect(host.changes).toEqual([true]);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(menu.id);
    expect(menu.getAttribute('aria-labelledby')).toBe(trigger.id);
    expect(focused()).toBe('Rename');
    const items = Array.from(menu.querySelectorAll('[role^="menuitem"]'));
    expect(items.map((i) => i.getAttribute('role'))).toEqual(['menuitem', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'menuitem']);
    expect(items.every((i) => i.getAttribute('tabindex') === '-1' && i.getAttribute('type') === 'button')).toBe(true);
    expect(items[2].getAttribute('aria-checked')).toBe('true');
    expect(items[3].getAttribute('aria-checked')).toBe('false');
    const group = menu.querySelector('[role="group"]') as HTMLElement;
    expect(document.getElementById(String(group.getAttribute('aria-labelledby')))?.textContent).toBe('Edit');
  });

  it('moves with the arrows, wrapping; disabled items stay reachable; Home, End and type-ahead jump', async () => {
    const { open } = await setup();
    await open();
    key(document.activeElement as Element, 'ArrowDown');
    expect(focused()).toBe('Move');
    expect(document.activeElement?.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement?.hasAttribute('disabled')).toBe(false);
    key(document.activeElement as Element, 'End');
    expect(focused()).toBe('Delete');
    key(document.activeElement as Element, 'ArrowDown');
    expect(focused()).toBe('Rename');
    key(document.activeElement as Element, 'ArrowUp');
    expect(focused()).toBe('Delete');
    key(document.activeElement as Element, 'Home');
    expect(focused()).toBe('Rename');
    key(document.activeElement as Element, 'g');
    expect(focused()).toBe('Grid');
  });

  it('ArrowUp on the trigger opens it on the last item', async () => {
    const { trigger, settle } = await setup();
    trigger.focus();
    key(trigger, 'ArrowUp');
    await settle();
    expect(focused()).toBe('Delete');
  });

  it('a click picks and closes, giving focus back; a disabled item ignores the click', async () => {
    const { open, host, trigger, settle } = await setup();
    let menu = await open();
    (menu.querySelectorAll('[role^="menuitem"]')[1] as HTMLElement).click();
    await settle();
    expect(host.picked()).toBe('');
    expect(host.open()).toBe(true);
    (menu.querySelector('[role="menuitem"]') as HTMLElement).click();
    await settle();
    expect(host.picked()).toBe('rename');
    expect(host.open()).toBe(false);
    expect(host.changes).toEqual([true, false]);
    expect(document.activeElement).toBe(trigger);
    host.closeOnSelect.set(false);
    menu = await open();
    (menu.querySelector('[role="menuitem"]') as HTMLElement).click();
    await settle();
    expect(host.open()).toBe(true);
  });

  it('Escape closes and gives focus back; Tab closes and moves on from the trigger', async () => {
    const { open, trigger, el, host, settle } = await setup();
    await open();
    const esc = key(document.activeElement as Element, 'Escape');
    expect(esc.defaultPrevented).toBe(true);
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    await open();
    key(document.activeElement as Element, 'Tab');
    await settle();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(el.querySelector('.after'));
  });

  it('binding isOpen opens and closes it without emitting', async () => {
    const { host, panel, settle } = await setup();
    host.open.set(true);
    await settle();
    expect(panel()).toBeTruthy();
    host.open.set(false);
    await settle();
    await wait(200);
    expect(panel()).toBeNull();
    expect(host.changes).toEqual([]);
  });

  it('as a grid, the arrows move by cell and by row', async () => {
    const { open, host } = await setup();
    host.columns.set(2);
    const menu = await open();
    expect(menu.getAttribute('aria-orientation')).toBeNull();
    key(document.activeElement as Element, 'ArrowRight');
    expect(focused()).toBe('Move');
    key(document.activeElement as Element, 'ArrowDown');
    expect(focused()).toBe('Grid');
    key(document.activeElement as Element, 'ArrowLeft');
    expect(focused()).toBe('Pinned');
  });

  it('outside a menu an item is a plain button with aria-pressed', async () => {
    const { el } = await setup();
    const loose = el.querySelector('.loose') as HTMLElement;
    expect(loose.getAttribute('role')).toBeNull();
    expect(loose.getAttribute('tabindex')).toBeNull();
    expect(loose.getAttribute('aria-pressed')).toBe('true');
  });

  it('has no axe violations, closed and open', async () => {
    const { el, open } = await setup();
    await expect(el).toHaveNoAxeViolations();
    const menu = await open();
    await expect(menu).toHaveNoAxeViolations();
  });
});
