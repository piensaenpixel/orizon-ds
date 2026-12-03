import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { OporHealthLightPrimitive, type OporHealthState } from './health-light';

@Component({
  imports: [OporHealthLightPrimitive],
  template: `
    <span oporHealthLightPrimitive class="image" [state]="state()" [label]="label()"></span>
    <span oporHealthLightPrimitive class="labelled" state="warning" hasVisibleLabel #h="oporHealthLightPrimitive"><span>{{ h.text() }}</span></span>
    <h2>Critical <span oporHealthLightPrimitive class="decorative" state="critical" isDecorative></span></h2>
  `,
})
class Host {
  readonly state = signal<OporHealthState>('ok');
  readonly label = signal<string | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  return { fixture, el, host: fixture.componentInstance, image: q('.image'), labelled: q('.labelled'), decorative: q('.decorative') };
}

describe('OporHealthLightPrimitive', () => {
  afterEach(() => jest.restoreAllMocks());

  it('is an image named by its verdict by default, in the language of OporI18n, or by label', async () => {
    const { fixture, host, image } = await setup();
    expect(image.getAttribute('role')).toBe('img');
    expect(image.getAttribute('aria-label')).toBe('Healthy');
    expect(image.getAttribute('data-state')).toBe('ok');
    host.state.set('unknown');
    await fixture.whenStable();
    expect(image.getAttribute('aria-label')).toBe('No data yet');
    TestBed.inject(OporI18n).locale.set('es');
    await fixture.whenStable();
    expect(image.getAttribute('aria-label')).toBe('Aún sin datos');
    expect(image.getAttribute('lang')).toBe('es');
    host.label.set('3 databases at risk');
    await fixture.whenStable();
    expect(image.getAttribute('aria-label')).toBe('3 databases at risk');
    expect(image.hasAttribute('lang')).toBe(false);
  });

  it('with a visible label the text names it and it is not an image; decorative, screen readers skip it', async () => {
    const { labelled, decorative } = await setup();
    expect(labelled.hasAttribute('role')).toBe(false);
    expect(labelled.hasAttribute('aria-label')).toBe(false);
    expect(labelled.textContent?.trim()).toBe('At risk');
    expect(decorative.getAttribute('aria-hidden')).toBe('true');
    expect(decorative.hasAttribute('role')).toBe(false);
  });

  it('draws an unknown value as unknown and warns in development', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, host, image } = await setup();
    host.state.set('broken' as OporHealthState);
    await fixture.whenStable();
    expect(image.getAttribute('data-state')).toBe('unknown');
    expect(warn.mock.calls.some((c) => String(c[0]).includes('ok, warning, critical or unknown'))).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
