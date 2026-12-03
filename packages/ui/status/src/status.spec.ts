import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporStatusDotHarness, OporStatusHarness } from '@opor/ui/status/testing';
import { OporStatus, OporStatusDot, type OporStatusTone } from './status';

@Component({
  imports: [OporStatus, OporStatusDot],
  template: `
    <opor-status [tone]="tone()" [isPulsing]="running()">{{ text() }}</opor-status>
    <opor-status>In use</opor-status>
    <p>Nightly batch <opor-status-dot tone="green" /></p>
    <opor-status-dot tone="amber" size="sm" label="Source not loaded" />
  `,
})
class Host {
  readonly tone = signal<OporStatusTone>('red');
  readonly running = signal(false);
  readonly text = signal('Failed');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporStatus', () => {
  afterEach(() => jest.restoreAllMocks());

  it('writes the state in text, with a dot in its tone that screen readers skip; neutral by default', async () => {
    const { loader } = await setup();
    const failed = await loader.getHarness(OporStatusHarness.with({ text: 'Failed' }));
    expect(await failed.getTone()).toBe('red');
    const dot = await failed.getDot();
    expect(await dot.getTone()).toBe('red');
    expect(await dot.isDecorative()).toBe(true);
    expect(await dot.getLabel()).toBeNull();
    const inUse = await loader.getHarness(OporStatusHarness.with({ text: 'In use' }));
    expect(await inUse.getTone()).toBe('neutral');
  });

  it('warns in development about an unknown tone instead of falling back silently', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, host } = await setup();
    host.tone.set('purple' as never);
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('A Status tone is'))).toHaveLength(1);
  });

  it('follows tone, text and isPulsing', async () => {
    const { fixture, host, loader } = await setup();
    host.tone.set('violet');
    host.text.set('Running');
    host.running.set(true);
    await fixture.whenStable();
    const status = await loader.getHarness(OporStatusHarness.with({ tone: 'violet' }));
    expect(await status.getText()).toBe('Running');
    expect(await (await status.getDot()).isPulsing()).toBe(true);
  });

  it('a dot on its own is decoration, or an image named by its label', async () => {
    const { loader } = await setup();
    const dots = await loader.getAllHarnesses(OporStatusDotHarness);
    const [, , alone, named] = dots;
    expect(await alone.isDecorative()).toBe(true);
    expect(await named.getLabel()).toBe('Source not loaded');
    expect(await named.isDecorative()).toBe(false);
    expect(await (await named.host()).getAttribute('title')).toBe('Source not loaded');
    expect(await named.getSize()).toBe('sm');
    expect(await (await loader.getHarness(OporStatusDotHarness.with({ label: /not loaded/ }))).getTone()).toBe('amber');
  });

  it('warns in development when a Status has no text', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporStatus], template: `<opor-status tone="red" />` })
    class Empty {}
    const fixture = TestBed.createComponent(Empty);
    await fixture.whenStable();
    expect(warn.mock.calls.some((c) => String(c[0]).includes('says its state in words'))).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
