import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporBadgeHarness } from '@opor/ui/badge/testing';
import { OporBadge, type OporBadgeTone } from './badge';

@Component({
  imports: [OporBadge],
  template: `
    <opor-badge [tone]="tone()" [hasDot]="dot()">Running</opor-badge>
    <opor-badge>Neutral</opor-badge>
    <opor-badge isMono isFloating tone="amber"><svg slot="icon-start" viewBox="0 0 24 24"><path d="M12 9v4" /></svg>g0dq3zh1x8k2p</opor-badge>
  `,
})
class Host {
  readonly tone = signal<OporBadgeTone>('green');
  readonly dot = signal(true);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporBadge', () => {
  it('shows its text in its tone, neutral by default', async () => {
    const { loader } = await setup();
    const running = await loader.getHarness(OporBadgeHarness.with({ text: 'Running' }));
    expect(await running.getTone()).toBe('green');
    expect(await running.hasDot()).toBe(true);
    const neutral = await loader.getHarness(OporBadgeHarness.with({ text: 'Neutral' }));
    expect(await neutral.getTone()).toBe('neutral');
    expect(await neutral.hasDot()).toBe(false);
  });

  it('the dot follows the tone and is decoration', async () => {
    const { fixture, host, el } = await setup();
    host.tone.set('red');
    await fixture.whenStable();
    const dot = el.querySelector('opor-badge opor-status-dot') as HTMLElement;
    expect(dot.getAttribute('data-tone')).toBe('red');
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    host.dot.set(false);
    await fixture.whenStable();
    expect(el.querySelector('opor-badge opor-status-dot')).toBeNull();
  });

  it('mono and floating, with a decorative icon left out of its text', async () => {
    const { loader, el } = await setup();
    const id = await loader.getHarness(OporBadgeHarness.with({ tone: 'amber' }));
    expect(await id.isMono()).toBe(true);
    expect(await id.isFloating()).toBe(true);
    expect(await id.getText()).toBe('g0dq3zh1x8k2p');
    expect(el.querySelector('[slot=icon-start]')?.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
