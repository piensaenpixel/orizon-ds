import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type OporChartPoint } from '@opor/primitives/core';
import { type OporTimelineEvent } from '@opor/primitives/timeline-chart';
import { OporTimelineChartHarness } from '@opor/ui/timeline-chart/testing';
import { OporTimelineChart } from './timeline-chart';

const points: OporChartPoint[] = [
  { label: 'Nov 1', value: 40 },
  { label: 'Nov 2', value: 44 },
  { label: 'Nov 3', value: 31 },
];

@Component({
  imports: [OporTimelineChart],
  template: `
    <button id="outside" type="button">Outside</button>
    <opor-timeline-chart label="CPU" [points]="points" [events]="events" [format]="pct" [benchmark]="{ value: 42 }" (eventClick)="clicked.set($event.label)" />
    <opor-timeline-chart label="Balance" [height]="100" [points]="negative" />
  `,
})
class Host {
  readonly points = points;
  readonly negative: OporChartPoint[] = [
    { label: 'Mon', value: -12 },
    { label: 'Tue', value: -3 },
    { label: 'Wed', value: 4 },
  ];
  readonly pct = (v: number) => `${v}%`;
  readonly clicked = signal<string | null>(null);
  readonly events: OporTimelineEvent[] = [
    { index: 1, label: 'Index added', tone: 'green', isAction: true },
    { index: 2, label: 'Plan change' },
  ];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporTimelineChart', () => {
  afterEach(() => document.body.replaceChildren());

  it('negative values stay inside the plot (the scale is padded, not multiplied)', async () => {
    const { el } = await setup();
    const chart = Array.from(el.querySelectorAll('opor-timeline-chart')).find((c) => c.getAttribute('data-opor-label') === 'Balance');
    const d = chart?.querySelector('.line')?.getAttribute('d') ?? '';
    const ys = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(60);
  });

  it('warns on an event tone outside green, red and violet', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.events.push({ index: 0, label: 'Odd', tone: 'pink' as never });
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('event tone'), expect.anything());
    warn.mockRestore();
  });

  it('a flag with isAction is a button that emits eventClick; the others are labels; tone is never alone', async () => {
    const { loader, host } = await setup();
    const chart = await loader.getHarness(OporTimelineChartHarness.with({ label: 'CPU' }));
    expect(await chart.getFlags()).toEqual([
      { text: 'Index added', isAction: true, tone: 'green' },
      { text: 'Plan change', isAction: false, tone: 'violet' },
    ]);
    await chart.clickFlag('Index added');
    expect(host.clicked()).toBe('Index added');
  });

  it('a named image with its summary; events are in the hidden table and in each point', async () => {
    const { loader } = await setup();
    const chart = await loader.getHarness(OporTimelineChartHarness);
    expect(await chart.getImageLabel()).toBe('CPU. Last 31% (Nov 3). Lowest 31%, highest 44%. Trending down. Peers avg 42%.');
    expect(await chart.getTableCaption()).toBe('CPU, every point. Peers avg 42%');
    expect((await chart.getTableRows())[2]).toEqual({ label: 'Nov 3, Plan change', value: '31%' });
    await chart.focusPlot();
    expect(await chart.getValueText()).toBe('Nov 3: 31%, peers 42%, Plan change');
    expect(await chart.getTooltipText()).toBe('Nov 3 You 31% · Peers 42% Plan change');
  });

  it('one Tab stop on the plot besides the action flags', async () => {
    const { el } = await setup();
    const chart = el.querySelector('opor-timeline-chart') as HTMLElement;
    const sliders = chart.querySelectorAll('[role="slider"][tabindex="0"]');
    expect(sliders).toHaveLength(1);
    expect(chart.querySelectorAll('span.flag[tabindex]')).toHaveLength(0);
  });

  it('Escape hides a hover tooltip and lets the event go on; on the focused chart it stops there', async () => {
    const { loader, el } = await setup();
    const chart = await loader.getHarness(OporTimelineChartHarness);
    await chart.hoverAt(0);
    expect(await chart.getTooltipText()).toContain('Nov 1');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    el.querySelector('#outside')?.dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(false);
    expect(await chart.getTooltipText()).toBeNull();
    await chart.focusPlot();
    const esc2 = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    el.querySelector('[role="slider"]')?.dispatchEvent(esc2);
    expect(esc2.defaultPrevented).toBe(true);
  });

  it('a cut flag shows its whole text in a tooltip, only while cut', async () => {
    const callbacks: (() => void)[] = [];
    const saved = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
      constructor(cb: () => void) {
        callbacks.push(cb);
      }
      observe(): void {
        /* measured by hand below */
      }
      disconnect(): void {
        /* nothing to release */
      }
    };
    try {
      const { el, fixture } = await setup();
      const chart = fixture.debugElement.query((d) => d.componentInstance instanceof OporTimelineChart).componentInstance as OporTimelineChart;
      const cut = () => [...chart['cut']()];
      expect(cut()).toEqual([]);
      const flag = el.querySelectorAll<HTMLElement>('.flag')[1];
      Object.defineProperty(flag, 'scrollWidth', { configurable: true, value: 300 });
      Object.defineProperty(flag, 'clientWidth', { configurable: true, value: 200 });
      callbacks.forEach((cb) => cb());
      await fixture.whenStable();
      expect(cut()).toEqual([1]);
      Object.defineProperty(flag, 'scrollWidth', { configurable: true, value: 200 });
      callbacks.forEach((cb) => cb());
      await fixture.whenStable();
      expect(cut()).toEqual([]);
    } finally {
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver = saved;
    }
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
