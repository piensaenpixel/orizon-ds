import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporSegmentedHarness } from '@opor/ui/segmented/testing';
import { OporSegment, OporSegmented, type OporSegmentedSize } from './segmented';

@Component({
  imports: [OporSegment, OporSegmented, OporField, ReactiveFormsModule],
  template: `
    <opor-segmented label="Environment" [size]="size()" [disabled]="disabled()" [(value)]="env">
      <button opor-segment value="PRO">PRO</button>
      <button opor-segment value="PRE" disabled>PRE</button>
      <button opor-segment value="DEV">DEV</button>
    </opor-segmented>
    <opor-segmented label="View" value="list">
      <button opor-segment value="list" label="List"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M4 6h16" /></svg></button>
      <button opor-segment value="grid" label="Grid"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M4 4h6v6H4z" /></svg></button>
    </opor-segmented>
    <opor-field label="Oracle version" [error]="error()">
      <opor-segmented [formControl]="version">
        <button opor-segment value="19c">19c</button>
        <button opor-segment value="23ai">23ai</button>
      </opor-segmented>
    </opor-field>
  `,
})
class Host {
  readonly env = signal<string | null | undefined>('PRO');
  readonly size = signal<OporSegmentedSize>('md');
  readonly disabled = signal(false);
  readonly error = signal<string | null>(null);
  readonly version = new FormControl<string | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    env: await loader.getHarness(OporSegmentedHarness.with({ label: 'Environment' })),
  };
}

describe('OporSegmented and OporSegment', () => {
  it('reads its segments; the selected one holds the Tab stop', async () => {
    const { env } = await setup();
    const options = await env.getOptions();
    expect(await Promise.all(options.map((o) => o.getText()))).toEqual(['PRO', 'PRE', 'DEV']);
    expect(await (await env.getSelected())?.getText()).toBe('PRO');
    expect(await Promise.all(options.map((o) => o.isTabStop()))).toEqual([true, false, false]);
    expect(await options[1].isDisabled()).toBe(true);
  });

  it('selects on click and writes [(value)]', async () => {
    const { env, host } = await setup();
    await env.select({ text: 'DEV' });
    expect(host.env()).toBe('DEV');
    expect(await (await env.getSelected())?.getText()).toBe('DEV');
  });

  it('moves and selects with the arrows, skipping the disabled segment', async () => {
    const { env, host } = await setup();
    const [pro, , dev] = await env.getOptions();
    await pro.focus();
    await pro.press(TestKey.RIGHT_ARROW);
    expect(host.env()).toBe('DEV');
    expect(await dev.isFocused()).toBe(true);
    await dev.press(TestKey.LEFT_ARROW);
    expect(host.env()).toBe('PRO');
  });

  it('names an icon-only segment by its label', async () => {
    const { loader } = await setup();
    const view = await loader.getHarness(OporSegmentedHarness.with({ label: 'View' }));
    const [list] = await view.getOptions({ label: 'List' });
    expect(await list.getText()).toBe('');
    expect(await list.isSelected()).toBe(true);
  });

  it('takes its name from a Field, drives a FormControl and shows the Field error', async () => {
    const { fixture, loader, host } = await setup();
    const [, , version] = await loader.getAllHarnesses(OporSegmentedHarness);
    expect(await version.getLabel()).toBeNull();
    const el = fixture.nativeElement.querySelectorAll('opor-segmented')[2] as HTMLElement;
    expect(el.getAttribute('aria-labelledby')).toBeTruthy();
    await version.select({ text: '23ai' });
    expect(host.version.value).toBe('23ai');
    host.error.set('Pick a version');
    await fixture.whenStable();
    expect(await version.isInvalid()).toBe(true);
  });

  it('sizes and the disabled group', async () => {
    const { env, host } = await setup();
    expect(await env.getSize()).toBe('md');
    host.size.set('xs');
    expect(await env.getSize()).toBe('xs');
    host.disabled.set(true);
    expect(await env.isDisabled()).toBe(true);
    expect(await env.getOptions({ disabled: true })).toHaveLength(3);
  });

  it('has no axe violations, selected, invalid and disabled', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.error.set('Pick a version');
    host.disabled.set(true);
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
