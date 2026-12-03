/** A CSS length from an input: a number, or a string of digits ("120"), is px; any other string ("50vh") is CSS as is. Internal. */
export function oporCssLength(value: string | number | null | undefined): string | null {
  if (value === undefined || value === null || value === '') return null;
  const text = String(value);
  return /^\d+(\.\d+)?$/.test(text) ? `${text}px` : text;
}
