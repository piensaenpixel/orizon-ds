import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type OporChartPoint } from '@opor/primitives/core';
import { OporMetricCardHarness } from '@opor/ui/metric-card/testing';
import { OporMetricCard } from './metric-card';

const points: OporChartPoint[] = [
  { label: 'Nov 1', value: 40 },
  { label: 'Nov 2', value: 44, detail: 'Index added' },
  { label: 'Nov 3', value: 31 },
];

@Component({
  imports: [OporMetricCard],
  template: `
    <opor-metric-card
      title="Response time"
      value="31 ms"
      delta="-22%"
      deltaTone="green"
      deltaToneLabel="better"
      [points]="points()"
      [format]="ms"
      [benchmark]="{ value: 42, group: '312 Oracle 19c databases' }"
      hasDetails
      (viewDetails)="details.set(details() + 1)"
    />
    <opor-metric-card title="Waits" value="—" />
    <opor-metric-card title="Logons" value="14"><p class="mine">Custom content</p></opor-metric-card>
    <opor-metric-card title="Redo" value="1.2k" size="lg" [series]="[3, 4, 2]" />
    <opor-metric-card title="Rows" [value]="1234.5" [series]="[950, 1000, 980]" />
    <opor-metric-card title="Latency" [value]="31" [format]="ms" delta="+3%" deltaTone="amber" />
  `,
})
class Host {
  readonly points = signal<OporChartPoint[] | null>(points);
  readonly ms = (v: number) => `${v} ms`;
  readonly details = signal(0);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporMetricCard', () => {
  afterEach(() => document.body.replaceChildren());

  it('a number value goes through format, as in Stat: the locale by default, else the format given', async () => {
    const { loader } = await setup();
    expect(await (await loader.getHarness(OporMetricCardHarness.with({ title: 'Rows' }))).getValue()).toBe('1,234.5');
    expect(await (await loader.getHarness(OporMetricCardHarness.with({ title: 'Latency' }))).getValue()).toBe('31 ms');
  });

  it('the line is not forced to zero: a series between 950 and 1000 uses the height of the plot', async () => {
    const { el } = await setup();
    const card = Array.from(el.querySelectorAll('opor-metric-card')).find((c) => c.querySelector('.title')?.textContent === 'Rows');
    const d = card?.querySelector('.line')?.getAttribute('d') ?? '';
    const ys = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);
    // 80px plot, 10px top and 6px base room: 950 sits near the base and 1000 near the top
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(50);
  });

  it('warns when a coloured delta has no deltaToneLabel', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs deltaToneLabel'), expect.anything());
    warn.mockRestore();
  });

  it('a figure, its delta said in words, the peers line and "View details"', async () => {
    const { loader, host } = await setup();
    const card = await loader.getHarness(OporMetricCardHarness.with({ title: 'Response time' }));
    expect(await card.getValue()).toBe('31 ms');
    expect(await card.getDelta()).toBe('-22%, better');
    expect(await card.getDeltaTone()).toBe('green');
    expect(await card.getPeerText()).toBe('26% better than peers');
    expect(await card.getDetailsLabel()).toBe('View details: Response time');
    await card.viewDetails();
    expect(host.details()).toBe(1);
  });

  it('the chart: a named image with its summary, a hidden table and one Tab stop', async () => {
    const { loader, el } = await setup();
    const card = await loader.getHarness(OporMetricCardHarness.with({ title: 'Response time' }));
    expect(await card.getImageLabel()).toBe('Response time. Last 31 ms (Nov 3). Lowest 31 ms, highest 44 ms. Trending down. Peers avg 42 ms.');
    expect(await card.getTableCaption()).toBe('Response time, every point. Peers avg 42 ms');
    expect(await card.getTableRows()).toEqual([
      { label: 'Nov 1', value: '40 ms' },
      { label: 'Nov 2, Index added', value: '44 ms' },
      { label: 'Nov 3', value: '31 ms' },
    ]);
    const plot = el.querySelector('opor-metric-card .plot') as HTMLElement;
    const stops = plot.querySelectorAll('[tabindex="0"]');
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute('role')).toBe('slider');
    expect(plot.hasAttribute('data-bench')).toBe(true);
  });

  it('the keyboard shows the tooltip with the same text, Escape hides it', async () => {
    const { loader } = await setup();
    const card = await loader.getHarness(OporMetricCardHarness.with({ title: 'Response time' }));
    await card.focusPlot();
    expect(await card.getTooltipText()).toBe('Nov 3 You 31 ms · Peers 42 ms');
    await card.pressKey('Home');
    expect(await card.getPointNumber()).toBe(1);
    expect(await card.getValueText()).toBe('Nov 1: 40 ms, peers 42 ms');
    await card.pressKey('ArrowRight');
    expect(await card.getTooltipText()).toBe('Nov 2 You 44 ms · Peers 42 ms Index added');
    await card.pressKey('Escape');
    expect(await card.getTooltipText()).toBeNull();
  });

  it('the pointer shows a point and leaving hides it', async () => {
    const { loader } = await setup();
    const card = await loader.getHarness(OporMetricCardHarness.with({ title: 'Response time' }));
    await card.hoverAt(0);
    expect(await card.getTooltipText()).toContain('Nov 1');
    await card.leave();
    expect(await card.getTooltipText()).toBeNull();
  });

  it('no points: "No data", or the content of your own; series draw too', async () => {
    const { loader, fixture, host } = await setup();
    const waits = await loader.getHarness(OporMetricCardHarness.with({ title: 'Waits' }));
    expect(await waits.getEmptyText()).toBe('No data');
    expect(await waits.hasKeyboardLayer()).toBe(false);
    const logons = await loader.getHarness(OporMetricCardHarness.with({ title: 'Logons' }));
    expect(await logons.getEmptyText()).toBeNull();
    const redo = await loader.getHarness(OporMetricCardHarness.with({ title: 'Redo' }));
    expect(await redo.getImageLabel()).toBe('Redo. Last 2 (3). Lowest 2, highest 4. Trending down.');
    host.points.set(null);
    await fixture.whenStable();
    const rt = await loader.getHarness(OporMetricCardHarness.with({ title: 'Response time' }));
    expect(await rt.getEmptyText()).toBe('No data');
    expect(await rt.getPeerText()).toBeNull();
  });

  it('draws surface.card itself, not an opor-card, and no native title tooltip', async () => {
    const { el } = await setup();
    const card = el.querySelector('opor-metric-card') as HTMLElement;
    expect(card.querySelector('opor-card')).toBeNull();
    expect(card.hasAttribute('title')).toBe(false);
    expect(el.querySelectorAll('opor-metric-card')[3].getAttribute('data-size')).toBe('lg');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
