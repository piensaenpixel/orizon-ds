import { Component, booleanAttribute, input, output, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { oporTwoWay } from './two-way';

@Component({ selector: 'opor-test-disclosure', template: '' })
class Disclosure {
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  readonly open = oporTwoWay(this.isOpen, this.isOpenChange);
}

@Component({
  imports: [Disclosure],
  template: `<opor-test-disclosure [isOpen]="isOpen()" (isOpenChange)="changes.push($event)" />`,
})
class Host {
  readonly isOpen = signal(false);
  readonly changes: boolean[] = [];
}

describe('oporTwoWay', () => {
  it('follows the input without emitting; set emits only on a change', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const d = fixture.debugElement.children[0].componentInstance as Disclosure;
    host.isOpen.set(true);
    await fixture.whenStable();
    expect(d.open.value()).toBe(true);
    expect(host.changes).toEqual([]);
    expect(d.open.set(true)).toBe(false);
    expect(d.open.set(false)).toBe(true);
    expect(d.open.value()).toBe(false);
    expect(host.changes).toEqual([false]);
    // A form writes without emitting
    d.open.write(true);
    expect(d.open.value()).toBe(true);
    expect(host.changes).toEqual([false]);
  });
});
