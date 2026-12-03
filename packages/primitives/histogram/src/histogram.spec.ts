import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporChartFocusPrimitive } from '@opor/primitives/core';
import { OporHistogramPrimitive, type OporHistogramBucket, type OporHistogramThreshold, type OporHistogramTone } from './histogram';

@Component({
  imports: [OporHistogramPrimitive, OporChartFocusPrimitive],
  template: `
    <div
      oporHistogramPrimitive
      #h="oporHistogramPrimitive"
      label="Rows per hour"
      summary="Busiest hour 02"
      [data]="data"
      [highlight]="1"
      highlightLabel="Now"
      [threshold]="threshold()"
      [tone]="tone()"
      [size]="size()"
    >
      @if (h.cp.slider()) {
        <span class="focus" [oporChartFocus]="h.cp"></span>
      }
      <span class="caption">{{ h.caption() }}</span>
      <span class="image">{{ h.imageLabel() }}</span>
      @for (d of h.rows(); track $index; let i = $index) {
        <span class="row">{{ d.label }}|{{ h.noteOf(i) }}|{{ h.toneOf(d) }}|{{ h.axisText(i, 2) }}</span>
      }
    </div>
  `,
})
class Host {
  data: (number | OporHistogramBucket)[] = [3, 9, 0, { label: '4', value: 5, note: 'Backup' }];
  readonly threshold = signal<OporHistogramThreshold | null>({ value: 5, tone: 'amber', label: '5 rows' });
  readonly tone = signal<OporHistogramTone>('neutral');
  readonly size = signal<'sm' | 'md'>('md');
}

@Component({
  imports: [OporHistogramPrimitive],
  template: `<span oporHistogramPrimitive label="Rows per day" size="sm" [data]="[1, 2]"></span>`,
})
class Spark {}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const rows = () => Array.from(el.querySelectorAll('.row')).map((r) => r.textContent);
  return { fixture, el, rows };
}

describe('OporHistogramPrimitive', () => {
  afterEach(() => document.body.replaceChildren());

  it('says the highlight, the threshold and a note in words; tones follow the threshold', async () => {
    const { el, rows } = await setup();
    expect(el.querySelector('.caption')?.textContent).toBe('Rows per hour. Busiest hour 02. Threshold 5 rows');
    // The consumer's highlightLabel is read as given, never re-cased
    expect(rows()).toEqual(['1||neutral|1', '2|Now, over 5 rows|amber|Now', '3||neutral|3', '4|Backup, over 5 rows|amber|']);
  });

  it('reads each bucket with the keyboard; a sparkline has no keyboard layer', async () => {
    const { el, fixture } = await setup();
    const focus = el.querySelector('.focus') as HTMLElement;
    expect(focus.getAttribute('aria-valuetext')).toBe('4: 5, Backup');
    focus.dispatchEvent(new FocusEvent('focus'));
    focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await fixture.whenStable();
    focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(focus.getAttribute('aria-valuetext')).toBe('2 · Now: 9');
    fixture.componentInstance.size.set('sm');
    await fixture.whenStable();
    expect(el.querySelector('.focus')).toBeNull();
  });

  it('a threshold without a label is its formatted value, in the caption and the table; a tone without one warns', async () => {
    const { fixture, el, rows } = await setup();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    fixture.componentInstance.threshold.set({ value: 5, tone: 'red' });
    await fixture.whenStable();
    expect(el.querySelector('.caption')?.textContent).toBe('Rows per hour. Busiest hour 02. Threshold 5');
    expect(rows()[1]).toBe('2|Now, over 5|red|Now');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('threshold with a tone needs a label'), expect.anything());
    warn.mockRestore();
  });

  it('names the full plot with the caption and the series in words', async () => {
    const { el } = await setup();
    expect(el.querySelector('.image')?.textContent).toBe(
      'Rows per hour. Busiest hour 02. Threshold 5 rows. Last 5 (4). Lowest 0, highest 9. Trending up.',
    );
  });

  it("a bucket's tip is its value text and is read in the table", async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.data = [3, { label: 'Nov 2', value: 9, tip: '9 rows, 2 late' }];
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const focus = el.querySelector('.focus') as HTMLElement;
    expect(focus.getAttribute('aria-valuetext')).toBe('Nov 2 · Now: 9 rows, 2 late');
    expect(el.querySelectorAll('.row')[1].textContent).toBe('Nov 2|Now, 9 rows, 2 late, over 5 rows|amber|Now');
  });

  it('warns when a sparkline has no summary', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Spark);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('write the reading in summary'), expect.anything());
    warn.mockRestore();
  });

  it('warns on a tone outside its set', async () => {
    const { fixture } = await setup();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    fixture.componentInstance.tone.set('pink' as OporHistogramTone);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
