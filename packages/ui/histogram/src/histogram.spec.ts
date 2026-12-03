import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { OporHistogramHarness } from '@opor/ui/histogram/testing';
import { OporHistogram } from './histogram';

@Component({
  imports: [OporHistogram],
  template: `
    <opor-histogram
      label="Rows per hour"
      summary="Busiest hour 02"
      [data]="[3, 9, 0, 5]"
      [highlight]="1"
      highlightLabel="Now"
      [threshold]="{ value: 5, tone: 'amber', label: '5 rows' }"
      [benchmark]="{ value: 4 }"
    />
    <opor-histogram class="spark" size="sm" label="Rows per day" summary="Flat" [data]="[1, 2, 3]" tone="blue" />
  `,
})
class Host {}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return { fixture, loader, el: fixture.nativeElement as HTMLElement };
}

describe('OporHistogram', () => {
  afterEach(() => document.body.replaceChildren());

  it('highlight and threshold are said in the hidden table, never by colour alone', async () => {
    const { loader } = await setup();
    const hist = await loader.getHarness(OporHistogramHarness.with({ label: 'Rows per hour' }));
    expect(await hist.getTableCaption()).toBe('Rows per hour, every point. Busiest hour 02. Threshold 5 rows. Peers avg 4');
    const rows = await hist.getTableRows();
    expect(rows[1]).toEqual({ label: '2, Now, over 5 rows', value: '9' });
    expect(rows[3]).toEqual({ label: '4, over 5 rows', value: '5' });
    expect(await hist.getHighlightIndex()).toBe(1);
    expect(await hist.getBarTones()).toEqual(['neutral', 'amber', 'neutral', 'amber']);
    expect((await hist.getAxisLabels())[1]).toBe('Now');
  });

  it('the full plot is an image named by its caption and the series in words', async () => {
    const { loader, el } = await setup();
    const hist = await loader.getHarness(OporHistogramHarness.with({ label: 'Rows per hour' }));
    expect(await hist.getLabel()).toBe('Rows per hour');
    expect(await hist.getImageLabel()).toBe(
      'Rows per hour. Busiest hour 02. Threshold 5 rows. Peers avg 4. Last 5 (4). Lowest 0, highest 9. Trending up.',
    );
    // The keyboard layer and the Info button stay outside the image, which hides its children
    const image = el.querySelector('opor-histogram:not(.spark) [role="img"]');
    expect(image?.querySelector('[role="slider"], button')).toBeNull();
  });

  it('in RTL the bars, axis and keyboard still run left to right, as the plot is drawn', async () => {
    const { fixture, loader, el } = await setup();
    el.setAttribute('dir', 'rtl');
    await fixture.whenStable();
    // .bars and .axis set direction: ltr in the styles (jsdom does not load them): the tooltip is placed in physical
    // coordinates from the left, the same for every direction
    const hist = await loader.getHarness(OporHistogramHarness.with({ label: 'Rows per hour' }));
    await hist.focusPlot();
    await hist.pressKey('Home');
    expect(await hist.getValueText()).toMatch(/^1: 3/);
    expect(el.querySelector<HTMLElement>('opor-histogram:not(.spark) .chart-tip')?.style.left).toBe('12.5%');
  });

  it('one Tab stop that reads each bucket; the tooltip says the same', async () => {
    const { loader, el } = await setup();
    const hist = await loader.getHarness(OporHistogramHarness.with({ label: 'Rows per hour' }));
    expect(el.querySelectorAll('opor-histogram:not(.spark) [tabindex="0"]')).toHaveLength(1);
    await hist.focusPlot();
    await hist.pressKey('Home');
    expect(await hist.getValueText()).toBe('1: 3, peers 4');
    expect(await hist.getTooltipText()).toBe('1 You 3 · Peers 4');
    await hist.pressKey('ArrowRight');
    expect(await hist.getValueText()).toBe('2 · Now: 9, peers 4');
  });

  it('a sparkline is a named image with no keyboard layer and no table', async () => {
    const { loader, el } = await setup();
    const spark = await loader.getHarness(OporHistogramHarness.with({ label: 'Rows per day' }));
    expect(await spark.isSparkline()).toBe(true);
    expect(await spark.getImageLabel()).toBe('Rows per day. Flat');
    expect(await spark.hasKeyboardLayer()).toBe(false);
    expect(el.querySelector('opor-histogram.spark opor-series-table')).toBeNull();
    expect(await spark.getBarTones()).toEqual(['blue', 'blue', 'blue']);
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
