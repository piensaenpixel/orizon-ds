/**
 * Harness filters as text for an error message: patterns as `/x/` (JSON.stringify turns a RegExp into `{}`), other
 * values as JSON. Internal: for the harnesses' "no option matches …" errors.
 */
export function oporDescribeFilters(filters: object): string {
  const parts = Object.entries(filters)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${v instanceof RegExp ? String(v) : JSON.stringify(v)}`);
  return `{ ${parts.join(', ')} }`;
}
