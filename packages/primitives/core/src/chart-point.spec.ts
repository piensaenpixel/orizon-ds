import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporChartFocusPrimitive, oporChartPoint } from './chart-point';

@Component({
  imports: [OporChartFocusPrimitive],
  template: `
    @if (cp.slider()) {
      <span class="focus" [oporChartFocus]="cp"></span>
    }
    <p class="tip">{{ cp.point() }}</p>
  `,
})
class Chart {
  readonly values = signal([40, 44, 31]);
  readonly cp = oporChartPoint({
    count: () => this.values().length,
    valueText: (i) => `Point ${i + 1}: ${this.values()[i]} ms`,
    label: () => 'Response time',
  });
}

async function setup() {
  const fixture = TestBed.createComponent(Chart);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const focus = () => el.querySelector('.focus') as HTMLElement;
  const tip = () => el.querySelector('.tip')?.textContent ?? '';
  const key = async (target: EventTarget, k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { fixture, el, focus, tip, key };
}

describe('oporChartPoint and [oporChartFocus]', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a slider named by the chart that reads the last point first', async () => {
    const { focus } = await setup();
    const f = focus();
    expect(f.getAttribute('role')).toBe('slider');
    expect(f.getAttribute('tabindex')).toBe('0');
    expect(f.getAttribute('aria-label')).toBe('Response time: read each point');
    expect(f.getAttribute('aria-valuemin')).toBe('1');
    expect(f.getAttribute('aria-valuemax')).toBe('3');
    expect(f.getAttribute('aria-valuenow')).toBe('3');
    expect(f.getAttribute('aria-valuetext')).toBe('Point 3: 31 ms');
  });

  it('focus shows the point; arrows, Home and End move it; blur hides it', async () => {
    const { fixture, focus, tip, key } = await setup();
    const f = focus();
    f.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(tip()).toBe('2');
    expect((await key(f, 'ArrowLeft')).defaultPrevented).toBe(true);
    expect(f.getAttribute('aria-valuenow')).toBe('2');
    await key(f, 'Home');
    expect(tip()).toBe('0');
    await key(f, 'ArrowLeft');
    expect(tip()).toBe('0');
    await key(f, 'End');
    expect(f.getAttribute('aria-valuetext')).toBe('Point 3: 31 ms');
    expect((await key(f, 'a')).defaultPrevented).toBe(false);
    f.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(tip()).toBe('');
  });

  it('Escape hides a hover tooltip and lets the event go on; with focus it stops there', async () => {
    const { fixture, focus, tip, key } = await setup();
    const cp = fixture.componentInstance.cp;
    cp.enter();
    cp.show(7);
    await fixture.whenStable();
    expect(tip()).toBe('2');
    expect((await key(document.body, 'Escape')).defaultPrevented).toBe(false);
    expect(tip()).toBe('');
    // Hidden with Escape: the pointer has to enter again
    cp.show(1);
    await fixture.whenStable();
    expect(tip()).toBe('');
    cp.enter();
    cp.show(1);
    await fixture.whenStable();
    expect(tip()).toBe('1');
    const f = focus();
    f.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect((await key(f, 'Escape')).defaultPrevented).toBe(true);
    expect(tip()).toBe('');
  });

  it('renders no layer without points', async () => {
    const { fixture, focus } = await setup();
    fixture.componentInstance.values.set([]);
    await fixture.whenStable();
    expect(focus()).toBeNull();
  });
});
