import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporTextLinkPrimitive } from './text-link';

@Component({
  imports: [OporTextLinkPrimitive],
  template: `
    <div class="row">
      <button oporTextLinkPrimitive class="plain" (click)="clicks = clicks + 1">Open</button>
      <button oporTextLinkPrimitive class="stop" hasStopPropagation (click)="clicks = clicks + 1">Open alone</button>
      <a oporTextLinkPrimitive #link="oporTextLinkPrimitive" class="ext" href="https://example.com" [isExternal]="external()"
        >Docs<span class="hidden" [attr.lang]="link.langAttribute()">{{ link.opensNewTab() ? ' ' + link.newTabText() : '' }}</span></a
      >
      <button oporTextLinkPrimitive class="btn-ext" isExternal>Not a link</button>
    </div>
  `,
})
class Host {
  readonly external = signal(true);
  clicks = 0;
  rowClicks = 0;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  // The row around the links listens to clicks, as a clickable table row would
  (fixture.nativeElement as HTMLElement).querySelector('.row')?.addEventListener('click', () => fixture.componentInstance.rowClicks++);
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, q: (s: string) => el.querySelector(s) as HTMLElement };
}

describe('OporTextLinkPrimitive', () => {
  it('a button never submits; an external link opens a new tab without the opener and says so', async () => {
    const { q } = await setup();
    expect(q('.plain').getAttribute('type')).toBe('button');
    expect(q('.ext').hasAttribute('type')).toBe(false);
    expect(q('.ext').getAttribute('target')).toBe('_blank');
    expect(q('.ext').getAttribute('rel')).toBe('noreferrer');
    expect(q('.ext').textContent?.trim()).toBe('Docs (opens in a new tab)');
  });

  it('isExternal does nothing on a button, and turning it off drops the new tab', async () => {
    const { fixture, host, q } = await setup();
    expect(q('.btn-ext').hasAttribute('target')).toBe(false);
    host.external.set(false);
    await fixture.whenStable();
    expect(q('.ext').hasAttribute('target')).toBe(false);
    expect(q('.ext').textContent?.trim()).toBe('Docs');
  });

  it('hasStopPropagation keeps the click from the row; the link’s own click still runs', async () => {
    const { host, q } = await setup();
    q('.plain').click();
    expect(host.clicks).toBe(1);
    expect(host.rowClicks).toBe(1);
    q('.stop').click();
    expect(host.clicks).toBe(2);
    expect(host.rowClicks).toBe(1);
  });

  it('speaks Spanish, with lang on the hidden text when the page is in another language', async () => {
    const { fixture, q } = await setup();
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(q('.ext').textContent?.trim()).toBe('Docs (se abre en una pestaña nueva)');
    expect(q('.hidden').getAttribute('lang')).toBe('es');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
