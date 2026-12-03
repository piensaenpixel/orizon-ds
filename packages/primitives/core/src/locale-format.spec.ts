import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OporI18n } from '@opor/primitives/i18n';
import { oporFormatDate, oporFormatNumber, oporLocaleFormat } from './locale-format';

@Component({ selector: 'opor-test-number', template: '{{ format.number(1234.5) }}' })
class Number {
  readonly format = oporLocaleFormat();
}

describe('oporFormatNumber, oporFormatDate and oporLocaleFormat', () => {
  it('writes numbers and dates in the conventions of a locale, and falls back to English for an unknown one', () => {
    expect(oporFormatNumber(1234.5, 'en')).toBe('1,234.5');
    expect(oporFormatNumber(0.42, 'en', { style: 'percent' })).toBe('42%');
    expect(oporFormatNumber(1234.5, 'not a locale!')).toBe('1,234.5');
    const date = new Date(Date.UTC(2026, 10, 3, 12));
    expect(oporFormatDate(date, 'en', { month: 'short', day: 'numeric', timeZone: 'UTC' })).toBe('Nov 3');
    expect(oporFormatDate(date, 'es', { month: 'short', day: 'numeric', timeZone: 'UTC' })).toBe('3 nov');
  });

  it('options Intl rejects fall back to the plain English format instead of throwing', () => {
    expect(oporFormatNumber(12, 'not a locale!', { style: 'currency', currency: 'not a currency' })).toBe('12');
    expect(oporFormatNumber(12, 'es', { style: 'unit', unit: 'not-a-unit' })).toBe('12');
  });

  it('follows the locale of OporI18n, not only the language of the strings', async () => {
    const fixture = TestBed.createComponent(Number);
    await fixture.whenStable();
    const text = () => (fixture.nativeElement as HTMLElement).textContent;
    expect(text()).toBe('1,234.5');
    TestBed.inject(OporI18n).locale.set('de');
    await fixture.whenStable();
    expect(text()).toBe('1.234,5');
  });
});
