import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporInputPrimitive } from '@opor/primitives/input';
import { OporRadioGroupPrimitive, OporRadioPrimitive } from '@opor/primitives/radio-group';
import { OporFieldPrimitive } from './field';

@Component({
  imports: [OporFieldPrimitive, OporInputPrimitive, OporRadioGroupPrimitive, OporRadioPrimitive],
  template: `
    <div class="port" oporFieldPrimitive #port="oporFieldPrimitive" label="Port" hint="The listener port." isRequired [error]="error()">
      @if (port.labelFor(); as id) {
        <label [for]="id" [id]="port.labelId">Port</label>
      }
      <input oporInputPrimitive />
      @if (port.error()) {
        <span [id]="port.errorId">{{ port.error() }}</span>
      }
      <span [id]="port.hintId">The listener port.</span>
      <span role="alert">{{ port.announcement() }}</span>
    </div>
    <div class="reads" oporFieldPrimitive #reads="oporFieldPrimitive" label="What it reads" [error]="error()">
      <span [id]="reads.labelId">What it reads</span>
      <div oporRadioGroupPrimitive>
        <label><input type="radio" oporRadioPrimitive value="table" />Table</label>
        <label><input type="radio" oporRadioPrimitive value="column" />Column</label>
      </div>
      @if (reads.error()) {
        <span [id]="reads.errorId">{{ reads.error() }}</span>
      }
    </div>
    <div class="dbs" oporFieldPrimitive #dbs="oporFieldPrimitive" label="Databases" hint="Pick the ones to analyze">
      <span [id]="dbs.labelId">Databases</span>
      <label><input type="checkbox" />PROD_ACME_01</label>
      <span [id]="dbs.hintId">Pick the ones to analyze</span>
    </div>
  `,
})
class Host {
  readonly error = signal<string | null>(null);
}

async function setup(initialError: string | null = null) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.error.set(initialError);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return {
    fixture,
    host: fixture.componentInstance,
    port: el.querySelector('.port') as HTMLElement,
    reads: el.querySelector('.reads') as HTMLElement,
    dbs: el.querySelector('.dbs') as HTMLElement,
    input: el.querySelector('.port input') as HTMLInputElement,
  };
}

describe('OporFieldPrimitive', () => {
  it('labels an input with <label for>, describes it with the hint and marks it required', async () => {
    const { port, input } = await setup();
    const label = port.querySelector('label') as HTMLLabelElement;
    expect(input.id).toBeTruthy();
    expect(label.htmlFor).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(port.querySelector('span:not([role])')?.id);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(port.getAttribute('role')).toBeNull();
  });

  it('points a radio group at its label with aria-labelledby, and the error describes it and marks it invalid', async () => {
    const { fixture, host, reads } = await setup();
    const group = reads.querySelector('[role="radiogroup"]') as HTMLElement;
    expect(reads.querySelector(`#${group.getAttribute('aria-labelledby')}`)?.textContent).toBe('What it reads');
    expect(reads.getAttribute('role')).toBeNull();
    host.error.set('Pick what it reads.');
    await fixture.whenStable();
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(reads.querySelector(`#${group.getAttribute('aria-describedby')}`)?.textContent).toBe('Pick what it reads.');
  });

  it('becomes a group named by its label when nothing inside can be labelled', async () => {
    const { dbs } = await setup();
    expect(dbs.getAttribute('role')).toBe('group');
    expect(dbs.querySelector(`#${dbs.getAttribute('aria-labelledby')}`)?.textContent).toBe('Databases');
    expect(dbs.querySelector(`#${dbs.getAttribute('aria-describedby')}`)?.textContent).toBe('Pick the ones to analyze');
  });

  it('announces an error that appears or comes back after the first render, error first in aria-describedby', async () => {
    const { fixture, host, port, input } = await setup();
    const region = port.querySelector('[role="alert"]') as HTMLElement;
    expect(region.textContent?.trim()).toBe('');
    host.error.set('Enter a port between 1 and 65535.');
    await fixture.whenStable();
    expect(region.textContent).toContain('Enter a port');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const [first] = String(input.getAttribute('aria-describedby')).split(' ');
    expect(document.getElementById(first)?.textContent).toContain('Enter a port');
    host.error.set(null);
    await fixture.whenStable();
    expect(region.textContent?.trim()).toBe('');
    host.error.set('Enter a port between 1 and 65535.');
    await fixture.whenStable();
    expect(region.textContent).toContain('Enter a port');
  });

  it('does not announce an error that was there from the start', async () => {
    const { port } = await setup('Enter a port between 1 and 65535.');
    expect(port.querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
  });

  it('has no axe violations, with and without an error', async () => {
    const { fixture, host } = await setup();
    const root = fixture.nativeElement as HTMLElement;
    await expect(root).toHaveNoAxeViolations();
    host.error.set('Enter a port between 1 and 65535.');
    await fixture.whenStable();
    await expect(root).toHaveNoAxeViolations();
  });
});
