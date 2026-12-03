import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OporField } from '@opor/ui/field';
import { OporFieldHarness } from '@opor/ui/field/testing';
import { OporSearchInputHarness } from '@opor/ui/search-input/testing';
import { OporSearchInput, type OporSearchInputSize } from './search-input';

@Component({
  imports: [OporSearchInput, OporField, ReactiveFormsModule],
  template: `
    <opor-search-input label="Search detections" [size]="size()" [disabled]="disabled()" [(value)]="query" />
    <opor-field label="Schema" hint="Type a name">
      <opor-search-input [formControl]="control" />
    </opor-field>
  `,
})
class Host {
  readonly query = signal('');
  readonly size = signal<OporSearchInputSize>('md');
  readonly disabled = signal(false);
  readonly control = new FormControl('');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    loader,
    plain: await loader.getHarness(OporSearchInputHarness.with({ label: 'Search detections' })),
  };
}

describe('OporSearchInput', () => {
  it('types into [(value)], shows the clear button while there is text, and clears', async () => {
    const { host, plain } = await setup();
    expect(await plain.hasClearButton()).toBe(false);
    expect(await plain.getPlaceholder()).toBe('Search…');
    await plain.search('lock');
    expect(host.query()).toBe('lock');
    expect(await plain.hasClearButton()).toBe(true);
    await plain.clear();
    expect(host.query()).toBe('');
    expect(await plain.getValue()).toBe('');
    expect(await plain.isFocused()).toBe(true);
  });

  it('Escape empties it', async () => {
    const { host, plain } = await setup();
    await plain.search('lock');
    await plain.pressEscape();
    expect(host.query()).toBe('');
  });

  it('inside a Field the label names it and the hint describes it; it drives a FormControl', async () => {
    const { loader, host } = await setup();
    const field = await loader.getHarness(OporFieldHarness);
    const [, inField] = await loader.getAllHarnesses(OporSearchInputHarness);
    expect(await field.getLabelFor()).toBe(await inField.getId());
    expect(await inField.getLabel()).toBeNull();
    expect(await inField.getDescribedBy()).toEqual([await field.getHintId()]);
    await inField.search('CORE');
    expect(host.control.value).toBe('CORE');
  });

  it('follows size and disabled', async () => {
    const { host, plain } = await setup();
    expect(await plain.getSize()).toBe('md');
    host.size.set('sm');
    expect(await plain.getSize()).toBe('sm');
    host.disabled.set(true);
    expect(await plain.isDisabled()).toBe(true);
  });

  it('has no axe violations', async () => {
    const { fixture, plain } = await setup();
    await plain.search('lock');
    await expect(fixture.nativeElement as HTMLElement).toHaveNoAxeViolations();
  });
});
