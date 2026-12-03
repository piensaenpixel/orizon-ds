import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideOporI18n } from '@opor/primitives/i18n';
import { OporBarTrendHarness, OporChartLegendHarness, OporSeriesTableHarness } from '@opor/ui/chart/testing';
import { OporBarTrend } from './bar-trend';
import { OporChartLegend, type OporLegendItem } from './chart-legend';
import { OporLineArea } from './line-area';
import { OporSeriesTable } from './series-table';

@Component({
  imports: [OporLineArea, OporSeriesTable, OporChartLegend, OporBarTrend],
  template: `
    <svg viewBox="0 0 100 80" role="img" aria-label="Response time">
      <g opor-line-area [pts]="pts()" [base]="80" [hasArea]="hasArea()" [isSmooth]="isSmooth()" />
    </svg>
    <opor-series-table label="Response time" [points]="points" [format]="ms" peers="Peers avg 42 ms" />
    <opor-chart-legend [items]="items" />
    <opor-chart-legend class="list" [items]="items" [isDecorative]="false" />
    <opor-bar-trend label="Findings per day" [values]="[4, 6, 1234]" [labels]="['Mon', 'Tue', 'Wed']" unit="findings" currentLabel="Today" />
  `,
})
class Host {
  readonly pts = signal<[number, number][]>([
    [0, 40],
    [50, 20],
    [100, 30],
  ]);
  readonly hasArea = signal(true);
  readonly isSmooth = signal(true);
  readonly points = [
    { label: 'Nov 1', value: 40 },
    { label: 'Nov 2', value: 44, detail: 'Index added' },
  ];
  readonly ms = (v: number) => `${v} ms`;
  readonly items: OporLegendItem[] = [
    { label: 'You', series: 1, shape: 'line' },
    { label: 'Peers avg', series: 'benchmark', shape: 'dashed' },
    { label: 'Earlier runs', series: 'soft' },
  ];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('@opor/ui/chart', () => {
  it('LineArea draws a smooth line over a gradient, or straight and bare', async () => {
    const { el, fixture, host } = await setup();
    const g = el.querySelector('g.opor-line-area') as SVGGElement;
    expect(g.querySelector('.line')?.getAttribute('d')).toMatch(/^M0,40 C/);
    expect(g.querySelector('.area')?.getAttribute('d')).toMatch(/L100,80 L0,80 Z$/);
    expect(g.querySelector('linearGradient')?.id).toMatch(/^opor-area/);
    host.isSmooth.set(false);
    host.hasArea.set(false);
    await fixture.whenStable();
    expect(g.querySelector('.line')?.getAttribute('d')).toBe('M0,40 L50,20 L100,30');
    expect(g.querySelector('.area')).toBeNull();
  });

  it('SeriesTable lists every point in a hidden table with the peers in the caption', async () => {
    const { loader, el } = await setup();
    const table = await loader.getHarness(OporSeriesTableHarness);
    expect(await table.getCaption()).toBe('Response time, every point. Peers avg 42 ms');
    expect(await table.getRows()).toEqual([
      { label: 'Nov 1', value: '40 ms' },
      { label: 'Nov 2, Index added', value: '44 ms' },
    ]);
    expect(el.querySelector('opor-series-table')?.classList).toContain('opor-visually-hidden');
  });

  it('ChartLegend is decorative by default and a list when it must name the series', async () => {
    const { loader, el } = await setup();
    const [deco, list] = await loader.getAllHarnesses(OporChartLegendHarness);
    expect(await deco.isDecorative()).toBe(true);
    expect(await list.isDecorative()).toBe(false);
    expect(await list.getItems()).toEqual(['You', 'Peers avg', 'Earlier runs']);
    expect(await list.getShapes()).toEqual(['line', 'dashed', 'square']);
    expect(el.querySelector('opor-chart-legend.list')?.getAttribute('role')).toBe('list');
    expect(el.querySelectorAll('opor-chart-legend.list [role="listitem"]')).toHaveLength(3);
  });

  it('BarTrend is a named group whose values, unit and current run are all in text', async () => {
    const { loader } = await setup();
    const trend = await loader.getHarness(OporBarTrendHarness.with({ label: 'Findings per day' }));
    expect(await trend.getColumns()).toEqual(['Mon: 4 findings', 'Tue: 6 findings', 'Wed: 1,234 findings, Today']);
  });

  it('numbers follow the locale', async () => {
    TestBed.configureTestingModule({ providers: [provideOporI18n({ locale: 'es' })] });
    const { loader } = await setup();
    const table = await loader.getHarness(OporSeriesTableHarness);
    expect(await table.getCaption()).toBe('Response time, todos los puntos. Peers avg 42 ms');
    const trend = await loader.getHarness(OporBarTrendHarness);
    expect((await trend.getColumns())[2]).toContain('1234');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
