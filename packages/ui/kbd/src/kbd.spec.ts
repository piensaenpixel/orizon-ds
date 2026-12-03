import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporKbdHarness } from '@opor/ui/kbd/testing';
import { OporKbd } from './kbd';

@Component({
  imports: [OporKbd],
  template: `<p><opor-kbd>⌘</opor-kbd><opor-kbd>K</opor-kbd> to search</p>`,
})
class Host {}

describe('OporKbd', () => {
  it('draws each key as a <kbd> with the consumer’s text', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const keys = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(OporKbdHarness);
    expect(await Promise.all(keys.map((k) => k.getText()))).toEqual(['⌘', 'K']);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('opor-kbd > kbd').length).toBe(2);
    expect(await TestbedHarnessEnvironment.loader(fixture).getHarness(OporKbdHarness.with({ text: 'K' }))).toBeTruthy();
  });

  it('has no axe violations', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    await expect(fixture.nativeElement).toHaveNoAxeViolations();
  });
});
