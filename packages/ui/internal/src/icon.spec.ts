import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporIcon } from './icon';

@Component({
  imports: [OporIcon],
  template: `<svg opor-icon name="x" class="close"></svg>`,
})
class Host {}

describe('OporIcon', () => {
  it('draws its paths as SVG, hidden from assistive technology', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg.close') as SVGSVGElement;
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    const paths = svg.querySelectorAll('path');
    expect(paths).toHaveLength(2);
    expect(paths[0].namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('draws the chevrons and the search glass the overlays share', async () => {
    @Component({
      imports: [OporIcon],
      template: `<svg opor-icon name="chevron-down"></svg><svg opor-icon name="search"></svg>`,
    })
    class Shared {}
    const fixture = TestBed.createComponent(Shared);
    await fixture.whenStable();
    const [down, search] = (fixture.nativeElement as HTMLElement).querySelectorAll('svg');
    expect(down.querySelector('path')?.getAttribute('d')).toBe('m6 9 6 6 6-6');
    expect(search.querySelector('circle')).not.toBeNull();
  });
});
