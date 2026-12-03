import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporMenuHarness } from '@opor/ui/menu/testing';
import { OporMenu, OporMenuGrid, OporMenuGroup, OporMenuItem, OporMenuLabel, OporMenuSeparator, OporMenuTrigger } from './menu';

@Component({
  imports: [OporMenu, OporMenuTrigger, OporMenuItem, OporMenuGroup, OporMenuLabel, OporMenuSeparator, OporMenuGrid],
  template: `
    <button type="button" [oporMenuTrigger]="menu">Actions</button>
    <opor-menu #menu="oporMenu" [(isOpen)]="open">
      <opor-menu-label>Workflow</opor-menu-label>
      <opor-menu-group label="Edit">
        <button opor-menu-item hint="F2" (click)="picked.set('rename')"><svg slot="icon-start" viewBox="0 0 24 24"></svg>Rename</button>
        <button opor-menu-item disabled>Move</button>
        <button opor-menu-item [isChecked]="pinned()" (click)="pinned.set(!pinned())">Pinned</button>
      </opor-menu-group>
      <opor-menu-separator />
      <button opor-menu-item isDanger tone="red">Delete</button>
    </opor-menu>
    <button type="button" [oporMenuTrigger]="apps">Apps</button>
    <opor-menu #apps="oporMenu" columns="2" label="Apps">
      <opor-menu-grid>
        <button opor-menu-item isTile isCurrent>Oracle</button>
        <button opor-menu-item isTile>z/OS</button>
        <button opor-menu-item isTile>Batch SLA</button>
      </opor-menu-grid>
    </opor-menu>
  `,
})
class Host {
  readonly open = signal(false);
  readonly picked = signal('');
  readonly pinned = signal(true);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const actions = await loader.getHarness(OporMenuHarness.with({ triggerText: 'Actions' }));
  const apps = await loader.getHarness(OporMenuHarness.with({ triggerText: 'Apps' }));
  return { fixture, host: fixture.componentInstance, actions, apps };
}

describe('OporMenu', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('opens from its trigger, focuses the first item and lists its items with their parts', async () => {
    const { actions, host } = await setup();
    expect(await actions.isOpen()).toBe(false);
    await actions.open();
    expect(await actions.isOpen()).toBe(true);
    expect(host.open()).toBe(true);
    expect(await actions.getFocusedItemText()).toBe('Rename');
    expect(await actions.isTriggerFocused()).toBe(false);
    // Named by its trigger (aria-labelledby)
    expect(await actions.getPanelLabel()).toBeTruthy();
    const items = await actions.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual(['Rename', 'Move', 'Pinned', 'Delete']);
    expect(await items[0].getHint()).toBe('F2');
    expect(await items[1].isDisabled()).toBe(true);
    expect(await items[2].isChecked()).toBe(true);
    expect(await items[2].getRole()).toBe('menuitemradio');
    expect(await items[0].isChecked()).toBeNull();
    expect(await (await actions.getItems({ disabled: true }))[0].getText()).toBe('Move');
  });

  it('picks an item with select(), closes and emits isOpenChange', async () => {
    const { actions, host } = await setup();
    await actions.select({ text: 'Rename' });
    expect(host.picked()).toBe('rename');
    expect(await actions.isOpen()).toBe(false);
    expect(host.open()).toBe(false);
    await expect(actions.select({ text: 'Nope' })).rejects.toThrow('no item matches { text: "Nope" }');
  });

  it('moves with the arrows and closes with Escape', async () => {
    const { actions } = await setup();
    await actions.open();
    await actions.press(TestKey.DOWN_ARROW);
    expect(await actions.getFocusedItemText()).toBe('Move');
    await actions.press(TestKey.END);
    expect(await actions.getFocusedItemText()).toBe('Delete');
    await actions.close();
    expect(await actions.isOpen()).toBe(false);
  });

  it('ArrowUp on the trigger opens it on the last item', async () => {
    const { actions } = await setup();
    await actions.pressOnTrigger(TestKey.UP_ARROW);
    expect(await actions.isOpen()).toBe(true);
    expect(await actions.getFocusedItemText()).toBe('Delete');
  });

  it('a grid of tiles moves by cell and by row; the current tile carries aria-current', async () => {
    const { apps } = await setup();
    await apps.open();
    expect(await apps.getPanelName()).toEqual({ labelledBy: null, label: 'Apps' });
    expect(await apps.getPanelLabel()).toBe('Apps');
    const [oracle] = await apps.getItems({ text: 'Oracle' });
    expect(await oracle.isCurrent()).toBe(true);
    await apps.press(TestKey.DOWN_ARROW);
    expect(await apps.getFocusedItemText()).toBe('Batch SLA');
    await apps.press(TestKey.UP_ARROW);
    await apps.press(TestKey.RIGHT_ARROW);
    expect(await apps.getFocusedItemText()).toBe('z/OS');
  });

  it('never marks the current item with a bar on its side', () => {
    const scss = readFileSync(join(__dirname, 'menu-item.scss'), 'utf8');
    expect(scss).not.toMatch(/border-(left|inline-start)/);
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, actions, apps } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await actions.open();
    await expect(document.querySelector('[role="menu"]') as HTMLElement).toHaveNoAxeViolations();
    await actions.close();
    await apps.open();
    await expect(document.querySelector('[role="menu"][aria-label="Apps"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
