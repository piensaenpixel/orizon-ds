import type { LocatorFactory, TestElement } from '@angular/cdk/testing';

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

/**
 * The name of an element as a harness reads it: its aria-label, else the text of the elements its aria-labelledby
 * points at (found from the document root), else null. For the panels of layers (`getPanelLabel()`).
 */
export async function oporHarnessLabel(root: LocatorFactory, el: TestElement | null): Promise<string | null> {
  if (!el) return null;
  const label = (await el.getAttribute('aria-label'))?.trim();
  if (label) return label;
  const ids = (await el.getAttribute('aria-labelledby'))?.split(/\s+/).filter(Boolean) ?? [];
  const parts: string[] = [];
  for (const id of ids) {
    const named = await root.locatorForOptional(`[id="${id.replace(/"/g, '\\"')}"]`)();
    const text = named ? (await named.text()).trim() : '';
    if (text) parts.push(text);
  }
  return parts.join(' ') || null;
}
