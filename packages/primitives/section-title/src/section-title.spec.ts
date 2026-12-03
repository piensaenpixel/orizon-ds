import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_SECTION_LEVEL, OporSectionLevelPrimitive } from '@opor/primitives/core';
import { OporSectionTitlePrimitive } from './section-title';

@Component({
  selector: 'opor-test-surface',
  template: `<ng-content />`,
  providers: [{ provide: OPOR_SECTION_LEVEL, useValue: { level: signal(3) } }],
})
class Surface {}

@Component({
  imports: [OporSectionTitlePrimitive, OporSectionLevelPrimitive, Surface],
  template: `
    <div class="plain" oporSectionTitlePrimitive></div>
    <div [oporSectionLevel]="4"><div class="block" oporSectionTitlePrimitive></div></div>
    <div [oporSectionLevel]="4"><div oporSectionLevel><div class="inherit" oporSectionTitlePrimitive></div></div></div>
    <div class="own" oporSectionTitlePrimitive [level]="level()"></div>
    <opor-test-surface><div class="surface" oporSectionTitlePrimitive></div></opor-test-surface>
  `,
})
class Host {
  readonly level = signal<number | string | undefined>(2);
}

describe('OporSectionTitlePrimitive', () => {
  it('h2 by default, the level of a block around it (an empty block inherits), its own, the surface’s', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const level = (cls: string) => el.querySelector(`.${cls}`)?.getAttribute('data-level');
    expect(level('plain')).toBe('2');
    expect(level('block')).toBe('4');
    expect(level('inherit')).toBe('4');
    expect(level('own')).toBe('2');
    expect(level('surface')).toBe('3');
  });

  it('clamps its own level to 2..6 and takes a string attribute', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.level.set(9);
    await fixture.whenStable();
    expect(el.querySelector('.own')?.getAttribute('data-level')).toBe('6');
    fixture.componentInstance.level.set('1');
    await fixture.whenStable();
    expect(el.querySelector('.own')?.getAttribute('data-level')).toBe('2');
    fixture.componentInstance.level.set(undefined);
    await fixture.whenStable();
    expect(el.querySelector('.own')?.getAttribute('data-level')).toBe('2');
  });
});
