import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporBenchmarkKeyHarness, OporBenchmarkRuleHarness, OporPeerCompareHarness } from '@opor/ui/benchmark/testing';
import { OporBenchmarkKey } from './benchmark-key';
import { OporBenchmarkRule } from './benchmark-rule';
import { OporPeerCompare } from './peer-compare';
import { OporPeerNote } from './peer-note';

@Component({
  imports: [OporBenchmarkRule, OporBenchmarkKey, OporPeerNote, OporPeerCompare],
  template: `
    <div style="position: relative; height: 80px">
      <opor-benchmark-rule [top]="32" label="Peers avg 42 ms" group="312 Oracle 19c databases" />
      <opor-benchmark-rule class="bare" top="40%" />
    </div>
    <opor-benchmark-key label="Peers avg 42 ms" />
    <opor-peer-note group="312 Oracle 19c databases" />
    <opor-peer-compare class="better" [value]="31" [peers]="42" [format]="ms" group="312 Oracle 19c databases" hasBar />
    <opor-peer-compare class="worse" [value]="58" [peers]="42" [format]="ms" />
    <opor-peer-compare class="inline" [value]="42" [peers]="42" />
    <opor-peer-compare class="empty" [value]="0" [peers]="4" isEmpty hasBar />
  `,
})
class Host {
  readonly ms = (v: number) => `${v} ms`;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, loader, el: fixture.nativeElement as HTMLElement };
}

describe('@opor/ui/benchmark', () => {
  afterEach(() => document.body.replaceChildren());

  it('BenchmarkRule: a dashed line at its top, its label on an Info button; bare without one', async () => {
    const { loader, el } = await setup();
    const [rule, bare] = await loader.getAllHarnesses(OporBenchmarkRuleHarness);
    expect(await rule.getLabel()).toBe('Peers avg 42 ms');
    expect(await bare.getLabel()).toBeNull();
    const [first, second] = Array.from(el.querySelectorAll<HTMLElement>('opor-benchmark-rule'));
    expect(first.style.top).toBe('32px');
    expect(second.style.top).toBe('40%');
    expect(first.querySelector('.dash')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('BenchmarkKey is decorative by default; PeerNote is read', async () => {
    const { loader } = await setup();
    const [key, note] = await loader.getAllHarnesses(OporBenchmarkKeyHarness);
    expect(await key.isDecorative()).toBe(true);
    expect(await note.isDecorative()).toBe(false);
    expect(await note.getText()).toBe('Peers avg: compared with 312 Oracle 19c databases');
  });

  it('PeerCompare: the verdict in words and colour, both numbers in a hidden sentence, never colour alone', async () => {
    const { loader } = await setup();
    const [better, worse, inline, empty] = await loader.getAllHarnesses(OporPeerCompareHarness);
    expect(await better.getText()).toBe('26% better than peers');
    expect(await better.getTone()).toBe('green');
    expect(await better.getSpokenText()).toBe('. 26% better than peers. You 31 ms. Peers avg 42 ms. Among 312 Oracle 19c databases.');
    // The hidden text already reads the group: no Tab stop on the line
    expect(await better.isFocusable()).toBe(false);
    expect(await better.hasBar()).toBe(true);
    expect(await worse.getText()).toBe('38% worse than peers · room to improve');
    expect(await worse.getTone()).toBe('amber');
    expect(await worse.isFocusable()).toBe(false);
    expect(await inline.getText()).toBe('In line with peers');
    expect(await inline.getTone()).toBe('neutral');
    expect(await empty.getText()).toBe('No data to compare yet');
    expect(await empty.hasBar()).toBe(true);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
