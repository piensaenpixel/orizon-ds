import { DecimalPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OPOR_CHART_MESSAGES } from '@opor/primitives/core';
import { OporI18n, provideOporI18n } from '@opor/primitives/i18n';
import { oporBenchLabel, oporBenchTip, oporBenchValue, oporPeerDelta, oporPointText } from './benchmark';
import { OPOR_BENCHMARK_MESSAGES } from './messages';
import { OporPeerComparePrimitive } from './peer-compare';

describe('benchmark helpers', () => {
  const messages = () => TestBed.inject(OporI18n).messages();

  it('oporPeerDelta: better, worse, in line, points and small counts, always in words', () => {
    const m = messages()[OPOR_BENCHMARK_MESSAGES];
    expect(oporPeerDelta(31, 42, m)).toEqual({ verdict: 'better', pct: 11 / 42, gap: 11 / 42, tone: 'green', text: '26% better than peers' });
    expect(oporPeerDelta(50, 42, m).tone).toBe('amber');
    expect(oporPeerDelta(50, 42, m).text).toBe('19% worse than peers · room to improve');
    expect(oporPeerDelta(42.5, 42, m).verdict).toBe('inline');
    expect(oporPeerDelta(42.5, 42, m).text).toBe('In line with peers');
    expect(oporPeerDelta(95, 74, m, { better: 'higher', unit: 'pct' }).text).toBe('21 pts better than peers');
    expect(oporPeerDelta(73, 74, m, { better: 'higher', unit: 'pct' }).text).toBe('1 pt worse than peers · room to improve');
    expect(oporPeerDelta(2, 4, m).text).toBe('2 fewer than peers · better than average');
    expect(oporPeerDelta(6, 4, m).text).toBe('2 more than peers · room to improve');
    expect(oporPeerDelta(4, 4, m).text).toBe('Same as peers');
    expect(oporPeerDelta(0, 4, m, { isEmpty: true }).text).toBe('No data to compare yet');
    expect(oporPeerDelta(null, 4, m).text).toBe('No peer data');
  });

  it('the bench label, the tooltip line and a point in words', () => {
    const c = messages()[OPOR_CHART_MESSAGES];
    const ms = (v: number) => `${v} ms`;
    expect(oporBenchLabel({ value: 42 }, c, ms)).toBe('Peers avg 42 ms');
    expect(oporBenchLabel({ value: 42, label: 'Fleet avg' }, c, ms)).toBe('Fleet avg 42 ms');
    expect(oporBenchTip(31, 42, c, ms)).toBe('You 31 ms · Peers 42 ms');
    expect(oporBenchTip(31, null, c, ms)).toBe('31 ms');
    expect(oporPointText('Nov 3', 31, 42, ['Index added', undefined], c, ms)).toBe('Nov 3: 31 ms, peers 42 ms, Index added');
    expect(oporBenchValue({ value: Number.NaN })).toBeNull();
    expect(oporBenchValue(undefined)).toBeNull();
  });

  it('speaks Spanish with the plural rule of the language', () => {
    TestBed.configureTestingModule({ providers: [provideOporI18n({ locale: 'es' })] });
    const m = messages()[OPOR_BENCHMARK_MESSAGES];
    expect(oporPeerDelta(31, 42, m).text).toBe('26 % mejor que el grupo');
    expect(oporPeerDelta(75, 74, m, { better: 'higher', unit: 'pct', lang: 'es' }).text).toBe('1 punto mejor que el grupo');
  });
});

@Component({
  imports: [OporPeerComparePrimitive, DecimalPipe],
  template: `<div oporPeerComparePrimitive #p="oporPeerComparePrimitive" [value]="value()" [peers]="42" [format]="ms" group="312 Oracle 19c databases" [note]="note()">
    <span class="text">{{ p.text() }}</span><span class="said">{{ p.said() }}</span><span class="tone">{{ p.toneName() }}</span><span class="tip">{{ p.tip() }}</span>
    <span class="bar">{{ p.youPercent() | number: '1.0-0' }}/{{ p.peersPercent() | number: '1.0-0' }}</span>
  </div>`,
})
class Host {
  readonly value = signal<number | null>(31);
  readonly note = signal<string | null>(null);
  readonly ms = (v: number) => `${v} ms`;
}

describe('OporPeerComparePrimitive', () => {
  it('says the verdict, both numbers and who the peers are; a note is neutral', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const q = (s: string) => el.querySelector(s)?.textContent;
    expect(q('.text')).toBe('26% better than peers');
    expect(q('.said')).toBe('You 31 ms. Peers avg 42 ms. Among 312 Oracle 19c databases');
    expect(q('.tone')).toBe('green');
    expect(q('.tip')).toBe('Peers: 312 Oracle 19c databases');
    expect(q('.bar')).toBe('62/83');
    fixture.componentInstance.note.set('Measured on the old plan');
    fixture.componentInstance.value.set(null);
    await fixture.whenStable();
    expect(q('.text')).toBe('Measured on the old plan');
    expect(q('.tone')).toBe('neutral');
    expect(q('.said')).toBe('Peers avg 42 ms. Among 312 Oracle 19c databases');
    await expect(el).toHaveNoAxeViolations();
  });
});
