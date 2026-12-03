/**
 * Fills the `{name}` placeholders of a library string: `oporFormat('{count} results', { count: 3 })` is "3 results".
 * A placeholder with no value is left as it is.
 */
export function oporFormat(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}

/**
 * Picks the singular or the plural of a count and fills `{count}`: `oporPlural(n, m.resultsOne, m.resultsOther)`.
 * English and Spanish only need one and other; `lang` lets a dictionary in another language use its own rules for
 * which one to pick (`Intl.PluralRules`).
 */
export function oporPlural(count: number, one: string, other: string, lang = 'en'): string {
  const rule = typeof Intl !== 'undefined' && Intl.PluralRules ? new Intl.PluralRules(lang).select(count) : count === 1 ? 'one' : 'other';
  return oporFormat(rule === 'one' ? one : other, { count });
}
