import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporChartFocusPrimitive } from '@opor/primitives/core';
import { OporTimelineChartPrimitive, type OporTimelineEvent } from './timeline-chart';

@Component({
  imports: [OporTimelineChartPrimitive, OporChartFocusPrimitive],
  template: `
    <div oporTimelineChartPrimitive #t="oporTimelineChartPrimitive" label="CPU" [points]="points" [events]="events" [format]="pct" [benchmark]="{ value: 50, label: 'Fleet avg' }">
      <svg role="img" [attr.aria-label]="t.summary()"></svg>
      @if (t.cp.slider()) {
        <span class="focus" [oporChartFocus]="t.cp"></span>
      }
      <span class="note">{{ t.noteOf(1) }}</span>
    </div>
  `,
})
class Host {
  readonly points = [
    { label: 'Nov 1', value: 40 },
    { label: 'Nov 2', value: 64 },
    { label: 'Nov 3', value: 52 },
  ];
  readonly events: OporTimelineEvent[] = [
    { index: 1, label: 'Plan change', tone: 'red' },
    { index: 1, label: 'Index added', tone: 'green', isAction: true },
  ];
  readonly pct = (v: number) => `${v}%`;
}

describe('OporTimelineChartPrimitive', () => {
  afterEach(() => document.body.replaceChildren());

  it('summary, events in each point and in the table, and the benchmark', async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe('CPU. Last 52% (Nov 3). Lowest 40%, highest 64%. Trending up. Fleet avg 50%.');
    const focus = el.querySelector('.focus') as HTMLElement;
    focus.dispatchEvent(new FocusEvent('focus'));
    focus.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await fixture.whenStable();
    expect(focus.getAttribute('aria-valuetext')).toBe('Nov 2: 64%, peers 50%, Plan change, Index added');
    expect(el.querySelector('.note')?.textContent).toBe('Plan change; Index added');
    await expect(el).toHaveNoAxeViolations();
  });

  it('warns in development without a label', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({ imports: [OporTimelineChartPrimitive], template: `<div oporTimelineChartPrimitive label=" " [points]="[]"></div>` })
    class Bare {}
    const fixture = TestBed.createComponent(Bare);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('TimelineChart needs a label'), expect.anything());
    warn.mockRestore();
  });
});
