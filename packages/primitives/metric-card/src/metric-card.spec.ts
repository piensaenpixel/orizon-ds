import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporChartFocusPrimitive, type OporChartPoint } from '@opor/primitives/core';
import { provideOporI18n } from '@opor/primitives/i18n';
import { OporMetricCardPrimitive } from './metric-card';

@Component({
  imports: [OporMetricCardPrimitive, OporChartFocusPrimitive],
  template: `
    <div oporMetricCardPrimitive #m="oporMetricCardPrimitive" title="Response time" [points]="points()" [format]="ms" [benchmark]="{ value: 42 }">
      <svg role="img" [attr.aria-label]="m.summary()"></svg>
      @if (m.cp.slider()) {
        <span class="focus" [oporChartFocus]="m.cp"></span>
      }
      <span class="details">{{ m.detailsLabel() }}</span>
      <span class="tip">{{ m.hover() ? m.tip(m.hover()!.value) : '' }}</span>
      <span class="none">{{ m.noData() }}</span>
    </div>
  `,
})
class Host {
  readonly points = signal<OporChartPoint[] | null>([
    { label: 'Nov 1', value: 40 },
    { label: 'Nov 2', value: 44, detail: 'Index added' },
    { label: 'Nov 3', value: 31 },
  ]);
  readonly ms = (v: number) => `${v} ms`;
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, q: (s: string) => el.querySelector(s) as HTMLElement | null };
}

describe('OporMetricCardPrimitive', () => {
  afterEach(() => document.body.replaceChildren());

  it('names the chart with its summary and the peers, and reads it point by point', async () => {
    const { q, fixture } = await setup();
    expect(q('svg')?.getAttribute('aria-label')).toBe('Response time. Last 31 ms (Nov 3). Lowest 31 ms, highest 44 ms. Trending down. Peers avg 42 ms.');
    const focus = q('.focus') as HTMLElement;
    expect(focus.getAttribute('aria-label')).toBe('Response time: read each point');
    expect(focus.getAttribute('aria-valuetext')).toBe('Nov 3: 31 ms, peers 42 ms');
    focus.dispatchEvent(new FocusEvent('focus'));
    focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await fixture.whenStable();
    expect(focus.getAttribute('aria-valuetext')).toBe('Nov 2: 44 ms, peers 42 ms, Index added');
    expect(q('.tip')?.textContent).toBe('You 44 ms · Peers 42 ms');
    expect(q('.details')?.textContent).toBe('View details: Response time');
  });

  it('with no points: no keyboard layer and "No data"', async () => {
    const { q, fixture } = await setup();
    fixture.componentInstance.points.set(null);
    await fixture.whenStable();
    expect(q('.focus')).toBeNull();
    expect(q('svg')?.getAttribute('aria-label')).toBe('Response time. No data. Peers avg 42 ms.');
    expect(q('.none')?.textContent).toBe('No data');
  });

  it('speaks Spanish', async () => {
    TestBed.configureTestingModule({ providers: [provideOporI18n({ locale: 'es' })] });
    const { q } = await setup();
    expect(q('.details')?.textContent).toBe('Ver detalles: Response time');
    expect(q('.focus')?.getAttribute('aria-label')).toBe('Response time: recorre cada punto');
  });

  it('has no axe violations', async () => {
    const { el } = await setup();
    await expect(el).toHaveNoAxeViolations();
  });
});
