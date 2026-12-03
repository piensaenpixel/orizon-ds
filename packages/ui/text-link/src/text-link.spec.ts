import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporTextLinkHarness } from '@opor/ui/text-link/testing';
import { OporTextLink, type OporTextLinkVariant } from './text-link';

@Component({
  imports: [OporTextLink],
  template: `
    <p class="row">
      <button opor-text-link [variant]="variant()" hasStopPropagation (click)="clicks = clicks + 1">
        <svg slot="icon-start" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>Nightly index review
      </button>
      and
      <a opor-text-link variant="accent" size="sm" href="https://docs.example.com" isExternal>View the instructions</a>
    </p>
  `,
})
class Host {
  readonly variant = signal<OporTextLinkVariant>('inherit');
  clicks = 0;
  rowClicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  // The row around the links listens to clicks, as a clickable table row would
  (fixture.nativeElement as HTMLElement).querySelector('.row')?.addEventListener('click', () => fixture.componentInstance.rowClicks++);
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), el: fixture.nativeElement as HTMLElement };
}

describe('OporTextLink', () => {
  it('a button that reads as text; its icon is decoration; it keeps the click from the row', async () => {
    const { fixture, host, loader, el } = await setup();
    const link = await loader.getHarness(OporTextLinkHarness.with({ text: 'Nightly index review' }));
    expect(await link.isLink()).toBe(false);
    expect(await link.getVariant()).toBe('inherit');
    expect(await link.getSize()).toBe('md');
    expect(el.querySelector('button')?.getAttribute('type')).toBe('button');
    expect(el.querySelector('[slot=icon-start]')?.closest('[aria-hidden="true"]')).toBeTruthy();
    await link.click();
    expect(host.clicks).toBe(1);
    expect(host.rowClicks).toBe(0);
    host.variant.set('accent');
    await fixture.whenStable();
    expect(await link.getVariant()).toBe('accent');
  });

  it('an external link opens a new tab, shows the arrow and says so in hidden text', async () => {
    const { loader, el } = await setup();
    const link = await loader.getHarness(OporTextLinkHarness.with({ text: 'View the instructions' }));
    expect(await link.isLink()).toBe(true);
    expect(await link.isExternal()).toBe(true);
    expect(await link.getHref()).toBe('https://docs.example.com');
    expect(await link.getSize()).toBe('sm');
    const a = el.querySelector('a') as HTMLElement;
    expect(a.querySelector('svg.external')?.closest('[aria-hidden="true"]')).toBeTruthy();
    expect(a.querySelector('.opor-visually-hidden')?.textContent?.trim()).toBe('(opens in a new tab)');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
