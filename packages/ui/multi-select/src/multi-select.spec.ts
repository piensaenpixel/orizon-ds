import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporMultiSelectHarness } from '@opor/ui/multi-select/testing';
import { OporMultiSelect } from './multi-select';

@Component({
  imports: [OporMultiSelect, OporField, ReactiveFormsModule],
  template: `
    <opor-multi-select label="Schemas" unit="schemas" isMono [options]="schemas" [(value)]="picked" [(isOpen)]="open" />
    <opor-field label="Owners" hint="Who gets the alert">
      <opor-multi-select [options]="owners" [formControl]="control" />
    </opor-field>
    <button type="button" class="after">After</button>
  `,
})
class Host {
  readonly schemas = ['CORE', 'BATCH', 'HR', { value: 'AUDIT', label: 'AUDIT', hint: 'read only', disabled: true }];
  readonly owners = [
    { value: 1, label: 'Ana' },
    { value: 2, label: 'Luis' },
  ];
  readonly picked = signal<string[]>([]);
  readonly open = signal(false);
  readonly control = new FormControl<number[]>([2]);
}

@Component({
  imports: [OporMultiSelect],
  template: `<opor-multi-select label="Schemas" [options]="['CORE', 'HR']" [isOpen]="true" />`,
})
class OpenHost {}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  const [schemas, owners] = await loader.getAllHarnesses(OporMultiSelectHarness);
  return { fixture, host: fixture.componentInstance, schemas, owners };
}

describe('OporMultiSelect', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  it('shows All, opens a named panel with All and the options, and [(isOpen)] follows it', async () => {
    const { schemas, host } = await setup();
    expect(await schemas.getValueText()).toBe('All');
    expect(await schemas.getTriggerName()).toEqual({ labelledBy: null, label: 'Schemas, All' });
    await schemas.open();
    expect(host.open()).toBe(true);
    expect(await schemas.getPanelLabel()).toBe('Choose Schemas');
    const items = await schemas.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual(['All', 'CORE', 'BATCH', 'HR', 'AUDIT']);
    expect(await items[0].getHint()).toBe('4 schemas');
    expect(await items[0].isChecked()).toBe(true);
    expect(await items[4].isDisabled()).toBe(true);
  });

  it('ticks options, keeps the panel open, and summarises them on the button', async () => {
    const { schemas, host } = await setup();
    await schemas.select({ text: 'CORE' });
    await schemas.select({ text: 'BATCH' });
    await schemas.select({ text: 'HR' });
    expect(host.picked()).toEqual(['CORE', 'BATCH', 'HR']);
    expect(await schemas.isOpen()).toBe(true);
    expect(await schemas.getChecked()).toEqual(['CORE', 'BATCH', 'HR']);
    expect(await schemas.getValueText()).toBe('CORE, BATCH +1');
    await schemas.select({ text: 'All' });
    expect(host.picked()).toEqual([]);
    expect(await schemas.getChecked()).toEqual([]);
  });

  it('search filters the options and hides All; Escape clears it, then closes and gives focus back', async () => {
    const { schemas, host } = await setup();
    await schemas.search('ba');
    const items = await schemas.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual(['BATCH']);
    await schemas.close();
    expect(host.open()).toBe(false);
    expect(await schemas.isTriggerFocused()).toBe(true);
    await schemas.open();
    expect(await schemas.getSearchText()).toBe('');
  });

  it('throws a clear error when no option matches', async () => {
    const { schemas } = await setup();
    await expect(schemas.select({ text: 'Nope' })).rejects.toThrow('OporMultiSelectHarness: no option matches { text: "Nope" }');
  });

  it('inside a Field: named by the label and what is ticked, described by the hint, a form control', async () => {
    const { owners, host } = await setup();
    expect(await owners.getValueText()).toBe('Luis');
    const { labelledBy } = await owners.getTriggerName();
    const names = (labelledBy ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim());
    expect(names).toEqual(['Owners', 'Luis']);
    await owners.select({ text: 'Ana' });
    expect(host.control.value).toEqual([2, 1]);
    host.control.disable();
    expect(await owners.isDisabled()).toBe(true);
  });

  it('the keyboard opens it from the button', async () => {
    const { fixture, schemas } = await setup();
    const trigger = (fixture.nativeElement as HTMLElement).querySelector('.trigger') as HTMLButtonElement;
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(await schemas.isOpen()).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Search schemas');
    await schemas.close();
    expect(document.activeElement).toBe(trigger);
  });

  it('a bound isOpen opens it from the start', async () => {
    const fixture = TestBed.createComponent(OpenHost);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    const [ms] = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(OporMultiSelectHarness);
    expect(await ms.isOpen()).toBe(true);
    expect(await ms.getPanelLabel()).toBe('Choose Schemas');
  });

  it('has no axe violations, closed and open', async () => {
    const { fixture, schemas } = await setup();
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
    await schemas.select({ text: 'CORE' });
    await expect(document.querySelector('[role="dialog"]') as HTMLElement).toHaveNoAxeViolations();
  });
});
