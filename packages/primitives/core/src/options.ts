/** One option of a list control (Select, RadioGroup): a value and the text that names it. */
export interface OporOptionItem<T = string> {
  value: T;
  label: string;
  /** A short extra text: at the end of the row (Select) or under the label (RadioGroup). */
  hint?: string;
  disabled?: boolean;
}

/**
 * The `options` a list control takes: plain strings or numbers (each is its own value and label), or option objects.
 * Any other value (an object from an API) comes as an option object, so it always has a label.
 */
export type OporOptions<T = string> = readonly (OporOptionItem<T> | Extract<T, string | number>)[];

/** An option object rather than a plain string or number. */
export function oporIsOptionItem<T>(option: OporOptionItem<T> | string | number): option is OporOptionItem<T> {
  return typeof option === 'object' && option !== null;
}

/** The options of a list control as objects: a plain string or number is its own value and label. */
export function oporOptionItems<T = string>(options: OporOptions<T>): OporOptionItem<T>[] {
  return options.map((o) => (oporIsOptionItem<T>(o) ? o : { value: o as unknown as T, label: String(o) }));
}
