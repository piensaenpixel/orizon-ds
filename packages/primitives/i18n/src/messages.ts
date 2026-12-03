import { signal } from '@angular/core';

/**
 * Every string the library writes itself, grouped by component. Each component declares its own group next to its
 * primitive (`<name>/src/messages.ts`) by augmenting this interface, and registers its English and Spanish strings
 * with `oporDefineMessages`. No shared file to edit:
 *
 * ```ts
 * declare module '@opor/primitives/i18n' {
 *   interface OporMessages { button: { loading: string; done: string } }
 * }
 * oporDefineMessages('button', { en: { loading: 'Working…', done: 'Done' }, es: { loading: 'Procesando…', done: 'Listo' } });
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface, @typescript-eslint/no-empty-object-type
export interface OporMessages {}

export type OporMessageGroup = keyof OporMessages;

/** The built-in strings of one group: English is required, Spanish ships with the library. */
export interface OporGroupDictionaries<G> {
  en: G;
  es: G;
}

const registry = signal<Record<string, OporGroupDictionaries<Record<string, string>>>>({});

/** The built-in dictionaries of every registered group. Internal. */
export const oporMessageRegistry = registry.asReadonly();

/** Registers a component's built-in strings. Call it once, at the top level of the component's messages file. */
export function oporDefineMessages<K extends OporMessageGroup>(group: K, dictionaries: OporGroupDictionaries<OporMessages[K]>): K {
  registry.update((all) => ({ ...all, [group]: dictionaries as unknown as OporGroupDictionaries<Record<string, string>> }));
  return group;
}
