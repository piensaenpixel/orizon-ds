import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OPOR_SECTION_LEVEL } from '@opor/primitives/core';
import { OporInlineEditHarness } from '@opor/ui/inline-edit/testing';
import { OporInlineEdit } from './inline-edit';

@Component({
  selector: 'opor-test-dialog',
  template: '<ng-content />',
  providers: [{ provide: OPOR_SECTION_LEVEL, useValue: { level: signal(3) } }],
})
class Dialog {}

@Component({
  imports: [OporInlineEdit, Dialog],
  template: `
    <opor-inline-edit class="main" label="Dashboard name" [level]="2" [value]="name()" (save)="name.set($event)" />
    <opor-test-dialog><opor-inline-edit class="auto" label="Workflow name" level="auto" value="Index review" /></opor-test-dialog>
    <opor-inline-edit class="plain" label="Note" value="Acme" isReadOnly />
  `,
})
class Host {
  readonly name = signal('Nightly batch health');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporInlineEdit', () => {
  it('reads as a heading plus a Rename button outside it; editing puts a named bare Input in the heading', async () => {
    const { loader, el } = await setup();
    const edit = await loader.getHarness(OporInlineEditHarness.with({ value: 'Nightly batch health', label: 'Dashboard name' }));
    expect(await edit.getLevel()).toBe(2);
    expect(await edit.getRenameLabel()).toBe('Rename: Dashboard name');
    expect(el.querySelector('opor-inline-edit.main .rename')?.closest('h2')).toBeNull();
    await edit.startEditing();
    expect(await edit.isEditing()).toBe(true);
    const input = el.querySelector('opor-inline-edit.main input') as HTMLInputElement;
    expect(input.closest('h2')).toBeTruthy();
    expect(input.getAttribute('data-variant')).toBe('bare');
    expect(input.labels?.[0]?.textContent).toBe('Dashboard name');
    expect(document.activeElement).toBe(input);
    expect(await edit.getDraft()).toBe('Nightly batch health');
  });

  it('Enter saves and focus goes back to Rename; an empty name is refused with a message; Escape cancels', async () => {
    const { host, loader, el } = await setup();
    const edit = await loader.getHarness(OporInlineEditHarness.with({ selector: '.main' }));
    await edit.rename('Weekly CPU');
    expect(host.name()).toBe('Weekly CPU');
    expect(await edit.isRenameFocused()).toBe(true);
    await edit.startEditing();
    await edit.setDraft('');
    await edit.save();
    expect(await edit.getError()).toBe("Dashboard name can't be empty");
    const input = el.querySelector('opor-inline-edit.main input') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector(`#${input.getAttribute('aria-describedby')}`)?.textContent).toContain("can't be empty");
    await edit.cancel();
    expect(await edit.isEditing()).toBe(false);
    expect(host.name()).toBe('Weekly CPU');
  });

  it('level="auto" takes the surface level; isReadOnly has no Rename button and plain text by default', async () => {
    const { loader } = await setup();
    expect(await (await loader.getHarness(OporInlineEditHarness.with({ selector: '.auto' }))).getLevel()).toBe(3);
    const plain = await loader.getHarness(OporInlineEditHarness.with({ selector: '.plain' }));
    expect(await plain.getLevel()).toBeNull();
    expect(await plain.getRenameLabel()).toBeNull();
  });

  it('has no axe violations, reading and editing', async () => {
    const { loader, el } = await setup();
    await expect(el).toHaveNoAxeViolations();
    await (await loader.getHarness(OporInlineEditHarness.with({ selector: '.main' }))).startEditing();
    await expect(el).toHaveNoAxeViolations();
  });
});
