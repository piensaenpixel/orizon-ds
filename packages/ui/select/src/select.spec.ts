import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporSelectHarness } from '@opor/ui/select/testing';
import type { OporSelectOption } from '@opor/primitives/select';
import { OporSelect, type OporSelectSize } from './select';

interface Db {
  id: number;
  name: string;
}

@Component({
  imports: [OporSelect, OporField, ReactiveFormsModule],
  template: `
    <opor-field label="Window" hint="How far back" [error]="error()">
      <opor-select [options]="windows" [formControl]="window" [size]="size()" />
    </opor-field>
    <opor-select aria-label="City" [options]="cities" [(value)]="city" />
    <opor-select aria-label="Owner" placeholder="Choose someone…" [options]="owners" [(value)]="owner" isMono />
    <opor-select aria-label="Database" variant="inline" [options]="dbs" [compareWith]="byId" [(value)]="db" (closed)="closed = closed + 1" />
  `,
})
class Host {
  readonly windows: OporSelectOption[] = [
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days', hint: 'Default' },
    { value: 'off', label: 'Off', disabled: true },
    { value: '30d', label: 'Last 30 days' },
  ];
  readonly cities = ['Amsterdam', 'Athens', 'Berlin', 'Madrid', 'Milan', 'Paris'];
  readonly owners = ['Ana García', 'Luis Pérez'];
  readonly window = new FormControl('7d', { nonNullable: true });
  readonly error = signal<string | null>(null);
  readonly size = signal<OporSelectSize>('md');
  city = 'Madrid';
  owner = '';
  readonly dbs: OporSelectOption<Db>[] = [
    { value: { id: 1, name: 'PROD' }, label: 'PROD' },
    { value: { id: 2, name: 'DWH' }, label: 'DWH' },
  ];
  db: Db = { id: 2, name: 'DWH' };
  readonly byId = (a: Db, b: Db) => a.id === b.id;
  closed = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const all = await loader.getAllHarnesses(OporSelectHarness);
  const [window, city, owner, db] = all;
  return { fixture, host: fixture.componentInstance, loader, window, city, owner, db };
}

describe('OporSelect', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('renders with the defaults: md, default variant, the selected label', async () => {
    const { window, db, owner } = await setup();
    expect(await window.getSize()).toBe('md');
    expect(await window.getVariant()).toBe('default');
    expect(await window.getValueText()).toBe('Last 7 days');
    expect(await db.getVariant()).toBe('inline');
    expect(await db.getValueText()).toBe('DWH');
    expect(await owner.isEmpty()).toBe(true);
    expect(await owner.getValueText()).toBe('Choose someone…');
  });

  it('follows the size', async () => {
    const { window, host } = await setup();
    for (const size of ['xs', 'sm', 'lg'] as const) {
      host.size.set(size);
      expect(await window.getSize()).toBe(size);
    }
  });

  it('is labelled by its Field, described by the hint, invalid with the error; the list is named by the label', async () => {
    const { loader, window, host } = await setup();
    const field = await loader.getHarness(OporFieldHarness);
    expect(await field.getLabelFor()).toBeNull();
    expect(document.getElementById(await window.getId())?.getAttribute('aria-labelledby')).toBe(await field.getLabelId());
    expect(await window.getDescribedBy()).toEqual([await field.getHintId()]);
    host.error.set('Pick a window.');
    expect(await window.isInvalid()).toBe(true);
    await window.open();
    expect((await window.getListName()).labelledBy).toBe(await field.getLabelId());
  });

  it('opens on the selected option with the keyboard without changing the value, and picks with Enter', async () => {
    const { window, host } = await setup();
    await window.focus();
    await window.press(TestKey.DOWN_ARROW);
    expect(await window.isOpen()).toBe(true);
    expect(await window.getActiveOptionText()).toBe('Last 7 days');
    expect(host.window.value).toBe('7d');
    const options = await window.getOptions();
    expect(options.length).toBe(4);
    expect(await options[1].isSelected()).toBe(true);
    expect(await options[1].getHint()).toBe('Default');
    expect(await options[2].isDisabled()).toBe(true);
    await window.press(TestKey.DOWN_ARROW);
    expect(await window.getActiveOptionText()).toBe('Last 30 days');
    await window.press(TestKey.ENTER);
    expect(await window.isOpen()).toBe(false);
    expect(host.window.value).toBe('30d');
    expect(await window.getValueText()).toBe('Last 30 days');
    expect(await window.isFocused()).toBe(true);
  });

  it('closes with Escape without changing the value', async () => {
    const { window, host } = await setup();
    await window.open();
    await window.press(TestKey.UP_ARROW);
    await window.close();
    expect(await window.isOpen()).toBe(false);
    expect(host.window.value).toBe('7d');
  });

  it('picks with a click, ignores a disabled option and type-ahead jumps', async () => {
    const { window, city, host } = await setup();
    await window.open();
    const [off] = await window.getOptions({ text: 'Off' });
    await off.click();
    expect(host.window.value).toBe('7d');
    await window.close();
    await city.select({ text: 'Athens' });
    expect(host.city).toBe('Athens');
    expect(await city.isOpen()).toBe(false);
    await city.press('b');
    expect(await city.getActiveOptionText()).toBe('Berlin');
  });

  it('compareWith matches a fresh object; picking emits the option object and (closed)', async () => {
    const { db, host } = await setup();
    expect(await (await db.getSelected())?.getText()).toBe('DWH');
    await db.close();
    await db.select({ text: 'PROD' });
    expect(host.db).toBe(host.dbs[0].value);
    expect(host.closed).toBe(2);
  });

  it('takes focus itself, and leaves the tab order with aria-disabled when a form disables it', async () => {
    const { window, host, fixture } = await setup();
    const el = (fixture.nativeElement as HTMLElement).querySelector('opor-select') as HTMLElement;
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('role')).toBe('combobox');
    host.window.disable();
    expect(await window.isDisabled()).toBe(true);
    expect(el.getAttribute('tabindex')).toBe('-1');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    await window.click();
    expect(await window.isOpen()).toBe(false);
  });

  it('looks disabled when disabled: the style hangs on data-disabled, which the host carries (it is not always a button)', async () => {
    const { window, host, fixture } = await setup();
    host.window.disable();
    await fixture.whenStable();
    expect(await window.isDisabled()).toBe(true);
    const scss = readFileSync(join(__dirname, 'select.scss'), 'utf8');
    expect(scss).toMatch(/:host\(\.opor-select\[data-disabled\]\)\s*\{[^}]*opacity/);
    expect(scss).not.toMatch(/:host\(\.opor-select:disabled\)/);
  });

  it('a click on the Field label focuses it', async () => {
    const { fixture, window } = await setup();
    const label = (fixture.nativeElement as HTMLElement).querySelector('opor-field .label') as HTMLElement;
    label.click();
    expect(await window.isFocused()).toBe(true);
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, window } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await window.open();
    await expect(document.querySelector('[role="listbox"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
