import { computed, inject, type Signal } from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import type { OporChartFormat } from './chart';

const numberFormats = new Map<string, Intl.NumberFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function cached<O extends object, T>(cache: Map<string, T>, locale: string, options: O | undefined, make: (locale: string, options?: O) => T): T {
  const key = `${locale}|${options ? JSON.stringify(options) : ''}`;
  let format = cache.get(key);
  if (!format) {
    // A locale Intl does not know (a typo, an app's own code) falls back to English instead of throwing; options it
    // rejects (an unknown currency or unit) fall back to the plain English format
    try {
      format = make(locale, options);
    } catch {
      try {
        format = make('en', options);
      } catch {
        format = make('en');
      }
    }
    cache.set(key, format);
  }
  return format;
}

/**
 * A number in the conventions of `locale` ("1,234.5" in en, "1234,5" in es): `Intl.NumberFormat`, cached per locale
 * and options. Pass `options` for percentages, units or compact notation. Pure.
 */
export function oporFormatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  return cached(numberFormats, locale, options, (l, o) => new Intl.NumberFormat(l, o)).format(value);
}

/** A date or a time in the conventions of `locale`: `Intl.DateTimeFormat`, cached per locale and options. Pure. */
export function oporFormatDate(value: Date | number, locale: string, options?: Intl.DateTimeFormatOptions): string {
  return cached(dateFormats, locale, options, (l, o) => new Intl.DateTimeFormat(l, o)).format(value);
}

/** Numbers and dates in the current locale (`oporLocaleFormat`). */
export interface OporLocaleFormat {
  number(value: number, options?: Intl.NumberFormatOptions): string;
  date(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
}

/**
 * Numbers and dates written in the locale of `OporI18n` (which starts from `provideOporI18n`, else the document's
 * `lang`, else Angular's `LOCALE_ID`). It reads the locale signal on every call, so a template or a `computed` that
 * uses it follows a change of language. The locale, not the language of the strings: a French page with English
 * strings still writes "1 234,5". Call it in an injection context.
 */
export function oporLocaleFormat(): OporLocaleFormat {
  const i18n = inject(OporI18n);
  return {
    number: (value, options) => oporFormatNumber(value, i18n.locale(), options),
    date: (value, options) => oporFormatDate(value, i18n.locale(), options),
  };
}

/**
 * The format of a chart's or a figure's values: `format()` when the component was given one, else the locale's number
 * (`oporLocaleFormat`). A signal. Call it in an injection context. Shared by every component with a `format` input.
 */
export function oporValueFormatter(format: () => OporChartFormat | null | undefined): Signal<OporChartFormat> {
  const locale = oporLocaleFormat();
  return computed<OporChartFormat>(() => format() ?? ((value: number) => locale.number(value)));
}
