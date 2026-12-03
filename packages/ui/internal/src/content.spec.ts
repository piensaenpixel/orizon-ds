import { Component, ElementRef, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { oporHasContent, oporTextOf } from './content';
import { oporCssLength } from './css-length';

@Component({
  selector: 'opor-probe',
  template: `<span class="deco" data-opor-own>*</span><span class="opor-visually-hidden">hidden</span><ng-content />`,
})
class Probe {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly hasText = oporHasContent(() => this.el);
}

@Component({
  imports: [Probe],
  template: `<opor-probe>@if (label()) {{{ label() }}}</opor-probe>`,
})
class Host {
  readonly label = signal('');
}

describe('oporHasContent', () => {
  it('ignores what the component owns and follows content that arrives later', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const probe = fixture.debugElement.children[0].componentInstance as Probe;
    expect(probe.hasText()).toBe(false);
    fixture.componentInstance.label.set('Save');
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(probe.hasText()).toBe(true);
    fixture.componentInstance.label.set('');
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(probe.hasText()).toBe(false);
  });
});

describe('oporTextOf', () => {
  it('reads the visible text without the parts to skip and without visually hidden text', () => {
    const el = document.createElement('div');
    el.innerHTML = 'Rows <b>12</b><button class="x">Remove</button><span class="opor-visually-hidden">selected</span>';
    expect(oporTextOf(el, '.x')).toBe('Rows 12');
  });
});

describe('oporCssLength', () => {
  it('turns numbers into px and keeps any other CSS length', () => {
    expect(oporCssLength(120)).toBe('120px');
    expect(oporCssLength('80')).toBe('80px');
    expect(oporCssLength('50vh')).toBe('50vh');
    expect(oporCssLength('')).toBeNull();
    expect(oporCssLength(null)).toBeNull();
  });
});
