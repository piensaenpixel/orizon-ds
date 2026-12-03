import { booleanAttribute, numberAttribute } from '@angular/core';

// Input transforms and attribute helpers. For plain booleans and numbers use Angular's booleanAttribute and
// numberAttribute directly.

/** Like numberAttribute, but an empty or missing value stays undefined (an optional number: `level`, `segments`). */
export const oporOptionalNumber = (value: unknown): number | undefined =>
  value === undefined || value === null || value === '' ? undefined : numberAttribute(value);

/** Like booleanAttribute, but a missing value stays undefined, so "not set" differs from false (`selected`, `chevron`). */
export const oporOptionalBoolean = (value: unknown): boolean | undefined => (value === undefined || value === null ? undefined : booleanAttribute(value));

/** Joins a list of ids for aria-describedby / aria-labelledby, or null when there is none. */
export function oporIdList(...ids: (string | null | undefined | false)[]): string | null {
  const list = ids.filter(Boolean).join(' ').trim();
  return list || null;
}

/** Compares two option values. */
export type OporCompareWith<T = unknown> = (a: T, b: T) => boolean;

/**
 * The equality of the choice controls (Select, OptionGroup): `compareWith` when given; else the same value, or two
 * primitives that print the same (a number 5 and a string "5" from a form). Objects compare by reference.
 */
export function oporSame<T>(a: T | null | undefined, b: T | null | undefined, compareWith?: OporCompareWith<T> | null): boolean {
  if (compareWith) return a != null && b != null ? compareWith(a, b) : a === b;
  if (a === b) return true;
  const prim = (v: unknown) => v != null && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint');
  return prim(a) && prim(b) && String(a) === String(b);
}
