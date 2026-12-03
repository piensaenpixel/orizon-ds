import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_SECTION_LEVEL, OporSectionLevelPrimitive, oporSectionLevel } from './section-level';

@Component({ selector: 'opor-test-section', template: '{{ level() }}' })
class Section {
  readonly own = input<number | undefined>(undefined);
  readonly level = oporSectionLevel(() => this.own());
}

@Component({
  imports: [Section, OporSectionLevelPrimitive],
  template: `
    <opor-test-section class="bare" />
    <div [oporSectionLevel]="3">
      <opor-test-section class="in" />
      <opor-test-section class="own" [own]="9" />
      <div oporSectionLevel><opor-test-section class="kept" /></div>
    </div>
  `,
})
class Host {}

describe('oporSectionLevel', () => {
  it('own level, else the surface around it, else 2; clamped to 2-6', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const text = (c: string) => (fixture.nativeElement as HTMLElement).querySelector(`.${c}`)?.textContent;
    expect(text('bare')).toBe('2');
    expect(text('in')).toBe('3');
    expect(text('own')).toBe('6');
    expect(text('kept')).toBe('3');
    expect(OPOR_SECTION_LEVEL.toString()).toContain('OPOR_SECTION_LEVEL');
  });
});
